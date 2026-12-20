import { hasSomeDescendant } from "regexp-ast-analysis";

import type {
	Alternative,
	LookaroundAssertion,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * Extract invalid quantifiers for lookarounds
 */
function* extractInvalidQuantifiers(
	alternatives: Alternative[],
	kind: LookaroundAssertion["kind"],
): IterableIterator<Quantifier> {
	for (const { elements } of alternatives) {
		if (elements.length > 0) {
			const lastIndex = kind === "lookahead" ? elements.length - 1 : 0;
			const last = elements[lastIndex];
			switch (last.type) {
				case "Group":
					yield* extractInvalidQuantifiers(last.alternatives, kind);
					break;

				case "Quantifier":
					if (last.min !== last.max) {
						if (
							hasSomeDescendant(
								last.element,
								(d) => d.type === "CapturingGroup",
							)
						) {
							// we can't change the quantifier because it might
							// affect the capturing group
						} else {
							yield last;
						}
					}

					break;

				// we ignore capturing groups on purpose.
				// Example: /(?=(a*))\w+\1/ (no ideal but it illustrates the point)

				default:
					break;
			}
		}
	}
}

const END_START_PHRASE = {
	lookahead: "end",
	lookbehind: "start",
};

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onAssertionEnter(aNode) {
					if (aNode.kind === "lookahead" || aNode.kind === "lookbehind") {
						const endOrStart = END_START_PHRASE[aNode.kind];
						const quantifiers = extractInvalidQuantifiers(
							aNode.alternatives,
							aNode.kind,
						);

						for (const q of quantifiers) {
							const replacer =
								q.min === 0
									? ""
									: q.min === 1
										? `'${q.element.raw}' (no quantifier)`
										: `'${q.element.raw}{${String(q.min)}}'`;

							context.report({
								data: {
									endOrStart,
									expr: mention(q),
									replacer,
								},
								loc: getPatternLocation(q),
								messageId: q.min === 0 ? "remove" : "replacedWith",
								node,
								suggest: [
									{
										data: {
											replacer,
										},
										fix: fixReplaceNode(q, () => {
											if (q.min === 0) {
												return "";
											} else if (q.min === 1) {
												return q.element.raw;
											}

											return `${q.element.raw}{${String(q.min)}}`;
										}),
										messageId: q.min === 0 ? "suggestRemove" : "suggestReplace",
									},
								],
							});
						}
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
				"Disallow quantifiers at the edge of lookarounds that match more than they need to.",
			stylistic: true,
		},
		hasSuggestions: true,
		messages: {
			remove:
				"The quantified expression {{expr}} at the {{endOrStart}} of the expression tree should only be matched a constant number of times. The expression can be removed without affecting the lookaround.",
			replacedWith:
				"The quantified expression {{expr}} at the {{endOrStart}} of the expression tree should only be matched a constant number of times. The expression can be replaced with {{replacer}} without affecting the lookaround.",
			suggestRemove: "Remove the expression.",
			suggestReplace: "Replace the expression with {{replacer}}.",
		},
		schema: [],
		type: "problem",
	},
	name: "optimal-lookaround-quantifier",
});
