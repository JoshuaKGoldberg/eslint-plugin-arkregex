import type { Rule } from "eslint";

import { getClosestAncestor } from "regexp-ast-analysis";

import type { Quantifier } from "./ast.ts";
import type { PatternContext } from "./context.ts";
import type { CanSimplify } from "./simplifyQuantifier.ts";

import { quantToString } from "./quantifier.ts";

/**
 * Returns a fixer to simplify the given quantifier.
 */
export function fixSimplifyQuantifier(
	quantifier: Quantifier,
	result: CanSimplify,
	{ fixReplaceNode }: PatternContext,
): [replacement: string, fix: (fixer: Rule.RuleFixer) => null | Rule.Fix[]] {
	const ancestor = getClosestAncestor(quantifier, ...result.dependencies);

	let replacement: string;
	if (quantifier.min === 0) {
		replacement = "";
	} else if (quantifier.min === 1) {
		replacement = quantifier.element.raw;
	} else {
		replacement =
			quantifier.element.raw +
			quantToString({
				greedy: true,
				max: quantifier.min,
				min: quantifier.min,
			});
	}

	return [
		replacement,
		fixReplaceNode(ancestor, () => {
			return (
				ancestor.raw.slice(0, quantifier.start - ancestor.start) +
				replacement +
				ancestor.raw.slice(quantifier.end - ancestor.start)
			);
		}),
	];
}
