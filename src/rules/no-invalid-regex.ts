import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { getFlagsError, getPatternError } from "../patterns/parse.ts";
import { getStaticString } from "../patterns/strings.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "invalid">({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const call = getRegexCall(node, sourceCode);
				const patternNode = node.arguments.at(0);

				if (!call || !patternNode) {
					return;
				}

				const flags = getStaticFlags(call, sourceCode);
				const flagsError = flags && getFlagsError(flags);

				if (flagsError) {
					context.report({
						data: { error: flagsError },
						messageId: "invalid",
						node: node.arguments[1],
					});
					return;
				}

				const pattern = getStaticString(patternNode, sourceCode);

				if (pattern === undefined) {
					return;
				}

				const error =
					flags === undefined
						? // A pattern could be valid with only some flags, and the error
							// without any doesn't mention flags that aren't in the code
							getPatternError(pattern, "u") &&
							getPatternError(pattern, "v") &&
							getPatternError(pattern, "")
						: getPatternError(pattern, flags);

				if (error) {
					context.report({
						data: { error },
						messageId: "invalid",
						node: patternNode,
					});
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow invalid patterns and flags in `regex()` and `regex.as()`.",
		},
		messages: {
			invalid: "This will throw an error: {{ error }}.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-invalid-regex",
});
