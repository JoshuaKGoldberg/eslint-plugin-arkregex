import { describe, expect, it } from "vitest";

import { joinEnglishList, mention } from "./mention.ts";

describe(joinEnglishList, () => {
	it.each([
		[[], "none"],
		[["a"], "a"],
		[["a", "b"], "a and b"],
		[["a", "b", "c", "d"], "a, b, c, and d"],
	])("%j", (list, expected) => {
		expect(joinEnglishList(list)).toBe(expected);
	});
});

describe(mention, () => {
	it.each([
		["a\tb", "'a\tb'"],
		["a\nb", String.raw`'a\nb'`],
		["a\rb", String.raw`'a\rb'`],
		["a\0b", String.raw`'a\x00b'`],

		// A backslash before a control character isn't kept, as it's part of its escape
		["a\\\nb", String.raw`'a\nb'`],
		[String.raw`\n`, String.raw`'\n'`],
	])("%j", (text, expected) => {
		expect(mention(text)).toBe(expected);
	});
});
