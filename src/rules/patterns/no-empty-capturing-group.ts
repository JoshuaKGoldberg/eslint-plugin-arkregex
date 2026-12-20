import { isZeroLength } from "regexp-ast-analysis";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onCapturingGroupEnter(cgNode) {
					if (isZeroLength(cgNode, flags)) {
						context.report({
							loc: getPatternLocation(cgNode),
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
			description: "Disallow capturing groups that only capture empty strings.",
		},
		messages: {
			unexpected: "Unexpected capture empty.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-empty-capturing-group",
});
