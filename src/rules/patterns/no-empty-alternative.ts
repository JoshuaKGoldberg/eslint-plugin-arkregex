import type { ReadonlyFlags } from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	ClassStringDisjunction,
	Group,
	Pattern,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canConsumeNothing } from "../../analysis/common.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * Returns the source before and after the alternatives of the given capturing group.
 */
function getCapturingGroupOuterSource(node: CapturingGroup): [string, string] {
	const first = node.alternatives[0];
	const last = node.alternatives[node.alternatives.length - 1];

	const innerStart = first.start - node.start;
	const innerEnd = last.end - node.start;
	return [node.raw.slice(0, innerStart), node.raw.slice(innerEnd)];
}

function getFixedNode(
	regexNode: CapturingGroup | Group | Pattern,
	alt: Alternative,
	flags: ReadonlyFlags,
): null | string {
	let quant;
	if (regexNode.alternatives.at(0) === alt) {
		quant = "??";
	} else if (regexNode.alternatives.at(-1) === alt) {
		quant = "?";
	} else {
		return null;
	}

	const otherAlternatives = regexNode.alternatives.filter((a) => a !== alt);

	// A quantifier tries the next alternative after one that doesn't consume anything
	if (otherAlternatives.some((a) => canConsumeNothing(a, flags))) {
		return null;
	}

	const innerAlternatives = otherAlternatives.map((a) => a.raw).join("|");

	// Groups such as (?i:a|) keep their modifiers
	const opening =
		regexNode.type === "Group"
			? regexNode.raw.slice(
					0,
					regexNode.alternatives[0].start - regexNode.start,
				)
			: "(?:";
	let replacement = `${opening}${innerAlternatives})${quant}`;
	if (regexNode.type === "CapturingGroup") {
		const [before, after] = getCapturingGroupOuterSource(regexNode);
		replacement = `${before}${replacement}${after}`;
	} else if (regexNode.parent?.type === "Quantifier") {
		// if the parent is a quantifier, then we need to wrap the replacement
		// in a non-capturing group
		replacement = `(?:${replacement})`;
	}

	return replacement;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			function verifyAlternatives<
				N extends CapturingGroup | ClassStringDisjunction | Group | Pattern,
			>(
				regexNode: N,
				suggestFixer: (alt: N["alternatives"][number]) => null | string,
			) {
				if (regexNode.alternatives.length >= 2) {
					// We want to have at least two alternatives because the zero alternatives isn't possible because of
					// the parser and one alternative is already handled by other rules.
					for (let i = 0; i < regexNode.alternatives.length; i++) {
						const alt = regexNode.alternatives[i];
						const isLast = i === regexNode.alternatives.length - 1;
						if (alt.elements.length === 0) {
							// Since empty alternative have a width of 0, it's hard to underline their location.
							// So we will report the location of the `|` that causes the empty alternative.
							const index = alt.start;
							const loc = isLast
								? getPatternLocation({
										end: index,
										start: index - 1,
									})
								: getPatternLocation({
										end: index + 1,
										start: index,
									});

							const fixed = suggestFixer(alt);

							context.report({
								loc,
								messageId: "empty",
								node,
								suggest: fixed
									? [
											{
												fix: fixReplaceNode(regexNode, fixed),
												messageId: "suggest",
											},
										]
									: undefined,
							});
							// don't report the same node multiple times
							return;
						}
					}
				}
			}

			return {
				onCapturingGroupEnter: (cgNode) => {
					verifyAlternatives(cgNode, (alt) => getFixedNode(cgNode, alt, flags));
				},
				onClassStringDisjunctionEnter: (csdNode) => {
					verifyAlternatives(csdNode, () => null);
				},
				onGroupEnter: (gNode) => {
					verifyAlternatives(gNode, (alt) => getFixedNode(gNode, alt, flags));
				},
				onPatternEnter: (pNode) => {
					verifyAlternatives(pNode, (alt) => getFixedNode(pNode, alt, flags));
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
			description: "Disallow alternatives without elements.",
		},
		hasSuggestions: true,
		messages: {
			empty:
				"This empty alternative might be a mistake. If not, use a quantifier instead.",
			suggest: "Use a quantifier instead.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-empty-alternative",
});
