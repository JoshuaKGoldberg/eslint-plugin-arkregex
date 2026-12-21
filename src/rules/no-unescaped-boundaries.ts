import type { AST } from "@eslint-community/regexpp";
import type { TSESTree } from "@typescript-eslint/utils";
import type { Rule } from "eslint";

import { visitRegExpAST } from "@eslint-community/regexpp";

import { dereferenceOwnedVariable } from "../analysis/nodes.ts";
import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { parsePattern } from "../patterns/parse.ts";
import { getBackspaceEscapes, getStaticString } from "../patterns/strings.ts";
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
							fixable &&
							(call.as || !node.typeArguments) &&
							addsBoundaries(
								getStaticString(pattern, sourceCode),
								getStaticFlags(call, sourceCode),
								ranges.length,
							)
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

/**
 * Whether escaping each backspace in a pattern adds as many word boundaries.
 * It doesn't when one is quantified, as in \b+, which is a syntax error, or comes
 * after an escaped backslash, as in \x5c\b becoming \\b.
 */
function addsBoundaries(
	pattern: string | undefined,
	flags: string | undefined,
	backspaces: number,
) {
	// Patterns that can't be read statically rely on getBackspaceEscapes' checks
	if (pattern === undefined) {
		return true;
	}

	if (pattern.split("\x08").length - 1 !== backspaces) {
		return false;
	}

	const before = parsePattern(pattern, flags ?? "");
	const after = parsePattern(pattern.replaceAll("\x08", "\\b"), flags ?? "");

	return (
		!!before &&
		!!after &&
		countBoundaries(after) === countBoundaries(before) + backspaces
	);
}

function countBoundaries(pattern: AST.Pattern) {
	let count = 0;

	visitRegExpAST(pattern, {
		onAssertionEnter(node) {
			if (node.kind === "word" && !node.negate) {
				count++;
			}
		},
	});

	return count;
}
