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
					if (qNode.min === qNode.max) {
						const [startOffset, endOffset] = getQuantifierOffsets(qNode);
						const text = qNode.raw.slice(startOffset, endOffset);
						if (!/^\{\d+,\d+\}$/u.test(text)) {
							return;
						}

						context.report({
							data: {
								expr: text,
							},
							fix: fixReplaceQuant(qNode, `{${String(qNode.min)}}`),
							loc: getPatternLocation(qNode, [startOffset, endOffset]),
							messageId: "unexpected",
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
			description: "Prefer `{n}` over `{n,n}`.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected quantifier '{{expr}}'.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-two-nums-quantifier",
});
