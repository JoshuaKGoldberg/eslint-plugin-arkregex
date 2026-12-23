import { RegExpParser } from "@eslint-community/regexpp";
import { describe, expect, it } from "vitest";

import { isCoveredNode } from "./isCovered.ts";
import { parseFlags } from "./syntax.ts";

/** Checks alternatives that are after a group that they can reference. */
function isCovered(
	left: string,
	right: string,
	flags: string,
	canOmitRight: boolean,
) {
	const { pattern } = new RegExpParser().parseLiteral(
		`/(x)|${left}|${right}/${flags}`,
	);
	const [, leftNode, rightNode] = pattern.alternatives;

	return isCoveredNode(leftNode, rightNode, {
		canOmitRight,
		flags: parseFlags(flags),
	});
}

describe(isCoveredNode, () => {
	it.each([
		["ab", "ab", ""],
		["[ab]c", "ac", ""],
		["A", "a", "i"],

		// Groups
		["(?:a|b)c", "ac", ""],
		["(?:a|bc|d)", "(?:d|bc)", ""],
		["(?:a(?:bc))d", "abcd", ""],

		// Quantifiers
		["a{2}", "aa", ""],
		["aa", "a{2}", ""],
		["(?:ab){2}", "abab", ""],
		["ab{0}c", "ab{0}c", ""],
		["a*", "a", ""],
		["a*b", "aab", ""],
		["a?b", "b", ""],
		["aa*b", "a?ab", ""],
		["aa*b", "a{0,2}ab", ""],
		["a+b", "a{2,3}b", ""],
		["a+b", "aa?b", ""],
		["a{0,3}b", "a{0,2}b", ""],
		["a{0,3}", "aaa", ""],
		["a{0,2}a{0,2}", "a{0,4}", ""],
		["(?:ab){1,3}c", "(?:ab){1,2}c", ""],

		// Assertions
		["^a", "^a", ""],
		["(?=a|b)c", "(?=b)c", ""],
		["(?=ab)c", "(?=abd)c", ""],
		["(?<=a|b)c", "(?<=b)c", ""],
		["(?!a)b", "(?!a)b", ""],
		["(?=(?:a|b))c", "(?=a)c", ""],

		// References
		[String.raw`\1a`, String.raw`\1a`, ""],

		// Sets
		[String.raw`[a\q{bc}]`, "bc", "v"],
		[String.raw`[a\q{bc}]`, "a", "v"],
		[String.raw`(?:a|bc)`, String.raw`[a\q{bc}]`, "v"],
	])("%s covers %s with flags: %s", (left, right, flags) => {
		expect(isCovered(left, right, flags, false)).toBe(true);
		expect(isCovered(left, right, flags, true)).toBe(true);
	});

	it.each([
		["ab", "abc", ""],
		["ab", "abc*", ""],
		["ab*", "a", ""],
		["ab*", "ac", ""],
		["(?:a|b)", "ac", ""],
		["(?:a|b)(?:c|d)", "acd", ""],
		["a", "a+", ""],
		["a", "aa?", ""],
		["a{2}", "a{3}", ""],
		["", "a", ""],
		["a*", "", ""],
		["ab", String.raw`ab\b`, ""],
	])(
		"%s covers %s with flags: %s if nothing's after them",
		(left, right, flags) => {
			expect(isCovered(left, right, flags, true)).toBe(true);
		},
	);

	it.each([
		["ab", "abc", ""],
		["ab", "abc*", ""],
		["ab*", "ac", ""],
		["a", "a+", ""],
		["a{0,2}", "a{0,3}", ""],
		["ab", "a?b", ""],
		["ab", "a{0,2}b", ""],
	])(
		"%s doesn't cover %s with flags: %s if something could be after them",
		(left, right, flags) => {
			expect(isCovered(left, right, flags, false)).toBe(false);
		},
	);

	it.each([
		["a", "b", ""],
		["a", "A", ""],
		["ab", "a", ""],
		["ab", "ac", ""],
		["a", "(?:a|b)", ""],

		// Quantifiers
		["a*b", "aac", ""],
		["a*b", "c*b", ""],
		["ab", "c?b", ""],
		["ab", "a?b", ""],
		["a{1,2}b", "a{3}b", ""],
		["a{0,2}b", "a{0,3}b", ""],

		// Assertions
		["^a", "$a", ""],
		["^a", "ba", ""],
		["(?=a)c", "(?=b)c", ""],
		["(?=a)c", "(?!a)c", ""],
		["(?=a)c", "(?<=a)c", ""],
		["(?!a)c", "(?!b)c", ""],
		["(?=a)c", "ac", ""],
		["(?=a)c", "^c", ""],
		["a(?=a)", "aa", ""],
		["(?<=ab)c", "(?<=abd)c", ""],

		// References
		[String.raw`\1a`, "xa", ""],

		// Only the last node can match less than what it covers
		["(?:a|b)c", "(?:aa|b)c", ""],
		["(?:a|b){2}", "(?:ad|b){2}", ""],
		["(?:a|b)?c", "(?:ad|b)c", ""],
		["(?:a|b)c", "(?:ad|b)?c", ""],
		["(?:a|b)?c", "(?:ad|b)?c", ""],

		// Sets
		[String.raw`[a\q{bc}]`, "b", "v"],
	])("%s never covers %s with flags: %s", (left, right, flags) => {
		expect(isCovered(left, right, flags, false)).toBe(false);
		expect(isCovered(left, right, flags, true)).toBe(false);
	});
});
