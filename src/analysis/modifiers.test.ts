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

describe("backreferences under i", () => {
	// Their copies match at least what they do
	it.each([
		["^(a)(?i:\\1)$", "", ["aA", "aa"]],
		["^(a)(?i:\\1\\1)$", "", ["aAa", "aaA"]],
		["^([^a])(?i:\\1)$", "", ["Aa", "bB"]],
		["^((?-i:a))(?i:\\1)$", "", ["aA"]],
		["^(^a)(?i:\\1)$", "", ["aA"]],
		["^((?!a)\\w)(?i:\\1)$", "", ["Aa"]],
		["^(?s:(.))(?i:\\1)$", "", ["\n\n", "aA"]],
		["^(?:(?<n>a)|(?<n>b))(?i:\\k<n>)$", "v", ["aA", "bB"]],
		["^(a)(?-i:\\1)$", "i", ["aa", "AA"]],
		["^([:;])?[a-z]+(?i:\\1)$", "", ["abc", ":abc:"]],
		["^((?i:(?:\\2.){2}(.)))$", "iu", ["  a"]],
		["^([\\q{ab|c}])(?i:\\1)$", "v", ["abAB", "cC"]],
		["^((a)(?-i:\\2))(?i:\\1)$", "", ["aaAA"]],
		["^(s)(?i:\\1)$", "u", ["sS", "s\u017f"]],
		["^\\p{L}(a)(?i:\\1)$", "u", ["xaA"]],
		["^(?-i:([\\q{|a}--A]))\\1$", "vi", ["aa", "aA"]],
		["^(a)(?!(?!(?i:\\1)))A$", "", ["aA"]],
		["^(?i:([\\q{|A}&&\\q{|a}]))(?i:\\1)$", "v", ["aA", ""]],
		[
			"^(abcdefghijklmnopqrstuvwxyz0123456789)(?i:\\1)$",
			"",
			[
				"abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
			],
		],
		[
			"^<(\\w+)>(?:(?!<\\/(?i:\\1)>)[^])*<\\/(?i:\\1)>$",
			"",
			["<div><b></b></DIV>"],
		],
		["^(\\p{L}+)-(?i:\\1)-(?i:\\1)$", "u", ["\u00e9-\u00c9-\u00e9"]],
	])("%s with %j", (pattern, flags, strings) => {
		const original = new RegExp(pattern, flags);
		const rewritten = rewrite(pattern, flags);

		expect(strings.filter((string) => original.test(string))).toEqual(strings);
		expect(strings.filter((string) => rewritten.test(string))).toEqual(strings);
	});

	it("keeps the pattern's groups", () => {
		const groups = (regex: RegExp) =>
			new RegExp(`${regex.source}|`, regex.flags).exec("")!.length;

		expect(groups(rewrite("(?i:((a)b)\\1)", ""))).toBe(3);
	});

	it("only adds the cases that the flags give", () => {
		expect(rewrite("^(s)(?i:\\1)$", "").test("s\u017f")).toBe(false);
		// Forward references only match the empty string
		expect(rewrite("^(?i:\\1(a))$", "").test("aa")).toBe(false);
	});

	it("keeps backreferences that aren't under i", () => {
		expect(rewrite("(a)(?-i:\\1)", "i").source).toContain("\\1");
	});

	it("doesn't copy groups into themselves", () => {
		expect(rewrite("(?<a>b(?i:\\k<a>))|(?<a>c)", "").source).toBe(
			"(?<a>[\\u0062](?:(?:)))|(?<a>[\\u0063])",
		);
	});

	it("doesn't copy groups into their own copies", () => {
		expect(rewrite("(a(?i:\\2))(b(?i:\\1))", "").source.length).toBeLessThan(
			500,
		);
	});

	it("limits how large copies of copies get", () => {
		const pattern = Array.from(
			{ length: 11 },
			(_, index) =>
				`(\\${String(index + 1)}\\${String(index + 1)}\\${String(index + 1)}\\${String(index + 1)})`,
		).join("");

		expect(rewrite(`(?i:(a)${pattern})`, "").source.length).toBeLessThan(
			50_000,
		);
	});
});
