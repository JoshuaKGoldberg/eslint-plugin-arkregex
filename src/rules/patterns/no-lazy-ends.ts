import type { Rule } from "eslint";

import type { Alternative, Quantifier } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { hasCapturingGroup } from "../../analysis/common.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

function* extractLazyEndQuantifiers(
	alternatives: Alternative[],
): IterableIterator<Quantifier> {
	for (const { elements } of alternatives) {
		if (elements.length > 0) {
			const last = elements[elements.length - 1];
			switch (last.type) {
				case "CapturingGroup":
				case "Group":
					yield* extractLazyEndQuantifiers(last.alternatives);
					break;
				case "Quantifier":
					if (!last.greedy && last.min !== last.max) {
						yield last;
					} else if (last.max === 1) {
						const element = last.element;
						if (element.type === "Group" || element.type === "CapturingGroup") {
							yield* extractLazyEndQuantifiers(element.alternatives);
						}
					}

					break;

				default:
					break;
			}
		}
	}
}

export const rule = createPatternRule({
	create(context) {
		const ignorePartial = getOptions(context).ignorePartial ?? true;

		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			getUsageOfPattern,
			node,
		}: PatternContext): PatternVisitor {
			if (ignorePartial) {
				const usageOfPattern = getUsageOfPattern();
				if (usageOfPattern !== UsageOfPattern.whole) {
					// ignore
					return {};
				}
			}

			return {
				onPatternEnter(pNode) {
					for (const lazy of extractLazyEndQuantifiers(pNode.alternatives)) {
						const makeGreedy: Rule.SuggestionReportDescriptor = {
							fix: fixReplaceNode(lazy, lazy.raw.slice(0, -1)),
							messageId: "suggestMakeGreedy",
						};

						if (lazy.min === 0) {
							// we have to replace the quantifier with (?:) to
							// avoid creating invalid patterns. E.g. /a??/ -> /(?:)/
							const replacement =
								pNode.alternatives.length === 1 &&
								pNode.alternatives[0].elements.length === 1 &&
								pNode.alternatives[0].elements[0] === lazy
									? "(?:)"
									: "";

							context.report({
								loc: getPatternLocation(lazy),
								messageId: "uselessElement",
								node,
								// Removing groups would change the captures exec() returns
								suggest: hasCapturingGroup(lazy.element)
									? [makeGreedy]
									: [
											{
												fix: fixReplaceNode(lazy, replacement),
												messageId: "suggestRemoveElement",
											},
											makeGreedy,
										],
							});
						} else if (lazy.min === 1) {
							context.report({
								loc: getPatternLocation(lazy),
								messageId: "uselessQuantifier",
								node,
								suggest: [
									{
										fix: fixReplaceNode(lazy, lazy.element.raw),
										messageId: "suggestRemoveQuantifier",
									},
									makeGreedy,
								],
							});
						} else {
							context.report({
								data: {
									min: String(lazy.min),
								},
								loc: getPatternLocation(lazy),
								messageId: "uselessRange",
								node,
								suggest: [
									{
										data: {
											min: String(lazy.min),
										},
										fix: fixReplaceNode(
											lazy,
											`${lazy.element.raw}{${String(lazy.min)}}`,
										),
										messageId: "suggestRange",
									},
									makeGreedy,
								],
							});
						}
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ ignorePartial: true }],
		docs: {
			description: "Disallow lazy quantifiers at the end of a pattern.",
		},
		hasSuggestions: true,
		messages: {
			suggestMakeGreedy:
				"Make the quantifier greedy. (This changes the behavior of the regex.)",
			suggestRange:
				"Replace the quantifier with '{{{min}}}'. (This doesn't change the behavior of the regex.)",
			suggestRemoveElement:
				"Remove the quantified element. (This doesn't change the behavior of the regex.)",

			suggestRemoveQuantifier:
				"Remove the quantifier. (This doesn't change the behavior of the regex.)",
			uselessElement:
				"The quantifier and the quantified element can be removed because the quantifier is lazy and has a minimum of 0.",
			uselessQuantifier:
				"The quantifier can be removed because the quantifier is lazy and has a minimum of 1.",
			uselessRange:
				"The quantifier can be replaced with '{{{min}}}' because the quantifier is lazy and has a minimum of {{min}}.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					ignorePartial: {
						description:
							"Whether to ignore patterns that may only be used as part of another.",
						type: "boolean",
					},
				},
				type: "object",
			},
		],
		type: "problem",
	},
	name: "no-lazy-ends",
});
