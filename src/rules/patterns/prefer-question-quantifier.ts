import {
	hasSomeDescendant,
	isPotentiallyZeroLength,
} from "regexp-ast-analysis";

import type { Group, Quantifier } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { getQuantifierOffsets } from "../../analysis/quantifier.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			fixReplaceQuant,
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onGroupEnter(gNode) {
					const lastAlt = gNode.alternatives[gNode.alternatives.length - 1];
					if (!lastAlt.elements.length) {
						// last alternative is empty. e.g /(?:a|)/, /(?:a|b|)/
						const alternatives = gNode.alternatives.slice(0, -1);
						while (alternatives.length > 0) {
							if (!alternatives[alternatives.length - 1].elements.length) {
								// last alternative is empty.
								alternatives.pop();
								continue;
							}

							break;
						}

						if (!alternatives.length) {
							// all empty
							return;
						}

						// A quantifier tries the next alternative after one that matches an
						// empty string, so (?:a||b|) isn't the same as (?:a||b)?, and (?:a??|) isn't as (?:a??)?, or (?:(?=b)|b|) as (?:(?=b)|b)?
						if (
							alternatives.some(
								(alternative) =>
									isPotentiallyZeroLength(alternative, flags) ||
									hasSomeDescendant(
										alternative,
										(d) => d.type === "Backreference",
									),
							)
						) {
							return;
						}

						let reportNode: Group | Quantifier = gNode;
						const instead = `(?:${alternatives
							.map((ne) => ne.raw)
							.join("|")})?`;
						if (gNode.parent.type === "Quantifier") {
							if (
								gNode.parent.greedy &&
								gNode.parent.min === 0 &&
								gNode.parent.max === 1
							) {
								reportNode = gNode.parent;
							} else {
								// It is possible to use group `(?:)` and `?`,
								// but we will not report this as it makes the regex more complicated.
								return;
							}
						}

						context.report({
							data: {
								expr: mention(reportNode),
								instead,
							},
							fix: fixReplaceNode(reportNode, instead),
							loc: getPatternLocation(reportNode),
							messageId: "unexpectedGroup",
							node,
						});
					}
				},
				onQuantifierEnter(qNode) {
					if (qNode.min === 0 && qNode.max === 1) {
						const [startOffset, endOffset] = getQuantifierOffsets(qNode);
						const text = qNode.raw.slice(startOffset, endOffset);
						if (text !== "?") {
							context.report({
								data: {
									expr: text,
								},
								fix: fixReplaceQuant(qNode, "?"),
								loc: getPatternLocation(qNode, [startOffset, endOffset]),
								messageId: "unexpected",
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
			description: "Prefer `?` over `{0,1}` and empty alternatives.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected quantifier '{{expr}}'. Use '?' instead.",
			unexpectedGroup: "Unexpected group {{expr}}. Use '{{instead}}' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-question-quantifier",
});
