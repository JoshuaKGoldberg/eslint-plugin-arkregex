import type { CapturingGroup, Group } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function verifyGroup(
			{ getPatternLocation, node }: PatternContext,
			gNode: CapturingGroup | Group,
		) {
			if (gNode.alternatives.every((alt) => alt.elements.length === 0)) {
				context.report({
					loc: getPatternLocation(gNode),
					messageId: "unexpected",
					node,
				});
			}
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			return {
				onCapturingGroupEnter(cgNode) {
					verifyGroup(patternContext, cgNode);
				},
				onGroupEnter(gNode) {
					verifyGroup(patternContext, gNode);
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
			description: "Disallow empty groups.",
		},
		messages: {
			unexpected: "Unexpected empty group.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-empty-group",
});
