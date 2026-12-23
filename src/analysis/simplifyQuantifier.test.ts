import type { AST } from "@eslint-community/regexpp";

import { RegExpParser, visitRegExpAST } from "@eslint-community/regexpp";
import { JS } from "refa";
import { describe, expect, it } from "vitest";

import { canSimplifyQuantifier } from "./simplifyQuantifier.ts";
import { parseFlags } from "./syntax.ts";

/** Checks the last quantifier with some text. */
function simplify(source: string, raw: string, flags: string) {
	const literal = new RegExpParser().parseLiteral(`/${source}/${flags}`);
	let quantifier: AST.Quantifier | undefined;

	visitRegExpAST(literal.pattern, {
		onQuantifierEnter(node) {
			if (node.raw === raw) {
				quantifier = node;
			}
		},
	});

	if (!quantifier) {
		throw new Error(`Couldn't find any quantifier for: ${raw}`);
	}

	const result = canSimplifyQuantifier(
		quantifier,
		parseFlags(flags),
		JS.Parser.fromAst(literal),
	);

	return result.canSimplify && result.dependencies.map((node) => node.raw);
}

describe(canSimplifyQuantifier, () => {
	it.each([
		["a*a?", "a?", "", ["a*"]],
		["(?:a|b)*a{1,2}", "a{1,2}", "", ["(?:a|b)*"]],
		["(?:ab)*(?:ab)?", "(?:ab)?", "", ["(?:ab)*"]],

		// Empty elements are skipped
		["a*(?:)a?", "a?", "", ["a*"]],
		["(?:a*(?:))a?", "a?", "", ["a*"]],

		// Groups
		["(?:a+|b[ab]*)a?", "a?", "", ["a+", "[ab]*"]],
		["a*(?:a?b)?", "a?", "", ["a*"]],

		// Quantified groups
		["(?:ba+){2}a?", "a?", "", ["(?:ba+){2}"]],
		["(?:ba+a?)+", "a?", "", ["a+"]],
		["[ab]*(?:(?:a?[ab]+)+)+", "a?", "", ["[ab]*", "[ab]+", "[ab]+"]],
		["a*(?:a?a*)+", "a?", "", ["a*", "a*"]],
		["[ab]*(?:a?b[ab]*)*", "a?", "", ["[ab]*", "[ab]*"]],
		[String.raw`(?:\ba+)+a?`, "a?", "", [String.raw`(?:\ba+)+`, "a+"]],

		// Lookarounds
		["a*(?=a?)", "a?", "", ["a*"]],
		["(?<=a?a*)", "a?", "", ["a*"]],
	])(
		"%s doesn't need all of %s with flags: %s",
		(source, raw, flags, expected) => {
			expect(simplify(source, raw, flags)).toEqual(expected);
		},
	);

	it.each([
		["a{2}", "a{2}", ""],
		["(?:){0,2}", "(?:){0,2}", ""],
		[String.raw`a*(?:\ba)?`, String.raw`(?:\ba)?`, ""],

		// Nothing's before it
		["a?", "a?", ""],
		["(?:a?)", "a?", ""],
		["(?:)a?", "a?", ""],
		["(?=a?)", "a?", ""],
		["(?<=a*a?)", "a?", ""],

		// What's before it isn't quantified enough
		["aa?", "a?", ""],
		[String.raw`(a*)\1a?`, "a?", ""],
		["a{2}a?", "a?", ""],
		["(?:b|a*)a?", "a?", ""],
		["(?:|a*)a?", "a?", ""],
		["(?:(?=a*))a?", "a?", ""],

		// What's before it doesn't match the same characters
		["b*a?", "a?", ""],
		["b*[ab]?", "[ab]?", ""],
		["(?:ab)*a?", "a?", ""],
		["(?:aa)+a?", "a?", ""],
		[String.raw`(?:\ba{2})+a*`, "a*", ""],
		["(?:ba*)*a?", "a?", ""],
		[String.raw`(?:\ba)*a?`, "a?", ""],
		[String.raw`[\q{ab|ba}]+b*`, "b*", "v"],

		// Lazy quantifiers match as little as they can
		["a+?a?", "a?", ""],

		// Groups that never match, or that start with it
		["[ab]*(?:a?){0}", "a?", ""],
		["(?:a?b[ab]*)+", "a?", ""],
		["a*(?:a?b*)+", "a?", ""],

		// Groups that could come after themselves without matching anything else
		["b?(?:b*)+", "b*", ""],
		["b+(?:(?:b+a{2})+)+", "b+", ""],
		["a?(?:(?:b+)+)*", "b+", ""],
		["(?:(?<=a*))+", "a*", ""],
	])("%s needs all of %s with flags: %s", (source, raw, flags) => {
		expect(simplify(source, raw, flags)).toBe(false);
	});
});
