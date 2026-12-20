import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { getSurroundingFunction } from "../nodes.ts";
import { convertPattern, toStringLiteral } from "../patterns/convert.ts";
import { parsePattern } from "../patterns/parse.ts";
import {
	getBackspaceEscapes,
	getStaticString,
	isWrittenString,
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
										messageId: "useRegex",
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
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-untyped-as",
});

function isNativeType(node: TSESTree.TypeNode) {
	return (
		node.type === AST_NODE_TYPES.TSTypeReference &&
		node.typeName.type === AST_NODE_TYPES.Identifier &&
		node.typeName.name === "RegExp"
	);
}

/** Whether the type that an expression is expected to be may give `regex.as()` its types. */
function isTypedByContext(node: TSESTree.Expression): boolean {
	const { parent } = node;

	switch (parent.type) {
		case AST_NODE_TYPES.AccessorProperty:
		case AST_NODE_TYPES.PropertyDefinition:
			return isUseful(parent.typeAnnotation);

		case AST_NODE_TYPES.ArrayExpression:
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.ConditionalExpression:
		case AST_NODE_TYPES.LogicalExpression:
		case AST_NODE_TYPES.ObjectExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
			return isTypedByContext(parent);

		case AST_NODE_TYPES.ArrowFunctionExpression:
			return parent.body === node && isUseful(parent.returnType);

		// The variable's type would be needed to know
		case AST_NODE_TYPES.AssignmentExpression:
			return true;

		case AST_NODE_TYPES.AssignmentPattern:
			return (
				// The destructured value's type would be needed to know
				parent.parent.type === AST_NODE_TYPES.Property ||
				parent.parent.type === AST_NODE_TYPES.ArrayPattern ||
				isUseful(parent.left.typeAnnotation)
			);

		case AST_NODE_TYPES.Property:
			return (
				parent.parent.type === AST_NODE_TYPES.ObjectExpression &&
				isTypedByContext(parent.parent)
			);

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
