import type { Rule } from "eslint";
import type { SourceLocation } from "estree";

import {
	getFirstCharAfter,
	getFirstConsumedChar,
	getMatchingDirection,
} from "regexp-ast-analysis";

import type { Quantifier } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * Returns a fix that makes the given quantifier greedy.
 */
function makeGreedy({ patternSource }: PatternContext, qNode: Quantifier) {
	return (fixer: Rule.RuleFixer): null | Rule.Fix[] => {
		if (qNode.greedy) {
			return null;
		}

		const range = patternSource.getReplaceRange({
			end: qNode.end,
			start: qNode.end - 1,
		});
		if (!range) {
			return null;
		}

		return range.remove(fixer);
	};
}

/**
 * Returns the source location of the lazy modifier of the given quantifier.
 */
function getLazyLoc(
	{ getPatternLocation }: PatternContext,
	qNode: Quantifier,
): SourceLocation {
	const offset = qNode.raw.length - 1;
	return getPatternLocation(qNode, [offset, offset + 1]);
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, node } = patternContext;
			return {
				onQuantifierEnter(qNode) {
					if (qNode.greedy) {
						return;
					}

					if (qNode.min === qNode.max) {
						// a constant lazy quantifier (e.g. /a{2}?/)

						context.report({
							fix: makeGreedy(patternContext, qNode),
							loc: getLazyLoc(patternContext, qNode),
							messageId: "constant",
							node,
						});
						return;
					}

					// This is more tricky.
					// The basic idea here is that if the first character of the
					// quantified element and the first character of whatever
					// comes after the quantifier are always different, then the
					// lazy modifier doesn't matter.
					// E.g. /a+?b+/ == /a+b+/

					const matchingDir = getMatchingDirection(qNode);
					const firstChar = getFirstConsumedChar(
						qNode.element,
						matchingDir,
						flags,
					);
					if (!firstChar.empty) {
						const after = getFirstCharAfter(qNode, matchingDir, flags);
						if (firstChar.char.isDisjointWith(after.char)) {
							context.report({
								fix: makeGreedy(patternContext, qNode),
								loc: getLazyLoc(patternContext, qNode),
								messageId: "possessive",
								node,
							});
						}
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description: "Disallow lazy quantifiers where being lazy has no effect.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			constant: "Unexpected non-greedy constant quantifier.",
			possessive:
				"Unexpected non-greedy constant quantifier. The quantifier is effectively possessive, so it doesn't matter whether it is greedy or not.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-lazy",
});
