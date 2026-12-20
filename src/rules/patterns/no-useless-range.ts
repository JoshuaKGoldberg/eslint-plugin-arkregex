import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { isCased } from "../../analysis/caseVariation.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { getLocalFlags } from "../../analysis/modifiers.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onCharacterClassRangeEnter(ccrNode) {
					if (
						ccrNode.min.value !== ccrNode.max.value &&
						ccrNode.min.value + 1 !== ccrNode.max.value
					) {
						return;
					}

					// arkregex's types count the characters toward the case variants they
					// list for i, but not ranges, so the change would make them less precise
					if (
						getLocalFlags(ccrNode, flags).ignoreCase &&
						(isCased(ccrNode.min.value) || isCased(ccrNode.max.value))
					) {
						return;
					}

					context.report({
						fix: fixReplaceNode(ccrNode, () => {
							const parent = ccrNode.parent;
							const rawBefore = parent.raw.slice(
								0,
								ccrNode.start - parent.start,
							);
							const rawAfter = parent.raw.slice(ccrNode.end - parent.start);

							if (/\\(?:x[\dA-Fa-f]?|u[\dA-Fa-f]{0,3})?$/u.test(rawBefore)) {
								// It will not autofix because it is preceded
								// by an incomplete escape sequence
								return null;
							}

							let text = ccrNode.min.raw;
							if (ccrNode.min.value < ccrNode.max.value) {
								if (ccrNode.max.raw === "-") {
									// This "-" might be interpreted as a range
									// operator now, so we have to escape it
									// e.g. /[,--b]/ -> /[,\-b]/
									text += `\\-`;
								} else {
									text += ccrNode.max.raw;
								}
							}

							if (rawAfter.startsWith("-")) {
								// the next "-" might be interpreted as a range
								// operator now, so we have to escape it
								// e.g. /[a-a-z]/ -> /[a\-z]/
								text += "\\";
							}

							return text;
						}),
						loc: getPatternLocation(ccrNode),
						messageId: "unexpected",
						node,
					});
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
				"Disallow character ranges that match one or two characters.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected:
				"Unexpected unnecessary character ranges. The hyphen is unnecessary.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-range",
});
