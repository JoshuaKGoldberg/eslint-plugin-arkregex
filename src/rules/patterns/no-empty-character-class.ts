import { matchesNoCharacters } from "regexp-ast-analysis";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, getPatternLocation, node } = patternContext;

			return {
				onCharacterClassEnter(ccNode) {
					if (matchesNoCharacters(ccNode, flags)) {
						context.report({
							loc: getPatternLocation(ccNode),
							messageId: ccNode.elements.length ? "cannotMatchAny" : "empty",
							node,
						});
					}
				},
				onExpressionCharacterClassEnter(ccNode) {
					if (matchesNoCharacters(ccNode, flags)) {
						context.report({
							loc: getPatternLocation(ccNode),
							messageId: "cannotMatchAny",
							node,
						});
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description: "Disallow character classes that can't match anything.",
		},
		messages: {
			cannotMatchAny: "This character class cannot match any characters.",
			empty: "This character class matches no characters because it is empty.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-empty-character-class",
});
