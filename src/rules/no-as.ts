import { getRegexCall } from "../arkregex/calls.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "as">({
	create(context) {
		return {
			CallExpression(node) {
				if (getRegexCall(node, context.sourceCode)?.as) {
					context.report({ messageId: "as", node: node.callee });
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
