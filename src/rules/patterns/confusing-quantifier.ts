import { isPotentiallyEmpty } from "regexp-ast-analysis";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { hasCapturingGroup } from "../../analysis/common.ts";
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
							// With a minimum of 0, captures inside could be undefined, which
							// would change what exec() returns and arkregex's types for it
							messageId: hasCapturingGroup(qNode.element)
								? "confusingCapturing"
								: "confusing",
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
			confusingCapturing:
				"This quantifier is confusing because its minimum is {{min}} but it can match the empty string. Its captures would be undefined with a minimum of 0, so consider whether its element should be able to match the empty string.",
		},
		schema: [],
		type: "problem",
	},
	name: "confusing-quantifier",
});
