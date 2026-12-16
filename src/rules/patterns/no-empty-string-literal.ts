import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { getPatternLocation, node } = patternContext;

			return {
				onClassStringDisjunctionEnter(csdNode) {
					if (csdNode.alternatives.every((alt) => alt.elements.length === 0)) {
						context.report({
							loc: getPatternLocation(csdNode),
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
			description: "Disallow empty string literals in character classes.",
		},
		messages: {
			unexpected: "Unexpected empty string literal.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-empty-string-literal",
});
