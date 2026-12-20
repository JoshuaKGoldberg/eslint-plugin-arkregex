import type { Character, Element, PatternVisitor } from "../../analysis/ast.ts";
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
			/** Whether an element is a space, written as one rather than an escape such as \x20. */
			function isWrittenSpace(element: Element) {
				return (
					element.raw === " " && patternSource.getSourceText(element) === " "
				);
			}

			/** Whether spaces are written next to each other, as opposed to in "a " + " b". */
			function isWrittenTogether(start: Element, end: Element) {
				return (
					patternSource.getSourceText({ end: end.end, start: start.start }) ===
					" ".repeat(end.end - start.start)
				);
			}

			return {
				onAlternativeEnter({ elements }) {
					for (let start = 0; start < elements.length; start++) {
						let end = start;

						while (
							end < elements.length &&
							isWrittenSpace(elements[end]) &&
							isWrittenTogether(elements[start], elements[end])
						) {
							end++;
						}

						const count = end - start;

						if (count < 2) {
							continue;
						}

						const spaces = elements.slice(start, end) as Character[];
						const last = spaces[count - 1];
						const range = { ...last, end: last.end, start: spaces[0].start };

						context.report({
							data: { count: String(count) },
							// The spaces before a quantifier aren't part of it
							fix: fixReplaceNode(range, ` {${String(count)}}`),
							loc: getPatternLocation(range),
							messageId: "spaces",
							node,
						});

						// The next run can start right after this one, in another string
						start = end - 1;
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
