import type { AST } from "@eslint-community/regexpp";
import type { ParserServicesWithTypeInformation } from "@typescript-eslint/utils";
import type ts from "typescript";

import { visitRegExpAST } from "@eslint-community/regexpp";
import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";
import { hasSomeDescendant } from "regexp-ast-analysis";

import { hasTypeCaseMismatch, isCased } from "../analysis/caseVariation.ts";
import { hasCapturingGroup } from "../analysis/common.ts";
import { getSplitAstral } from "../analysis/patternSource.ts";
import { parseFlags } from "../analysis/syntax.ts";
import {
	getStaticFlagsArgument,
	isMemberNamed,
	isMissing,
} from "../arkregex/calls.ts";
import { getRegexReference } from "../arkregex/writeImport.ts";
import { followsWord, isGlobal } from "../nodes.ts";
import { convertPattern, toStringLiteral } from "../patterns/convert.ts";
import { sortFlags } from "../patterns/flags.ts";
import { getFlagsError, parsePattern } from "../patterns/parse.ts";
import {
	getBackspaceEscapes,
	getStaticString,
	isWrittenString,
} from "../patterns/strings.ts";
import { getUnsupportedSyntax } from "../patterns/unsupported.ts";
import { createRule } from "../utils.ts";

export interface Options {
	checkDynamic?: boolean;
	importSource?: "arkregex" | "arktype";
}

type MessageId =
	| "dynamic"
	| "preferRegex"
	| "unsupported"
	| "useRegex"
	| "useRegexComplex"
	| "useRegexSplitAstral"
	| "useRegexUntypedCases";

interface NativePattern {
	flags: string;
	pattern: string;
	/** Source code for the pattern, if it can be used as-is. */
	text?: string;
	writable: boolean;
}

// arkregex can infer around 40 to 60, depending on the rest of the pattern
const maximumInsensitiveLetters = 30;

// arkregex's types fail at around these sizes, as measured with TypeScript, so these
// limits are lower:
// - 16,000 strings in all
const maximumStrings = 4000;
// - 1,000 combinations of what groups capture, which .exec() lists
const maximumCaptureCombinations = 250;
// - 30 alternatives of plain text in one group, 22 with one escape or other element
//   each, as in \\.js or s?, 18 with two, 16 with three, and 15 with groups, as in
//   (?:day)?, which these allow 25, 18, 15, 12 and 9 of
const maximumAlternativeSteps = 75;
const maximumNestedAlternatives = 9;
// - 35 strings from one group's alternatives, as in mon(?:day)?|fri(?:day)?|...
const maximumAlternationStrings = 30;
// - 42 strings from groups of alternatives next to each other, as in six groups of the
//   seven days of the week, or groups of 25 and 22
const maximumAdjacentAlternations = 40;
// - groups of 30 strings that backreferences repeat
const maximumReferencedStrings = 20;
// - 1,000 repeats
const maximumRepeats = 500;
// - 24 nested groups, or 16 with optional groups in each
const maximumNesting = 10;
// - 16 wildcards between text, as in d.] repeated, or 30 parts such as \\w+
const maximumVariableParts = 12;
// - about 45 steps in one sequence, where escapes, classes and the like take one,
//   runs of plain text, groups and lookarounds about one and a half, and quantifiers
//   one more, or a half more for groups, which this counts doubled, allowing 40
const maximumSequenceSteps = 80;
// - and in ways not worth modeling, as with long classes such as identifier characters,
//   in long patterns, which only two in a hundred real patterns are
const maximumLength = 150;

export const rule = createRule<[Options?], MessageId>({
	create(context) {
		const { checkDynamic = false, importSource = "arkregex" } =
			context.options[0] ?? {};
		const { sourceCode } = context;
		// Types show whether strictNullChecks is off
		const lacksStrictNullChecks = lacksStrictNullChecksIn(sourceCode);

		function checkConstructor(
			node: TSESTree.CallExpression | TSESTree.NewExpression,
		) {
			if (
				!isGlobal(node.callee, "RegExp", sourceCode) ||
				!node.arguments.length
			) {
				return;
			}

			const native = getConstructorPattern(node, sourceCode);

			if (native) {
				checkPattern(node, native);
			} else if (checkDynamic) {
				context.report({ messageId: "dynamic", node });
			}
		}

		function checkPattern(node: TSESTree.Expression, native: NativePattern) {
			const ast = parsePattern(native.pattern, native.flags);
			const syntax = ast && getUnsupportedSyntax(ast, native.flags);

			if (syntax) {
				context.report({ data: { syntax }, messageId: "unsupported", node });
				return;
			}

			// arkregex's types need strictNullChecks, without which classes infer never
			if (lacksStrictNullChecks) {
				return;
			}

			const fix = getFix(node, native);

			context.report({
				messageId: "preferRegex",
				node,
				...(fix &&
					(isComplex(native)
						? { suggest: [{ fix, messageId: "useRegexComplex" }] }
						: // arkregex's types leave out some cases i matches, as ς for σ
							ast && hasUntypedCases(ast, native.flags)
							? { suggest: [{ fix, messageId: "useRegexUntypedCases" }] }
							: // as 😀? is typed "\uD83D" | "😀", which leaves out ""
								getSplitAstral(native.pattern, native.flags).length
								? { suggest: [{ fix, messageId: "useRegexSplitAstral" }] }
								: !isSafeToFix(node, sourceCode)
									? { suggest: [{ fix, messageId: "useRegex" }] }
									: { fix })),
			});
		}

		function getFix(
			node: TSESTree.Expression,
			{ flags, pattern, text, writable }: NativePattern,
		): TSESLint.ReportFixFunction | undefined {
			if (
				!writable ||
				sourceCode.getCommentsInside(node).length ||
				getFlagsError(flags) ||
				// Strings with this would end the code they're in, such as in .vue files
				/<\\?\/script/i.test(pattern)
			) {
				return undefined;
			}

			const converted = convertPattern(pattern, flags);
			const reference =
				converted !== undefined &&
				getRegexReference(node, importSource, sourceCode);

			if (!reference) {
				return undefined;
			}

			const patternText =
				converted === pattern && text ? text : toStringLiteral(converted);
			const flagsText = flags && `, "${sortFlags(flags)}"`;
			const space = followsWord(node, sourceCode) ? " " : "";

			return (fixer) => [
				...reference.fix(fixer),
				fixer.replaceText(
					node,
					`${space}${reference.name}(${patternText}${flagsText})`,
				),
			];
		}

		return {
			CallExpression: checkConstructor,
			Literal(node) {
				if ("regex" in node && !isConstructorPattern(node, sourceCode)) {
					checkPattern(node, { ...node.regex, writable: true });
				}
			},
			NewExpression: checkConstructor,
		};
	},
	meta: {
		defaultOptions: [{ checkDynamic: false, importSource: "arkregex" }],
		docs: {
			description:
				"Prefer arkregex's `regex()` over native regular expressions.",
		},
		fixable: "code",
		hasSuggestions: true,
		messages: {
			dynamic:
				"Prefer arkregex's regex.as() with type arguments over RegExp() for dynamic patterns.",
			preferRegex:
				"Prefer arkregex's regex(), which infers types, over a native regular expression.",
			unsupported:
				"Prefer arkregex's regex.as() with type arguments over a native regular expression. regex() may not support {{ syntax }}.",
			useRegex:
				"Use regex(). Its .test() may narrow values to never when they don't match.",
			useRegexComplex:
				"Use regex(). This pattern may be too complex for TypeScript to infer its types.",
			useRegexSplitAstral:
				"Use regex(). Its types split some emoji and other characters outside the BMP into halves, such as 😀 under a quantifier.",
			useRegexUntypedCases:
				"Use regex(). Its types leave out some cases the i flag matches, such as ς for σ.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					checkDynamic: {
						description:
							"Whether to also report `RegExp()` calls whose pattern or flags aren't known.",
						type: "boolean",
					},
					importSource: {
						description: "Which package to import `regex` from.",
						enum: ["arkregex", "arktype"],
						type: "string",
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "prefer-regex",
});

function getConstructorPattern(
	node: TSESTree.CallExpression | TSESTree.NewExpression,
	sourceCode: TSESLint.SourceCode,
): NativePattern | undefined {
	const [patternNode, flagsNode] = node.arguments as [
		TSESTree.CallExpressionArgument,
		TSESTree.CallExpressionArgument?,
	];
	const flags = getStaticFlagsArgument(flagsNode, sourceCode);

	if (flags === undefined) {
		return undefined;
	}

	const writable = isMissing(flagsNode) || isWrittenString(flagsNode);

	if (patternNode.type === AST_NODE_TYPES.Literal && "regex" in patternNode) {
		return {
			flags: isMissing(flagsNode) ? patternNode.regex.flags : flags,
			pattern: patternNode.regex.pattern,
			writable,
		};
	}

	const pattern = getStaticString(patternNode, sourceCode);

	return pattern === undefined
		? undefined
		: {
				flags,
				pattern,
				text:
					patternNode.type === AST_NODE_TYPES.TaggedTemplateExpression
						? undefined
						: sourceCode.getText(patternNode),
				writable:
					writable &&
					isWrittenString(patternNode) &&
					// "\b" was almost certainly meant to be "\\b", so it shouldn't be hidden
					!getBackspaceEscapes(patternNode, sourceCode).ranges.length,
			};
}

/**
 * Whether TypeScript might not be able to infer a pattern. arkregex's types list each
 * string a pattern can match, and each combination of what its groups capture, and
 * fail when there are too many or they're nested too deeply, so this only allows
 * patterns well within the limits measured for them.
 */
export function isComplex({
	flags,
	pattern,
}: Pick<NativePattern, "flags" | "pattern">) {
	const ast = parsePattern(pattern, flags);

	if (
		!ast ||
		pattern.length > maximumLength ||
		(flags.includes("i") &&
			pattern.replaceAll(/\\.|[^a-z]/gi, "").length > maximumInsensitiveLetters)
	) {
		return true;
	}

	const counter = new StringCounter(flags.includes("i"), /[uv]/.test(flags));

	return (
		counter.count(ast) > maximumStrings ||
		counter.exceeded ||
		countVariableParts(ast) > maximumVariableParts ||
		getNesting(ast) > maximumNesting ||
		countSequenceSteps(ast) > maximumSequenceSteps ||
		counter.countCaptures(ast) > maximumCaptureCombinations ||
		counter.casedLetters > maximumInsensitiveLetters
	);
}

/** Estimates how many strings arkregex's types list for parts of a pattern. */
class StringCounter {
	/** How many letters have cases, under the i flag or in (?i:) groups. */
	casedLetters = 0;
	exceeded = false;
	// Counts are kept, as backreferences and nested groups count the same nodes again
	readonly #counts = new Map<string, number>();
	readonly #ignoreCase: boolean;
	// Counts strings without case variants, for limits that only depend on depth
	readonly #groupVariants = new Map<AST.CapturingGroup, number>();

	readonly #plain: StringCounter;
	readonly #unicode: boolean;

	constructor(ignoreCase: boolean, unicode: boolean) {
		this.#ignoreCase = ignoreCase;
		this.#unicode = unicode;
		this.#plain = ignoreCase ? new StringCounter(false, unicode) : this;
	}

	count(node: AST.Node, ignoreCase = this.#ignoreCase): number {
		const key = `${String(node.start)}-${String(node.end)}-${node.type}-${String(ignoreCase)}`;
		let count = this.#counts.get(key);

		if (count === undefined) {
			count = this.#countUncached(node, ignoreCase);
			this.#counts.set(key, count);
		}

		return count;
	}

	/**
	 * Estimates how many combinations of what groups capture .exec() lists, including
	 * undefined for groups that are optional or in alternatives that aren't taken.
	 */
	countCaptures(node: AST.Node, ignoreCase = this.#ignoreCase): number {
		switch (node.type) {
			case "Alternative":
				return node.elements.reduce(
					(count, element) =>
						Math.min(count * this.countCaptures(element, ignoreCase), Infinity),
					1,
				);

			case "Assertion":
				return node.kind === "lookahead" || node.kind === "lookbehind"
					? this.#countAlternativeCaptures(node.alternatives, ignoreCase)
					: 1;

			case "CapturingGroup":
				return node.alternatives.reduce(
					(count, alternative) =>
						count +
						this.count(alternative, ignoreCase) *
							this.countCaptures(alternative, ignoreCase),
					0,
				);

			case "Group":
				return this.#countAlternativeCaptures(
					node.alternatives,
					node.modifiers?.add.ignoreCase
						? true
						: node.modifiers?.remove?.ignoreCase
							? false
							: ignoreCase,
				);

			case "Pattern":
				return this.#countAlternativeCaptures(node.alternatives, ignoreCase);

			// Groups that might not match capture undefined, as in (a)?
			case "Quantifier": {
				const count = this.countCaptures(node.element, ignoreCase);

				return count > 1 || hasCapturingGroup(node.element)
					? count + (node.min === 0 ? 1 : 0)
					: count;
			}

			default:
				return 1;
		}
	}

	#countAlternativeCaptures(
		alternatives: readonly AST.Alternative[],
		ignoreCase: boolean,
	) {
		return alternatives.some((alternative) => hasCapturingGroup(alternative))
			? alternatives.reduce(
					(count, alternative) =>
						count + this.countCaptures(alternative, ignoreCase),
					0,
				)
			: 1;
	}

	#countUncached(node: AST.Node, ignoreCase: boolean): number {
		switch (node.type) {
			case "Alternative": {
				let alternations = 0;
				let count = 1;

				for (const element of node.elements) {
					const each = this.count(element, ignoreCase);

					count = Math.min(count * each, Infinity);

					// Groups of alternatives next to each other are deeper than classes
					if (isAlternation(element)) {
						alternations += this.#plain.count(element);
					}
				}

				this.#limit(alternations > maximumAdjacentAlternations);

				return count;
			}

			case "Assertion":
				if (node.kind === "lookahead" || node.kind === "lookbehind") {
					this.#countAlternatives(node.alternatives, ignoreCase);
					// arkregex's types start listing case variants again after lookarounds,
					// which is deep with captures in them, as in \\d(?=([ab])?a)b
					this.#limit(ignoreCase && hasCapturingGroup(node));
				}

				return 1;

			// Backreferences repeat what their groups match, which is deeper
			case "Backreference":
				this.#limit(
					[node.resolved]
						.flat()
						.some(
							(group) =>
								this.count(group, ignoreCase) > maximumReferencedStrings,
						),
				);

				// With i, backreferences match any case of what their groups matched, and
				// arkregex's types list each of those for each string the groups matched
				return ignoreCase
					? Math.max(
							1,
							...[node.resolved]
								.flat()
								.map((group) => this.#countGroupVariants(group, new Set())),
						)
					: 1;

			case "CapturingGroup":
				return this.#countAlternatives(node.alternatives, ignoreCase);

			case "Character":
				if (ignoreCase && isCased(node.value)) {
					this.casedLetters++;
					// With u or v, k and s also match the Kelvin sign and long s
					return this.#unicode && threeCaseCharacters.has(node.value) ? 3 : 2;
				}

				return 1;

			case "CharacterClass":
				return node.negate
					? 1
					: Math.max(
							node.elements.reduce(
								(count, element) =>
									count +
									(element.type === "Character"
										? this.count(element, ignoreCase)
										: 1),
								0,
							),
							1,
						);

			case "Group":
				return this.#countAlternatives(
					node.alternatives,
					node.modifiers?.add.ignoreCase
						? true
						: node.modifiers?.remove?.ignoreCase
							? false
							: ignoreCase,
				);

			case "Pattern":
				return this.#countAlternatives(node.alternatives, ignoreCase);

			// Each count of repeats is listed, as in a? for "" and "a"
			case "Quantifier": {
				const each = this.count(node.element, ignoreCase);
				const max = Number.isFinite(node.max) ? node.max : node.min;

				if (max > maximumRepeats) {
					this.exceeded = true;
					return Infinity;
				}

				let count = 0;

				for (
					let repeats = node.min;
					repeats <= max && count <= maximumStrings;
					repeats++
				) {
					count += each ** repeats;
				}

				return count;
			}

			default:
				return 1;
		}
	}

	/**
	 * Counts alternatives, which arkregex's types build one at a time, so that
	 * alternatives with groups, quantifiers or classes are deeper than plain text.
	 */
	#countAlternatives(
		alternatives: readonly AST.Alternative[],
		ignoreCase: boolean,
	) {
		const count = alternatives.reduce(
			(total, alternative) => total + this.count(alternative, ignoreCase),
			0,
		);

		if (alternatives.length > 1) {
			// Case variants don't make alternatives deeper, as arkregex's types stop
			// listing them after six letters
			const plainCount = ignoreCase
				? alternatives.reduce(
						(total, alternative) => total + this.#plain.count(alternative),
						0,
					)
				: count;
			// Each alternative's escapes, assertions, classes and quantifiers take
			// arkregex's types another step, and groups take many more
			const nested = alternatives.some((alternative) =>
				alternative.elements.some(
					(element) =>
						element.type === "CapturingGroup" ||
						element.type === "Group" ||
						(element.type === "Assertion" &&
							(element.kind === "lookahead" ||
								element.kind === "lookbehind")) ||
						(element.type === "Quantifier" &&
							(element.element.type === "CapturingGroup" ||
								element.element.type === "Group")),
				),
			);
			const steps = Math.max(
				...alternatives.map(
					(alternative) =>
						alternative.elements.filter(
							(element) =>
								element.type !== "Character" || element.raw.startsWith("\\"),
						).length,
				),
			);

			this.#limit(
				(nested
					? alternatives.length > maximumNestedAlternatives
					: alternatives.length * (steps + 3) > maximumAlternativeSteps) ||
					plainCount > maximumAlternationStrings,
			);
		}

		return count;
	}

	/** Counts a group's variants once, as chains such as (a)(\\1\\1)(\\2\\2) reach it often. */
	#countGroupVariants(
		group: AST.CapturingGroup,
		visiting: ReadonlySet<AST.CapturingGroup>,
	) {
		let variants = this.#groupVariants.get(group);

		if (variants === undefined) {
			variants = this.#countVariants(group, new Set([...visiting, group]));
			this.#groupVariants.set(group, variants);
		}

		return variants;
	}

	/** Counts the most case variants for i of any one string a node can match. */
	#countVariants(
		node: AST.Node,
		visiting: ReadonlySet<AST.CapturingGroup> = new Set(),
	): number {
		switch (node.type) {
			case "Alternative":
				return node.elements.reduce(
					(product, element) =>
						product * this.#countVariants(element, visiting),
					1,
				);

			// Under i, they match any case of what their groups matched, as in (ab)(\\1\\1)\\2
			case "Backreference":
				return Math.max(
					1,
					...[node.resolved]
						.flat()
						.filter((group) => !visiting.has(group))
						.map((group) => this.#countGroupVariants(group, visiting)),
				);

			case "CapturingGroup":
			case "Group":
			case "Pattern":
				return Math.max(
					1,
					...node.alternatives.map((alternative) =>
						this.#countVariants(alternative, visiting),
					),
				);

			case "Character":
				return isCased(node.value)
					? this.#unicode && threeCaseCharacters.has(node.value)
						? 3
						: 2
					: 1;

			case "CharacterClass": {
				let variants = 1;

				hasSomeDescendant(node, (descendant) => {
					if (descendant.type === "Character" && isCased(descendant.value)) {
						variants = Math.max(variants, this.#countVariants(descendant));
					}

					return variants === 3;
				});

				return variants;
			}

			case "Quantifier":
				return (
					this.#countVariants(node.element, visiting) **
					(Number.isFinite(node.max) ? node.max : Math.max(node.min, 2))
				);

			default:
				return 1;
		}
	}

	#limit(exceeded: boolean) {
		this.exceeded ||= exceeded;
	}
}

/** Finds how deeply groups and lookarounds are nested. */
function getNesting(node: AST.Node): number {
	const nested =
		node.type === "Assertion" ||
		node.type === "CapturingGroup" ||
		node.type === "Group";
	const children: readonly AST.Node[] =
		"alternatives" in node
			? node.alternatives
			: "elements" in node
				? node.elements
				: node.type === "Quantifier"
					? [node.element]
					: [];

	return (
		(nested ? 1 : 0) +
		children.reduce((deepest, child) => Math.max(deepest, getNesting(child)), 0)
	);
}

/**
 * Counts parts that arkregex's types write as string or number, as in . or \\w+,
 * which make template literal types deeper.
 */
function countVariableParts(ast: AST.Pattern) {
	let count = 0;

	visitRegExpAST(ast, {
		onCharacterClassEnter(node) {
			if (
				node.negate ||
				node.elements.some((element) => element.type !== "Character")
			) {
				count++;
			}
		},
		onCharacterSetEnter(node) {
			if (
				node.parent.type !== "CharacterClass" &&
				node.parent.type !== "ClassIntersection" &&
				node.parent.type !== "ClassSubtraction"
			) {
				count++;
			}
		},
		onQuantifierEnter(node) {
			if (node.max !== node.min) {
				count++;
			}
		},
	});

	return count;
}

/** Whether an element is or wraps a group of alternatives, as in (?:(?:a|b)c)?. */
function isAlternation(element: AST.Element) {
	return hasSomeDescendant(
		element,
		(node) =>
			(node.type === "CapturingGroup" || node.type === "Group") &&
			node.alternatives.length > 1,
		(node) => node.type !== "Assertion",
	);
}

function isConstructorPattern(
	node: TSESTree.Literal,
	sourceCode: TSESLint.SourceCode,
) {
	const { parent } = node;

	return (
		(parent.type === AST_NODE_TYPES.CallExpression ||
			parent.type === AST_NODE_TYPES.NewExpression) &&
		parent.arguments[0] === node &&
		isGlobal(parent.callee, "RegExp", sourceCode)
	);
}

/**
 * Whether a regular expression is only used in ways that can't change other types to `never`.
 * That could happen if its `.test()` is called, as arkregex's is a type predicate.
 */
function isSafeToFix(
	node: TSESTree.Expression,
	sourceCode: TSESLint.SourceCode,
): boolean {
	const { parent } = node;

	switch (parent.type) {
		case AST_NODE_TYPES.CallExpression:
			return (
				parent.arguments[0] === node &&
				isMemberNamed(
					parent.callee,
					"match",
					"matchAll",
					"replace",
					"replaceAll",
					"search",
					"split",
				)
			);

		case AST_NODE_TYPES.MemberExpression:
			return (
				parent.object === node &&
				isMemberNamed(parent, "exec") &&
				parent.parent.type === AST_NODE_TYPES.CallExpression &&
				parent.parent.callee === parent
			);

		case AST_NODE_TYPES.VariableDeclarator:
			return (
				parent.parent.kind === "const" &&
				parent.id.type === AST_NODE_TYPES.Identifier &&
				!parent.id.typeAnnotation &&
				parent.parent.parent.type !== AST_NODE_TYPES.ExportNamedDeclaration &&
				sourceCode
					.getDeclaredVariables(parent)
					.flatMap((variable) => variable.references)
					.every(
						(reference) =>
							!!reference.init ||
							(reference.identifier.type === AST_NODE_TYPES.Identifier &&
								isSafeToFix(reference.identifier, sourceCode)),
					)
			);

		default:
			return false;
	}
}

// k, K and the Kelvin sign, and s, S and long s, which i folds together with u or v
const threeCaseCharacters = new Set([0x4b, 0x53, 0x6b, 0x73, 0x17f, 0x212a]);

/**
 * Whether a program checks nulls strictly. TypeScript 6 turns strict on when tsconfigs
 * don't set it, so the checker knows better than the options.
 */
/** Whether typed linting shows strictNullChecks is off, without which arkregex's classes infer never. */
export function lacksStrictNullChecksIn(
	sourceCode: Readonly<TSESLint.SourceCode>,
) {
	const program = (
		sourceCode.parserServices as
			Partial<ParserServicesWithTypeInformation> | undefined
	)?.program;

	return !!program && !hasStrictNullChecks(program);
}

function hasStrictNullChecks(program: ts.Program) {
	const checker = program.getTypeChecker();
	// Added in TypeScript 5.4, before which strict was off by default
	if (typeof checker.isTypeAssignableTo !== "function") {
		const options = program.getCompilerOptions();
		return !!(options.strictNullChecks ?? options.strict);
	}

	return !checker.isTypeAssignableTo(
		checker.getNullType(),
		checker.getStringType(),
	);
}

/** Whether i, from the flags or (?i:), matches cases arkregex's types leave out. */
export function hasUntypedCases(ast: AST.Pattern, flags: string) {
	return (
		(flags.includes("i") ||
			hasSomeDescendant(
				ast,
				(node) => node.type === "Group" && !!node.modifiers?.add.ignoreCase,
			)) &&
		hasTypeCaseMismatch(ast, parseFlags(flags))
	);
}

/** Counts the most steps, doubled, that arkregex's types take on one sequence of elements. */
function countElementSteps(element: AST.Element): number {
	switch (element.type) {
		case "Assertion":
			return element.kind === "lookahead" || element.kind === "lookbehind"
				? 3
				: 2;
		case "CapturingGroup":
		case "Group":
			return 3;
		case "Quantifier":
			return (
				countElementSteps(element.element) +
				(element.element.type === "CapturingGroup" ||
				element.element.type === "Group"
					? 1
					: 2)
			);
		default:
			return 2;
	}
}

function countSequenceSteps(ast: AST.Pattern) {
	let most = 0;

	hasSomeDescendant(ast, (node) => {
		if (node.type === "Alternative") {
			let steps = 0;
			let run = 0;

			for (const element of node.elements) {
				if (element.type === "Character" && !element.raw.startsWith("\\")) {
					run++;
					// Plain text after the first character of a run costs half a step
					steps += run === 1 ? 2 : run === 2 ? 1 : 0;
					continue;
				}

				run = 0;
				steps += countElementSteps(element);
			}

			most = Math.max(most, steps);
		}

		return false;
	});

	return most;
}
