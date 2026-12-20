import { isPotentiallyEmpty } from "regexp-ast-analysis";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import {
	getQuantifierOffsets,
	quantToString,
} from "../../analysis/quantifier.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onQuantifierEnter(qNode) {
					if (qNode.min > 0 && isPotentiallyEmpty(qNode.element, flags)) {
						const proposal = quantToString({ ...qNode, min: 0 });
						context.report({
							data: {
								min: String(qNode.min),
								proposal,
							},
							loc: getPatternLocation(qNode, getQuantifierOffsets(qNode)),
							messageId: "confusing",
							node,
						});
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
			description:
				"Disallow quantifiers that need a match, but whose element can be empty.",
		},
		messages: {
			confusing:
				"This quantifier is confusing because its minimum is {{min}} but it can match the empty string. Maybe replace it with `{{proposal}}` to reflect that it can match the empty string?",
		},
		schema: [],
		type: "problem",
	},
	name: "confusing-quantifier",
});
