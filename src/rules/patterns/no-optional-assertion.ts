import type { ReadonlyFlags } from "regexp-ast-analysis";

import { isZeroLength } from "regexp-ast-analysis";

import type {
	Alternative,
	Assertion,
	CapturingGroup,
	Group,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

type ZeroQuantifier = Quantifier & { min: 0 };

/**
 * Checks whether the given quantifier is quantifier with a minimum of 0.
 */
function isZeroQuantifier(node: Quantifier): node is ZeroQuantifier {
	return node.min === 0;
}

/**
 * Returns whether the given assertion is optional in regard to the given quantifier with a minimum of 0.
 *
 * Optional means that all paths in the element if the quantifier which contain the given assertion also have do not
 * consume characters. For more information and examples on optional assertions, see the documentation page of this
 * rule.
 */
function isOptional(
	assertion: Assertion,
	quantifier: ZeroQuantifier,
	flags: ReadonlyFlags,
): boolean {
	let element: Assertion | CapturingGroup | Group | Quantifier = assertion;
	while (element.parent !== quantifier) {
		const parent: Alternative | Quantifier = element.parent;
		if (parent.type === "Alternative") {
			// make sure that all element before and after are zero length
			for (const e of parent.elements) {
				if (e === element) {
					continue; // we will ignore this element.
				}

				if (!isZeroLength(e, flags)) {
					// Some element around our target element can possibly consume characters.
					// This means, we found a path from or to the assertion which can consume characters.
					return false;
				}
			}

			if (parent.parent.type === "Pattern") {
				throw new Error(
					"The given assertion is not a descendant of the given quantifier.",
				);
			}

			element = parent.parent;
		} else {
			// parent.type === "Quantifier"
			if (parent.max > 1 && !isZeroLength(parent, flags)) {
				// If an ascendant quantifier of the element has maximum of 2 or more, we have to check whether
				// the quantifier itself has zero length.
				// E.g. in /(?:a|(\b|-){2})?/ the \b is not optional
				return false;
			}

			element = parent;
		}
	}

	// We reached the top.
	// If we made it this far, we could not disprove that the assertion is optional, so it has to optional.
	return true;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			// The closest quantifier with a minimum of 0 is stored at index = 0.
			const zeroQuantifierStack: ZeroQuantifier[] = [];
			return {
				onAssertionEnter(assertion) {
					const q = zeroQuantifierStack[0];

					if (q && isOptional(assertion, q, flags)) {
						context.report({
							data: {
								quantifier: q.raw.slice(q.element.raw.length),
							},
							loc: getPatternLocation(assertion),
							messageId: "optionalAssertion",
							node,
						});
					}
				},
				onQuantifierEnter(q) {
					if (isZeroQuantifier(q)) {
						zeroQuantifierStack.unshift(q);
					}
				},
				onQuantifierLeave(q) {
					if (zeroQuantifierStack[0] === q) {
						zeroQuantifierStack.shift();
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
			description: "Disallow assertions that don't have to match.",
		},
		messages: {
			optionalAssertion:
				"This assertion is effectively optional and doesn't change the pattern. Either remove the assertion or change the parent quantifier '{{quantifier}}'.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-optional-assertion",
});
