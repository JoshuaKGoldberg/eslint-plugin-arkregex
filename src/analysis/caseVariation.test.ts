import type { AST } from "@eslint-community/regexpp";

import { describe, expect, it } from "vitest";

import { parsePattern } from "../patterns/parse.ts";
import { hasTypeCaseMismatch, isCaseVariant } from "./caseVariation.ts";
import { parseFlags } from "./syntax.ts";

describe(isCaseVariant, () => {
	it.each([
		["a", ""],
		["[ab]", ""],
		["[a-z]", ""],
		[String.raw`\w`, "u"],
		[String.raw`\b`, "u"],
		[String.raw`\p{Lu}`, "u"],
		[String.raw`[\w--\d]`, "v"],
		[String.raw`[\q{ab}]`, "v"],

		// Backreferences match what their groups did in any case
		[String.raw`(.)\1`, ""],
		[String.raw`(.)\1`, "u"],
		[String.raw`([^])\1`, ""],
		[String.raw`((\w)\2)\1`, ""],
	])("%s with flags: %s", (pattern, flags) => {
		expect(
			isCaseVariant(parsePattern(pattern, flags)!, parseFlags(flags)),
		).toBe(true);
	});

	it.each([
		["1", ""],
		["[1-9]", ""],
		["[a-zA-Z]", ""],
		[String.raw`\w`, ""],
		[String.raw`\b`, ""],
		[String.raw`\s`, "u"],
		[String.raw`\p{Script=Han}`, "u"],
		[String.raw`[\d--1]`, "v"],
		[String.raw`[\q{12}]`, "v"],
		[String.raw`(\d)\1`, ""],
		[String.raw`([12])\1`, "u"],
		[String.raw`(1)\1`, ""],
		[String.raw`((1)\2)\1`, ""],

		// Backreferences in their own groups only match the empty string
		[String.raw`(1\1)`, ""],
		[String.raw`(1\1)\1`, ""],
	])("not %s with flags: %s", (pattern, flags) => {
		expect(
			isCaseVariant(parsePattern(pattern, flags)!, parseFlags(flags)),
		).toBe(false);
	});

	it.each([
		["[a-zA-Z]", "", true],
		["[1-9]", "", false],
		[String.raw`[\q{a|A}]`, "v", true],
		[String.raw`[\q{1|2}]`, "v", false],
	])("checks each element of %s with flags: %s", (pattern, flags, expected) => {
		expect(
			isCaseVariant(parsePattern(pattern, flags)!, parseFlags(flags), false),
		).toBe(expected);
	});

	it.each([
		[String.raw`[\q{a}]`, true],
		[String.raw`[\q{a|A}]`, false],
		[String.raw`[\q{1}]`, false],
	])("checks strings as a whole in %s", (pattern, expected) => {
		const [characterClass] = parsePattern(pattern, "v")!.alternatives[0]
			.elements as [AST.UnicodeSetsCharacterClass];
		const [strings] = characterClass.elements;

		expect(isCaseVariant(strings, parseFlags("v"))).toBe(expected);
	});
});

describe(hasTypeCaseMismatch, () => {
	it.each([
		// Uppercase makes it SS
		["\u00df", ""],
		// The third case, \u03c2
		["\u03c3", ""],
		// Title case, \u01c5
		["\u01c4", ""],
		// arkregex's types read astral characters by their halves
		["\u{10400}", "u"],
		["\u{10428}", "u"],
	])("%j with flags: %s", (pattern, flags) => {
		expect(
			hasTypeCaseMismatch(parsePattern(pattern, flags)!, parseFlags(flags)),
		).toBe(true);
	});

	it.each([
		["a", ""],
		["1", ""],
		[String.raw`\w`, ""],
		// arkregex's types have all three cases of these with u and v
		["k", ""],
		["k", "u"],
		["S", "v"],
		["\u{1f600}", "u"],
		["\u{10400}", ""],
	])("not %j with flags: %s", (pattern, flags) => {
		expect(
			hasTypeCaseMismatch(parsePattern(pattern, flags)!, parseFlags(flags)),
		).toBe(false);
	});
});
