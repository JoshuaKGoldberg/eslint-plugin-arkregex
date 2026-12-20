import { hasSomeDescendant } from "regexp-ast-analysis";

import type {
	Assertion,
	LookaroundAssertion,
	Node as RegExpNode,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

function isLookaround(node: RegExpNode): node is LookaroundAssertion {
	return (
		node.type === "Assertion" &&
		(node.kind === "lookahead" || node.kind === "lookbehind")
	);
}

/**
 * If the given lookaround only contains a single assertion, then this
 * assertion will be returned.
 */
function getTriviallyNestedAssertion(
	node: LookaroundAssertion,
): Assertion | null {
	const alternatives = node.alternatives;
	if (alternatives.length === 1) {
		const elements = alternatives[0].elements;
		if (elements.length === 1) {
			const element = elements[0];
			if (element.type === "Assertion") {
				return element;
			}
		}
	}

	return null;
}

/**
 * Returns the raw of an assertion that is the negation of the given assertion.
 */
function getNegatedRaw(assertion: Assertion): null | string {
	if (assertion.kind === "word") {
		return assertion.negate ? "\\b" : "\\B";
	} else if (assertion.kind === "lookahead") {
		return `(?${assertion.negate ? "=" : "!"}${assertion.raw.slice(3)}`;
	} else if (assertion.kind === "lookbehind") {
		return `(?<${assertion.negate ? "=" : "!"}${assertion.raw.slice(4)}`;
	}

	return null;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			node,
			patternSource,
		}: PatternContext): PatternVisitor {
			return {
				onAssertionEnter(aNode) {
					if (aNode.parent.type === "Quantifier") {
						// Not all quantifiers are allowed to be the element
						// of a quantifier, so we don't even try
						return;
					}

					if (!isLookaround(aNode)) {
						// there can be no nesting in predefined assertions
						return;
					}

					const nested = getTriviallyNestedAssertion(aNode);
					if (nested === null) {
						return;
					}

					if (
						aNode.negate &&
						isLookaround(nested) &&
						nested.negate &&
						hasSomeDescendant(nested, (d) => d.type === "CapturingGroup")
					) {
						// e.g. /(?!(?!(a)))\1/ != /(?=(a))\1/
						return;
					}

					const replacement = aNode.negate ? getNegatedRaw(nested) : nested.raw;
					if (
						replacement === null ||
						// $ isn't accepted in the middle of a pattern, but (?=$) is
						!patternSource.acceptsReplacement(aNode, replacement)
					) {
						return;
					}

					context.report({
						fix: fixReplaceNode(aNode, replacement),
						loc: getPatternLocation(aNode),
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
			description: "Disallow lookarounds that only contain another assertion.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected trivially nested assertion.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-trivially-nested-assertion",
});
