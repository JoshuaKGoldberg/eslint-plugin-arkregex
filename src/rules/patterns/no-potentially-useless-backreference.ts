import {
	isEmptyBackreference,
	isStrictBackreference,
} from "regexp-ast-analysis";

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
				onBackreferenceEnter(backreference) {
					if (isEmptyBackreference(backreference, flags)) {
						// handled by regexp/no-useless-backreference
						return;
					}

					if (!isStrictBackreference(backreference)) {
						context.report({
							loc: getPatternLocation(backreference),
							messageId: "potentiallyUselessBackreference",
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
				"Disallow backreferences to groups that might not have matched.",
		},
		messages: {
			potentiallyUselessBackreference:
				"Some paths leading to the backreference do not go through the referenced capturing group or the captured text might be reset before reaching the backreference.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-potentially-useless-backreference",
});
