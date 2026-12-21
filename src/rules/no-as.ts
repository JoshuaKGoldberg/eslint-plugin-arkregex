import { ASTUtils, TSESTree } from "@typescript-eslint/utils";

import { isRegexFunction } from "../arkregex/calls.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import { getDestructuredValue } from "../nodes.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "as">({
	create(context) {
		const { sourceCode } = context;

		// Without strictNullChecks, arkregex's types reject character classes
		if (lacksStrictNullChecksIn(sourceCode)) {
			return {};
		}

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
			// const { as } = regex, and other destructuring
			"ObjectPattern > Property"(node: TSESTree.Property) {
				const value = getDestructuredValue(node);

				if (value && isAs(node, value)) {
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
