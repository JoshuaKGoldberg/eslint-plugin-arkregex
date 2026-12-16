import type { Character, CharacterClassRange } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { PatternReplaceRange } from "../../analysis/patternSource.ts";

import {
	getAllowedCharRanges,
	getAllowedCharValueSchema,
	inRange,
} from "../../analysis/charRanges.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		const allowedRanges = getAllowedCharRanges(getOptions(context).target);
		const sourceCode = context.sourceCode;

		interface CharacterGroup {
			max: Character;
			min: Character;
			nodes: (Character | CharacterClassRange)[];
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { node, patternSource } = patternContext;

			/** Get report location ranges */
			function getReportRanges(
				nodes: (Character | CharacterClassRange)[],
			): null | PatternReplaceRange[] {
				const ranges: PatternReplaceRange[] = [];
				for (const reportNode of nodes) {
					const reportRange = patternSource.getReplaceRange(reportNode);
					if (!reportRange) {
						return null;
					}

					const index = ranges.findIndex((range) => range.union(reportRange));
					if (index === -1) {
						ranges.push(reportRange);
					} else {
						ranges[index] = ranges[index].union(reportRange) ?? reportRange;
					}
				}

				return ranges;
			}

			return {
				onCharacterClassEnter(ccNode) {
					const groups: CharacterGroup[] = [];
					for (const element of ccNode.elements) {
						let data: { max: Character; min: Character };
						if (element.type === "Character") {
							if (inRange(allowedRanges, element.value)) {
								data = { max: element, min: element };
							} else {
								continue;
							}
						} else if (element.type === "CharacterClassRange") {
							if (
								inRange(allowedRanges, element.min.value, element.max.value)
							) {
								data = { max: element.max, min: element.min };
							} else {
								continue;
							}
						} else {
							continue;
						}

						const group = groups.find((gp) => {
							const adjacent =
								gp.min.value - 1 <= data.max.value &&
								data.min.value <= gp.max.value + 1;

							if (!adjacent) {
								// the ranges have to be adjacent
								return false;
							}

							// the bounds of the union of the two ranges
							const min = Math.min(gp.min.value, data.min.value);
							const max = Math.max(gp.max.value, data.max.value);

							// the union has to be an allowed range as well
							return inRange(allowedRanges, min, max);
						});

						if (group) {
							if (data.min.value < group.min.value) {
								group.min = data.min;
							}

							if (group.max.value < data.max.value) {
								group.max = data.max;
							}

							group.nodes.push(element);
						} else {
							groups.push({
								...data,
								nodes: [element],
							});
						}
					}

					for (const group of groups) {
						const charCount = group.max.value - group.min.value + 1;
						if (charCount >= 4 && group.nodes.length > 1) {
							const newText = `${group.min.raw}-${group.max.raw}`;
							const ranges = getReportRanges(group.nodes);
							if (!ranges) {
								context.report({
									data: { range: mention(newText) },
									loc: node.loc!,
									messageId: "unexpected",
									node,
								});
								continue;
							}

							for (const range of ranges) {
								context.report({
									data: { range: mention(newText) },
									fix: (fixer) => {
										return patternSource.replaceAll(
											fixer,
											ranges.map((range, index) => ({
												range,
												text: index === 0 ? newText : "",
											})),
										);
									},
									loc: range.getAstLocation(sourceCode),
									messageId: "unexpected",
									node,
								});
							}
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
		defaultOptions: [{ target: "alphanumeric" }],
		docs: {
			description: "Prefer character ranges over listing their characters.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected:
				"Unexpected multiple adjacent characters. Use {{range}} instead.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					target: getAllowedCharValueSchema(),
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "prefer-range",
});
