import type { AST } from "@eslint-community/regexpp";
import type { TSESTree } from "@typescript-eslint/utils";
import type { Rule } from "eslint";

import { visitRegExpAST } from "@eslint-community/regexpp";

import { dereferenceOwnedVariable } from "../analysis/nodes.ts";
import {
	countSequenceSteps,
	maximumSequenceSteps,
} from "../analysis/sequenceSteps.ts";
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
 * Whether escaping each backspace outside a class adds as many word boundaries.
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

	const before = parsePattern(pattern, flags ?? "");
	if (!before) {
		return false;
	}

	// The fix escapes \b string escapes outside classes, which must be all of these,
	// as others, such as \x08, would be written another way
	const starts: number[] = [];
	visitRegExpAST(before, {
		onCharacterEnter(node) {
			if (node.value === 8 && node.raw === "\x08" && !isInClass(node)) {
				starts.push(node.start);
			}
		},
	});

	if (starts.length !== backspaces) {
		return false;
	}

	const escaped = starts.reduceRight(
		(text, start) => `${text.slice(0, start)}\\b${text.slice(start + 1)}`,
		pattern,
	);
	const after = parsePattern(escaped, flags ?? "");

	// Assertions take arkregex's types more steps than text does
	return (
		!!after &&
		countBoundaries(after) === countBoundaries(before) + backspaces &&
		countSequenceSteps(after, flags ?? "") <= maximumSequenceSteps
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

function isInClass(node: AST.Node) {
	for (let current = node.parent; current; current = current.parent) {
		if (current.type === "CharacterClass") {
			return true;
		}
	}

	return false;
}
