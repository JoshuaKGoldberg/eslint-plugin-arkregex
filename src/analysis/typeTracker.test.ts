import type {
	Expression,
	ExpressionStatement,
	SimpleCallExpression,
} from "estree";

import { describe, expect, it } from "vitest";

import { rule as noUselessDollarReplacements } from "../rules/patterns/no-useless-dollar-replacements.ts";
import { createTypedRuleTester } from "../rules/typedRuleTester.ts";
import { analyzeCode } from "./analyzeCode.ts";
import { isString, maybeString } from "./typeTracker.ts";

/** Checks the value that some code gives to use(). */
function checkValue(code: string, check: typeof isString) {
	return analyzeCode(code, (context) => {
		const { expression } = context.sourceCode.ast.body.at(
			-1,
		) as ExpressionStatement;
		const [value] = (expression as SimpleCallExpression).arguments;

		return check(context, value as Expression);
	});
}

describe(isString, () => {
	it.each([
		'use("a");',
		"use(`a${b}`);",
		"use(a as string);",
		'use("a" as Name);',
		"use(String(a));",
		'use("a" + b);',
		'use(a + "b");',
		'use(a ? "b" : "c");',
		'use("a" || "b");',
		'use("a".trim());',
		'use("a".trim().slice(1));',
		'const a = "a"; use(a);',
		'const a = "a"; const b = a; use(b);',
		"let a: string; use(a);",
	])("%s", (code) => {
		expect(checkValue(code, isString)).toBe(true);
	});

	it.each([
		"use(1);",
		"use(a);",
		"use(a as Name);",
		"use(a + b);",
		'use("a" - "b");',
		"use(Number(a));",
		"use(a());",
		"use(a()());",
		'use(a ? "b" : c);',
		'use(a ? b : "c");',
		'use("a" || b);',
		'use(a || "b");',
		"use(a.trim());",
		'use("a".indexOf("b"));',
		'use("a"[trim]());',
		'use("a"["trim"]());',
		'let a = "a"; use(a);',
		"let a; use(a);",
		"const a = 1; use(a);",
		"let a: number; use(a);",
		'const { a } = "a"; use(a);',
		'const [a] = "a"; use(a);',
		'import a from "a"; use(a);',
		// Values that come from themselves
		"const a = a; use(a);",
		"const a = b; const b = a; use(a);",
	])("not %s", (code) => {
		expect(checkValue(code, isString)).toBe(false);
	});
});

describe(maybeString, () => {
	it.each(['use("a");', "use(a);", "use(a.trim());", "const a = b; use(a);"])(
		"%s",
		(code) => {
			expect(checkValue(code, maybeString)).toBe(true);
		},
	);

	it.each([
		"use(1);",
		"use([]);",
		"use({});",
		"use(new A());",
		"use(() => {});",
		"const a = []; use(a);",
	])("not %s", (code) => {
		expect(checkValue(code, maybeString)).toBe(false);
	});
});

// With types, they're what decides it
createTypedRuleTester().run("isString", noUselessDollarReplacements, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
declare function read(): string;
read().replace(regex("(a)"), "$2");
`,
			errors: [{ messageId: "numberRef" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
declare function read(): { replace(pattern: RegExp, text: string): void };
read().replace(regex("(a)"), "$2");
`,
	],
});
