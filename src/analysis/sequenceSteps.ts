import type { AST } from "@eslint-community/regexpp";

import { getLengthRange, hasSomeDescendant } from "regexp-ast-analysis";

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
 * - Groups take about one and a half, and capturing groups and lookarounds two, as
 *   well as what they contain
 * - Quantifiers take one more
 * - Each alternative takes one and what it contains
 * - Backreferences under i take one for each character of what they refer to
 * - Astral characters under i with u or v take two, and classes with them three
 * - Classes with v take half a step for each element and one and a half for each
 *   class they contain
 */
export function countSequenceSteps(ast: AST.Pattern, flags: string) {
	// (?i:) could apply anywhere, as this doesn't follow (?-i:)
	const ignoreCase = flags.includes("i") || /\(\?[a-z]*i/.test(ast.raw);
	const unicode = /[uv]/.test(flags);
	const unicodeSets = flags.includes("v");
	const parsedFlags = parseFlags(flags);

	function countAlternatives(alternatives: readonly AST.Alternative[]) {
		return alternatives.reduce(
			(total, alternative) => total + countAlternative(alternative),
			2 * (alternatives.length - 1),
		);
	}

	function countClass(
		node: AST.CharacterClass | AST.ExpressionCharacterClass,
	): number {
		const astral =
			ignoreCase &&
			unicode &&
			hasSomeDescendant(
				node,
				(descendant) =>
					descendant.type === "Character" && descendant.value > 0xffff,
			);

		return (astral ? 6 : 2) + (unicodeSets ? countClassContents(node) : 0);
	}

	/** Counts the elements of a class with v, at half a step each. */
	function countClassContents(node: AST.Node): number {
		switch (node.type) {
			case "CharacterClass":
				return node.elements.reduce(
					(total, element) =>
						total +
						(element.type === "CharacterClass" ||
						element.type === "ExpressionCharacterClass"
							? 3 + countClassContents(element)
							: countClassContents(element)),
					0,
				);
			case "ClassIntersection":
			case "ClassSubtraction":
				return countClassContents(node.left) + countClassContents(node.right);
			case "ClassStringDisjunction":
				return node.alternatives.length;
			case "ExpressionCharacterClass":
				return countClassContents(node.expression);
			default:
				return 1;
		}
	}

	/** Counts a backreference under i, which recurses for each character it refers to. */
	function countBackreference(element: AST.Backreference) {
		try {
			return Math.max(
				2,
				...[element.resolved]
					.flat()
					.map((group) => 2 * getLengthRange(group, parsedFlags).max),
			);
		} catch {
			// regexp-ast-analysis throws on some duplicate named groups
			return Infinity;
		}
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
					? 4 + countAlternatives(element.alternatives)
					: 2;
			case "Backreference":
				return ignoreCase ? countBackreference(element) : 2;
			case "CapturingGroup":
				return 4 + countAlternatives(element.alternatives);
			case "Character":
				return ignoreCase && unicode && element.value > 0xffff ? 4 : 2;
			case "CharacterClass":
			case "ExpressionCharacterClass":
				return countClass(element);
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
