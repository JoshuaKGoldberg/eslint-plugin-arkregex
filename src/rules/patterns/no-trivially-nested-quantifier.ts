import type { ReadonlyFlags } from "regexp-ast-analysis";

import {
	getFirstConsumedChar,
	getLengthRange,
	isPotentiallyZeroLength,
} from "regexp-ast-analysis";

import type {
	Group,
	QuantifiableElement,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { Quant } from "../../analysis/quantifier.ts";

import { isCased } from "../../analysis/caseVariation.ts";
import { hasCapturingGroup } from "../../analysis/common.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { getLocalFlags } from "../../analysis/modifiers.ts";
import { quantToString } from "../../analysis/quantifier.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * Returns a new quant which is the combination of both given quantifiers.
 */
function getCombinedQuant(parent: Quantifier, child: Quantifier): null | Quant {
	if (parent.max === 0 || child.max === 0) {
		// other rules deal with this case
		return null;
	} else if (parent.greedy === child.greedy) {
		const greedy = parent.greedy;

		// Explanation of the following condition:
		//
		// We are currently given a regular expression of the form `(R{a,b}){c,d}` with a<=b, c<=d, b>0, and d>0. The
		// question is: For what numbers a,b,c,d is `(R{a,b}){c,d}` == `R{a*c,b*d}`?
		//
		// Let's reformulate the question in terms of integer intervals. First, some definitions:
		//   x∈[a,b] ⇔ a <= x <= b
		//   [a,b]*x = [a*x, b*x] for x != 0
		//           = [0, 0] for x == 0
		//
		// The question: For what intervals [a, b] and [c, d] is X=Y for
		//   X = [a*c, b*d] and
		//   Y = { x | x ∈ [a,b]*i where i∈[c,d] } ?
		//
		// The first thing to note is that X ⊇ Y, so we only have to show X\Y = ∅. We can think of the elements X\Y
		// as holes in Y. Holes can only appear between intervals [a,b]*j and [a,b]*(j+1), so let's look at a hole h
		// between [a,b]*c and [a,b]*(c+1):
		//
		// 1.  We can see that [a,b]*(c+1) ⊆ Y iff c+1 <= d ⇔ c != d since we are dealing with integers only and know
		//     that c<=d.
		// 2.  h > b*c and h < a*(c+1). Let's just pick h=b*c+1, then we'll get b*c+1 < a*(c+1).
		//
		// The condition for _no_ hole between [a,b]*c and [a,b]*(c+1) is:
		//   c=d ∨ b*c+1 >= a*(c+1)
		//
		// However, this condition is not defined for b=∞ and c=0. Since [a,b]*x = [0, 0] for x == 0, we will just
		// define 0*∞ = 0. It makes sense for our problem, so the condition for b=∞ and c=0 is:
		//   a <= 1
		//
		// Now to proof that it's sufficient to only check for a hole between the first two intervals. We want to show
		// that if h=b*c+1 is not a hole then there will be no j, c<j<d such that b*j+1 is a hole. The first thing to
		// not that j can only exist if c!=d, so the condition for h to not exist simplifies to b*c+1 >= a*(c+1).
		//
		// 1)  b=∞ and c=0:
		//     b*c+1 >= a*(c+1) ⇔ 1 >= a ⇔ a <= 1. If a <= 1, then h does not exist but since b=∞, we know that the
		//     union of the next interval [a, ∞]*1 = [a, ∞] and [0, 0] = [a, ∞]*0 is [0, ∞]. [0, ∞] is the largest
		//     possible interval meaning that there could not possibly be any holes after it. Therefore, a j, c<j<d
		//     cannot exist.
		// 2)  b==∞ and c>0:
		//     b*c+1 >= a*(c+1) ⇔ ∞ >= a*(c+1) is trivially true, so the hole h between [a,b]*c and [a,b]*(c+1) cannot
		//     exist. There can also be no other holes because [a,b]*c = [a*c,∞] ⊇ [a,b]*i = [a*i,∞] for all i>c.
		// 3)  b<∞:
		//     b*c+1 >= a*(c+1). If c+x is also not a hole for any x >= 0, then there can be no holes.
		//     b*(c+x)+1 >= a*(c+x+1) ⇔ b >= a + (a-1)/(c+x). We know that this is true for x=0 and increasing x will
		//     only make (a-1)/(c+x) smaller, so it is always true. Therefore, there can be no j c<j<d such that b*j+1
		//     is a hole.
		//
		// We've shown that if there is no hole h between the first and second interval, then there can be no other
		// holes. Therefore it is sufficient to only check for the first hole.

		const a = child.min;
		const b = child.max;
		const c = parent.min;
		const d = parent.max;
		const condition = !(a <= 1 || c === d)
			? false
			: b === Infinity && c === 0
				? a <= 1
				: c === d || b * c + 1 >= a * (c + 1);

		if (condition) {
			return {
				greedy,
				max: b * d,
				min: a * c,
			};
		}

		return null;
	}

	return null;
}

/**
 * Given a parent quantifier and a child quantifier, this will return a
 * simplified child quant.
 */
function getSimplifiedChildQuant(
	parent: Quantifier,
	child: Quantifier,
): null | Quant {
	if (parent.max === 0 || child.max === 0) {
		// this rule doesn't handle this
		return null;
	} else if (parent.greedy !== child.greedy) {
		// maybe some optimization is possible, but I'm not sure, so let's be safe
		return null;
	}

	let min = child.min;
	let max = child.max;

	if (min === 0 && parent.min === 0) {
		min = 1;
	}

	if (parent.max === Infinity && (min === 0 || min === 1) && max > 1) {
		max = 1;
	}

	return { greedy: child.greedy, max, min };
}

/**
 * Whether other alternatives can't start where a quantifier's element does, so that
 * taking turns with them between repetitions, as in (?:a|b?)+ for (?:a|b*)+, finds
 * the same matches. It finds different ones in (?:b c|b*)+, as b c can match after
 * one b, but not after several.
 */
function canTakeTurns(group: Group, child: Quantifier, flags: ReadonlyFlags) {
	// i is added, as some characters can be under (?i:)
	const anyCase = { ...flags, ignoreCase: true };
	const { char } = getFirstConsumedChar(child.element, "ltr", anyCase);

	return group.alternatives.every((alternative) => {
		if (
			alternative.elements.length === 1 &&
			alternative.elements[0] === child
		) {
			return true;
		}

		const first = getFirstConsumedChar(alternative, "ltr", anyCase);

		return !first.empty && first.char.isDisjointWith(char);
	});
}

/**
 * Returns whether the given quantifier is a trivial constant zero or constant
 * one quantifier.
 */
function isTrivialQuantifier(quant: Quantifier): boolean {
	return quant.min === quant.max && (quant.min === 0 || quant.min === 1);
}

/**
 * Iterates over the alternatives of the given group and yields all quantifiers
 * that are the only element of their respective alternative.
 */
function* iterateSingleQuantifiers(group: Group): Iterable<Quantifier> {
	for (const { elements } of group.alternatives) {
		if (elements.length === 1) {
			const single = elements[0];
			if (single.type === "Quantifier") {
				yield single;
			}
		}
	}
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			fixReplaceQuant,
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onQuantifierEnter(qNode) {
					if (isTrivialQuantifier(qNode)) {
						return;
					}

					const element = qNode.element;
					if (element.type !== "Group" || element.modifiers) {
						return;
					}

					for (const child of iterateSingleQuantifiers(element)) {
						if (isTrivialQuantifier(child)) {
							continue;
						}

						if (
							isPotentiallyZeroLength(child.element, flags) ||
							(child.min === 0 && hasCapturingGroup(child.element))
						) {
							continue;
						}

						if (element.alternatives.length === 1) {
							// only one alternative
							// let's see whether we can rewrite the quantifier

							const quant = getCombinedQuant(qNode, child);
							const range = getLengthRange(child.element, flags);
							if (
								!quant ||
								(qNode.min > 1 &&
									child.min !== child.max &&
									range.min !== range.max)
							) {
								continue;
							}

							// The simpler quantifier would make arkregex's types less precise
							if (widensTypes(child.element, quant, flags)) {
								continue;
							}

							const quantStr = quantToString(quant);
							const replacement = child.element.raw + quantStr;

							context.report({
								data: { quant: quantStr },
								fix: fixReplaceNode(qNode, replacement),
								loc: getPatternLocation(qNode),
								messageId: "nested",
								node,
							});
						} else {
							// this isn't the only child of the parent quantifier

							const quant = getSimplifiedChildQuant(qNode, child);
							if (
								!quant ||
								qNode.min > 1 ||
								!canTakeTurns(element, child, flags)
							) {
								continue;
							}

							if (quant.min === child.min && quant.max === child.max) {
								// quantifier could not be simplified
								continue;
							}

							if (widensTypes(child.element, quant, flags)) {
								continue;
							}

							if (quant.min === 1 && quant.max === 1) {
								context.report({
									fix: fixReplaceNode(child, child.element.raw),
									loc: getPatternLocation(child),
									messageId: "childOne",
									node,
								});
							} else {
								quant.greedy = undefined;

								context.report({
									data: { quant: quantToString(quant) },
									fix: fixReplaceQuant(child, quant),
									loc: getPatternLocation(child),
									messageId: "childSimpler",
									node,
								});
							}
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
			description: "Disallow nested quantifiers that can be written as one.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			childOne: "This nested quantifier can be removed.",
			childSimpler: "This nested quantifier can be simplified to '{{quant}}'.",
			nested:
				"These two quantifiers are trivially nested and can be replaced with '{{quant}}'.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-trivially-nested-quantifier",
});

/**
 * Whether arkregex's types might widen differently for a quantifier, or fail, as they repeat
 * an element whose type is a union, such as [01] or a with i, only twice before
 * widening to string, as in (?:[01]{2}){2}, which is exact, and [01]{4}, which isn't.
 */
function widensTypes(
	element: QuantifiableElement,
	quant: { max: number; min: number },
	flags: ReadonlyFlags,
) {
	const isUnion = isLiteralUnion(element, flags);

	const finiteMax = Number.isFinite(quant.max) ? quant.max : 0;
	// arkregex's types fail at around 1,000 repeats, as in ={1200} from (?:={40}){30}
	const exceedsRepeats =
		quant.min > maximumRepeats || finiteMax > maximumRepeats;

	return exceedsRepeats || (isUnion && (quant.min > 2 || finiteMax > 2));
}

const maximumRepeats = 500;

/**
 * Whether arkregex's types list an element as a union of literals, which they
 * repeat twice and then widen, rather than as string or `${number}`.
 */
function isLiteralUnion(element: QuantifiableElement, flags: ReadonlyFlags) {
	const { ignoreCase } = getLocalFlags(element, flags);

	switch (element.type) {
		case "Character":
			return ignoreCase && isCased(element.value);

		case "CharacterClass": {
			if (element.negate) {
				return false;
			}

			// arkregex's types give ranges of digits `${number}`, and other ranges string
			let hasDigitRange = false;
			let variants = 0;

			for (const member of element.elements) {
				if (member.type === "CharacterClassRange") {
					if (!/^\d$/u.test(member.min.raw) || !/^\d$/u.test(member.max.raw)) {
						return false;
					}

					hasDigitRange = true;
				} else if (member.type === "Character") {
					variants += ignoreCase && isCased(member.value) ? 2 : 1;
				} else {
					return true;
				}
			}

			return variants + (hasDigitRange ? 1 : 0) > 1;
		}

		case "CharacterSet":
			return element.kind === "property" && element.strings;

		default:
			return true;
	}
}
