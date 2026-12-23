import type { SourceCode } from "eslint";

import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";
import {
	getFlagsTypeChange,
	isTypeReliedOn,
	type TypeChange,
} from "./typeReliance.ts";

function getReliedOn(
	code: string,
	getSourceCode = (sourceCode: SourceCode) => sourceCode,
) {
	return analyzeCode(code, ({ sourceCode }, find) => {
		const pattern = find("/a/", "Literal");

		return (["captures", "flags", "matches"] satisfies TypeChange[]).filter(
			(change) =>
				isTypeReliedOn(pattern as never, getSourceCode(sourceCode), change),
		);
	});
}

describe(getFlagsTypeChange, () => {
	it.each([
		["a", "", "g", "flags"],
		["a", "g", "gy", "flags"],
		["a", "", "m", "flags"],
		["a", "", "u", "flags"],
		["a", "", "i", "matches"],
		["a", "", "v", "matches"],
		["^a", "", "m", "matches"],
		["a", "i", "iu", "matches"],
		[String.raw`\p{L}`, "", "u", "matches"],
		["\u{1f600}", "", "u", "matches"],
	])("%s from flags: %s to flags: %s", (pattern, before, after, expected) => {
		expect(getFlagsTypeChange(pattern, before, after)).toBe(expected);
	});
});

describe(isTypeReliedOn, () => {
	it.each([
		"/a/;",
		'text.replace(/a/, "");',
		'text["replace"](/a/, "");',
		"use(/a/.source);",
		'use(/a/["source"]);',
		"use(/a/.toString());",

		// Only tests, of values that can't be narrowed
		"/a/.test(text);",
		"use(/a/.test(read()));",
		"/a/.exec(text);",
		"use(!/a/.exec(text));",
		"use(/a/.exec(text) !== null);",
		"use(/a/.exec(text) ? 1 : 2);",
		"if (/a/.exec(text)) {}",
		"while (/a/.exec(text)) {}",
		"const a = /a/; if (a?.exec(text)) {}",
		"do {} while (/a/.exec(text));",
		"for (; /a/.exec(text); ) {}",

		// Where it matched
		"use(/a/.exec(text)?.index);",
		"use(/a/.exec(text)!.index);",
		'use(/a/.exec(text)!["index"]);',

		// Variables that are only used safely
		'const a = /a/; text.replace(a, "");',
		"let a = /a/; a.test(text);",
		"const a = /a/; const b = a; b.test(text);",
		"const a = /a/.exec(text); if (a) {}",
		"const a = /a/.exec(text); use(a?.index);",

		// #private fields that are only used safely
		"class A { #a = /a/; b() { this.#a.test(text); } }",
		"class A { #a = /a/; #b = 1; b() { return this.#b; } }",
	])("isn't in: %s", (code) => {
		expect(getReliedOn(code)).toEqual([]);
	});

	it.each([
		"use(/a/);",
		"new Use(/a/);",
		"/a/();",
		"export default /a/;",
		"export const a = /a/;",
		"text[replace](/a/);",
		"text.use(/a/);",
		"text.replace(other, /a/);",
		"use[/a/];",
		"use(/a/[name]);",
		"use(/a/.flags);",
		"use(/a/.test);",
		"use(/a/.exec(text));",
		"use(-/a/.exec(text));",
		"use(/a/.exec(text) + 1);",
		"use(a ? /a/.exec(text) : 1);",
		"use(a[/a/.exec(text)]);",
		"use(/a/.exec(text)!.indices);",
		"var a = /a/;",
		"const a: RegExp = /a/;",
		"const { a } = /a/;",
		"const { a = /a/ } = b;",
		"let a = /a/; a = b;",
		"const a = /a/; use(a);",
		"const a = /a/.exec(text); use(a);",
		"const a = /a/; const b = a; const c = b; const d = c; const e = d;",
		"class A { a = /a/; }",
		"class A { #a: RegExp = /a/; }",
		"class A { [/a/] = 1; }",
		"class A { #a = /a/; b() { return this.#a; } }",
		"class A { #a = /a/; b() { return this.#a.#b; } }",
		"class A { #a = /a/; b(other) { other.#a.test(text); use(other.#a); } }",

		// JSDoc types can take them
		"/** @type {typeof a} */ const a = /a/;",
	])("is in: %s", (code) => {
		expect(getReliedOn(code)).toEqual(["captures", "flags", "matches"]);
	});

	it.each([
		// .test() can narrow variables, and members of them
		["use(/a/.test(text));", ["matches"]],
		["use(/a/.test(text!));", ["matches"]],
		["use(/a/.test(this.text));", ["matches"]],
		["use(/a/.test(value?.text));", ["matches"]],
		["use(/a/.test(read().text));", []],
		["use(/a/.test());", ["matches"]],

		// What it matched, and its groups
		["use(/a/.exec(text)![0]);", ["matches"]],
		["use(/a/.exec(text)![name]);", ["captures", "matches"]],
		['use(/a/.exec(text)!["0"]);', ["matches"]],
		["use(/a/.exec(text)!.input);", ["matches"]],
		["use(/a/.exec(text)?.[1]);", ["captures", "matches"]],
		["use(/a/.exec(text)!.groups);", ["captures", "matches"]],
		["const a = /a/.exec(text); use(a![1]);", ["captures", "matches"]],
	])("is for some changes in: %s", (code, expected) => {
		expect(getReliedOn(code)).toEqual(expected);
	});

	it("skips nodes that a parser has no keys for", () => {
		const reliedOn = getReliedOn(
			"class A { #a = /a/; b() { this.#a.test(text); } }",
			(sourceCode) =>
				Object.create(sourceCode, {
					visitorKeys: {
						value: { ...sourceCode.visitorKeys, Identifier: undefined },
					},
				}) as SourceCode,
		);

		expect(reliedOn).toEqual([]);
	});
});
