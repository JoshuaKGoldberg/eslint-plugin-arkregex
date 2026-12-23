import { describe, expect, it } from "vitest";

import { parseStringLiteral, parseStringTokens } from "./stringLiteral.ts";

describe(parseStringLiteral, () => {
	it("gives the tokens between the quotes, with ranges in the source", () => {
		const source = String.raw`use("a\n", "b");`;

		expect(parseStringLiteral(source, { end: 9, start: 4 })).toEqual([
			{ range: [5, 6], type: "CharacterToken", value: "a" },
			{ kind: "special", range: [6, 8], type: "EscapeToken", value: "\n" },
		]);
	});
});

describe(parseStringTokens, () => {
	it.each([
		[String.raw`\b\f\n\r\t\v`, "\b\f\n\r\t\v"],
		[String.raw`\a\"\\`, 'a"\\'],
		["👍\\👍", "👍👍"],

		// Line breaks that are escaped aren't part of the value
		["a\\\nb", "ab"],
		["a\\\rb", "ab"],
		["a\\\r\nb", "ab"],

		// Code points
		[String.raw`\x6a\x6A\x09`, "jj\t"],
		[String.raw`\u006a\u{6a}\u{1F44D}`, "jj👍"],

		// Octal escapes only go up to 255
		[String.raw`\0`, "\0"],
		[String.raw`\08`, "\x008"],
		[String.raw`\101`, "A"],
		[String.raw`\377`, "ÿ"],
		[String.raw`\400`, " 0"],
	])("parses %j", (raw, expected) => {
		const tokens = parseStringTokens(raw, false);

		expect(tokens.map(({ value }) => value).join("")).toBe(expected);
		expect(tokens.map(({ range }) => raw.slice(...range)).join("")).toBe(raw);
	});

	it.each([
		["a\nb", "a\nb"],
		// Templates' line breaks are always \n
		["a\r\nb", "a\nb"],
		["a\rb", "a\nb"],
		[String.raw`\0`, "\0"],
	])("parses %j in a template", (raw, expected) => {
		const tokens = parseStringTokens(raw, true);

		expect(tokens.map(({ value }) => value).join("")).toBe(expected);
	});

	it.each([
		["a\nb", "Unterminated string constant"],
		["\\", "Invalid or unexpected token"],
		[String.raw`\x6`, "Invalid hexadecimal escape sequence"],
		[String.raw`\x6!`, "Invalid hexadecimal escape sequence"],
		[String.raw`\x6g`, "Invalid hexadecimal escape sequence"],
		[String.raw`\u{6a`, "Invalid Unicode escape sequence"],
		[String.raw`\u{110000}`, "Code point out of bounds"],
	])("throws for %j", (raw, message) => {
		expect(() => parseStringTokens(raw, false)).toThrow(message);
	});

	it.each([String.raw`\1`, String.raw`\08`])(
		"throws for %j in a template",
		(raw) => {
			expect(() => parseStringTokens(raw, true)).toThrow(
				"Octal literal in template string",
			);
		},
	);
});
