import type { Character, PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			node,
			patternSource,
		}: PatternContext): PatternVisitor {
			return {
				onAlternativeEnter({ elements }) {
					for (let start = 0; start < elements.length; start++) {
						let end = start;

						while (end < elements.length && elements[end].raw === " ") {
							end++;
						}

						const count = end - start;

						if (count < 2) {
							continue;
						}

						const spaces = elements.slice(start, end) as Character[];
						const last = spaces[count - 1];
						const range = { ...last, end: last.end, start: spaces[0].start };

						// Escapes such as \x20 are easy to count
						if (patternSource.getSourceText(range) !== " ".repeat(count)) {
							start = end;
							continue;
						}

						context.report({
							data: { count: String(count) },
							// The spaces before a quantifier aren't part of it
							fix: fixReplaceNode(range, ` {${String(count)}}`),
							loc: getPatternLocation(range),
							messageId: "spaces",
							node,
						});

						start = end;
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
			description: "Disallow multiple spaces next to each other.",
		},
		fixable: "code",
		messages: {
			spaces:
				"It's hard to see that these are {{count}} spaces. Use ' {{{count}}}' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-regex-spaces",
});
