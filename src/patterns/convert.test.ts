import { describe, expect, it } from "vitest";

import {
	convertPattern,
	toStringContents,
	toStringLiteral,
} from "./convert.ts";

describe(convertPattern, () => {
	it.each([
		// Escapes that stay
		[String.raw`\d\w\s\b\B`, "", String.raw`\d\w\s\b\B`],
		[String.raw`\.\-\\\[`, "", String.raw`\.\-\\\[`],
		[String.raw`[\/\n\x41]`, "", String.raw`[\/\n\x41]`],
		[String.raw`[[\/]--\/]`, "v", String.raw`[[\/]--\/]`],
		[String.raw`(a)\1`, "", String.raw`(a)\1`],

		// Escapes that aren't needed
		[String.raw`\/\"\'\ \é`, "", `/"' é`],

		// Escapes for specific characters
		[String.raw`\n\t\0`, "", "\n\t\0"],
		[String.raw`\x41\u0042\cJ`, "", "AB\n"],
		[String.raw`\x2e\u002A`, "", String.raw`\.\*`],
		[String.raw`\u{1F600}`, "u", "😀"],
		[String.raw`\ud83d\ude00`, "u", "😀"],
		[String.raw`\ud83d\ude00`, "", "😀"],

		// Escapes that are likely mistakes
		[String.raw`\h`, "", undefined],
		[String.raw`\u{61}`, "", undefined],
		[String.raw`\p{L}`, "", undefined],
		[String.raw`\07`, "", undefined],
		[String.raw`\8`, "", undefined],
		[String.raw`\c`, "", undefined],
		[String.raw`\x4`, "", undefined],

		// Escapes that can't be removed without changing what's around them
		[String.raw`a{1\,2}`, "", undefined],
		[String.raw`\ud83d\u{de00}`, "u", undefined],

		[String.raw`\ud83d`, "u", undefined],

		// Invalid patterns
		["(", "", undefined],
	])("converts /%s/%s to %s", (pattern, flags, expected) => {
		expect(convertPattern(pattern, flags)).toBe(expected);
	});
});

describe(toStringLiteral, () => {
	it.each([
		["abc", `"abc"`],
		["é😀 '`", `"é😀 '\`"`],
		[String.raw`\d"`, String.raw`"\\d\""`],
		["\0\b\f\n\r\t\v", String.raw`"\x00\x08\f\n\r\t\v"`],
		["\u001B\u00A0\u2028\uD83D", String.raw`"\u001b\u00a0\u2028\ud83d"`],
		["\u{FE0F}\u{3164}", String.raw`"\ufe0f\u3164"`],
		["?\u20E3 e\u0301", `"?\\u20e3 e\u0301"`],
		["\u{E0001}", String.raw`"\u{e0001}"`],
	])("writes %j as %s", (value, expected) => {
		expect(toStringLiteral(value)).toBe(expected);
	});
});

describe(toStringContents, () => {
	// Expected values use \\ for a backslash the function writes
	it.each([
		["a\u200db", '"', "a\\u200db"],
		["\u{1f468}\u200d\u{1f469}", '"', "\u{1f468}\\u200d\u{1f469}"],
		["\u2764\ufe0f", '"', "\u2764\ufe0f"],
		["a\ufe0f", '"', "a\\ufe0f"],
		["\u2764\ufe0f\ufe0f", '"', "\u2764\ufe0f\\ufe0f"],
		["a\u2800", '"', "a\\u2800"],
		["\u79b0\u{e0100}", '"', "\u79b0\\u{e0100}"],
		["e\u0301", '"', "e\u0301"],
		["\u0301\u0301", '"', "\\u0301\\u0301"],
		["1\ufe0f\u20e3", '"', "1\\ufe0f\\u20e3"],
		["\u{1fc00}\ufe0f", '"', "\\u{1fc00}\\ufe0f"],
		["e\u0301\u0302", '"', "e\u0301\u0302"],
		["\u2764\u0301", '"', "\u2764\\u0301"],
		[`'"`, "'", `\\'"`],
		[`'"`, '"', `'\\"`],
	])("%j in %s", (value, quote, expected) => {
		expect(toStringContents(value, quote)).toBe(expected);
	});
});
