import type { AST } from "@eslint-community/regexpp";

import { describe, expect, it, vi } from "vitest";

import { parsePattern } from "../patterns/parse.ts";
import { analyzeCode } from "./analyzeCode.ts";
import {
	compositingVisitors,
	definePatternVisitor,
	fixRemoveCharacterClassElement,
	mightCreateNewElement,
	type PatternContext,
} from "./context.ts";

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

describe(definePatternVisitor, () => {
	function visitPattern(pattern: string, error: unknown) {
		return analyzeCode(
			`import { regex } from "arkregex"; regex("${pattern}");`,
			(context) => {
				const { Program: visit } = definePatternVisitor(context, {
					createVisitor() {
						throw error;
					},
				}) as { Program: () => void };

				return visit;
			},
		);
	}

	it.each([
		// refa doesn't know every property
		["a", new Error("Unknown Unicode property.")],
		["a", new Error("The factory is not allowed to create more than 1 node.")],

		// regexp-ast-analysis doesn't know which group these refer to
		[String.raw`(?:(?<a>a)|(?<a>b))\\k<a>`, new Error("Unexpected.")],
	])("skips patterns that can't be analyzed: %s, %s", (pattern, error) => {
		expect(visitPattern(pattern, error)).not.toThrow();
	});

	it.each([new Error("Unexpected."), "Unexpected."])(
		"throws other errors: %s",
		(error) => {
			expect(visitPattern("a", error)).toThrow("Unexpected.");
		},
	);
});

describe(fixRemoveCharacterClassElement, () => {
	it("throws for elements that aren't directly in a class", () => {
		const [{ elements }] = parsePattern("a", "")!.alternatives;

		expect(() =>
			fixRemoveCharacterClassElement(
				{} as PatternContext,
				elements[0] as AST.Character,
			),
		).toThrow("Only call this function for character class elements.");
	});
});
