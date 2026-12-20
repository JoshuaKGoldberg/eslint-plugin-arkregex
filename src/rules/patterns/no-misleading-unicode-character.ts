import type { Rule } from "eslint";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import type {
	Character,
	CharacterClass,
	CharacterClassElement,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { PatternRange } from "../../analysis/patternSource.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention, mentionChar } from "../../analysis/mention.ts";
import { isEscapeSequence } from "../../analysis/syntax.ts";
import { createPatternRule } from "../../utils.ts";

const segmenter = new Intl.Segmenter();

/** Returns whether the given string starts with a valid surrogate pair. */
type Problem = "Multi" | "Surrogate";

function startsWithSurrogate(s: string): boolean {
	if (s.length < 2) {
		return false;
	}

	const h = s.charCodeAt(0);
	const l = s.charCodeAt(1);
	return h >= 0xd800 && h <= 0xdbff && l >= 0xdc00 && l <= 0xdfff;
}

/**
 * Returns the problem (if any) with the given grapheme.
 */
function getProblem(grapheme: string, flags: ReadonlyFlags): null | Problem {
	if (
		grapheme.length > 2 ||
		(grapheme.length === 2 && !startsWithSurrogate(grapheme))
	) {
		return "Multi";
	} else if (
		!flags.unicode &&
		!flags.unicodeSets &&
		startsWithSurrogate(grapheme)
	) {
		return "Surrogate";
	}

	return null;
}

/** Returns the last grapheme of the quantified element. */
interface GraphemeProblem {
	readonly end: number;
	readonly grapheme: string;
	readonly problem: Problem;
	readonly start: number;
	/** A sorted list of all unique elements that overlap with this grapheme */
	readonly elements: CharacterClassElement[];
}

/**
 * Whether a character's written as itself in the source, rather than as an escape
 * such as \\r in the pattern or \r in the string, which doesn't look like one grapheme.
 */
type IsWrittenRaw = (character: Character) => boolean;

function getGraphemeBeforeQuant(quant: Quantifier): string {
	const alt = quant.parent;

	// find the start index of the first character left of
	// this quantifier
	let start = quant.start;
	for (let i = alt.elements.indexOf(quant) - 1; i >= 0; i--) {
		const e = alt.elements[i];
		if (e.type === "Character" && !isEscapeSequence(e.raw)) {
			start = e.start;
		} else {
			break;
		}
	}

	const before = alt.raw.slice(
		start - alt.start,
		quant.element.end - alt.start,
	);

	const segments = [...segmenter.segment(before)];
	const segment = segments[segments.length - 1];

	return segment.segment;
}

/** Returns all grapheme problem in the given character class. */
function getGraphemeProblems(
	cc: CharacterClass,
	flags: ReadonlyFlags,
	isWrittenRaw: IsWrittenRaw,
): GraphemeProblem[] {
	const offset = cc.negate ? 2 : 1;

	const ignoreElements = cc.elements.filter(
		(element) =>
			element.type === "CharacterClass" || // Nesting CharacterClass
			element.type === "ExpressionCharacterClass" || // Nesting ExpressionCharacterClass
			element.type === "ClassStringDisjunction",
	);

	const problems: GraphemeProblem[] = [];

	for (const { index, segment } of segmenter.segment(
		cc.raw.slice(offset, -1),
	)) {
		const problem = getProblem(segment, flags);
		if (problem !== null) {
			const start = offset + index + cc.start;
			const end = start + segment.length;

			if (
				ignoreElements.some(
					(ignore) => ignore.start <= start && end <= ignore.end,
				)
			) {
				continue;
			}

			const elements = cc.elements.filter(
				(e) => e.start < end && e.end > start,
			);

			if (
				elements.some((element) =>
					element.type === "CharacterClassRange"
						? // The range's - isn't part of a grapheme, as in [\u0300-\u036f]
							(start < element.max.start && end > element.min.end) ||
							!isWrittenRaw(element.min) ||
							!isWrittenRaw(element.max)
						: element.type === "Character" && !isWrittenRaw(element),
				)
			) {
				continue;
			}

			problems.push({
				elements,
				end,
				grapheme: segment,
				problem,
				start,
			});
		}
	}

	return problems;
}

/** Returns a fix for the given problems (if possible). */
function getGraphemeProblemsFix(
	problems: readonly GraphemeProblem[],
	cc: CharacterClass,
	flags: ReadonlyFlags,
): null | string {
	if (cc.negate) {
		// we can't fix a negated character class
		return null;
	}

	if (
		!problems.every(
			(p) =>
				p.start === p.elements[0].start &&
				p.end === p.elements[p.elements.length - 1].end,
		)
	) {
		// the graphemes don't line up with character class elements
		return null;
	}

	// The prefix of graphemes
	const prefixGraphemes = problems.map((p) => p.grapheme);

	// The rest of the character class
	let ccRaw = cc.raw;
	for (let i = problems.length - 1; i >= 0; i--) {
		const { end, start } = problems[i];
		ccRaw = ccRaw.slice(0, start - cc.start) + ccRaw.slice(end - cc.start);
	}

	if (flags.unicodeSets) {
		const prefix = prefixGraphemes.join("|");
		return `[\\q{${prefix}}${ccRaw.slice(1, -1)}]`;
	}

	if (ccRaw.startsWith("[^")) {
		ccRaw = `[\\${ccRaw.slice(1)}`;
	}

	const prefix = prefixGraphemes.sort((a, b) => b.length - a.length).join("|");
	let fix = prefix;
	let singleAlternative = problems.length === 1;
	if (ccRaw !== "[]") {
		fix += `|${ccRaw}`;
		singleAlternative = false;
	}

	if (singleAlternative && cc.parent.type === "Alternative") {
		return fix;
	}

	if (cc.parent.type === "Alternative" && cc.parent.elements.length === 1) {
		// The character class is the only
		return fix;
	}

	return `(?:${fix})`;
}

export const rule = createPatternRule({
	create(context) {
		function makeFix(
			fix: Rule.ReportFixer,
			messageId: string,
			data?: Record<string, string>,
		): Partial<Rule.ReportDescriptorOptions> {
			return {
				suggest: [{ data, fix, messageId }],
			};
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, patternSource } =
				patternContext;
			const isWrittenRaw = (character: Character) =>
				!isEscapeSequence(character.raw) &&
				!patternSource.getSourceText(character)?.startsWith("\\");

			return {
				onCharacterClassEnter(ccNode) {
					const problems = getGraphemeProblems(ccNode, flags, isWrittenRaw);
					if (problems.length === 0) {
						return;
					}

					const range: PatternRange = {
						end: problems[problems.length - 1].end,
						start: problems[0].start,
					};
					const fix = getGraphemeProblemsFix(problems, ccNode, flags);

					const graphemes = problems.map((p) => mention(p.grapheme)).join(", ");

					context.report({
						data: {
							graphemes,
							unit:
								flags.unicode || flags.unicodeSets
									? "code points"
									: "char codes",
						},
						loc: getPatternLocation(range),
						messageId: "characterClass",
						node,
						...makeFix(
							fixReplaceNode(ccNode, () => fix),
							"fixCharacterClass",
							{ graphemes },
						),
					});
				},
				onQuantifierEnter(qNode) {
					if (
						qNode.element.type !== "Character" ||
						isEscapeSequence(qNode.element.raw)
					) {
						return;
					}

					const grapheme = getGraphemeBeforeQuant(qNode);

					const problem = getProblem(grapheme, flags);
					const graphemeStart = qNode.element.end - grapheme.length;

					// Finding how characters are written is slower, so it's left until there's a problem
					if (
						problem === null ||
						[...qNode.parent.elements, qNode.element].some(
							(element) =>
								element.type === "Character" &&
								element.start >= graphemeStart &&
								element.end <= qNode.element.end &&
								!isWrittenRaw(element),
						)
					) {
						return;
					}

					context.report({
						data: {
							grapheme: mention(grapheme),
							last: mentionChar(qNode.element),
						},
						loc: getPatternLocation(qNode),
						messageId: `quantifier${problem}`,
						node,
						...makeFix(
							(fixer) => {
								const range = patternSource.getReplaceRange({
									end: qNode.element.end,
									start: qNode.element.end - grapheme.length,
								});
								if (!range) {
									return null;
								}

								return range.replace(fixer, `(?:${grapheme})`);
							},
							"fixQuantifier",
							{ grapheme: mention(grapheme) },
						),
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
			description:
				"Disallow multi-code-point characters in character classes and quantifiers.",
		},
		hasSuggestions: true,
		messages: {
			characterClass:
				"The character(s) {{ graphemes }} are all represented using multiple {{ unit }}.",
			quantifierMulti:
				"The character {{ grapheme }} is represented using multiple Unicode code points. The quantifier only applies to the last code point {{ last }} and not to the whole character.",
			quantifierSurrogate:
				"The character {{ grapheme }} is represented using a surrogate pair. The quantifier only applies to the tailing surrogate {{ last }} and not to the whole character.",

			// suggestions

			fixCharacterClass:
				"Move the character(s) {{ graphemes }} outside the character class.",
			fixQuantifier: "Wrap a group around {{ grapheme }}.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-misleading-unicode-character",
});
