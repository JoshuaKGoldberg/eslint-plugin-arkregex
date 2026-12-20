import type { TSESTree } from "@typescript-eslint/utils";
import type { Rule } from "eslint";

import { dereferenceOwnedVariable } from "../analysis/nodes.ts";
import { getRegexCall } from "../arkregex/calls.ts";
import { getBackspaceEscapes } from "../patterns/strings.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "escapeBoundary" | "unescaped">({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const pattern = node.arguments.at(0);

				const call = getRegexCall(node, sourceCode);

				if (!pattern || !call) {
					return;
				}

				// as in const source = "\\ba"; regex(source)
				const { fixable, ranges } = getBackspaceEscapes(
					pattern,
					sourceCode,
					(identifier) =>
						dereferenceOwnedVariable(
							context as unknown as Rule.RuleContext,
							identifier,
						) as unknown as TSESTree.Node,
				);

				if (ranges.length) {
					context.report({
						messageId: "unescaped",
						node: pattern,
						// Type arguments, as in regex<"\\ba">("\\ba"), would need the same change
						suggest:
							fixable && (call.as || !node.typeArguments)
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
