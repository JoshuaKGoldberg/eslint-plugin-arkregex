import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { getSurroundingFunction } from "../nodes.ts";
import { convertPattern, toStringLiteral } from "../patterns/convert.ts";
import { parsePattern } from "../patterns/parse.ts";
import {
	getBackspaceEscapes,
	getStaticString,
	getWrittenString,
} from "../patterns/strings.ts";
import { getUnsupportedSyntax } from "../patterns/unsupported.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "untyped" | "useRegex">({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const call = getRegexCall(node, sourceCode);

				if (!call?.as || node.typeArguments || isTypedByContext(node)) {
					return;
				}

				const patternNode = node.arguments.at(0);
				const flags = getStaticFlags(call, sourceCode);

				if (!patternNode || flags === undefined) {
					return;
				}

				const pattern = getStaticString(patternNode, sourceCode);
				const ast =
					pattern === undefined ? undefined : parsePattern(pattern, flags);

				if (pattern === undefined || !ast || getUnsupportedSyntax(ast, flags)) {
					return;
				}

				const converted =
					getWrittenString(patternNode, sourceCode) !== undefined &&
					!getBackspaceEscapes(patternNode, sourceCode).length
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
										messageId: "useRegex",
									},
								],
				});

				function* getFix(
					fixer: TSESLint.RuleFixer,
					patternNode: TSESTree.Node,
					converted: string,
				) {
					yield fixer.replaceText(
						node.callee,
						// eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- Checked above
						sourceCode.getText(call!.regex),
					);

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
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-untyped-as",
});

/** Whether an annotation gives `regex.as()` its types, as in `const a: Regex&lt;"a"> = ...`. */
function isNativeType(node: TSESTree.TypeNode) {
	return (
		node.type === AST_NODE_TYPES.TSTypeReference &&
		node.typeName.type === AST_NODE_TYPES.Identifier &&
		node.typeName.name === "RegExp"
	);
}

function isTypedByContext(node: TSESTree.CallExpression) {
	const { parent } = node;

	switch (parent.type) {
		case AST_NODE_TYPES.ArrowFunctionExpression:
			return parent.body === node && isUseful(parent.returnType);

		case AST_NODE_TYPES.PropertyDefinition:
			return isUseful(parent.typeAnnotation);

		case AST_NODE_TYPES.ReturnStatement:
			return isUseful(getSurroundingFunction(parent)?.returnType);

		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
		case AST_NODE_TYPES.TSTypeAssertion:
			return !isNativeType(parent.typeAnnotation);

		case AST_NODE_TYPES.VariableDeclarator:
			return isUseful(parent.id.typeAnnotation);

		default:
			return false;
	}
}

function isUseful(annotation: TSESTree.TSTypeAnnotation | undefined) {
	return !!annotation && !isNativeType(annotation.typeAnnotation);
}
