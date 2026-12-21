import type { TSESLint, TSESTree } from "@typescript-eslint/utils";
import type { AST, Rule, SourceCode } from "eslint";
import type * as ESTree from "estree";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { RegExpParser, visitRegExpAST } from "@eslint-community/regexpp";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import { hasSomeDescendant, toCache } from "regexp-ast-analysis";

import type { RegexCall } from "../arkregex/calls.ts";
import type {
	Alternative,
	CapturingGroup,
	CharacterClass,
	CharacterClassElement,
	ClassStringDisjunction,
	Element,
	Node,
	Pattern,
	Quantifier,
	StringAlternative,
} from "./ast.ts";
import type { PatternVisitor } from "./ast.ts";
import type { CapturingGroupReference } from "./groupReferences.ts";
import type { PatternRange } from "./patternSource.ts";
import type { Quant } from "./quantifier.ts";
import type { UsageOfPattern } from "./usage.ts";

import { getRegexCalls, getStaticFlagsArgument } from "../arkregex/calls.ts";
import { parsePattern } from "../patterns/parse.ts";
import { getFlagsError } from "../patterns/parse.ts";
import { extractCaptures } from "./common.ts";
import {
	getFlagLocation,
	getFlagsLocation,
	getFlagsRange,
} from "./flagRanges.ts";
import { extractCapturingGroupReferences } from "./groupReferences.ts";
import { dereferenceOwnedVariable, isStringLiteral } from "./nodes.ts";
import { PatternSource } from "./patternSource.ts";
import { getQuantifierOffsets, quantToString } from "./quantifier.ts";
import { hasStaleProperty } from "./staleProperties.ts";
import { parseFlags } from "./syntax.ts";
import { getUsageOfPattern } from "./usage.ts";
import { cachedFn, lazy } from "./util.ts";

/** A pattern given to `regex()` or `regex.as()`, and ways to report and fix it. */
export interface PatternContext {
	/** Replaces all flags. The fix also covers the pattern, so that it conflicts with fixes that rely on its flags. */
	fixReplaceFlags: (
		flags: string,
		includePattern?: boolean,
	) => (fixer: Rule.RuleFixer) => null | Rule.Fix[];
	/** Replaces a node. The text is escaped as needed for the string it's in. */
	fixReplaceNode: (
		node: Node,
		replacement: (() => null | string) | string,
	) => (fixer: Rule.RuleFixer) => null | Rule.Fix[];
	/** Replaces a quantifier, but not the quantified element or its greediness. */
	fixReplaceQuant: (
		quantifier: Quantifier,
		replacement: Quant | string,
	) => (fixer: Rule.RuleFixer) => null | Rule.Fix[];
	flags: Required<ReadonlyFlags>;
	/** The flags as they're written, if they're known. */
	flagsString: string | undefined;
	getAllCapturingGroups: () => CapturingGroup[];
	getCapturingGroupReferences: (options?: {
		strictTypes?: boolean;
	}) => CapturingGroupReference[];
	getFlagLocation: (flag: string) => AST.SourceLocation;
	getFlagsLocation: () => AST.SourceLocation;
	getPatternLocation: (
		range: PatternRange,
		offsets?: [number, number],
	) => AST.SourceLocation;
	getUsageOfPattern: () => UsageOfPattern;
	/** Whether any group changes flags, as in (?i:a). */
	hasModifiers: () => boolean;
	/** The pattern's argument. */
	node: ESTree.Expression;
	/** Whether the flags are only used by this call, so they can be changed. */
	ownsFlags: boolean;
	pattern: string;
	patternAst: Pattern;
	patternSource: PatternSource;
	/** The whole call. */
	regexNode: ESTree.CallExpression;
}

const parser = new RegExpParser();

const contexts = new WeakMap<object, PatternContext[]>();

/** Visits each valid pattern in a file that's given to `regex()` or `regex.as()`. */
export function definePatternVisitor(
	context: Rule.RuleContext,
	{
		createVisitor,
		supportsModifiers = false,
	}: {
		createVisitor: (patternContext: PatternContext) => PatternVisitor;

		/**
		 * Whether the rule's reports and fixes are right for patterns with groups such as (?i:a).
		 * They aren't if they rely on flags, as those can be different in parts of the pattern.
		 */
		supportsModifiers?: boolean;
	},
): Rule.RuleListener {
	return {
		Program() {
			for (const patternContext of getPatternContexts(context)) {
				const { patternAst } = patternContext;

				if (!supportsModifiers && patternContext.hasModifiers()) {
					continue;
				}

				try {
					visitRegExpAST(patternAst, createVisitor(patternContext));
				} catch (error) {
					if (
						!hasAmbiguousBackreference(patternAst) &&
						!isRefaLimitation(error)
					) {
						throw error;
					}
				}
			}
		},
	};
}

/**
 * Whether an error is from refa not being able to analyze a valid pattern: either it
 * doesn't know a Unicode property such as \p{ExtPict}, or the pattern is too complex.
 */
function isRefaLimitation(error: unknown) {
	return (
		error instanceof Error &&
		/^Unknown .*Unicode property|not allowed to create more than/.test(
			error.message,
		)
	);
}

/** Finds the patterns in a file. They're shared between rules, as they're slow to create. */
export function getPatternContexts(context: Rule.RuleContext) {
	const { sourceCode } = context;
	let patternContexts = contexts.get(sourceCode);

	if (!patternContexts) {
		patternContexts = getRegexCalls(
			sourceCode as unknown as TSESLint.SourceCode,
		)
			.map((call) => createPatternContext(context, call))
			.filter((patternContext) => patternContext !== undefined);
		contexts.set(sourceCode, patternContexts);
	}

	return patternContexts;
}

/**
 * Whether a backreference is to multiple groups with the same name, as in /(?:(?&lt;a>b)|(?&lt;a>c))\k&lt;a>/.
 * regexp-ast-analysis throws for those, so rules that use it can't check these patterns.
 */
function createPatternContext(
	context: Rule.RuleContext,
	regexCall: RegexCall,
): PatternContext | undefined {
	const { sourceCode } = context;
	const regexNode = regexCall.node as unknown as ESTree.CallExpression;
	const [node, flagsArgument] = regexNode.arguments as (
		ESTree.Expression | undefined
	)[];

	if (
		!node ||
		regexNode.arguments.some((argument) => argument.type === "SpreadElement")
	) {
		return undefined;
	}

	const flagsNode =
		flagsArgument && dereferenceOwnedVariable(context, flagsArgument);
	const flagsString = getStaticFlagsArgument(
		flagsNode as never,
		sourceCode as unknown as TSESLint.SourceCode,
	);
	// Flags that can't be read statically could change how the pattern parses, as
	// with u or v, and what it matches, so neither reports nor fixes can rely on them
	if (flagsArgument && flagsString === undefined) {
		return undefined;
	}

	const flags = parseFlags(flagsString ?? "");
	const patternSource = PatternSource.fromExpression(
		context,
		regexCall,
		node,
		flagsString ?? "",
	);

	if (!patternSource) {
		return undefined;
	}

	let patternAst: Pattern;

	try {
		patternAst = parser.parsePattern(
			patternSource.value,
			0,
			patternSource.value.length,
			flags,
		);
	} catch {
		// no-invalid-regex reports these
		return undefined;
	}

	const getAllCapturingGroups = lazy(() => extractCaptures(patternAst).groups);
	const getReferences = cachedFn((options: { strictTypes: boolean }) => [
		...extractCapturingGroupReferences(
			regexNode,
			flags,
			getAllCapturingGroups().length,
			context,
			options,
		),
	]);
	const strict = { strictTypes: true };
	const loose = { strictTypes: false };

	return {
		fixReplaceFlags:
			(newFlags, includePattern = true) =>
			(fixer) => {
				// The types of flags would have to change too
				// Type arguments such as regex<"a", "i"> can include the flags, and so can
				// types the result is checked against, as in const r: Regex<…> = regex()
				if (
					regexCall.node.typeArguments ||
					(!regexCall.as &&
						(isTypeChecked(regexCall.node) ||
							patternSource.isReassigned(true))) ||
					// Which flags are useless can rely on out of date Unicode data
					hasStaleProperty(patternAst) ||
					// Flags that are already invalid, as in "ii", are left to no-invalid-regex
					(flagsString !== undefined && !!getFlagsError(flagsString)) ||
					!patternSource.acceptsFlags(newFlags)
				) {
					return null;
				}

				const flagsFix = fixFlags(
					fixer,
					sourceCode,
					regexNode,
					flagsNode,
					newFlags,
				);
				if (!flagsFix || !includePattern) {
					return flagsFix && [flagsFix];
				}

				const range = patternSource.getReplaceRange({
					end: patternSource.value.length,
					start: 0,
				})?.range;

				return range
					? [
							fixer.replaceTextRange(range, sourceCode.text.slice(...range)),
							flagsFix,
						]
					: null;
			},
		fixReplaceNode: (patternNode, replacement) => (fixer) => {
			const text =
				typeof replacement === "string" ? replacement : replacement();

			return text === null
				? null
				: (patternSource.getReplaceRange(patternNode)?.replace(fixer, text) ??
						null);
		},
		fixReplaceQuant: (quantifier, replacement) => (fixer) => {
			const [start, end] = getQuantifierOffsets(quantifier);
			const changesGreedy =
				typeof replacement !== "string" &&
				replacement.greedy !== undefined &&
				replacement.greedy !== quantifier.greedy;

			return (
				patternSource
					.getReplaceRange({
						end: quantifier.start + end + (changesGreedy ? 1 : 0),
						start: quantifier.start + start,
					})
					?.replace(
						fixer,
						typeof replacement === "string"
							? replacement
							: quantToString(replacement),
					) ?? null
			);
		},
		flags: toCache(flags),
		flagsString,
		getAllCapturingGroups,
		getCapturingGroupReferences: ({ strictTypes = true } = {}) =>
			getReferences(strictTypes ? strict : loose),
		getFlagLocation: (flag) =>
			getFlagLocation(sourceCode, regexNode, flagsNode, flag),
		getFlagsLocation: () => getFlagsLocation(sourceCode, regexNode, flagsNode),
		getPatternLocation: (range, offsets) =>
			patternSource.getAstLocation(
				offsets
					? { end: range.start + offsets[1], start: range.start + offsets[0] }
					: range,
			),
		getUsageOfPattern: lazy(() => getUsageOfPattern(regexNode, context)),
		hasModifiers: lazy(() =>
			hasSomeDescendant(
				patternAst,
				(node) => node.type === "Group" && !!node.modifiers,
			),
		),
		node,
		ownsFlags: !flagsNode || isStringLiteral(flagsNode),
		pattern: patternAst.raw,
		patternAst,
		patternSource,
		regexNode,
	};
}

function fixFlags(
	fixer: Rule.RuleFixer,
	sourceCode: SourceCode,
	regexNode: ESTree.CallExpression,
	flagsNode: ESTree.Expression | undefined,
	flags: string,
) {
	if (!flagsNode) {
		// The pattern could be in parentheses, or have a trailing comma
		const [last] = sourceCode.getLastTokens(regexNode, 2);

		return fixer.insertTextAfter(
			last,
			last.value === "," ? ` "${flags}"` : `, "${flags}"`,
		);
	}

	const [patternNode, lastNode, ...rest] = regexNode.arguments;

	// Without flags, a flags string such as "i" can go, rather than leaving ""
	if (
		!flags &&
		lastNode === flagsNode &&
		!rest.length &&
		flagsNode.type === "Literal" &&
		typeof flagsNode.value === "string" &&
		patternNode.type !== "SpreadElement"
	) {
		// From the comma after the pattern and any parentheses around it, to the call's
		// closing parenthesis, which leaves out parentheses around the flags and a trailing comma
		const comma = sourceCode.getTokenAfter(patternNode, {
			filter: (token) => token.value === ",",
		});
		const closing = sourceCode.getLastToken(regexNode);
		const last = closing && sourceCode.getTokenBefore(closing);

		if (
			comma &&
			closing?.value === ")" &&
			last &&
			!sourceCode.commentsExistBetween(comma, closing)
		) {
			return fixer.removeRange([comma.range[0], last.range[1]]);
		}
	}

	const range = getFlagsRange(flagsNode);

	return range ? fixer.replaceTextRange(range, flags) : null;
}

function hasAmbiguousBackreference(pattern: Pattern) {
	return hasSomeDescendant(
		pattern,
		(node) => node.type === "Backreference" && Array.isArray(node.resolved),
	);
}

/**
 * Composite all given visitors.
 */
export function compositingVisitors(
	visitor: Rule.RuleListener,
	...visitors: Rule.RuleListener[]
): Rule.RuleListener {
	for (const v of visitors) {
		for (const key in v) {
			const orig = visitor[key];
			if (orig) {
				visitor[key] = (...args: unknown[]) => {
					// @ts-expect-error -- The arguments are the same for each visitor
					orig(...args);
					// @ts-expect-error -- The arguments are the same for each visitor
					v[key](...args);
				};
			} else {
				visitor[key] = v[key];
			}
		}
	}

	return visitor;
}

/**
 * Returns whether the concatenation of the two string might create new escape
 * sequences or elements.
 */
export function mightCreateNewElement(
	before: string,
	after: string,
	inClass = false,
): boolean {
	// control
	// \cA, and in classes \c0 and \c_
	if (
		/(?:^|[^\\])(?:\\{2})*\\c$/u.test(before) &&
		(inClass ? /^\w/iu : /^[a-z]/iu).test(after)
	) {
		return true;
	}

	// surrogate pairs
	// \uD83D followed by \uDE00 is one character with u or v, as is a literal pair
	if (
		/(?:[\uD800-\uDBFF]|(?:^|[^\\])(?:\\{2})*\\u[dD][89abAB][\dA-Fa-f]{2})$/u.test(
			before,
		) &&
		/^(?:[\uDC00-\uDFFF]|\\u[dD][c-fC-F][\dA-Fa-f]{2})/u.test(after)
	) {
		return true;
	}

	// backreferences
	// \1 followed by 8 is \18
	if (/(?:^|[^\\])(?:\\{2})*\\[1-9]\d*$/u.test(before) && /^\d/u.test(after)) {
		return true;
	}

	// hexadecimal
	// \xFF \uFFFF
	if (
		/(?:^|[^\\])(?:\\{2})*\\(?:x[\dA-Fa-f]?|u[\dA-Fa-f]{0,3})$/u.test(before) &&
		/^[\da-f]/iu.test(after)
	) {
		return true;
	}

	// unicode
	// \u{FFFF}
	if (
		(/(?:^|[^\\])(?:\\{2})*\\u$/u.test(before) &&
			/^\{[\da-f]*(?:\}[\s\S]*)?$/iu.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\\u\{[\da-f]*$/u.test(before) &&
			/^(?:[\da-f]+\}?|\})/iu.test(after))
	) {
		return true;
	}

	// octal
	// \077 \123
	if (
		(/(?:^|[^\\])(?:\\{2})*\\0[0-7]?$/u.test(before) &&
			/^[0-7]/u.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\\[1-7]$/u.test(before) && /^[0-7]/u.test(after))
	) {
		return true;
	}

	// backreference
	// \12 \k<foo>
	if (
		(/(?:^|[^\\])(?:\\{2})*\\[1-9]\d*$/u.test(before) && /^\d/u.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\\k$/u.test(before) && after.startsWith("<")) ||
		/(?:^|[^\\])(?:\\{2})*\\k<[^<>]*$/u.test(before)
	) {
		return true;
	}

	// property
	// \p{L} \P{L}
	if (
		(/(?:^|[^\\])(?:\\{2})*\\p$/iu.test(before) &&
			/^\{[\w=]*(?:\}[\s\S]*)?$/u.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\\p\{[\w=]*$/iu.test(before) &&
			/^[\w=]+(?:\}[\s\S]*)?$|^\}/u.test(after))
	) {
		return true;
	}

	// quantifier
	// {1} {2,} {2,3}
	if (
		(/(?:^|[^\\])(?:\\{2})*\{\d*$/u.test(before) && /^[\d,}]/u.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\{\d+,$/u.test(before) &&
			/^(?:\d+(?:\}|$)|\})/u.test(after)) ||
		(/(?:^|[^\\])(?:\\{2})*\{\d+,\d*$/u.test(before) && after.startsWith("}"))
	) {
		return true;
	}

	return false;
}

/**
 * Removes the given character class element from its character class.
 *
 * If the given element is not a direct element of a character class, an error
 * will be thrown.
 */
export function fixRemoveCharacterClassElement(
	context: PatternContext,
	element: CharacterClassElement,
): (fixer: Rule.RuleFixer) => null | Rule.Fix[] {
	const { parent } = element;
	if (parent.type !== "CharacterClass") {
		throw new Error("Only call this function for character class elements.");
	}

	const cc = parent;

	return context.fixReplaceNode(element, () => {
		const replacement = getReplacement();

		return replacement !== null &&
			isOnlyRemoval(context, cc, element, replacement)
			? replacement
			: null;
	});

	function getReplacement() {
		const textBefore = cc.raw.slice(0, element.start - cc.start);
		const textAfter = cc.raw.slice(element.end - cc.start);

		if (mightCreateNewElement(textBefore, textAfter)) {
			return null;
		}

		const elements: CharacterClassElement[] = cc.elements;
		const elementIndex = elements.indexOf(element);

		const elementBefore: CharacterClassElement | undefined =
			cc.elements[elementIndex - 1];
		const elementAfter: CharacterClassElement | undefined =
			cc.elements[elementIndex + 1];

		if (
			elementBefore &&
			elementAfter &&
			elementBefore.type === "Character" &&
			elementBefore.raw === "-" &&
			elementAfter.type === "Character"
		) {
			// e.g. [\s0-\s9] -> [\s0-9] is incorrect
			return null;
		}

		// add a backslash if ...
		if (
			// ... the text character is a dash
			// e.g. [a\w-b] -> [a\-b], [\w-b] -> [-b], [\s\w-b] -> [\s-b]
			(textAfter.startsWith("-") && elementBefore?.type === "Character") ||
			// ... the next character is a caret and the caret will then be the
			// first character in the character class
			// e.g. [a^b] -> [\^b], [ba^] -> [b^]
			(textAfter.startsWith("^") && !cc.negate && !elementBefore)
		) {
			return "\\";
		}

		return "";
	}
}

/**
 * Whether replacing an element of a class removes only it, rather than also making new ranges,
 * as when [\W-0-9] becomes [\W0-9] or [\s--_\W] becomes [--_\W].
 */
function isOnlyRemoval(
	{ flagsString, pattern }: PatternContext,
	cc: CharacterClass,
	element: CharacterClassElement,
	replacement: string,
) {
	const changed = parsePattern(
		pattern.slice(0, element.start) + replacement + pattern.slice(element.end),
		flagsString ?? "",
	);
	let changedClass: CharacterClass | undefined;

	if (changed) {
		visitRegExpAST(changed, {
			onCharacterClassEnter(node) {
				if (node.start === cc.start) {
					changedClass = node;
				}
			},
		});
	}

	const elements: readonly CharacterClassElement[] = cc.elements;
	const remaining = elements.filter((other) => other !== element);
	const index = elements.indexOf(element);

	// Other elements keep their text too, so several removals in one pass can't
	// change how each other's backslashes are read, as in [c\c\\c]
	return (
		changedClass?.elements.length === remaining.length &&
		changedClass.elements.every(
			(changedElement, i) =>
				changedElement.raw ===
				(i === index ? replacement : "") + remaining[i].raw,
		)
	);
}

/**
 * Removes the given alternative from its parent.
 */
export function fixRemoveAlternative(
	context: PatternContext,
	alternative: Alternative,
): (fixer: Rule.RuleFixer) => null | Rule.Fix[] {
	const { parent } = alternative;
	if (parent.alternatives.length === 1) {
		// We can't really remove an alternative if the parent only has one.
		// So instead, we will replace the alternative with an empty character
		// set. This ensure that the alternative is *functionally* removed.
		return context.fixReplaceNode(alternative, "[]");
	}

	return context.fixReplaceNode(parent, () => {
		let { end, start } = alternative;
		if (parent.alternatives[0] === alternative) {
			end++;
		} else {
			start--;
		}

		const before = parent.raw.slice(0, start - parent.start);
		const after = parent.raw.slice(end - parent.start);

		return before + after;
	});
}

export function fixRemoveStringAlternative(
	context: PatternContext,
	alternative: StringAlternative,
): (fixer: Rule.RuleFixer) => null | Rule.Fix[] {
	const { parent } = alternative;
	if (parent.alternatives.length === 1) {
		// We have to remove the string disjunction instead.
		// We replace it with `[]` to avoid situations like `[&\q{a}&]` -> `[&&]`
		return context.fixReplaceNode(parent, "[]");
	}

	return context.fixReplaceNode(parent, () => {
		let { end, start } = alternative;
		if (parent.alternatives[0] === alternative) {
			end++;
		} else {
			start--;
		}

		const before = parent.raw.slice(0, start - parent.start);
		const after = parent.raw.slice(end - parent.start);

		return before + after;
	});
}

/**
 * Check the siblings to see if the regex doesn't change when unwrapped.
 */
export function canUnwrapped(
	node: ClassStringDisjunction | Element,
	text: string,
): boolean {
	let container: Node = node.parent;

	// What's around a quantified element or a range is in what they're in
	while (
		container.type === "Quantifier" ||
		container.type === "CharacterClassRange"
	) {
		container = container.parent;
	}

	const inClass =
		container.type === "CharacterClass" ||
		container.type === "ClassIntersection" ||
		container.type === "ClassSubtraction";
	const textBefore = container.raw.slice(0, node.start - container.start);
	const textAfter = container.raw.slice(node.end - container.start);

	// Each side, and both, as in \c{1}A, where \c and A meet
	return (
		!mightCreateNewElement(textBefore, text, inClass) &&
		!mightCreateNewElement(text, textAfter, inClass) &&
		!mightCreateNewElement(textBefore + text, textAfter, inClass)
	);
}

/**
 * Whether a class's members can be checked against types, from what it implements or
 * extends, or where a class expression is used, as in const C: F = class {}.
 */
function isClassChecked(node: TSESTree.Node) {
	return (
		(node.type === AST_NODE_TYPES.ClassDeclaration ||
			node.type === AST_NODE_TYPES.ClassExpression) &&
		(!!node.superClass ||
			!!node.implements?.length ||
			(node.type === AST_NODE_TYPES.ClassExpression && isTypeChecked(node)))
	);
}

function isFunction(
	node: TSESTree.Node,
): node is
	| TSESTree.ArrowFunctionExpression
	| TSESTree.FunctionDeclaration
	| TSESTree.FunctionExpression {
	return (
		node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
		node.type === AST_NODE_TYPES.FunctionDeclaration ||
		node.type === AST_NODE_TYPES.FunctionExpression
	);
}

/**
 * Whether a value is checked against a type that's written out, such as a variable's or
 * a function's return type. Arguments aren't included, as their types are rarely that
 * specific.
 */
function isTypeChecked(node: TSESTree.Node, fromFunction = false): boolean {
	const { parent } = node;

	switch (parent?.type) {
		// Fields that can be changed take the type their value gives, which what's
		// assigned to them later is checked against
		case AST_NODE_TYPES.AccessorProperty:
		case AST_NODE_TYPES.PropertyDefinition:
			return parent.key === node
				? parent.computed
				: parent.value === node &&
						(!!parent.typeAnnotation ||
							!parent.readonly ||
							isClassChecked(parent.parent.parent));

		case AST_NODE_TYPES.ArrayExpression:
		case AST_NODE_TYPES.AwaitExpression:
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.LogicalExpression:
		case AST_NODE_TYPES.ObjectExpression:
		case AST_NODE_TYPES.SpreadElement:
		case AST_NODE_TYPES.TSNonNullExpression:
			return isTypeChecked(parent, fromFunction);

		case AST_NODE_TYPES.ArrowFunctionExpression:
			return parent.body === node && isReturnChecked(parent);

		case AST_NODE_TYPES.AssignmentExpression:
		case AST_NODE_TYPES.AssignmentPattern:
		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
		case AST_NODE_TYPES.TSTypeAssertion:
			return true;

		// Comparisons check types, as in regex("a", "i").flags === "i"
		// Comparisons narrow by literal types, as does in with its key
		case AST_NODE_TYPES.BinaryExpression:
			return (
				["!=", "!==", "==", "==="].includes(parent.operator) ||
				(parent.operator === "in" && parent.left === node)
			);

		// Callbacks' results may be checked by the parameter's type, as in
		// make(() => regex("a")), and the results of a function called right away
		// or a method of a checked value are checked if the call's is, as in
		// (() => regex("a"))() and [regex("a")].at(0)
		case AST_NODE_TYPES.CallExpression:
		case AST_NODE_TYPES.NewExpression:
			return parent.callee === node
				? isTypeChecked(parent)
				: fromFunction || isFunction(node);

		case AST_NODE_TYPES.ConditionalExpression:
			return parent.test !== node && isTypeChecked(parent, fromFunction);

		// Computed keys are checked against the object's keys, as in o[regex("a").flags]
		case AST_NODE_TYPES.MemberExpression:
			return parent.object === node ? isTypeChecked(parent) : parent.computed;

		// Class members can be checked against what the class implements or extends
		case AST_NODE_TYPES.MethodDefinition:
			return (
				(parent.key === node && parent.computed) ||
				isClassChecked(parent.parent.parent)
			);

		// Computed keys are checked against the object's keys, as in { [key]: value }
		case AST_NODE_TYPES.Property:
			return parent.key === node
				? parent.computed
				: parent.value === node && isTypeChecked(parent.parent, fromFunction);

		case AST_NODE_TYPES.ReturnStatement:
		case AST_NODE_TYPES.YieldExpression: {
			let fn: TSESTree.Node | undefined = parent;

			while (fn && !isFunction(fn)) {
				fn = fn.parent;
			}

			return !!fn && isReturnChecked(fn);
		}
		case AST_NODE_TYPES.SequenceExpression:
			return parent.expressions.at(-1) === node && isTypeChecked(parent);

		case AST_NODE_TYPES.SwitchCase:
			return parent.test === node;

		case AST_NODE_TYPES.SwitchStatement:
			return parent.discriminant === node;

		case AST_NODE_TYPES.TemplateLiteral:
			return isTypeChecked(parent);

		// Likewise lets and vars, as in let r = regex("a"); r = regex("b")
		case AST_NODE_TYPES.VariableDeclarator:
			return (
				!!parent.id.typeAnnotation ||
				(parent.parent.kind !== "const" &&
					parent.parent.kind !== "using" &&
					parent.parent.kind !== "await using")
			);

		default:
			return false;
	}
}

/** Whether a function's results are checked, by its own type or where it's written. */
function isReturnChecked(fn: TSESTree.Node): boolean {
	return (
		!isFunction(fn) ||
		!!fn.returnType ||
		hasOverloads(fn) ||
		(fn.type !== AST_NODE_TYPES.FunctionDeclaration && isTypeChecked(fn, true))
	);
}

/**
 * Whether a function or method has overload signatures its results are checked
 * against. TypeScript requires them to come right before the implementation.
 */
function hasOverloads(fn: TSESTree.Node) {
	const method =
		fn.parent?.type === AST_NODE_TYPES.MethodDefinition ? fn.parent : undefined;
	const named: TSESTree.Node = method ?? fn;
	const wrapped =
		named.parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
		named.parent?.type === AST_NODE_TYPES.ExportNamedDeclaration
			? named.parent
			: named;
	const container = wrapped.parent;
	// Switch cases hold statements in consequent, as other blocks do in body
	const siblings =
		container?.type === AST_NODE_TYPES.SwitchCase
			? container.consequent
			: container && "body" in container && Array.isArray(container.body)
				? (container.body as TSESTree.Node[])
				: undefined;

	if (!siblings) {
		return false;
	}

	const previous = siblings[siblings.indexOf(wrapped) - 1] as
		TSESTree.Node | undefined;
	const signature =
		(previous?.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
			previous?.type === AST_NODE_TYPES.ExportNamedDeclaration) &&
		previous.declaration
			? previous.declaration
			: previous;

	return method
		? (signature?.type === AST_NODE_TYPES.MethodDefinition ||
				signature?.type === AST_NODE_TYPES.TSAbstractMethodDefinition) &&
				signature.value.type === AST_NODE_TYPES.TSEmptyBodyFunctionExpression &&
				signature.static === method.static &&
				isSameKey(signature, method)
		: signature?.type === AST_NODE_TYPES.TSDeclareFunction &&
				signature.id?.name ===
					(fn.type === AST_NODE_TYPES.FunctionDeclaration
						? fn.id?.name
						: undefined);
}

/** Whether two methods might have the same name, which computed keys might. */
function getKeyName({
	computed,
	key,
}: TSESTree.MethodDefinition | TSESTree.TSAbstractMethodDefinition) {
	if (key.type === AST_NODE_TYPES.Literal) {
		return String(key.value);
	}

	return !computed && key.type === AST_NODE_TYPES.Identifier
		? key.name
		: key.type === AST_NODE_TYPES.PrivateIdentifier
			? `#${key.name}`
			: undefined;
}

function isSameKey(
	a: TSESTree.MethodDefinition | TSESTree.TSAbstractMethodDefinition,
	b: TSESTree.MethodDefinition,
) {
	const aName = getKeyName(a);
	const bName = getKeyName(b);

	return aName === undefined || bName === undefined || aName === bName;
}
