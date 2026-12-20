import { ASTUtils, TSESTree } from "@typescript-eslint/utils";

import { isRegexFunction } from "../arkregex/calls.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "as">({
	create(context) {
		const { sourceCode } = context;

		function isAs(
			node: TSESTree.MemberExpression | TSESTree.Property,
			object: TSESTree.Node,
		) {
			return (
				ASTUtils.getPropertyName(node, sourceCode.getScope(node)) === "as" &&
				isRegexFunction(object, sourceCode)
			);
		}

		return {
			// Any use of regex.as, such as regex.as("a"), regex["as"] or f = regex.as
			MemberExpression(node) {
				if (isAs(node, node.object)) {
					context.report({ messageId: "as", node });
				}
			},
			// const { as } = regex
			"VariableDeclarator > ObjectPattern > Property"(
				node: TSESTree.Property & {
					parent: TSESTree.ObjectPattern & {
						parent: TSESTree.VariableDeclarator;
					};
				},
			) {
				const { init } = node.parent.parent;

				if (init && isAs(node, init)) {
					context.report({ messageId: "as", node: node.key });
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow `regex.as()`, whose types aren't inferred from its pattern.",
			strict: true,
		},
		messages: {
			as: "regex.as() doesn't check its pattern or infer types from it. Use regex() unless the pattern is too complex for TypeScript.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-as",
});
