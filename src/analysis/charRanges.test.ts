import { describe, expect, it } from "vitest";

import { getAllowedCharRanges, inRange } from "./charRanges.ts";

const alphanumeric = [
	{ max: 0x39, min: 0x30 },
	{ max: 0x5a, min: 0x41 },
	{ max: 0x7a, min: 0x61 },
];

describe(getAllowedCharRanges, () => {
	it.each([
		[undefined, alphanumeric],
		["alphanumeric", alphanumeric],
		["all", [{ max: 0x10ffff, min: 0 }]],
		[["alphanumeric"], alphanumeric],
		[["а-я"], [{ max: 0x44f, min: 0x430 }]],
		[
			["alphanumeric", "😀-😄"],
			[...alphanumeric, { max: 0x1f604, min: 0x1f600 }],
		],
	])("%j", (allowed, expected) => {
		expect(getAllowedCharRanges(allowed)).toEqual(expected);
	});

	it.each(["a", "a_b", "a-bc"])("throws for %j", (range) => {
		expect(() => getAllowedCharRanges([range])).toThrow(
			`Invalid format: The range "${range}" is not of the form \`<char>-<char>\`.`,
		);
	});
});

describe(inRange, () => {
	it.each([
		[0x30, undefined, true],
		[0x30, 0x39, true],
		[0x30, 0x40, false],
		[0x20, undefined, false],
	])("%i to %s", (min, max, expected) => {
		expect(inRange(alphanumeric, min, max)).toBe(expected);
	});
});
