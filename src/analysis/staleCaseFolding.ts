import type { CharSet } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { hasSomeDescendant, toUnicodeSet } from "regexp-ast-analysis";

import type { Node } from "./ast.ts";

/**
 * Case variants that the running engine knows about but refa's Unicode data
 * doesn't: Unicode 15.1 added the first three, and 16 and 17 added the rest.
 * Each entry is two characters, then how many consecutive pairs follow from them.
 */
const stalePairRuns: [number, number, number][] = [
	[0x390, 0x1fd3, 1],
	[0x3b0, 0x1fe3, 1],
	[0xfb05, 0xfb06, 1],
	[0x19b, 0xa7dc, 1],
	[0x264, 0xa7cb, 1],
	[0x1c89, 0x1c8a, 1],
	[0xa7cc, 0xa7cd, 1],
	[0xa7ce, 0xa7cf, 1],
	[0xa7d2, 0xa7d3, 1],
	[0xa7d4, 0xa7d5, 1],
	[0xa7da, 0xa7db, 1],
	[0x10d50, 0x10d70, 22],
	[0x16ea0, 0x16ebb, 25],
];

const stalePairs = stalePairRuns.flatMap(([a, b, count]) =>
	Array.from({ length: count }, (_, i) => [a + i, b + i] as const),
);

/**
 * Whether a pattern has a character class or character that includes one of the
 * case variants refa doesn't know about without the other, as in /ƛ/i. Then
 * adding or removing the i flag, or the u flag under it, could change matches.
 */
export function hasStaleCaseFolding(node: Node, flags: ReadonlyFlags) {
	return hasSomeDescendant(
		node,
		(descendant) =>
			(descendant.type === "Character" ||
				descendant.type === "CharacterClass" ||
				descendant.type === "CharacterSet" ||
				descendant.type === "ExpressionCharacterClass") &&
			hasHalfPair(toUnicodeSet(descendant, flags).chars),
	);
}

function hasHalfPair(chars: CharSet) {
	return stalePairs.some(([a, b]) => chars.has(a) !== chars.has(b));
}
