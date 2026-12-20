import type { AST } from "@eslint-community/regexpp";

import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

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
	"dynamic" | "preferRegex" | "unsupported" | "useRegex" | "useRegexComplex";

interface NativePattern {
	flags: string;
	pattern: string;
	/** Source code for the pattern, if it can be used as-is. */
	text?: string;
	writable: boolean;
}

// arkregex can infer around 40 to 60, depending on the rest of the pattern
const maximumInsensitiveLetters = 30;

// arkregex's types fail at around 100,000 strings
const maximumStrings = 20_000;

export const rule = createRule<[Options?], MessageId>({
	create(context) {
		const { checkDynamic = false, importSource = "arkregex" } =
			context.options[0] ?? {};
		const { sourceCode } = context;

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

			const fix = getFix(node, native);

			context.report({
				messageId: "preferRegex",
				node,
				...(fix &&
					(!isSafeToFix(node, sourceCode)
						? { suggest: [{ fix, messageId: "useRegex" }] }
						: isComplex(native)
							? { suggest: [{ fix, messageId: "useRegexComplex" }] }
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
				"Use regex(). With the i flag, this many letters may be too complex for TypeScript to infer.",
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
 * Whether TypeScript might not be able to infer a pattern, as `i` can match each
 * letter two ways, and arkregex's types list each string alternatives can make.
 */
function isComplex({ flags, pattern }: NativePattern) {
	const ast = parsePattern(pattern, flags);

	return (
		(flags.includes("i") &&
			pattern.replaceAll(/\\.|[^a-z]/gi, "").length >
				maximumInsensitiveLetters) ||
		(!!ast && countStrings(ast) > maximumStrings)
	);
}

/** Estimates how many strings arkregex's types list for a pattern, as in (?:a|b)(?:c|d). */
function countStrings(node: AST.Node): number {
	switch (node.type) {
		case "Alternative":
			return Math.min(
				node.elements.reduce(
					(count, element) => count * countStrings(element),
					1,
				),
				Number.MAX_SAFE_INTEGER,
			);

		case "CapturingGroup":
		case "Group":
		case "Pattern":
			return node.alternatives.reduce(
				(count, alternative) => count + countStrings(alternative),
				0,
			);

		case "CharacterClass":
			return !node.negate &&
				node.elements.every((element) => element.type === "Character")
				? Math.max(node.elements.length, 1)
				: 1;

		case "Quantifier": {
			const each = countStrings(node.element);
			const repeats = Number.isFinite(node.max) ? node.max : node.min;

			return Math.min(each ** repeats, Number.MAX_SAFE_INTEGER);
		}

		default:
			return 1;
	}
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
