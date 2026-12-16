import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { getQuantifierOffsets } from "../../analysis/quantifier.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceQuant,
			getPatternLocation,

			node,
		}: PatternContext): PatternVisitor {
			return {
				onQuantifierEnter(qNode) {
					if (qNode.min === 1 && qNode.max === Infinity) {
						const [startOffset, endOffset] = getQuantifierOffsets(qNode);
						const text = qNode.raw.slice(startOffset, endOffset);
						if (text !== "+") {
							context.report({
								data: {
									expr: text,
								},
								fix: fixReplaceQuant(qNode, "+"),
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
			supportsModifiers: true,
		});
	},
	meta: {
		docs: { description: "Prefer `+` over `{1,}`.", stylistic: true },
		fixable: "code",
		messages: {
			unexpected: "Unexpected quantifier '{{expr}}'. Use '+' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-plus-quantifier",
});
