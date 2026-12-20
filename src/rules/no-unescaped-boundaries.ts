import { getRegexCall } from "../arkregex/calls.ts";
import { getBackspaceEscapes } from "../patterns/strings.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "escapeBoundary" | "unescaped">({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const pattern = node.arguments.at(0);

				if (!pattern || !getRegexCall(node, sourceCode)) {
					return;
				}

				const { fixable, ranges } = getBackspaceEscapes(pattern, sourceCode);

				if (ranges.length) {
					context.report({
						messageId: "unescaped",
						node: pattern,
						suggest: fixable
							? [
									{
										fix: (fixer) =>
											ranges.map((range) =>
												fixer.insertTextBeforeRange(range, "\\"),
											),
										messageId: "escapeBoundary",
									},
								]
							: [],
					});
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow `\\b` string escapes, which are backspaces, where `\\\\b` word boundaries were likely intended.",
		},
		hasSuggestions: true,
		messages: {
			escapeBoundary: "Use \\\\b, to match a word boundary.",
			unescaped:
				"\\b in a string is a backspace character, not a word boundary.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-unescaped-boundaries",
});
