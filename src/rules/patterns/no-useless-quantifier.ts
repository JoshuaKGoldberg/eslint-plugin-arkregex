import type { Rule } from "eslint";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import {
	hasSomeDescendant,
	isEmpty,
	isPotentiallyEmpty,
	isZeroLength,
} from "regexp-ast-analysis";

import type { QuantifiableElement, Quantifier } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canConsumeNothing, hasCapturingGroup } from "../../analysis/common.ts";
import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node } =
				patternContext;

			/**
			 * Returns a fix that replaces the given quantifier with its
			 * quantified element
			 */
			function fixRemoveQuant(qNode: Quantifier) {
				return fixReplaceNode(qNode, () => {
					const text = qNode.element.raw;
					return canUnwrapped(qNode, text) ? text : null;
				});
			}

			/**
			 * Returns a suggestion that replaces the given quantifier with its
			 * quantified element
			 */
			function suggestRemoveQuant(
				qNode: Quantifier,
			): Rule.SuggestionReportDescriptor {
				const quant = qNode.raw.slice(qNode.element.end - qNode.start);

				return {
					data: { quant },
					fix: fixReplaceNode(qNode, () => {
						const text = qNode.element.raw;
						return canUnwrapped(qNode, text) ? text : null;
					}),
					messageId: "remove",
				};
			}

			return {
				onQuantifierEnter(qNode) {
					// trivial case
					// e.g. a{1}
					if (qNode.min === 1 && qNode.max === 1) {
						context.report({
							fix: fixRemoveQuant(qNode),
							loc: getPatternLocation(qNode),
							messageId: "constOne",
							node,
						});
						return;
					}

					// the quantified element already accepts the empty string
					// e.g. (||)*
					if (isEmpty(qNode.element, flags)) {
						context.report({
							loc: getPatternLocation(qNode),
							messageId: "empty",
							node,
							// (){0} and () differ in whether the group is undefined, and in its type
							suggest:
								qNode.min === 0 && hasCapturingGroup(qNode.element)
									? []
									: [suggestRemoveQuant(qNode)],
						});
						return;
					}

					// the quantified element already accepts the empty string
					// e.g. (a?)?
					if (
						qNode.min === 0 &&
						qNode.max === 1 &&
						qNode.greedy &&
						isPotentiallyEmpty(qNode.element, flags) &&
						!prefersEmpty(qNode.element, flags)
					) {
						// (\d*)? and (\d*) differ in whether the group is undefined, and in
						// arkregex's types for it, so the quantifier isn't useless
						if (!hasCapturingGroup(qNode.element)) {
							context.report({
								loc: getPatternLocation(qNode),
								messageId: "emptyQuestionMark",
								node,
								suggest: [suggestRemoveQuant(qNode)],
							});
						}

						return;
					}

					// the quantified is zero length
					// e.g. (\b){5}
					if (qNode.min >= 1 && isZeroLength(qNode.element, flags)) {
						context.report({
							loc: getPatternLocation(qNode),
							messageId: "zeroLength",
							node,
							suggest: [suggestRemoveQuant(qNode)],
						});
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
			description: "Disallow quantifiers that can be removed.",
			stylistic: true,
		},
		fixable: "code",
		hasSuggestions: true,
		messages: {
			constOne: "Unexpected useless quantifier.",
			empty:
				"Unexpected useless quantifier. The quantified element doesn't consume or assert characters.",
			emptyQuestionMark:
				"Unexpected useless quantifier. The quantified element can already accept the empty string, so this quantifier is redundant.",
			zeroLength:
				"Unexpected useless quantifier. The quantified element doesn't consume characters.",

			// suggestions
			remove: "Remove the '{{quant}}' quantifier.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-quantifier",
});

/**
 * Whether an element may match an empty string before trying to match more, as in (?:a??) or (?:|a).
 * Quantifiers skip those empty matches, so they do have an effect.
 */
function prefersEmpty(element: QuantifiableElement, flags: ReadonlyFlags) {
	return hasSomeDescendant(
		element,
		(node) =>
			(node.type === "Quantifier" && !node.greedy) ||
			((node.type === "Group" || node.type === "CapturingGroup") &&
				node.alternatives
					.slice(0, -1)
					.some((alternative) => canConsumeNothing(alternative, flags))),
	);
}
