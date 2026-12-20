import { RegExpParser } from "@eslint-community/regexpp";
import { describe, expect, it } from "vitest";

import type { PatternContext } from "./context.ts";

import { getModifierFreePattern } from "./modifiers.ts";

function rewrite(pattern: string, flagsString: string) {
	const parser = new RegExpParser();
	const context = {
		flags: parser.parseFlags(flagsString),
		flagsString,
		hasModifiers: () => /\(\?[ims-]+:/.test(pattern),
		patternAst: parser.parsePattern(pattern, 0, pattern.length, {
			unicode: flagsString.includes("u"),
			unicodeSets: flagsString.includes("v"),
		}),
	} as unknown as PatternContext;

	const { ast } = getModifierFreePattern(context);

	return new RegExp(ast.pattern.raw, ast.flags.raw);
}

describe(getModifierFreePattern, () => {
	it.each([
		// \b depends on i with u, where ſ and K are word characters
		["(?i:a\\b)", "u", ["aſ", "aK", "a", "a b"]],
		["(?i:a\\B)", "u", ["aſ", "aK", "a", "a b"]],
		["(?-i:a\\b)", "iu", ["aſ", "aK", "a", "a b"]],
		["(?-i:a\\B)", "iu", ["aſ", "aK", "a", "a b"]],
		["(?<=(?i:a\\b))", "u", ["aſ", "a"]],

		// characters are written as escapes, which work in v mode
		["(?i:x)👍*", "v", ["x👍👍", "X"]],
		["(?i:[\\[\\(\\|])", "v", ["[", "(", "|", "a"]],
		["(?i:\\p{Lu})", "v", ["a", "A", "1"]],

		// strings in classes are tried longest first
		// (not under i, as V8 doesn't match /[\q{a}]/iv on "A")
		["(?-i:x)[\\q{ab|c|}]", "v", ["xab", "xc", "xa", "x"]],
		["(?i:-)[\\q{abc|ab}]", "v", ["-abc", "-ab", "-x"]],

		// other modifiers
		["(?s:.)", "", ["\n", "a"]],
		["(?-s:.)", "s", ["\n", "a"]],
		["(?m:^)a", "", ["b\na", "a"]],
		["(?-m:$)", "m", ["a\nb", "a"]],
	])("%s with %j", (pattern, flags, strings) => {
		const original = new RegExp(pattern, flags);
		const rewritten = rewrite(pattern, flags);

		expect(rewritten.flags).not.toMatch(/[is]/);

		expect(strings.map((string) => rewritten.exec(string)?.[0])).toEqual(
			strings.map((string) => original.exec(string)?.[0]),
		);
	});
});
