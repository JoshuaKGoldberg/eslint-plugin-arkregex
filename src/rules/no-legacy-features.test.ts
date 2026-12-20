import { rule } from "./no-legacy-features.ts";
import { ruleTester } from "./ruleTester.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

ruleTester.run("no-legacy-features", rule, {
	invalid: [
		...[
			`import { regex } from "arkregex"; regex("a").compile("b");`,
			`import { regex } from "arkregex"; const a = regex("a"); a.compile("b");`,
			`import { regex } from "arkregex"; regex.as<"a">("a").compile("b");`,
			`import { regex } from "arkregex"; regex("a")["compile"]("b");`,
			'import { regex } from "arkregex"; regex("a")[`compile`]("b");',
			`import { regex } from "arkregex"; const { compile } = regex("a");`,
		].map((code) => ({ code, errors: [{ messageId: "compile" as const }] })),
		...[
			`RegExp.$1;`,
			`RegExp.$9;`,
			`RegExp["$&"];`,
			`RegExp.lastMatch;`,
			`(RegExp as any).$1;`,
			`RegExp!.lastMatch;`,
			`globalThis.RegExp.input;`,
			"RegExp[`$1`];",
			`const key = "$1"; RegExp[key];`,
			`const { $1 } = RegExp;`,
			`let $1; ({ $1 } = RegExp);`,
			`const { $1 } = RegExp!;`,
			`function f({ $1 } = RegExp) {}`,
			`RegExp.$_;`,
			`RegExp["$'"];`,
			"RegExp['$`'];",
			`RegExp["$+"];`,
			`RegExp.leftContext;`,
			`RegExp.rightContext;`,
			`RegExp.lastParen;`,
		].map((code) => ({ code, errors: [{ messageId: "static" as const }] })),
	],
	valid: [
		`RegExp.prototype;`,
		`RegExp.$10;`,
		`RegExp[$1];`,
		`RegExp[1];`,
		`class RegExp { static $1 = ""; } RegExp.$1;`,
		`other.$1;`,
		`const { $1 } = other;`,
		`const { prototype } = RegExp;`,
		`other.compile("a");`,
		`class A { static #a = 1; a = A.#a; }`,
		`import { regex } from "arkregex"; regex("a").test("a");`,
	],
});

typedRuleTester.run("no-legacy-features with types", rule, {
	invalid: [
		{
			code: `import type { Regex } from "arkregex"; declare const a: Regex<"a">; a.compile("b");`,
			errors: [{ messageId: "compile" }],
		},
	],
	valid: [`declare const a: { compile(a: string): void }; a.compile("b");`],
});
