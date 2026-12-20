import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { CP_BACKSPACE } from "../../analysis/unicode.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onCharacterEnter(cNode) {
					if (cNode.value === CP_BACKSPACE && cNode.raw === "\\b") {
						context.report({
							loc: getPatternLocation(cNode),
							messageId: "unexpected",
							node,
							suggest: [
								{
									fix: fixReplaceNode(cNode, "\\x08"),
									messageId: "suggest",
								},
							],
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
			description: "Disallow `[\\b]`, which matches backspaces.",
		},
		hasSuggestions: true,
		messages: {
			suggest: "Use '\\x08'.",
			unexpected: "Unexpected '[\\b]'. Use '\\x08' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-escape-backspace",
});
