import type { ReadonlyFlags } from "regexp-ast-analysis";

import { CharSet } from "refa";
import {
	hasSomeDescendant,
	isEmptyBackreference,
	toCache,
	toCharSet,
	toUnicodeSet,
} from "regexp-ast-analysis";

import type {
	Alternative,
	CharacterClass,
	CharacterClassElement,
	CharacterSet,
	Element,
	ExpressionCharacterClass,
	Node,
	Pattern,
	StringAlternative,
} from "./ast.ts";

import { parsePattern } from "../patterns/parse.ts";
import { assertNever, cachedFn } from "./util.ts";

/**
 * Returns flags equivalent to the given flags but with the `i` flag set.
 */
export const getIgnoreCaseFlags = cachedFn(
	(flags: ReadonlyFlags): ReadonlyFlags => {
		return flags.ignoreCase ? flags : toCache({ ...flags, ignoreCase: true });
	},
);

/**
 * Returns flags equivalent to the given flags but without the `i` flag set.
 */
const getCaseSensitiveFlags = cachedFn(
	(flags: ReadonlyFlags): ReadonlyFlags => {
		return flags.ignoreCase === false
			? flags
			: toCache({ ...flags, ignoreCase: false });
	},
);

/** Characters that have another case, such as a and A, but not 1. */
const getCasedCharacters = cachedFn((flags: ReadonlyFlags): CharSet => {
	const pattern = parsePattern(String.raw`\p{Changes_When_Casemapped}`, "u");
	const all = toUnicodeSet(
		pattern!.alternatives[0].elements[0] as CharacterSet,
		{ unicode: true },
	).chars;

	return flags.unicode || flags.unicodeSets
		? all
		: CharSet.empty(0xffff).union(
				all.ranges
					.filter((range) => range.min <= 0xffff)
					.map((range) => ({
						max: Math.min(range.max, 0xffff),
						min: range.min,
					})),
			);
});

/** Whether an element can match a character that has another case. */
function canMatchCased(
	element: Element,
	flags: ReadonlyFlags,
	seen = new Set<Element>([element]),
): boolean {
	const cased = getCasedCharacters(flags);

	return hasSomeDescendant(
		element,
		(node) => {
			switch (node.type) {
				case "Backreference":
					return [node.resolved]
						.flat()
						.some(
							(group) =>
								!seen.has(group) &&
								canMatchCased(group, flags, seen.add(group)),
						);
				case "Character":
				case "CharacterClass":
				case "CharacterSet":
				case "ExpressionCharacterClass": {
					const set = toUnicodeSet(node, flags);

					// strings such as \q{ab} are rare, so they're assumed to have cased characters
					return !set.accept.isEmpty || !set.chars.isDisjointWith(cased);
				}

				default:
					return false;
			}
		},
		(node) =>
			node.type !== "CharacterClass" &&
			node.type !== "ExpressionCharacterClass",
	);
}

/**
 * Returns whether the given element **will not** behave the same with or
 * without the `i` flag.
 *
 * `wholeCharacterClass` is whether character classes will be checked as a
 * whole or as a list of character class elements.
 *
 * If `false`, then the character class is case-variant if any of its elements
 * is case-variant.
 *
 * Examples:
 * - `wholeCharacterClass: true`: `isCaseVariant(/[a-zA-Z]/) -> false`
 * - `wholeCharacterClass: false`: `isCaseVariant(/[a-zA-Z]/) -> true`
 */
export function isCaseVariant(
	element:
		Alternative | CharacterClassElement | Element | Pattern | StringAlternative,
	flags: ReadonlyFlags,
	wholeCharacterClass = true,
): boolean {
	const unicodeLike = !!flags.unicode || !!flags.unicodeSets;

	const iSet = getIgnoreCaseFlags(flags);
	const iUnset = getCaseSensitiveFlags(flags);

	/** Whether the given character class element is case variant */
	function ccElementIsCaseVariant(
		e:
			| CharacterClass
			| CharacterClassElement
			| CharacterSet
			| ExpressionCharacterClass["expression"]
			| StringAlternative,
	): boolean {
		switch (e.type) {
			case "Character":
				// case-variant characters will accept > 1 characters
				return toCharSet(e, iSet).size !== 1;

			case "CharacterClassRange":
				return !toCharSet(e, iSet).equals(toCharSet(e, iUnset));

			case "CharacterSet":
				switch (e.kind) {
					case "property":
						// just check for equality
						return !toUnicodeSet(e, iSet).equals(toUnicodeSet(e, iUnset));
					case "word":
						// \w which is case-variant in Unicode mode
						return unicodeLike;
					default:
						// all other character sets are case-invariant
						return false;
				}

			case "CharacterClass":
				if (!wholeCharacterClass) {
					return e.elements.some(ccElementIsCaseVariant);
				}

				// just check for equality
				return !toUnicodeSet(e, iSet).equals(toUnicodeSet(e, iUnset));

			case "ClassIntersection":
			case "ClassSubtraction":
				return !toUnicodeSet(e, iSet).equals(toUnicodeSet(e, iUnset));
			case "ClassStringDisjunction":
				if (!wholeCharacterClass) {
					return e.alternatives.some(ccElementIsCaseVariant);
				}

				// just check for equality
				return !toUnicodeSet(e, iSet).equals(toUnicodeSet(e, iUnset));

			case "ExpressionCharacterClass":
				return ccElementIsCaseVariant(e.expression);

			case "StringAlternative":
				return e.elements.some(ccElementIsCaseVariant);

			default:
				return assertNever(e);
		}
	}

	return hasSomeDescendant(
		element,
		(d) => {
			switch (d.type) {
				case "Assertion":
					// \b and \B are defined in terms of \w which is
					// case-variant in Unicode mode
					return unicodeLike && d.kind === "word";

				case "Backreference":
					// With the i flag, these also match what their group captured in
					// another case, even if the group itself isn't case variant
					return (
						!isEmptyBackreference(d, flags) &&
						[d.resolved].flat().some((group) => canMatchCased(group, iUnset))
					);

				case "Character":
				case "CharacterClass":
				case "CharacterClassRange":
				case "CharacterSet":
				case "ClassIntersection":
				case "ClassStringDisjunction":
				case "ClassSubtraction":
				case "ExpressionCharacterClass":
				case "StringAlternative":
					return ccElementIsCaseVariant(d);

				default:
					return false;
			}
		},
		(d) => {
			// don't go into character classes and ranges
			return (
				d.type !== "CharacterClass" &&
				d.type !== "CharacterClassRange" &&
				d.type !== "ExpressionCharacterClass" &&
				d.type !== "ClassStringDisjunction"
			);
		},
	);
}

/**
 * Whether arkregex's types for the i flag, which use Uppercase and Lowercase, differ
 * from what the flag matches for some character, as with ß, which i doesn't change
 * but Uppercase makes SS, and σ, which i also matches with ς. Then adding or removing
 * the flag, or merging case variants, would change the types.
 */
export function hasTypeCaseMismatch(node: Node, flags: ReadonlyFlags) {
	const ignoreCaseFlags = getIgnoreCaseFlags(flags);

	return hasSomeDescendant(node, (descendant) => {
		if (descendant.type !== "Character") {
			return false;
		}

		const char = String.fromCodePoint(descendant.value);

		// arkregex reads patterns by UTF-16 unit, so its types give astral letters,
		// such as 𐐀, no cases, though i matches them with u or v
		if (
			(flags.unicode || flags.unicodeSets) &&
			descendant.value > 0xffff &&
			(char.toLowerCase() !== char || char.toUpperCase() !== char)
		) {
			return true;
		}

		// arkregex's types give Lowercase<char> | Uppercase<char>, which leaves out
		// letters in title case such as ǅ, and with u or v the third case of k and s
		const typed =
			(flags.unicode || flags.unicodeSets) &&
			threeCaseFamilies.has(descendant.value)
				? new Set(
						[...(threeCaseFamilies.get(descendant.value) ?? [])].map((value) =>
							String.fromCodePoint(value),
						),
					)
				: new Set([char.toLowerCase(), char.toUpperCase()]);
		const folded = toUnicodeSet(descendant, ignoreCaseFlags).chars;
		const foldedSize = folded.ranges.reduce(
			(size, { max, min }) => size + max - min + 1,
			0,
		);

		return (
			foldedSize !== typed.size ||
			[...typed].some(
				(variant) =>
					Array.from(variant).length !== 1 ||
					!folded.has(variant.codePointAt(0) ?? -1),
			)
		);
	});
}

const kFamily = [0x4b, 0x6b, 0x212a];
const sFamily = [0x53, 0x73, 0x17f];
const threeCaseFamilies = new Map([
	...kFamily.map((value) => [value, kFamily] as const),
	...sFamily.map((value) => [value, sFamily] as const),
]);

/** How many cased characters arkregex's types list case variants of for the i flag. */
const maximumTypedCaseVariants = 6;

/**
 * Whether arkregex's types would give up on case variants with the i flag, which they
 * only list for the first few cased characters and classes, typing the rest as string.
 */
export function exceedsTypedCaseVariants(node: Node) {
	let count = 0;

	hasSomeDescendant(
		node,
		(descendant) => {
			if (
				(descendant.type === "Character" &&
					descendant.parent.type !== "CharacterClass" &&
					descendant.parent.type !== "CharacterClassRange" &&
					isCased(descendant.value)) ||
				(descendant.type === "CharacterClass" &&
					hasSomeDescendant(
						descendant,
						(inner) => inner.type === "Character" && isCased(inner.value),
					))
			) {
				count++;
			}

			return count > maximumTypedCaseVariants;
		},
		(descendant) => descendant.type !== "CharacterClass",
	);

	return count > maximumTypedCaseVariants;
}

/** Whether a character has case variants, which arkregex's types list for i. */
export function isCased(value: number) {
	const char = String.fromCodePoint(value);

	return char.toLowerCase() !== char.toUpperCase();
}
