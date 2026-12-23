import type { Expression, NoParentNode } from "refa";
import type { Descendant, ReadonlyFlags } from "regexp-ast-analysis";

import {
	CombinedTransformer,
	JS,
	transform,
	Transformers,
	visitAst,
} from "refa";
import {
	getFirstConsumedCharAfter,
	getMatchingDirection,
	hasSomeDescendant,
	isPotentiallyEmpty,
} from "regexp-ast-analysis";
import { analyse } from "scslre";

import type {
	Alternative,
	Pattern,
	PatternVisitor,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { ModifierFreePattern } from "../../analysis/modifiers.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { getModifierFreePattern } from "../../analysis/modifiers.ts";
import { createParser } from "../../analysis/refa.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

interface Report {
	attack: string;
	quant: Quantifier;
}

/**
 * Removes duplicates from the given reports.
 */
function dedupeReports(reports: Iterable<Report>): Report[] {
	const seen = new Set<Quantifier>();
	const result: Report[] = [];

	for (const r of reports) {
		if (!seen.has(r.quant)) {
			result.push(r);
			seen.add(r.quant);
		}
	}

	return result;
}

/**
 * Returns all quantifiers that are reachable from the start of the
 * given node without consuming or asserting any characters.
 */
function* findReachableQuantifiers(
	node: Alternative | Descendant<Pattern>,
	flags: ReadonlyFlags,
): Iterable<Quantifier> {
	switch (node.type) {
		case "Alternative": {
			const dir = getMatchingDirection(node);
			for (let i = 0; i < node.elements.length; i++) {
				const elementIndex = dir === "ltr" ? i : node.elements.length - 1 - i;
				const element = node.elements[elementIndex];

				yield* findReachableQuantifiers(element, flags);

				if (!isPotentiallyEmpty(element, flags)) {
					break;
				}
			}

			break;
		}
		case "Assertion": {
			if (node.kind === "lookahead" || node.kind === "lookbehind") {
				for (const a of node.alternatives) {
					yield* findReachableQuantifiers(a, flags);
				}
			}

			break;
		}
		case "CapturingGroup":
		case "Group":
		case "Pattern": {
			for (const a of node.alternatives) {
				yield* findReachableQuantifiers(a, flags);
			}

			break;
		}

		case "Quantifier": {
			yield node;
			break;
		}

		default:
			break;
	}
}

const TRANSFORMER_OPTIONS: Transformers.CreationOptions = {
	ignoreAmbiguity: true,
	ignoreOrder: true,
};
const PASS_1 = Transformers.simplify(TRANSFORMER_OPTIONS);
const PASS_2 = new CombinedTransformer([
	Transformers.inline(TRANSFORMER_OPTIONS),
	Transformers.removeDeadBranches(TRANSFORMER_OPTIONS),
	Transformers.replaceAssertions({
		...TRANSFORMER_OPTIONS,
		replacement: "empty-set",
	}),
]);

export const rule = createPatternRule({
	create(context) {
		const reportUncertain = getOptions(context).report === "potential";
		const ignoreSticky = getOptions(context).ignoreSticky;
		const ignorePartial = getOptions(context).ignorePartial;

		function getScslreReports(
			{ ast, getOriginal }: ModifierFreePattern,
			assumeRejectingSuffix: boolean,
		): Iterable<Report> {
			const result = analyse(ast, {
				assumeRejectingSuffix,
				reportTypes: { Move: true, Self: false, Trade: false },
			});

			return result.reports.map<Report>((r) => {
				if (r.type !== "Move") {
					throw new Error("Unexpected report type");
				}

				return {
					attack: `/${r.character.literal.source}+/${
						ast.flags.ignoreCase ? "i" : ""
					}`,
					quant: getOriginal(r.quant),
				};
			});
		}

		/**
		 * Returns reports found using a simple quantifier approach.
		 *
		 * The main idea of the approach implemented here is the follows: If
		 * there is a star quantifier q that can consume a non-empty word w
		 * without asserting characters outside of w and that can be reached
		 * without consuming or asserting characters, then we can construct an
		 * attack string w^n.
		 *
		 * Example: /(?:ab){2,}:/
		 * Here, q is `(?:ab){2,}` and w is `ab`. By repeating "ab", we can
		 * create attack strings for which the regex will take O(n^2) time to
		 * move across.
		 */
		function* getSimpleReports(
			{ ast, getOriginal }: ModifierFreePattern,
			assumeRejectingSuffix: boolean,
		): Iterable<Report> {
			const { flags, pattern: patternAst } = ast;

			const parser = createParser(ast);

			for (const q of findReachableQuantifiers(patternAst, flags)) {
				if (q.max !== Infinity) {
					// we are only interested in star quantifiers
					continue;
				}

				if (
					q.element.type === "Assertion" ||
					q.element.type === "Backreference"
				) {
					// these elements cannot consume characters
					continue;
				}

				let e: NoParentNode<Expression> = parser.parseElement(q.element, {
					assertions: "parse",
					backreferences: "disable",
				}).expression;
				// apply and remove all assertions
				e = transform(PASS_1, e);
				e = transform(PASS_2, e);

				if (e.alternatives.length === 0) {
					// there are no possible attack strings
					continue;
				}

				let hasCharacters = false;
				visitAst(e, {
					onCharacterClassEnter() {
						hasCharacters = true;
					},
				});

				if (!hasCharacters) {
					// the element is empty
					// repeating this doesn't make sense for attack strings
					continue;
				}

				if (!assumeRejectingSuffix) {
					// Let's try to filter out some false positives.
					//
					// The basic idea here is that if there is a path after
					// the quantifier that can reach the end of the pattern
					// without consuming or assertion characters, then it is
					// not possible to find a rejecting suffix.
					//
					// This is actually not enough and will cause some false
					// positives (e.g. `/(?:abc)*a/`) but it's the best I can
					// think of right now.
					const after = getFirstConsumedCharAfter(
						q,
						getMatchingDirection(q),
						flags,
					);
					if (after.empty && after.look.char.isAll) {
						// it is not possible to find a rejecting suffix
						continue;
					}
				}

				const attack = `/${
					JS.toLiteral({
						alternatives: e.alternatives,
						lazy: false,
						max: Infinity,
						min: 1,
						type: "Quantifier",
					}).source
				}/${flags.ignoreCase ? "i" : ""}`;

				yield { attack, quant: getOriginal(q) };
			}
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, getPatternLocation, getUsageOfPattern, node } =
				patternContext;

			if (ignoreSticky && flags.sticky) {
				return {};
			}

			const usage = getUsageOfPattern();

			if (ignorePartial && usage === UsageOfPattern.partial) {
				return {};
			}

			const assumeRejectingSuffix =
				reportUncertain && usage !== UsageOfPattern.whole;

			const modifierFree = getModifierFreePattern(patternContext, true);

			for (const report of dedupeReports([
				...getSimpleReports(modifierFree, assumeRejectingSuffix),
				// scslre takes exponential time on chains of backreferences, as in
				// (a)(\\1\\1)(\\2\\2)..., which take minutes past twenty groups
				...(countBackreferences(patternContext.patternAst) >
				maximumBackreferences
					? []
					: getScslreReports(modifierFree, assumeRejectingSuffix)),
			])) {
				context.report({
					data: { attack: report.attack },
					loc: getPatternLocation(report.quant),
					messageId: "unexpected",
					node,
				});
			}

			return {};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [
			{ ignorePartial: true, ignoreSticky: true, report: "certain" },
		],
		docs: {
			description:
				"Disallow quantifiers that cause quadratic time while looking for where a match starts.",
			strict: true,
		},
		messages: {
			unexpected:
				"Any attack string {{attack}} plus some rejecting suffix will cause quadratic runtime because of this quantifier.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					ignorePartial: {
						description:
							"Whether to ignore patterns that may only be used as part of another.",
						type: "boolean",
					},
					ignoreSticky: {
						description:
							"Whether to ignore patterns with the y flag, which only match at one position.",
						type: "boolean",
					},
					report: {
						description:
							"Whether to also report quantifiers that only might be slow, depending on how the pattern is used.",
						enum: ["certain", "potential"],
					},
				},
				type: "object",
			},
		],
		type: "problem",
	},
	name: "no-super-linear-move",
});

const maximumBackreferences = 8;

function countBackreferences(pattern: Pattern) {
	let count = 0;

	hasSomeDescendant(pattern, (node) => {
		if (node.type === "Backreference") {
			count++;
		}

		return count > maximumBackreferences;
	});

	return count;
}
