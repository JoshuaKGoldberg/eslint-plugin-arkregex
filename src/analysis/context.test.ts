import { describe, expect, it, vi } from "vitest";

import { compositingVisitors, mightCreateNewElement } from "./context.ts";

describe(compositingVisitors, () => {
	it("calls every visitor of the same nodes", () => {
		const visitors = [
			{ Literal: vi.fn<(node: unknown) => void>() },
			{ Identifier: vi.fn<(node: unknown) => void>() },
			{ Literal: vi.fn<(node: unknown) => void>() },
		] as const;
		const [first, second, third] = visitors;
		const calls = [first.Literal, second.Identifier, third.Literal];

		const combined = compositingVisitors({ ...first }, second, third) as Record<
			string,
			(node: unknown) => void
		>;

		combined.Literal("a");
		combined.Identifier("b");

		expect(calls.map((call) => call.mock.calls)).toEqual([
			[["a"]],
			[["b"]],
			[["a"]],
		]);
	});
});

describe(mightCreateNewElement, () => {
	it.each([
		// Control characters
		[String.raw`\c`, "A"],

		// Surrogate pairs
		["\uD83D", "\uDE00"],
		[String.raw`\uD83D`, String.raw`\uDE00`],

		// Backreferences
		[String.raw`\1`, "8"],
		[String.raw`\k`, "<a>"],
		[String.raw`\k<a`, ">"],

		// Escaped characters
		[String.raw`\x4`, "1"],
		[String.raw`\u004`, "1"],
		[String.raw`\u`, "{41}"],
		[String.raw`\u{4`, "1}"],
		[String.raw`\0`, "1"],

		// Properties
		[String.raw`\p`, "{L}"],
		[String.raw`\P{`, "L}"],
		[String.raw`\p{L`, "}"],

		// Quantifiers
		["a{", "1}"],
		["a{1", "}"],
		["a{1,", "2}"],
		["a{1,2", "}"],
	])("%j before %j", (before, after) => {
		expect(mightCreateNewElement(before, after)).toBe(true);
	});

	it.each([
		["a", "b"],
		[String.raw`\\c`, "A"],
		[String.raw`\c`, "1"],
		[String.raw`\1`, "a"],
		[String.raw`\k`, "a"],
		[String.raw`\x41`, "1"],
		[String.raw`\u`, "{a-}"],
		[String.raw`\p`, "{-}"],
		["a{1,2", "a"],
	])("%j before %j wouldn't", (before, after) => {
		expect(mightCreateNewElement(before, after)).toBe(false);
	});

	it.each(["0", "_"])("%j after \\c only would in classes", (after) => {
		expect(mightCreateNewElement(String.raw`\c`, after)).toBe(false);
		expect(mightCreateNewElement(String.raw`\c`, after, true)).toBe(true);
	});
});
