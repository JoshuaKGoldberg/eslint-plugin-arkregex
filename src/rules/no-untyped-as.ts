import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getSplitAstral } from "../analysis/patternSource.ts";
import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { isWideRegexType } from "../arkregex/imports.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import { getSurroundingFunction } from "../nodes.ts";
import { convertPattern, toStringLiteral } from "../patterns/convert.ts";
import { getFlagsError, parsePattern } from "../patterns/parse.ts";
import {
	getBackspaceEscapes,
	getStaticString,
	isWrittenString,
} from "../patterns/strings.ts";
import { getUnsupportedSyntax } from "../patterns/unsupported.ts";
import { createRule } from "../utils.ts";
import { hasUntypedCases, isComplex } from "./prefer-regex.ts";

export const rule = createRule<
	[],
	| "untyped"
	| "useRegex"
	| "useRegexComplex"
	| "useRegexSplitAstral"
	| "useRegexUntypedCases"
>({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const call = getRegexCall(node, sourceCode);

				if (
					!call?.as ||
					node.typeArguments ||
					isTypedByContext(node, sourceCode)
				) {
					return;
				}

				const patternNode = node.arguments.at(0);
				const flags = getStaticFlags(call, sourceCode);

				if (
					!patternNode ||
					flags === undefined ||
					// no-invalid-regex reports these
					getFlagsError(flags) ||
					// Without strictNullChecks, arkregex's types reject classes, so regex.as()
					// is the only way to use them
					lacksStrictNullChecksIn(sourceCode)
				) {
					return;
				}

				const pattern = getStaticString(patternNode, sourceCode);
				const ast =
					pattern === undefined ? undefined : parsePattern(pattern, flags);

				if (pattern === undefined || !ast || getUnsupportedSyntax(ast, flags)) {
					return;
				}

				const converted =
					isWrittenString(patternNode) &&
					!getBackspaceEscapes(patternNode, sourceCode).ranges.length
						? convertPattern(pattern, flags)
						: undefined;

				context.report({
					messageId: "untyped",
					node: node.callee,
					suggest:
						converted === undefined
							? []
							: [
									{
										fix: (fixer) => getFix(fixer, patternNode, converted),
										messageId: isComplex({ flags, pattern })
											? "useRegexComplex"
											: hasUntypedCases(ast, flags)
												? "useRegexUntypedCases"
												: getSplitAstral(pattern, flags).length
													? "useRegexSplitAstral"
													: "useRegex",
									},
								],
				});

				function* getFix(
					fixer: TSESLint.RuleFixer,
					patternNode: TSESTree.Node,
					converted: string,
				) {
					// regex.as becomes regex, keeping parentheses, as in (regex as typeof regex).as
					const callee = node.callee as TSESTree.MemberExpression;
					const dot = sourceCode.getTokenBefore(callee.property);

					if (dot) {
						yield fixer.removeRange([dot.range[0], callee.range[1]]);
					}

					// String.raw's type is string, which regex() can't infer from
					if (
						converted !== pattern ||
						patternNode.type === AST_NODE_TYPES.TaggedTemplateExpression
					) {
						yield fixer.replaceText(patternNode, toStringLiteral(converted));
					}
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow `regex.as()` without type arguments on patterns that `regex()` can infer.",
		},
		hasSuggestions: true,
		messages: {
			untyped:
				"regex.as() without type arguments discards this pattern's types. Use regex() to infer them, or write them as type arguments.",
			useRegex: "Use regex().",
			useRegexComplex:
				"Use regex(). This pattern may be too complex for TypeScript to infer its types.",
			useRegexSplitAstral:
				"Use regex(). Its types split some emoji and other characters outside the BMP into halves, such as 😀 under a quantifier.",
			useRegexUntypedCases:
				"Use regex(). Its types leave out some cases the i flag matches, such as ς for σ.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-untyped-as",
});

/** Whether the type that an expression is expected to be may give `regex.as()` its types. */
function isTypedByContext(
	node: TSESTree.Expression,
	sourceCode: TSESLint.SourceCode,
): boolean {
	const { parent } = node;

	switch (parent.type) {
		case AST_NODE_TYPES.AccessorProperty:
		case AST_NODE_TYPES.PropertyDefinition:
			return isUseful(parent.typeAnnotation, sourceCode);

		case AST_NODE_TYPES.ArrayExpression:
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.ConditionalExpression:
		case AST_NODE_TYPES.LogicalExpression:
		case AST_NODE_TYPES.ObjectExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
			return isTypedByContext(parent, sourceCode);

		case AST_NODE_TYPES.ArrowFunctionExpression:
			return parent.body === node && isUseful(parent.returnType, sourceCode);

		// The variable's type would be needed to know
		case AST_NODE_TYPES.AssignmentExpression:
			return true;

		case AST_NODE_TYPES.AssignmentPattern:
			return (
				// The destructured value's type would be needed to know
				parent.parent.type === AST_NODE_TYPES.Property ||
				parent.parent.type === AST_NODE_TYPES.ArrayPattern ||
				isUseful(parent.left.typeAnnotation, sourceCode)
			);

		case AST_NODE_TYPES.Property:
			return (
				parent.parent.type === AST_NODE_TYPES.ObjectExpression &&
				isTypedByContext(parent.parent, sourceCode)
			);

		case AST_NODE_TYPES.ReturnStatement:
			return isUseful(getSurroundingFunction(parent)?.returnType, sourceCode);

		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
		case AST_NODE_TYPES.TSTypeAssertion:
			return !isWideRegexType(parent.typeAnnotation, sourceCode);

		case AST_NODE_TYPES.VariableDeclarator:
			return isUseful(parent.id.typeAnnotation, sourceCode);

		default:
			return false;
	}
}

function isUseful(
	annotation: TSESTree.TSTypeAnnotation | undefined,
	sourceCode: TSESLint.SourceCode,
) {
	return (
		!!annotation && !isWideRegexType(annotation.typeAnnotation, sourceCode)
	);
}
