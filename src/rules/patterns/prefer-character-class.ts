import type { Position, SourceLocation } from "estree";
import type { CharSet } from "refa";
import type { FirstConsumedChar, ReadonlyFlags } from "regexp-ast-analysis";

import {
	getFirstConsumedChar,
	getMatchingDirection,
	toUnicodeSet,
} from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	Character,
	CharacterClass,
	CharacterClassElement,
	CharacterSet,
	ExpressionCharacterClass,
	Group,
	LookaroundAssertion,
	Node,
	Pattern,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import {
	definePatternVisitor,
	mightCreateNewElement,
} from "../../analysis/context.ts";
import { RESERVED_DOUBLE_PUNCTUATOR_CHARS } from "../../analysis/syntax.ts";
import { assertNever } from "../../analysis/util.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Find the first index of an element that satisfies the given condition.
 */
function findIndex<T>(
	arr: readonly T[],
	condFn: (item: T, index: number) => boolean,
): number {
	return arr.findIndex(condFn);
}

/**
 * Find the last index of an element that satisfies the given condition.
 */
type CharElementArray = Readonly<CharacterClassElement>[];

type NodeWithAlternatives =
	CapturingGroup | Group | LookaroundAssertion | Pattern;

type ParsedAlternative = ParsedCharAlternative | ParsedNonCharAlternative;
interface ParsedCharAlternative {
	readonly char: CharSet;
	readonly elements: CharElementArray;
	readonly isCharacter: true;
	/** Whether merging made pieces into new escapes, as in [\x41] from \x|4|1. */
	readonly joinsElements?: boolean;
	readonly raw: string;
}
interface ParsedNonCharAlternative {
	readonly firstChar: FirstConsumedChar;
	readonly isCharacter: false;
	readonly raw: string;
}

type RawAlternative = RawCharAlternative | RawNonCharAlternative;
interface RawCharAlternative {
	readonly alternative: Alternative;
	readonly char: CharSet;
	readonly element:
		Character | CharacterClass | CharacterSet | ExpressionCharacterClass;
	readonly isCharacter: true;
}
interface RawNonCharAlternative {
	readonly alternative: Alternative;
	readonly isCharacter: false;
}
function findLastIndex<T>(
	arr: readonly T[],
	condFn: (item: T, index: number) => boolean,
): number {
	for (let i = arr.length - 1; i >= 0; i--) {
		if (condFn(arr[i], i)) {
			return i;
		}
	}

	return -1;
}

/**
 * Returns the string representation of the given character class elements in a character class.
 */
function elementsToCharacterClass(elements: CharElementArray) {
	// This won't do any optimization.
	// Its ONLY job is to generate a valid character class from the given elements.
	// Optimizations can be done by another rule.

	const parts: string[] = [];

	elements.forEach((e) => {
		switch (e.type) {
			case "Character":
				if (e.raw === "-") {
					parts.push("\\-");
				} else if (e.raw === "]") {
					parts.push("\\]");
				} else {
					parts.push(e.raw);
				}

				break;

			case "CharacterClass":
			case "CharacterClassRange":
			case "CharacterSet":
			case "ClassStringDisjunction":
			case "ExpressionCharacterClass":
				parts.push(e.raw);
				break;

			default:
				assertNever(e);
		}
	});

	if (parts.length > 0 && parts[0].startsWith("^")) {
		parts[0] = `\\${parts[0]}`;
	}

	// escape double punctuators for v flag
	for (let i = 1; i < parts.length; i++) {
		const prev = parts[i - 1];
		const curr = parts[i];

		const pChar = prev.slice(-1);
		const cChar = curr[0];
		if (
			RESERVED_DOUBLE_PUNCTUATOR_CHARS.has(cChar) &&
			cChar === pChar &&
			!prev.endsWith(`\\${pChar}`)
		) {
			parts[i - 1] = `${prev.slice(0, -1)}\\${pChar}`;
		}
	}

	const joinsElements = parts.some((part, i) => {
		// Escapes are short, so the pieces just before are enough, as in \, c and 0-9
		// for \c0. Starting at a piece keeps the backslashes before them paired.
		let before = "";
		for (let j = i - 1; j >= 0 && before.length < 32; j--) {
			before = parts[j] + before;
		}

		return !!before && mightCreateNewElement(before, part, true);
	});

	return { joinsElements, raw: `[${parts.join("")}]` };
}

/**
 * Given alternatives, this will return an array in which each alternative is categorized by whether it contains only a
 * single character (that can be combined with other characters in a character class) or not.
 */
function categorizeRawAlts(
	alternatives: readonly Alternative[],
	flags: ReadonlyFlags,
): RawAlternative[] {
	return alternatives.map((alternative): RawAlternative => {
		if (alternative.elements.length === 1) {
			const element = alternative.elements[0];
			if (
				element.type === "Character" ||
				element.type === "CharacterClass" ||
				element.type === "CharacterSet" ||
				element.type === "ExpressionCharacterClass"
			) {
				const set = toUnicodeSet(element, flags);
				// arkregex infers halves of emoji for classes that have them
				const isAstral = element.type === "Character" && element.value > 0xffff;
				if (set.accept.isEmpty && !isAstral) {
					return {
						alternative,
						char: set.chars,
						element,
						isCharacter: true,
					};
				}
			}
		}

		return {
			alternative,
			isCharacter: false,
		};
	});
}

/**
 * Returns whether the given set contains a character class.
 */
function containsCharacterClass(alts: readonly RawAlternative[]): boolean {
	for (const alt of alts) {
		if (alt.isCharacter && alt.alternative.elements.length === 1) {
			const e = alt.alternative.elements[0];
			if (e.type === "CharacterClass" && !e.negate) {
				return true;
			}
		}
	}

	return false;
}

/**
 * Tries to convert the given element into character class elements.
 *
 * The returned array may be empty.
 */
function toCharacterClassElement(
	element: RawCharAlternative["element"],
): CharElementArray | null {
	switch (element.type) {
		case "Character":
			return [element];

		case "CharacterClass":
			if (element.negate) {
				if (element.unicodeSets) {
					return [element];
				}

				// we can't (easily) combine negated character classes without the v flag
				return null;
			}

			return element.elements;

		case "CharacterSet":
			if (element.kind === "any") {
				// normal dot is not possible (it technically is but it's complicated)
				return null;
			}

			return [element];

		case "ExpressionCharacterClass":
			return [element];

		default:
			return assertNever(element);
	}
}

/**
 * Parses the given raw alternatives.
 */
function parseRawAlts(
	alternatives: readonly RawAlternative[],
	flags: ReadonlyFlags,
): ParsedAlternative[] {
	return alternatives.map((a): ParsedAlternative => {
		if (a.isCharacter) {
			const elements = toCharacterClassElement(a.element);
			if (elements) {
				return {
					char: a.char,
					elements,
					isCharacter: true,
					raw: a.alternative.raw,
				};
			}
		}

		return {
			firstChar: getFirstConsumedChar(
				a.alternative,
				getMatchingDirection(a.alternative),
				flags,
			),
			isCharacter: false,
			raw: a.alternative.raw,
		};
	});
}

/**
 * Tries to merge as many character alternatives as possible.
 */
function optimizeCharacterAlts(alternatives: ParsedAlternative[]): void {
	/**
	 * The actual merge implementation.
	 */
	function merge(
		a: ParsedCharAlternative,
		b: ParsedCharAlternative,
	): ParsedCharAlternative {
		const elements = [...a.elements, ...b.elements];
		// Merging many alternatives would rebuild the class each time, so it's built when read
		let built: ReturnType<typeof elementsToCharacterClass> | undefined;
		const build = () => (built ??= elementsToCharacterClass(elements));

		return {
			char: a.char.union(b.char),
			elements,
			isCharacter: true,
			get joinsElements() {
				return build().joinsElements;
			},
			get raw() {
				return build().raw;
			},
		};
	}

	// Here's how the merge algorithm works:
	//
	// We go through all alternatives from left to right. If we find a character alternative A, we will merge all
	// following character alternatives into it until
	// 1) we find a non-character alternative with a first character that can be the empty string,
	// 2) we find a non-character alternative B such that the union of first character in B is the "all" set, or
	// 3) we find a character alternative C such that C is not disjoint with the union of all the first characters
	//    of all non-character alternatives between A and C.
	//
	// This re-ordering approach has the following properties:
	// a) It keeps the order of non-character alternatives and the order of character alternatives intact.
	// b) It runs in O(n) with n being the number of alternatives.

	for (let i = 0; i < alternatives.length - 1; i++) {
		let curr = alternatives[i];
		if (!curr.isCharacter) {
			continue;
		}

		/**
		 * The union of all character sets a char alternative has to be disjoint with in order to be moved.
		 */
		let nonCharTotal: CharSet | undefined = undefined;
		for (let j = i + 1; j < alternatives.length; j++) {
			const far = alternatives[j];
			if (far.isCharacter) {
				// character alternative
				if (
					nonCharTotal === undefined ||
					far.char.isDisjointWith(nonCharTotal)
				) {
					curr = merge(curr, far);
					alternatives.splice(j, 1);
					j--;
				} else {
					break;
				}
			} else {
				// non-character alternative
				if (!far.firstChar.empty) {
					if (nonCharTotal === undefined) {
						nonCharTotal = far.firstChar.char;
					} else {
						nonCharTotal = nonCharTotal.union(far.firstChar.char);
					}

					if (nonCharTotal.isAll) {
						// Since, it's impossible for any non-empty character set to be disjoint with the "all" set,
						// we can stop right here.
						break;
					}
				} else {
					// this means that the `far` alternative accepts the empty word.
					// Since we don't know what comes after the alternative, we have to assume that it may be any
					// character, meaning that `nonCharTotal` will be set to the "all" character set.
					break;
				}
			}
		}

		alternatives[i] = curr;
	}
}

/**
 * Return whether all character alternatives are disjoint with each other.
 */
function findNonDisjointAlt(
	alternatives: readonly ParsedAlternative[],
): null | ParsedCharAlternative {
	let total: CharSet | undefined = undefined;
	for (const a of alternatives) {
		if (a.isCharacter) {
			if (total === undefined) {
				total = a.char;
			} else {
				if (!total.isDisjointWith(a.char)) {
					return a;
				}

				total = total.union(a.char);
			}
		}
	}

	return null;
}

/**
 * Returns where the given alternative can accept any character.
 */
function totalIsAll(alternatives: readonly RawAlternative[]): boolean {
	let total: CharSet | undefined = undefined;
	for (const a of alternatives) {
		if (a.isCharacter) {
			if (total === undefined) {
				total = a.char;
			} else {
				total = total.union(a.char);
			}
		}
	}

	return !!total?.isAll;
}

/**
 * Returns the content prefix and suffix of the given parent node.
 */
function getParentPrefixAndSuffix(
	parent: NodeWithAlternatives,
): [string, string] {
	switch (parent.type) {
		case "Assertion":
			return [
				`(?${parent.kind === "lookahead" ? "" : "<"}${
					parent.negate ? "!" : "="
				}`,
				")",
			];

		case "CapturingGroup":
			if (parent.name !== null) {
				return [`(?<${parent.name}>`, ")"];
			}

			return ["(", ")"];

		case "Group":
			return ["(?:", ")"];

		case "Pattern":
			return ["", ""];

		default:
			return assertNever(parent);
	}
}

/**
 * Returns the minimum position.
 */
function minPos(a: Position, b: Position): Position {
	if (a.column < b.column) {
		return a;
	} else if (b.column < a.column) {
		return b;
	}

	return a.line < b.line ? a : b;
}

/**
 * Returns the maximum position.
 */
function maxPos(a: Position, b: Position): Position {
	if (a.column > b.column) {
		return a;
	} else if (b.column > a.column) {
		return b;
	}

	return a.line > b.line ? a : b;
}

export const rule = createPatternRule({
	create(context) {
		const minCharacterAlternatives: number =
			getOptions(context).minAlternatives ?? 3;

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, patternSource } =
				patternContext;

			// arkregex rejects character classes without strictNullChecks
			if (patternSource.rejectsClasses()) {
				return {};
			}

			/**
			 * Replaces the alternatives of the given node with the given
			 * new alternatives.
			 */
			function fixReplaceAlternatives(
				n: NodeWithAlternatives,
				newAlternatives: string,
			) {
				const [prefix, suffix] = getParentPrefixAndSuffix(n);
				return fixReplaceNode(n, prefix + newAlternatives + suffix);
			}

			/**
			 * Returns the combined location of the locations of the given
			 * elements.
			 */
			function unionRegexpLocations(elements: Node[]): SourceLocation {
				let { end, start } = getPatternLocation(elements[0]);

				for (let i = 1; i < elements.length; i++) {
					const other = getPatternLocation(elements[1]);
					start = minPos(start, other.start);
					end = maxPos(end, other.end);
				}

				return { end, start };
			}

			function process(n: NodeWithAlternatives): void {
				if (n.alternatives.length < 2) {
					// we need at least 2 alternatives with characters to make this work
					return;
				}

				const alts = categorizeRawAlts(n.alternatives, flags);
				const characterAltsCount = alts.filter((a) => a.isCharacter).length;

				if (characterAltsCount < 2) {
					// we need at least 2 character alternatives
					return;
				}

				if (alts.every((a) => a.isCharacter) && totalIsAll(alts)) {
					// This is the special case where:
					// 1) all alternatives are characters,
					// 2) there are at least 2 alternatives, and
					// 3) the union of all alternatives accepts all characters.

					context.report({
						fix: fixReplaceAlternatives(n, "[^]"),
						loc: getPatternLocation(n),
						messageId: "unexpected",
						node,
					});
					return;
				}

				// This is the general case:
				// We have both character and non-character alternatives. The following will try to merge character
				// alternatives and might even re-order alternatives to do so.
				//
				// We will only try to optimize alternatives if
				// 1) there are >= 3 character alternatives, or
				// 2) the characters of the character alternatives are not disjoint, or
				// 3) the union of all character alternatives is the "all" set.

				const parsedAlts = parseRawAlts(alts, flags);

				if (
					characterAltsCount >= minCharacterAlternatives ||
					containsCharacterClass(alts) ||
					totalIsAll(alts) ||
					findNonDisjointAlt(parsedAlts)
				) {
					optimizeCharacterAlts(parsedAlts);

					if (parsedAlts.length !== alts.length) {
						// Something (don't know what exactly) was changed

						// Try to narrow down the range of which alternatives changed as much as possible.
						// This won't change that we replace the whole element but it will give a lot more precise error
						// messages for elements with many alternatives.
						const firstChanged = findIndex(
							parsedAlts,
							(a, i) => a.raw !== n.alternatives[i].raw,
						);
						const lastChanged = findLastIndex(parsedAlts, (a, i) => {
							const index = n.alternatives.length + i - parsedAlts.length;
							return a.raw !== n.alternatives[index].raw;
						});
						const changedNodes = [
							n.alternatives[firstChanged],
							n.alternatives[
								n.alternatives.length + lastChanged - parsedAlts.length
							],
						];

						context.report({
							fix: parsedAlts.some((a) => a.isCharacter && a.joinsElements)
								? null
								: fixReplaceAlternatives(
										n,
										parsedAlts.map((a) => a.raw).join("|"),
									),
							loc: unionRegexpLocations(changedNodes),
							messageId: "unexpected",
							node,
						});
					}
				}
			}

			return {
				onAssertionEnter(aNode) {
					if (aNode.kind === "lookahead" || aNode.kind === "lookbehind") {
						process(aNode);
					}
				},
				onCapturingGroupEnter: process,
				onGroupEnter: process,
				onPatternEnter: process,
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		defaultOptions: [{ minAlternatives: 3 }],
		docs: {
			description:
				"Prefer character classes over alternatives of single characters.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected:
				"Unexpected disjunction of single-element alternatives. Use character class '[...]' instead.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					minAlternatives: {
						description:
							"How many alternatives of single characters there need to be to report them.",
						minimum: 2,
						type: "integer",
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "prefer-character-class",
});
