import type { Group } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Returns whether the given group is the top-level group of its pattern.
 *
 * A pattern with a top-level groups is of the form `/(?:...)/flags`.
 */
function isTopLevel(group: Group): boolean {
	const parent = group.parent;
	if (parent.type === "Alternative" && parent.elements.length === 1) {
		const parentParent = parent.parent;
		if (
			parentParent.type === "Pattern" &&
			parentParent.alternatives.length === 1
		) {
			return true;
		}
	}

	return false;
}

export const rule = createPatternRule({
	create(context) {
		const allowTop: "always" | "never" | "partial" =
			getOptions(context).allowTop ?? "partial";

		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			getUsageOfPattern,
			node,
		}: PatternContext): PatternVisitor {
			let isIgnored: (gNode: Group) => boolean;
			if (allowTop === "always") {
				isIgnored = isTopLevel;
			} else if (allowTop === "partial") {
				if (getUsageOfPattern() !== UsageOfPattern.whole) {
					isIgnored = isTopLevel;
				} else {
					isIgnored = () => false;
				}
			} else {
				// allowTop === "never"
				isIgnored = () => false;
			}

			return {
				onGroupEnter(gNode) {
					// Modifiers such as in /(?i:a)/ change what the group matches
					if (gNode.modifiers || isIgnored(gNode)) {
						return;
					}

					if (gNode.alternatives.length === 1) {
						const alt = gNode.alternatives[0];
						if (alt.elements.length === 0) {
							// Ignore empty groups. You can check with another rule.
							// e.g. /(?:)/
							return;
						}

						const parent = gNode.parent;
						if (
							parent.type === "Quantifier" &&
							(alt.elements.length > 1 ||
								alt.elements[0].type === "Quantifier" ||
								alt.elements[0].type === "Assertion")
						) {
							// e.g. /(?:ab)?/, or /(?:(?=a))?/ as assertions can't always be quantified
							return;
						}

						if (!canUnwrapped(gNode, alt.raw)) {
							return;
						}
					} else {
						// the group might still be useless
						// e.g. /a(?:b|(?:c|d)|e)/
						const parent = gNode.parent;
						if (parent.type !== "Alternative") {
							return;
						}

						if (parent.elements.length !== 1) {
							return;
						}
					}

					context.report({
						fix: fixReplaceNode(gNode, () => {
							if (
								allowTop === "never" &&
								isTopLevel(gNode) &&
								getUsageOfPattern() !== UsageOfPattern.whole
							) {
								// Top-level group and potentially partially used patterns
								// do not autofix because they can cause side effects.
								return null;
							}

							return gNode.raw.slice(3, -1);
						}),
						loc: getPatternLocation(gNode, [0, 3]),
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
		defaultOptions: [{ allowTop: "partial" }],
		docs: {
			description: "Disallow non-capturing groups that have no effect.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected:
				"Unexpected unnecessary non-capturing group. This group can be removed without changing the behavior of the regex.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					allowTop: {
						description:
							"Whether to allow groups around a whole pattern: always, never, or only if it may be used as part of another.",
						enum: ["always", "never", "partial"],
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-useless-non-capturing-group",
});
