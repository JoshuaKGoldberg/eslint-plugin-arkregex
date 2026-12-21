import type { AST } from "@eslint-community/regexpp";

import { getLengthRange } from "regexp-ast-analysis";

import { parseFlags } from "./syntax.ts";

/**
 * arkregex's types take steps through a pattern, and fail with TypeScript's
 * "Type instantiation is excessively deep" past about 45 in one chain of them.
 * This counts steps doubled, allowing 40.
 */
export const maximumSequenceSteps = 80;

/**
 * Counts, doubled, at most how many steps arkregex's types take on a pattern.
 * Which parts of a pattern share a chain of steps depends on how its types recurse,
 * so this adds up all of them, which can only count more:
 * - Escapes, classes, sets and assertions take one
 * - Runs of plain text take about one and a half, though each character takes one
 *   under i, as does each {, } and ] without u or v
 * - Groups and lookarounds take about one and a half, and what they contain
 * - Quantifiers take one more
 * - Each alternative takes what it contains
 * - Backreferences under i take one for each character of what they refer to
 */
export function countSequenceSteps(ast: AST.Pattern, flags: string) {
	// (?i:) could apply anywhere, as this doesn't follow (?-i:)
	const ignoreCase = flags.includes("i") || /\(\?[a-z]*i/.test(ast.raw);
	const unicode = /[uv]/.test(flags);
	const parsedFlags = parseFlags(flags);

	function countAlternatives(alternatives: readonly AST.Alternative[]) {
		return alternatives.reduce(
			(total, alternative) => total + countAlternative(alternative),
			0,
		);
	}

	function countAlternative(alternative: AST.Alternative) {
		let steps = 0;
		let run = 0;

		for (const element of alternative.elements) {
			if (
				element.type === "Character" &&
				!ignoreCase &&
				!element.raw.startsWith("\\") &&
				(unicode || !"{}]".includes(element.raw))
			) {
				run++;
				// Plain text after the first character of a run costs half a step
				steps += run === 1 ? 2 : run === 2 ? 1 : 0;
				continue;
			}

			run = 0;
			steps += countElement(element);
		}

		return steps;
	}

	function countElement(element: AST.Element): number {
		switch (element.type) {
			case "Assertion":
				return element.kind === "lookahead" || element.kind === "lookbehind"
					? 3 + countAlternatives(element.alternatives)
					: 2;
			case "Backreference":
				return ignoreCase
					? Math.max(
							2,
							...[element.resolved]
								.flat()
								.map((group) => 2 * getLengthRange(group, parsedFlags).max),
						)
					: 2;
			case "CapturingGroup":
			case "Group":
				return 3 + countAlternatives(element.alternatives);
			case "Quantifier":
				return countElement(element.element) + 2;
			default:
				return 2;
		}
	}

	return countAlternatives(ast.alternatives);
}
