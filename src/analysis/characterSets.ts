import type { ReadonlyFlags } from "regexp-ast-analysis";

import { toUnicodeSet } from "regexp-ast-analysis";

import type { CharacterClass, ExpressionCharacterClass } from "./ast.ts";

// regexp-ast-analysis's matchesAllCharacters and matchesNoCharacters ignore the negation of
// nested classes with the v flag, as in [^[^a--a]], so these compute the full set instead.

/** Whether a class matches every character, and only single characters. */
export function matchesAll(
	node: CharacterClass | ExpressionCharacterClass,
	flags: ReadonlyFlags,
) {
	const set = toUnicodeSet(node, flags);

	return set.chars.isAll && set.accept.isEmpty;
}

/** Whether a class can't match anything. */
export function matchesNothing(
	node: CharacterClass | ExpressionCharacterClass,
	flags: ReadonlyFlags,
) {
	return toUnicodeSet(node, flags).isEmpty;
}
