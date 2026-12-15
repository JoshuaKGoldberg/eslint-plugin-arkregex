import {
	getStaticFlags,
	isMemberNamed,
	resolveRegexCall,
} from "../arkregex/calls.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "missing">({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				if (!isMemberNamed(node.callee, "matchAll", "replaceAll")) {
					return;
				}

				const pattern = node.arguments.at(0);
				const call = pattern && resolveRegexCall(pattern, sourceCode);

				if (call && getStaticFlags(call, sourceCode)?.includes("g") === false) {
					context.report({
						data: { method: node.callee.property.name },
						messageId: "missing",
						node: pattern,
					});
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow passing patterns without the `g` flag to `matchAll()` and `replaceAll()`.",
		},
		messages: {
			missing:
				"{{ method }}() throws an error when its pattern doesn't have the g flag.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-missing-g-flag",
});
