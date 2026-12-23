import { describe, expect, it } from "vitest";

import { getMatcher } from "./matcher.ts";

describe(getMatcher, () => {
	it.each([
		["a", "", ["ba"], ["", "b"]],
		["^a$", "u", ["a"], ["aa"]],

		// Characters are read as the flags say
		["^.$", "", ["a"], ["\u{1f600}"]],
		["^.$", "u", ["a", "\u{1f600}"], ["ab"]],
		["^.$", "v", ["a", "\u{1f600}"], ["ab"]],

		// Assertions at the edges of strings
		["\\ba", "", ["a", " a"], ["ba"]],
		["a\\b", "", ["a", "a "], ["ab"]],
		["\\Ba", "", ["ba"], ["a", " a"]],
		["\\b", "", ["a"], ["", " "]],
		["\\B", "", ["", "ab"], ["a"]],
		["^\\b$", "", [], ["", "a"]],
		["(?:a\\b|\\bb)$", "", ["a", "b"], ["ba c"]],
		["(?:a\\B|b\\B)", "", ["ab"], ["a", "b"]],
		["a$b", "", [], ["ab"]],
		["(?:^|a)b", "", ["b", "ab"], ["cb"]],
		["^a", "m", ["\na"], ["ba"]],

		// Patterns that are run in the engine
		["(?=a)a", "", ["a"], ["b"]],
		["(a)\\1", "", ["aa"], ["a"]],
		["\\u1c8a", "iu", ["\u1c8a"], ["a"]],
	])("%s with flags: %s", (pattern, flags, matched, unmatched) => {
		const matcher = getMatcher(pattern, flags)!;
		const native = new RegExp(pattern, flags);

		expect(matched.map(matcher)).toEqual(matched.map(() => true));
		expect(unmatched.map(matcher)).toEqual(unmatched.map(() => false));
		expect(matched.filter((value) => !native.test(value))).toEqual([]);
		expect(unmatched.filter((value) => native.test(value))).toEqual([]);
	});

	it("returns undefined for a pattern that isn't valid", () => {
		expect(getMatcher("(", "")).toBeUndefined();
	});

	it("returns undefined for a pattern that could backtrack exponentially in the engine", () => {
		expect(getMatcher("(?=a)(?:a+)+$", "")).toBeUndefined();
	});

	it("returns undefined for a pattern with a property that refa doesn't know", () => {
		expect(getMatcher("\\p{Script=Kawi}", "u")).toBeUndefined();
	});

	it("doesn't run the engine on long strings", () => {
		const matcher = getMatcher("(?=a)a", "")!;

		expect(matcher("a".repeat(16))).toBe(true);
		expect(matcher("a".repeat(17))).toBeUndefined();
	});
});
