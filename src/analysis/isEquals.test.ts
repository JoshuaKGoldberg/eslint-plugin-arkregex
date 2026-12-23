import type { AST } from "@eslint-community/regexpp";

import { RegExpParser } from "@eslint-community/regexpp";
import { describe, expect, it } from "vitest";

import { isEqualNodes } from "./isEquals.ts";
import { parseFlags } from "./syntax.ts";

/** Parses two alternatives, after groups that they can reference. */
function parseAlternatives(a: string, b: string, flags: string) {
	const { pattern } = new RegExpParser().parseLiteral(
		`/(x)(y)(?:${a}|${b})/${flags}`,
	);

	return (pattern.alternatives[0].elements[2] as AST.Group).alternatives;
}

describe(isEqualNodes, () => {
	it.each([
		["a", "a", ""],

		// Characters
		["(?:a)", "(?:a)", ""],
		["(?:[a])", "(?:A)", "i"],
		["(?:a)", "(?:[a])", ""],
		[String.raw`\d`, String.raw`\d`, ""],
		[String.raw`\d`, "[0-9]", ""],
		["[ab]", "[ab]", ""],
		["[ab]", "[ba]", ""],

		// Assertions
		[String.raw`\b`, String.raw`\b`, ""],
		["(?=a|b)", "(?=b|a)", ""],
		["(?<!a)", "(?<!a)", ""],

		// Groups
		["(a)", "(a)", ""],
		["(?<n>a)", "(?<n>[a])", ""],
		[String.raw`\1`, String.raw`\1`, ""],

		// Quantifiers
		["a+", "a{1,}", ""],
		["a??", "a{0,1}?", ""],

		// Sets
		[String.raw`[\w&&b]`, String.raw`[b&&\w]`, "v"],
		["[a--b]", "[a--[b]]", "v"],
		[String.raw`[\q{ab|\(c}&&d]`, String.raw`[d&&\q{\(c|ab}]`, "v"],
	])("%s equals %s with flags: %s", (a, b, flags) => {
		const [left, right] = parseAlternatives(a, b, flags);

		expect(isEqualNodes(left, right, parseFlags(flags))).toBe(true);
		expect(isEqualNodes(right, left, parseFlags(flags))).toBe(true);
	});

	it.each([
		["a", "b", ""],
		["ab", "a+", ""],

		// Characters
		["(?:a)", "(?:b)", ""],
		["(?:a)", "(?:A)", ""],
		["(?:a)", String.raw`(?:\w)`, ""],
		[String.raw`\d`, String.raw`\w`, ""],

		// Assertions
		["^", String.raw`\b`, ""],
		["$", "(?=a)", ""],
		[String.raw`\b`, String.raw`\B`, ""],
		["(?=a)", "(?!a)", ""],
		["(?=a)", "(?<=a)", ""],
		["(?=a)", "(?=b)", ""],

		// Groups
		["(?:ab)", "(?:a)", ""],
		["(?:a|b)", "(?:a)", ""],
		["(?:a|b)", "(?:a|c)", ""],
		["(a)", "(?<n>a)", ""],
		["(a)", "(?:a)", ""],
		[String.raw`\1`, String.raw`\2`, ""],

		// Quantifiers
		["a+", "a*", ""],
		["a{1,2}", "a{1,3}", ""],
		["a+", "a+?", ""],
		["a+", "b+", ""],

		// Sets
		["[a&&b]", "[^a&&b]", "v"],
		["[a&&b]", "[a--b]", "v"],
		["[a--b]", "[b--a]", "v"],
		["[a--b]", "[a--c]", "v"],
		[String.raw`[\q{ab|\(c}&&d]`, String.raw`[\q{ab|\(d}&&d]`, "v"],
	])("%s doesn't equal %s with flags: %s", (a, b, flags) => {
		const [left, right] = parseAlternatives(a, b, flags);

		expect(isEqualNodes(left, right, parseFlags(flags))).toBe(false);
		expect(isEqualNodes(right, left, parseFlags(flags))).toBe(false);
	});
});
