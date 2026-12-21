import type { AST } from "@eslint-community/regexpp";

import { hasSomeDescendant } from "regexp-ast-analysis";

/**
 * arkregex's types take a step for each part of a sequence, and fail with TypeScript's
 * "Type instantiation is excessively deep" past about 45 of them.
 * This counts steps doubled, allowing 40.
 */
export const maximumSequenceSteps = 80;

/**
 * Counts the most steps, doubled, that arkregex's types take on one sequence:
 * - Escapes, classes, sets and assertions take one
 * - Runs of plain text take about one and a half, though each character takes one
 *   under i, as does each {, } and ] without u or v
 * - Groups and lookarounds take about one and a half, and quantifiers one more, or a
 *   half more for groups
 * - Only non-capturing groups start a new sequence: what capturing groups and
 *   lookarounds contain adds to the sequence they're in, unless they end it
 * - Alternatives after the first add half of theirs
 */
export function countSequenceSteps(ast: AST.Pattern, flags: string) {
	// (?i:) could apply anywhere, as this doesn't follow (?-i:)
	const ignoreCase = flags.includes("i") || /\(\?[a-z]*i/.test(ast.raw);
	const unicode = /[uv]/.test(flags);
	let most = 0;

	function countAlternatives(alternatives: AST.Alternative[]) {
		const [first = 0, ...rest] = alternatives.map(countAlternative);

		return first + rest.reduce((total, steps) => total + steps, 0) / 2;
	}

	function countAlternative(alternative: AST.Alternative) {
		let steps = 0;
		let run = 0;

		alternative.elements.forEach((element, index) => {
			const contents = getContents(element);
			if (contents) {
				const inner = countAlternatives(contents);
				most = Math.max(most, inner);
				if (index < alternative.elements.length - 1) {
					steps += inner;
				}
			}

			if (
				element.type === "Character" &&
				!ignoreCase &&
				!element.raw.startsWith("\\") &&
				(unicode || !"{}]".includes(element.raw))
			) {
				run++;
				// Plain text after the first character of a run costs half a step
				steps += run === 1 ? 2 : run === 2 ? 1 : 0;
				return;
			}

			run = 0;
			steps += countElement(element);
		});

		return steps;
	}

	function countElement(element: AST.Element): number {
		switch (element.type) {
			case "Assertion":
				return element.kind === "lookahead" || element.kind === "lookbehind"
					? 3
					: 2;
			case "CapturingGroup":
			case "Group":
				return 3;
			case "Quantifier":
				return (
					countElement(element.element) +
					(element.element.type === "CapturingGroup" ||
					element.element.type === "Group"
						? 1
						: 2)
				);
			default:
				return 2;
		}
	}

	/** What a capturing group or lookaround contains, which adds to its sequence. */
	function getContents(element: AST.Element): AST.Alternative[] | undefined {
		switch (element.type) {
			case "Assertion":
				return element.kind === "lookahead" || element.kind === "lookbehind"
					? element.alternatives
					: undefined;
			case "CapturingGroup":
				return element.alternatives;
			case "Quantifier":
				return getContents(element.element);
			default:
				return undefined;
		}
	}

	// Counting sets most for what groups contain, so it's read after
	const steps = countAlternatives(ast.alternatives);
	most = Math.max(most, steps);

	hasSomeDescendant(ast, (node) => {
		if (node.type === "Group") {
			const steps = countAlternatives(node.alternatives);
			most = Math.max(most, steps);
		}

		return false;
	});

	return most;
}
