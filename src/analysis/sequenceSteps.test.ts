import { describe, expect, it } from "vitest";

import { parsePattern } from "../patterns/parse.ts";
import { countSequenceSteps } from "./sequenceSteps.ts";

describe(countSequenceSteps, () => {
	it.each([
		["", "", 0],

		// Text
		["a", "", 2],
		["ab", "", 3],
		["abc", "", 3],
		["abc", "i", 6],
		["a}", "", 4],
		["\u{1f600}", "iu", 4],

		// Assertions
		["^", "", 2],
		["(?=a)", "", 6],

		// Groups and alternatives
		["(?:a)", "", 5],
		["(a)", "", 6],
		["a|b", "", 6],

		// Quantifiers
		["a+", "", 4],

		// Backreferences
		[String.raw`(ab)\1`, "", 9],
		[String.raw`(ab)\1`, "i", 12],
		[String.raw`(a+)\1`, "i", Infinity],

		// Classes
		[String.raw`\d`, "", 2],
		["[ab]", "", 2],
		["[ab]", "i", 2],
		["[a\u{1f600}]", "u", 2],
		["[a\u{1f600}]", "iu", 6],
		["[ab]", "v", 4],
		["[a[bc]]", "v", 8],
		[String.raw`[\w--\d]`, "v", 4],
		[String.raw`[\w&&[ab]]`, "v", 5],
		[String.raw`[\q{a|b|c}]`, "v", 5],
	])("%s with flags: %s", (pattern, flags, expected) => {
		expect(countSequenceSteps(parsePattern(pattern, flags)!, flags)).toBe(
			expected,
		);
	});
});
