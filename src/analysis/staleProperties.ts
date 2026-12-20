import type { AST } from "@eslint-community/regexpp";
import type { CharSet } from "refa";

import { hasSomeDescendant, toUnicodeSet } from "regexp-ast-analysis";

const maxCodePoint = 0x10ffff;
const stale = new Map<string, boolean>();

/**
 * Whether a pattern uses a Unicode property that refa's data has differently
 * from the running engine, as in \p{L} with letters added in Unicode 16 and 17.
 * Then analysis of it isn't reliable, so changing the pattern could change its matches.
 */
export function hasStaleProperty(pattern: AST.Pattern) {
	return hasSomeDescendant(
		pattern,
		(node) =>
			node.type === "CharacterSet" &&
			node.kind === "property" &&
			// Properties of strings, as in \p{RGI_Emoji}, can't be listed from the engine
			(node.strings || isStale(node)),
	);
}

function getEngineRanges(source: string) {
	const regExp = new RegExp(`^${source}$`, "u");
	const ranges: { max: number; min: number }[] = [];

	for (let char = 0; char <= maxCodePoint; char++) {
		if (regExp.test(String.fromCodePoint(char))) {
			const last = ranges.at(-1);

			if (last?.max === char - 1) {
				last.max = char;
			} else {
				ranges.push({ max: char, min: char });
			}
		}
	}

	return ranges;
}

function isSame(chars: CharSet, source: string) {
	try {
		const engine = getEngineRanges(source);

		return (
			engine.length === chars.ranges.length &&
			engine.every(
				({ max, min }, i) =>
					chars.ranges[i].min === min && chars.ranges[i].max === max,
			)
		);
	} catch {
		// The engine doesn't know the property at all
		return false;
	}
}

function isStale(node: AST.CharacterUnicodePropertyCharacterSet) {
	const source = node.value
		? `\\p{${node.key}=${node.value}}`
		: `\\p{${node.key}}`;
	let cached = stale.get(source);

	if (cached === undefined) {
		cached = !isSame(
			toUnicodeSet(
				{ ...node, negate: false },
				{
					unicode: true,
				},
			).chars,
			source,
		);
		stale.set(source, cached);
	}

	return cached;
}
