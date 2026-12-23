import type { CharSet, DFA } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { JS } from "refa";

import type { PatternContext } from "./context.ts";

import { cachedFn } from "./util.ts";

/**
 * Create a `JS.RegexppAst` object as required by refa's `JS.Parser.fromAst`
 * method and `ParsedLiteral` interface of the scslre library.
 */
export function getJSRegexppAst(
	context: PatternContext,
	ignoreSticky = false,
): JS.RegexppAst {
	const { flags, flagsString, patternAst } = context;

	return {
		flags: {
			dotAll: flags.dotAll,
			end: NaN,
			global: flags.global,
			hasIndices: flags.hasIndices,
			ignoreCase: flags.ignoreCase,
			multiline: flags.multiline,
			parent: null,
			raw: flagsString,
			start: NaN,
			sticky: !ignoreSticky && flags.sticky,
			type: "Flags",
			unicode: flags.unicode,
			unicodeSets: flags.unicodeSets,
		},
		pattern: patternAst,
	};
}

/**
 * Creates a `JS.Parser` that uses all of Unicode for the v flag.
 * refa's own only does that for the u flag, but its character sets do for both.
 */
export function createParser(ast: JS.RegexppAst) {
	const parser = JS.Parser.fromAst(ast);

	return ast.flags.unicodeSets
		? Object.assign(parser, { maxCharacter: 0x10ffff })
		: parser;
}

/**
 * Returns a `JS.Parser` for the given regex context.
 */
export const getParser = cachedFn((context: PatternContext) =>
	createParser(getJSRegexppAst(context)),
);

/**
 * Asserts that the given flags are valid (no `u` and `v` flag together).
 * @param flags
 */
export function assertValidFlags(
	flags: ReadonlyFlags,
): asserts flags is JS.Flags {
	if (!JS.isFlags(flags)) {
		throw new Error(`Invalid flags: ${JSON.stringify(flags)}`);
	}
}

/**
 * Whether two minimized DFAs accept the same strings.
 *
 * refa's own `structurallyEqual` doesn't check which nodes loops go back to, so
 * it's wrong for some patterns, such as (?:aa)+ and aa+.
 */
export function isEqualDfa(left: DFA, right: DFA) {
	const pairs = new Map([[left.initial, right.initial]]);

	// This includes the pairs that are added along the way
	for (const [leftNode, rightNode] of pairs) {
		const leftOut = [...leftNode.out];
		const rightOut = [...rightNode.out];

		if (
			left.finals.has(leftNode) !== right.finals.has(rightNode) ||
			leftOut.length !== rightOut.length
		) {
			return false;
		}

		for (const [i, [leftRange, leftNext]] of leftOut.entries()) {
			const [rightRange, rightNext] = rightOut[i];

			if (
				leftRange.min !== rightRange.min ||
				leftRange.max !== rightRange.max ||
				(pairs.get(leftNext) ?? rightNext) !== rightNext
			) {
				return false;
			}

			pairs.set(leftNext, rightNext);
		}
	}

	return true;
}

/**
 * Returns a regexp literal source of the given char set or char.
 */
export function toCharSetSource(
	charSetOrChar: CharSet | number,
	flags: ReadonlyFlags,
): string {
	assertValidFlags(flags);
	let charSet;
	if (typeof charSetOrChar === "number") {
		charSet = JS.createCharSet([charSetOrChar], flags);
	} else {
		charSet = charSetOrChar;
	}

	return JS.toLiteral(
		{
			elements: [{ characters: charSet, type: "CharacterClass" }],
			type: "Concatenation",
		},
		{ flags },
	).source;
}
