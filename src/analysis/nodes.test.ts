import type { Expression, Literal, TemplateLiteral } from "estree";

import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";
import {
	dereferenceOwnedVariable,
	dereferenceVariable,
	findFunction,
	findVariable,
	getParent,
	getRawValueRange,
	getStaticValue,
	getStringIfConstant,
	getStringValueRange,
	isKnownMethodCall,
} from "./nodes.ts";

/** Runs a function with what's given to use() in some code. */
function analyzeArgument<Result>(
	code: string,
	analyze: (
		context: Parameters<Parameters<typeof analyzeCode>[1]>[0],
		argument: Expression,
	) => Result,
) {
	return analyzeCode(code, (context, find) => {
		const text = /use\(.*\)/s.exec(code)?.[0] ?? "";

		return analyze(
			context,
			find(text, "CallExpression").arguments[0] as Expression,
		);
	});
}

describe(dereferenceOwnedVariable, () => {
	it.each([
		['use("a");', '"a"'],
		['const a = "a"; use(a);', '"a"'],
		['const a = "a"; const b = a; use(b);', '"a"'],

		// Values that other code can use, or depend on the type of
		['const a = "a"; use(a); a;', "a"],
		['const a: "a" = "a"; use(a);', "a"],
		['export const a = "a"; use(a);', "a"],

		// Values that aren't known
		["use(a);", "a"],
		["function f(a) { use(a); }", "a"],
		["const { a } = value; use(a);", "a"],
		['let a; a = "a"; use(a);', "a"],
		['let a; a = "a"; a = use(a);', "a"],
		['use(a); var a = "a";', "a"],
	])("%s", (code, expected) => {
		const text = analyzeArgument(code, (context, argument) =>
			context.sourceCode.getText(dereferenceOwnedVariable(context, argument)),
		);

		expect(text).toBe(expected);
	});
});

describe(dereferenceVariable, () => {
	it.each([
		['const a = "a"; use(a); a;', '"a"'],
		['let a = "a"; use(a); a;', '"a"'],
		['let a = "a"; use(a); a = "b";', "a"],
		["let a; use(a);", "a"],
		["use(a);", "a"],
	])("%s", (code, expected) => {
		const text = analyzeArgument(code, (context, argument) =>
			context.sourceCode.getText(dereferenceVariable(context, argument)),
		);

		expect(text).toBe(expected);
	});
});

describe(findFunction, () => {
	it.each([
		["function f() {} f();", "FunctionDeclaration"],
		["const f = function () {}; f();", "FunctionExpression"],
		["const f = () => {}; f();", "ArrowFunctionExpression"],
		["const g = () => {}; const f = g; f();", "ArrowFunctionExpression"],

		["f();", undefined],
		["let f = () => {}; f();", undefined],
		["const f = value(); f();", undefined],
		["function g(f) { f(); }", undefined],
		["function f() {} function f() {} f();", undefined],
		["const f = g; const g = f; f();", undefined],
	])("%s", (code, expected) => {
		const type = analyzeCode(
			code,
			(context, find) => findFunction(context, find("f", "Identifier"))?.type,
		);

		expect(type).toBe(expected);
	});
});

describe(findVariable, () => {
	it("finds the name of a function expression inside of it", () => {
		const type = analyzeCode(
			"use(function f() { f(); });",
			(context, find) =>
				findVariable(context, find("f", "Identifier"))?.defs[0].type,
		);

		expect(type).toBe("FunctionName");
	});

	it("finds variables from the function expression they're given to", () => {
		const name = analyzeCode(
			"use(function f(a) {});",
			(context, find) =>
				findVariable(context, {
					...find("a", "Identifier"),
					parent: find("function f(a) {}", "FunctionExpression"),
				} as never)?.name,
		);

		expect(name).toBe("a");
	});
});

describe(getParent, () => {
	it("gives nothing for nothing", () => {
		expect(getParent(null)).toBeNull();
	});
});

describe(getStaticValue, () => {
	it.each([
		['use("a" + "b");', "ab"],
		["use(2 * 3);", 6],
		["use(/a/.source);", "a"],
		['use(/a/["source"]);', "a"],
		["use(/a/g.flags);", "g"],
		["use(`a${1}b${'c'}`);", "a1bc"],
		['const a = "a"; use(a + "b");', "ab"],
		["const a = /a/; use(`${a.source}b`);", "ab"],
	])("%s", (code, expected) => {
		expect(analyzeArgument(code, getStaticValue)).toEqual({ value: expected });
	});

	it.each([
		"use(a);",
		'use(a + "b");',
		'use("a" + b);',
		"use(1 + 2);",
		'use("a" + 1);',
		"use(a.source);",
		"use(`a${b}`);",
		"class A { #a; b() { use(this.#a); } }",
	])("%s", (code) => {
		expect(analyzeArgument(code, getStaticValue)).toBeNull();
	});
});

describe(getStringIfConstant, () => {
	it.each([
		['use("a");', "a"],
		["use(1);", "1"],
		['use("a" + "b");', "ab"],
		["use(`a`);", "a"],
		["use(a);", null],
		["use(a());", null],
	])("%s", (code, expected) => {
		expect(analyzeArgument(code, getStringIfConstant)).toBe(expected);
	});
});

describe(getStringValueRange, () => {
	it.each([
		[String.raw`use("a\nb");`, 0, 1, "a"],
		[String.raw`use("a\nb");`, 1, 2, String.raw`\n`],
		[String.raw`use("a\nb");`, 1, 3, String.raw`\nb`],
		["use(`a\r\nb`);", 1, 2, "\r\n"],

		// Half of a character can't be written on its own
		['use("👍");', 0, 1, "👍"],

		["use(/a/);", 0, 1, undefined],
		['use("a");', 0, 2, undefined],
		["use(`a${b}`);", 0, 1, undefined],
	])("%s from %i to %i", (code, start, end, expected) => {
		const text = analyzeArgument(code, ({ sourceCode }, argument) => {
			const range = getStringValueRange(
				sourceCode,
				argument as Literal | TemplateLiteral,
				start,
				end,
			);

			return range && sourceCode.text.slice(...range);
		});

		expect(text ?? undefined).toBe(expected);
	});

	it("gives nothing for a template with an invalid escape", () => {
		const range = analyzeCode("tag`\\u`;", ({ sourceCode }, find) =>
			getStringValueRange(sourceCode, find("`\\u`", "TemplateLiteral"), 0, 0),
		);

		expect(range).toBeNull();
	});
});

describe(getRawValueRange, () => {
	it.each([
		// Empty ranges are between tokens
		["ab", "ab", 1, 1, [11, 11]],
		["ab", "ab", 2, 2, [12, 12]],
		["", "", 0, 0, [10, 10]],
		// ...before any escaped line breaks
		["a\\\nb", "ab", 1, 1, [11, 11]],
		// ...but not in the middle of one
		["👍", "👍", 1, 1, null],

		// The value isn't what's written
		["a", "b", 0, 1, null],
		[String.raw`\u`, "a", 0, 1, null],
	])("%j as %j from %i to %i", (raw, value, start, end, expected) => {
		expect(getRawValueRange(raw, 10, value, start, end)).toEqual(expected);
	});

	it("only gives exact ranges when asked to", () => {
		expect(getRawValueRange("👍", 10, "👍", 0, 1, true)).toBeNull();
		expect(getRawValueRange("👍", 10, "👍", 1, 2, true)).toBeNull();
		expect(getRawValueRange("👍", 10, "👍", 0, 2, true)).toEqual([10, 12]);
	});
});

describe(isKnownMethodCall, () => {
	it.each([
		["value.match(a)", true],
		["value.match()", false],
		["value.match(a, b)", false],
		["value.match(...a)", false],
		["value.other(a)", false],
		['value["match"](a)', false],
		["match(a)", false],
		["value.#match(a)", false],
		["super.match(a)", false],
	])("%s", (text, expected) => {
		const isKnown = analyzeCode(
			`class A extends B { #match; b() { ${text}; } }`,
			(_, find) =>
				isKnownMethodCall(find(text, "CallExpression"), { match: 1 }),
		);

		expect(isKnown).toBe(expected);
	});
});
