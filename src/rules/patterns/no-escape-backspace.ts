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
									// arkregex's types reject \\x08 as a pattern escape outside classes,
									// and widen classes with it, but take the character written as a
									// string escape
									fix: fixReplaceNode(
										cNode,
										String.fromCodePoint(CP_BACKSPACE),
									),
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
			suggest: "Use a '\\x08' string escape.",
			unexpected: "Unexpected '[\\b]'. Use a '\\x08' string escape instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-escape-backspace",
});
