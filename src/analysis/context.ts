import type { TSESLint } from "@typescript-eslint/utils";
import type { AST, Rule, SourceCode } from "eslint";
import type * as ESTree from "estree";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { RegExpParser, visitRegExpAST } from "@eslint-community/regexpp";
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
import { sortFlags } from "../patterns/flags.ts";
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
import { getFlagsTypeChange } from "./typeReliance.ts";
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
	/** The flags as they're written. */
	flagsString: string;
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
	if (flagsString === undefined) {
		return undefined;
	}

	const flags = parseFlags(flagsString);
	const patternSource = PatternSource.fromExpression(
		context,
		regexCall,
		node,
		flagsString,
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
				// Type arguments such as regex<"a", "i"> can include the flags, and other
				// code may rely on the types, as in const r: Regex<…> = regex(), but not
				// on their order, which arkregex sorts
				if (
					regexCall.node.typeArguments ||
					(!regexCall.as &&
						sortFlags(newFlags) !== sortFlags(flagsString) &&
						patternSource.isTypeReliedOn(
							getFlagsTypeChange(patternSource.value, flagsString, newFlags),
						)) ||
					// Which flags are useless can rely on out of date Unicode data
					hasStaleProperty(patternAst) ||
					// Flags that are already invalid, as in "ii", are left to no-invalid-regex
					!!getFlagsError(flagsString) ||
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
	const elements: readonly CharacterClassElement[] = cc.elements;
	const index = elements.indexOf(element);

	return context.fixReplaceNode(element, () => {
		const replacement = getReplacement();

		// Other elements keep their text too, so several removals in one pass can't
		// change how each other's backslashes are read, as in [c\c\\c]
		return replacement !== null &&
			isOnlyChange(
				context,
				cc,
				element,
				replacement,
				elements
					.filter((other) => other !== element)
					.map((other, i) => (i === index ? replacement : "") + other.raw),
			)
			? replacement
			: null;
	});

	function getReplacement() {
		const textBefore = cc.raw.slice(0, element.start - cc.start);
		const textAfter = cc.raw.slice(element.end - cc.start);

		if (mightCreateNewElement(textBefore, textAfter)) {
			return null;
		}

		const elementBefore: CharacterClassElement | undefined =
			elements[index - 1];
		const elementAfter: CharacterClassElement | undefined = elements[index + 1];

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
 * Gets text to replace an element of a class with, escaped if it would otherwise mean
 * something else there, as when [\]-^] becomes [^] or [\0-\x011] becomes [\01].
 */
export function getClassElementReplacement(
	context: PatternContext,
	element: CharacterClassElement & { parent: CharacterClass },
	replacement: string,
) {
	const cc = element.parent;
	const elements: readonly CharacterClassElement[] = cc.elements;

	return [
		replacement,
		replacement === "\\0" ? "\\x00" : replacement.replace(/^[^\\\w]$/u, "\\$&"),
	].find((text) =>
		isOnlyChange(
			context,
			cc,
			element,
			text,
			elements.map((other) => (other === element ? text : other.raw)),
		),
	);
}

/**
 * Whether replacing an element of a class leaves it with only the expected elements, rather than
 * also making new ranges, as when [\W-0-9] becomes [\W0-9] or [\s--_\W] becomes [--_\W].
 */
function isOnlyChange(
	{ flagsString, pattern }: PatternContext,
	cc: CharacterClass,
	element: CharacterClassElement,
	replacement: string,
	expected: readonly string[],
) {
	const changed = parsePattern(
		pattern.slice(0, element.start) + replacement + pattern.slice(element.end),
		flagsString,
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

	return (
		changedClass?.elements.length === expected.length &&
		changedClass.elements.every(({ raw }, i) => raw === expected[i])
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
