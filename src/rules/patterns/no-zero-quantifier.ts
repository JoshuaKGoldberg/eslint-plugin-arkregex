import type { Rule } from "eslint";

import { hasSomeDescendant } from "regexp-ast-analysis";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, getPatternLocation, node, patternAst } =
				patternContext;

			return {
				onQuantifierEnter(qNode) {
					if (qNode.max === 0) {
						const containCapturingGroup = hasSomeDescendant(
							qNode,
							(n) => n.type === "CapturingGroup",
						);

						if (containCapturingGroup) {
							context.report({
								loc: getPatternLocation(qNode),
								messageId: "withCapturingGroup",
								node,
							});
						} else {
							const suggest: Rule.SuggestionReportDescriptor[] = [];
							if (patternAst.raw === qNode.raw) {
								suggest.push({
									fix: fixReplaceNode(qNode, "(?:)"),
									messageId: "remove",
								});
							} else if (canUnwrapped(qNode, "")) {
								suggest.push({
									fix: fixReplaceNode(qNode, ""),
									messageId: "remove",
								});
							}

							context.report({
								loc: getPatternLocation(qNode),
								messageId: "unexpected",
								node,
								suggest,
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
		docs: {
			description: "Disallow quantifiers with a maximum of zero.",
		},
		hasSuggestions: true,
		messages: {
			unexpected:
				"Unexpected zero quantifier. The quantifier and its quantified element can be removed without affecting the pattern.",
			withCapturingGroup:
				"Unexpected zero quantifier. The quantifier and its quantified element do not affecting the pattern. Try to remove the elements but be careful because it contains at least one capturing group.",

			// suggestions
			remove: "Remove this zero quantifier.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-zero-quantifier",
});
