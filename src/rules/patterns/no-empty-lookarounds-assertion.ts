import { isPotentiallyEmpty } from "regexp-ast-analysis";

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
				onAssertionEnter(aNode) {
					if (aNode.kind !== "lookahead" && aNode.kind !== "lookbehind") {
						return;
					}

					if (isPotentiallyEmpty(aNode.alternatives, flags)) {
						context.report({
							data: {
								kind: aNode.kind,
								result: aNode.negate ? "reject" : "accept",
							},
							loc: getPatternLocation(aNode),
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
			description: "Disallow empty lookaheads and lookbehinds.",
		},
		messages: {
			unexpected:
				"Unexpected empty {{kind}}. It will trivially {{result}} all inputs.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-empty-lookarounds-assertion",
});
