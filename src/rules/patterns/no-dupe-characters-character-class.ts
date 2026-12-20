import type { CharRange, CharSet } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { JS } from "refa";
import { toCharSet, toUnicodeSet } from "regexp-ast-analysis";

import type {
	AnyCharacterSet,
	Character,
	CharacterClass,
	CharacterClassElement,
	CharacterClassRange,
	CharacterSet,
	ClassStringDisjunction,
	EscapeCharacterSet,
	ExpressionCharacterClass,
	UnicodePropertyCharacterSet,
	UnicodeSetsCharacterClass,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import {
	definePatternVisitor,
	fixRemoveCharacterClassElement,
} from "../../analysis/context.ts";
import { mentionChar } from "../../analysis/mention.ts";
import { assertValidFlags, toCharSetSource } from "../../analysis/refa.ts";
import { assertNever } from "../../analysis/util.ts";
import { createPatternRule } from "../../utils.ts";

interface Grouping {
	characterRanges: CharacterClassRange[];
	characters: Character[];
	characterSetAndClasses: (
		| ClassStringDisjunction
		| EscapeCharacterSet
		| ExpressionCharacterClass
		| UnicodePropertyCharacterSet
		| UnicodeSetsCharacterClass
	)[];
	duplicates: {
		duplicate: CharacterClassElement;
		element: CharacterClassElement;
	}[];
}

/**
 * Grouping the given character class elements.
 * @param elements The elements to grouping.
 */
function groupElements(
	elements: CharacterClassElement[],
	flags: ReadonlyFlags,
): Grouping {
	const duplicates: Grouping["duplicates"] = [];
	const characters = new Map<number, Character>();
	const characterRanges = new Map<string, CharacterClassRange>();
	const characterSetAndClasses = new Map<
		string,
		| ClassStringDisjunction
		| EscapeCharacterSet
		| ExpressionCharacterClass
		| UnicodePropertyCharacterSet
		| UnicodeSetsCharacterClass
	>();

	/**
	 * If the given element is a duplicate of another element, it will be added
	 * to the the duplicates array. Otherwise, it will be added to the given
	 * group.
	 */
	function addToGroup<K, V extends CharacterClassElement>(
		group: Map<K, V>,
		key: K,
		element: V,
	) {
		const current = group.get(key);
		if (current !== undefined) {
			duplicates.push({ duplicate: element, element: current });
		} else {
			group.set(key, element);
		}
	}

	for (const e of elements) {
		if (e.type === "Character") {
			const charSet = toCharSet(e, flags);
			const key = charSet.ranges[0].min;
			addToGroup(characters, key, e);
		} else if (e.type === "CharacterClassRange") {
			const charSet = toCharSet(e, flags);
			const key = buildRangeKey(charSet);
			addToGroup(characterRanges, key, e);
		} else if (
			e.type === "CharacterSet" ||
			e.type === "CharacterClass" ||
			e.type === "ClassStringDisjunction" ||
			e.type === "ExpressionCharacterClass"
		) {
			const key = e.raw;
			addToGroup(characterSetAndClasses, key, e);
		} else {
			assertNever(e);
		}
	}

	return {
		characterRanges: [...characterRanges.values()],
		characters: [...characters.values()],
		characterSetAndClasses: [...characterSetAndClasses.values()],
		duplicates,
	};

	function buildRangeKey(rangeCharSet: CharSet) {
		return rangeCharSet.ranges
			.map((r) => String.fromCodePoint(r.min, r.max))
			.join(",");
	}
}

/**
 * Returns whether the given character is within the bounds of the given char range.
 */
function inRange({ max, min }: CharRange, char: number): boolean {
	return min <= char && char <= max;
}

export const rule = createPatternRule({
	create(context) {
		/**
		 * Report a duplicate element.
		 */
		function reportDuplicate(
			patternContext: PatternContext,
			duplicate: CharacterClassElement,
			element: CharacterClassElement,
		) {
			const { getPatternLocation, node } = patternContext;

			if (duplicate.raw === element.raw) {
				context.report({
					data: {
						duplicate: mentionChar(duplicate),
					},
					fix: fixRemoveCharacterClassElement(patternContext, duplicate),
					loc: getPatternLocation(duplicate),
					messageId: "duplicate",
					node,
				});
			} else {
				context.report({
					data: {
						duplicate: mentionChar(duplicate),
						element: mentionChar(element),
					},
					fix: fixRemoveCharacterClassElement(patternContext, duplicate),
					loc: getPatternLocation(duplicate),
					messageId: "duplicateNonObvious",
					node,
				});
			}
		}

		/**
		 * Reports that the elements intersect.
		 */
		function reportOverlap(
			{ getPatternLocation, node }: PatternContext,
			element: CharacterClassRange,
			intersectElement: CharacterClassElement,
			overlap: string,
		) {
			context.report({
				data: {
					elementA: mentionChar(element),
					elementB: mentionChar(intersectElement),
					overlap,
				},
				loc: getPatternLocation(element),
				messageId: "overlap",
				node,
			});
		}

		/**
		 * Report the element included in the element.
		 */
		function reportSubset(
			patternContext: PatternContext,
			subsetElement: CharacterClassElement,
			element:
				| CharacterClassRange
				| ClassStringDisjunction
				| Exclude<CharacterSet, AnyCharacterSet>
				| ExpressionCharacterClass
				| UnicodeSetsCharacterClass,
		) {
			const { getPatternLocation, node } = patternContext;

			context.report({
				data: {
					element: mentionChar(element),
					subsetElement: mentionChar(subsetElement),
				},
				fix: fixRemoveCharacterClassElement(patternContext, subsetElement),
				loc: getPatternLocation(subsetElement),
				messageId: "subset",
				node,
			});
		}

		/**
		 * Report the element included in the element.
		 */
		function reportSubsetOfMany(
			patternContext: PatternContext,
			subsetElement: CharacterClassElement,
			elements: CharacterClassElement[],
		) {
			const { getPatternLocation, node } = patternContext;

			context.report({
				data: {
					elements: `'${elements
						.map((e) => e.raw)
						.join("")}' (${elements.map(mentionChar).join(", ")})`,
					subsetElement: mentionChar(subsetElement),
				},
				fix: fixRemoveCharacterClassElement(patternContext, subsetElement),
				loc: getPatternLocation(subsetElement),
				messageId: "subsetOfMany",
				node,
			});
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags } = patternContext;

			return {
				onCharacterClassEnter(ccNode: CharacterClass) {
					const {
						characterRanges,
						characters,
						characterSetAndClasses,
						duplicates,
					} = groupElements(ccNode.elements, flags);
					// Empty classes, as in [[]], are left to no-empty-character-class
					const elementsOtherThanCharacter = [
						...characterRanges,
						...characterSetAndClasses.filter(
							(element) => !toUnicodeSet(element, flags).isEmpty,
						),
					];

					// keep track of all reported subset elements
					const subsets = new Set<CharacterClassElement>();

					// report all duplicates
					for (const { duplicate, element } of duplicates) {
						reportDuplicate(patternContext, duplicate, element);
						subsets.add(duplicate);
					}

					// report characters that are already matched by some range or set
					for (const char of characters) {
						for (const other of elementsOtherThanCharacter) {
							if (toUnicodeSet(other, flags).chars.has(char.value)) {
								reportSubset(patternContext, char, other);
								subsets.add(char);
								break;
							}
						}
					}

					// report character ranges and sets that are already matched by some range or set
					for (const element of elementsOtherThanCharacter) {
						for (const other of elementsOtherThanCharacter) {
							if (element === other || subsets.has(other)) {
								continue;
							}

							if (
								toUnicodeSet(element, flags).isSubsetOf(
									toUnicodeSet(other, flags),
								)
							) {
								reportSubset(patternContext, element, other);
								subsets.add(element);
								break;
							}
						}
					}

					// character ranges and sets might be a subset of a combination of other elements
					// e.g. `b-d` is a subset of `a-cd-f`
					const characterTotal = toUnicodeSet(
						characters.filter((c) => !subsets.has(c)),
						flags,
					);
					for (const element of elementsOtherThanCharacter) {
						if (subsets.has(element)) {
							continue;
						}

						const totalOthers = characterTotal.union(
							...elementsOtherThanCharacter
								.filter((e) => !subsets.has(e) && e !== element)
								.map((e) => toUnicodeSet(e, flags)),
						);

						const elementCharSet = toUnicodeSet(element, flags);
						if (elementCharSet.isSubsetOf(totalOthers)) {
							const superSetElements = ccNode.elements
								.filter((e) => !subsets.has(e) && e !== element)
								.filter(
									(e) => !toUnicodeSet(e, flags).isDisjointWith(elementCharSet),
								);

							reportSubsetOfMany(patternContext, element, superSetElements);
							subsets.add(element);
						}
					}

					// report overlaps between ranges and sets
					// e.g. `a-f` and `d-g` overlap
					for (let i = 0; i < characterRanges.length; i++) {
						const range = characterRanges[i];
						if (subsets.has(range)) {
							continue;
						}

						for (let j = i + 1; j < elementsOtherThanCharacter.length; j++) {
							const other = elementsOtherThanCharacter[j];
							if (range === other || subsets.has(other)) {
								continue;
							}

							const intersection = toUnicodeSet(range, flags).intersect(
								toUnicodeSet(other, flags),
							);
							if (intersection.isEmpty) {
								continue;
							}

							// we are only interested in parts of the
							// intersection that contain the min/max of the
							// character range.
							// there is no point in reporting overlaps that can't be fixed.
							const interestingRanges =
								// Range and string never intersect, so we can only check `chars`.
								intersection.chars.ranges.filter(
									(r) =>
										inRange(r, range.min.value) || inRange(r, range.max.value),
								);

							// we might break the ignore case property here
							// (see GH #189).
							// to prevent this, we will create a new CharSet
							// using `createCharSet`
							assertValidFlags(flags);
							const interest = JS.createCharSet(interestingRanges, flags);

							if (!interest.isEmpty) {
								reportOverlap(
									patternContext,
									range,
									other,
									toCharSetSource(interest, flags),
								);
								break;
							}
						}
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description: "Disallow duplicate characters in character classes.",
		},
		fixable: "code",
		messages: {
			duplicate: "Unexpected duplicate {{duplicate}}.",
			duplicateNonObvious:
				"Unexpected duplicate. {{duplicate}} is a duplicate of {{element}}.",
			overlap:
				"Unexpected overlap of {{elementA}} and {{elementB}} was found '{{overlap}}'.",
			subset: "{{subsetElement}} is already included in {{element}}.",
			subsetOfMany:
				"{{subsetElement}} is already included by the elements {{elements}}.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-dupe-characters-character-class",
});
