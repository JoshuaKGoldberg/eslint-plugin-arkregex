import type {
	FirstLookChar,
	MatchingDirection,
	ReadonlyFlags,
} from "regexp-ast-analysis";

import {
	FirstConsumedChars,
	getFirstCharAfter,
	getFirstConsumedChar,
	getFirstConsumedCharAfter,
	getMatchingDirectionFromAssertionKind,
	isPotentiallyEmpty,
	isZeroLength,
} from "regexp-ast-analysis";

import type {
	Alternative,
	Assertion,
	Element,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { hasCapturingGroup } from "../../analysis/common.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { quantToString } from "../../analysis/quantifier.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * Returns whether the given assertions is guaranteed to always trivially
 * reject or accept.
 * @param assertion
 */
function isTrivialAssertion(
	assertion: Assertion,
	dir: MatchingDirection,
	flags: ReadonlyFlags,
): boolean {
	if (assertion.kind !== "word") {
		if (getMatchingDirectionFromAssertionKind(assertion.kind) !== dir) {
			// This assertion doesn't assert anything in that direction, so
			// it's the same as trivially accepting
			return true;
		}
	}

	if (assertion.kind === "lookahead" || assertion.kind === "lookbehind") {
		if (isPotentiallyEmpty(assertion.alternatives, flags)) {
			// The assertion is guaranteed to trivially accept/reject.
			return true;
		}
	}

	const look = FirstConsumedChars.toLook(
		getFirstConsumedChar(assertion, dir, flags),
	);
	if (look.char.isEmpty || look.char.isAll) {
		// trivially rejecting or accepting (based on the first char)
		return true;
	}

	const after = getFirstCharAfter(assertion, dir, flags);
	if (!after.edge) {
		if (look.exact && look.char.isSupersetOf(after.char)) {
			// trivially accepting
			return true;
		}

		if (look.char.isDisjointWith(after.char)) {
			// trivially rejecting
			return true;
		}
	}

	return false;
}

/**
 * Returns the next elements always reachable from the given element without
 * consuming characters
 */
function* getNextElements(
	start: Element,
	dir: MatchingDirection,
	flags: ReadonlyFlags,
): Iterable<Element> {
	let element = start;

	for (;;) {
		const parent = element.parent;

		if (
			parent.type === "CharacterClass" ||
			parent.type === "CharacterClassRange" ||
			parent.type === "ClassIntersection" ||
			parent.type === "ClassSubtraction" ||
			parent.type === "StringAlternative"
		) {
			return;
		}

		if (parent.type === "Quantifier") {
			// Optional assertions can be skipped, as in (?:a(?!b))?b
			if (parent.min === 1 && parent.max === 1) {
				element = parent;
				continue;
			} else {
				return;
			}
		}

		const elements = parent.elements;
		const index = elements.indexOf(element);
		const inc = dir === "ltr" ? 1 : -1;
		for (let i = index + inc; i >= 0 && i < elements.length; i += inc) {
			const e = elements[i];
			yield e;
			if (!isZeroLength(e, flags)) {
				return;
			}
		}

		// we have to check the grand parent
		const grandParent = parent.parent;

		if (
			(grandParent.type === "Group" ||
				grandParent.type === "CapturingGroup" ||
				(grandParent.type === "Assertion" &&
					getMatchingDirectionFromAssertionKind(grandParent.kind) !== dir)) &&
			grandParent.alternatives.length === 1
		) {
			element = grandParent;
			continue;
		}

		return;
	}
}

/**
 * Goes through the given element and all of its children until a the condition
 * returns true or a character is (potentially) consumed.
 */
function tryFindContradictionIn(
	element: Element,
	dir: MatchingDirection,
	condition: (e: Alternative | Element) => boolean,
	flags: ReadonlyFlags,
): boolean {
	if (condition(element)) {
		return true;
	}

	if (element.type === "CapturingGroup" || element.type === "Group") {
		// Go into the alternatives of groups
		let some = false;
		element.alternatives.forEach((a) => {
			if (tryFindContradictionInAlternative(a, dir, condition, flags)) {
				some = true;
			}
		});
		return some;
	}

	if (element.type === "Quantifier" && element.max === 1) {
		// Go into the element of quantifiers if their maximum is 1
		return tryFindContradictionIn(element.element, dir, condition, flags);
	}

	if (
		element.type === "Assertion" &&
		(element.kind === "lookahead" || element.kind === "lookbehind") &&
		getMatchingDirectionFromAssertionKind(element.kind) === dir
	) {
		// Go into the alternatives of lookarounds if they point in the same
		// direction. E.g. ltr and (?=a).
		// Since we don't consume characters, we want to keep going even if we
		// find a contradiction inside the lookaround.
		element.alternatives.forEach((a) =>
			tryFindContradictionInAlternative(a, dir, condition, flags),
		);
	}

	return false;
}

/**
 * Goes through all elements of the given alternative until the condition
 * returns true or a character is (potentially) consumed.
 */
function tryFindContradictionInAlternative(
	alternative: Alternative,
	dir: MatchingDirection,
	condition: (e: Alternative | Element) => boolean,
	flags: ReadonlyFlags,
): boolean {
	if (condition(alternative)) {
		return true;
	}

	const { elements } = alternative;

	const first = dir === "ltr" ? 0 : elements.length;
	const inc = dir === "ltr" ? 1 : -1;
	for (let i = first; i >= 0 && i < elements.length; i += inc) {
		const e = elements[i];
		if (tryFindContradictionIn(e, dir, condition, flags)) {
			return true;
		}

		if (!isZeroLength(e, flags)) {
			break;
		}
	}

	return false;
}

/**
 * Returns whether the 2 look chars are disjoint (== mutually exclusive).
 */
function disjoint(a: FirstLookChar, b: FirstLookChar): boolean {
	if (a.edge && b.edge) {
		// both accept the edge
		return false;
	}

	return a.char.isDisjointWith(b.char);
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const {
				fixReplaceNode,
				fixReplaceQuant,
				flags,
				getPatternLocation,
				node,
			} = patternContext;

			/** Analyses the given assertion. */
			function analyseAssertion(assertion: Assertion, dir: MatchingDirection) {
				if (isTrivialAssertion(assertion, dir, flags)) {
					return;
				}

				const assertionLook = FirstConsumedChars.toLook(
					getFirstConsumedChar(assertion, dir, flags),
				);

				for (const element of getNextElements(assertion, dir, flags)) {
					if (tryFindContradictionIn(element, dir, contradicts, flags)) {
						break;
					}
				}

				/** Whether the alternative contradicts the current assertion. */
				function contradictsAlternative(alternative: Alternative): boolean {
					let consumed = getFirstConsumedChar(alternative, dir, flags);
					if (consumed.empty) {
						// This means that we also have to look at the
						// characters after the alternative.
						consumed = FirstConsumedChars.concat(
							[consumed, getFirstConsumedCharAfter(alternative, dir, flags)],
							flags,
						);
					}

					const look = FirstConsumedChars.toLook(consumed);

					if (disjoint(assertionLook, look)) {
						context.report({
							data: {
								alt: mention(alternative),
								assertion: mention(assertion),
							},
							loc: getPatternLocation(alternative),
							messageId: "alternative",
							node,
						});
						return true;
					}

					return false;
				}

				/** Whether the alternative contradicts the current assertion. */
				function contradictsQuantifier(quant: Quantifier): boolean {
					if (quant.max === 0) {
						return false;
					}

					if (quant.min !== 0) {
						// all the below condition assume min=0
						return false;
					}

					const consumed = getFirstConsumedChar(quant.element, dir, flags);
					const look = FirstConsumedChars.toLook(consumed);

					if (disjoint(assertionLook, look)) {
						// This means that we cannot enter the quantifier
						// e.g. /(?!a)a*b/
						context.report({
							data: {
								assertion: mention(assertion),
								quant: mention(quant),
							},
							loc: getPatternLocation(quant),
							messageId: "cannotEnterQuantifier",
							node,
							// Removing captures would change the groups exec() returns
							suggest: hasCapturingGroup(quant)
								? []
								: [
										{
											fix: fixReplaceNode(quant, ""),
											messageId: "removeQuantifier",
										},
									],
						});
						return true;
					}

					const after = getFirstCharAfter(quant, dir, flags);

					if (disjoint(assertionLook, after)) {
						// This means that we always have to enter the quantifier
						// e.g. /(?!a)b*a/
						const newQuant = quantToString({ ...quant, min: 1 });
						context.report({
							data: {
								assertion: mention(assertion),
								newQuant,
								quant: mention(quant),
							},
							loc: getPatternLocation(quant),
							messageId: "alwaysEnterQuantifier",
							node,
							suggest: [
								{
									data: { newQuant },
									fix: fixReplaceQuant(quant, {
										max: quant.max,
										min: 1,
									}),
									messageId: "changeQuantifier",
								},
							],
						});
						return true;
					}

					return false;
				}

				/** Whether the element contradicts the current assertion. */
				function contradicts(element: Alternative | Element): boolean {
					if (element.type === "Alternative") {
						return contradictsAlternative(element);
					} else if (element.type === "Quantifier") {
						return contradictsQuantifier(element);
					}

					return false;
				}
			}

			return {
				onAssertionEnter(assertion) {
					analyseAssertion(assertion, "ltr");
					analyseAssertion(assertion, "rtl");
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description:
				"Disallow elements that contradict an assertion next to them.",
		},
		hasSuggestions: true,
		messages: {
			alternative:
				"The alternative {{ alt }} can never be entered because it contradicts with the assertion {{ assertion }}. Either change the alternative or assertion to resolve the contradiction.",
			alwaysEnterQuantifier:
				"The quantifier {{ quant }} is always entered despite having a minimum of 0. This is because the assertion {{ assertion }} contradicts with the element(s) after the quantifier. Either set the minimum to 1 ({{ newQuant }}) or change the assertion.",
			cannotEnterQuantifier:
				"The quantifier {{ quant }} can never be entered because its element contradicts with the assertion {{ assertion }}. Change or remove the quantifier or change the assertion to resolve the contradiction.",

			// suggestions

			changeQuantifier: "Change the quantifier to {{ newQuant }}.",
			removeQuantifier: "Remove the quantifier.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-contradiction-with-assertion",
});
