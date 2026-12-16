import { rule } from "./no-legacy-features.ts";
import { ruleTester } from "./ruleTester.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

ruleTester.run("no-legacy-features", rule, {
	invalid: [
		...[
			`import { regex } from "arkregex"; regex("a").compile("b");`,
			`import { regex } from "arkregex"; const a = regex("a"); a.compile("b");`,
			`import { regex } from "arkregex"; regex.as<"a">("a").compile("b");`,
		].map((code) => ({ code, errors: [{ messageId: "compile" as const }] })),
		...[
			`RegExp.$1;`,
			`RegExp.$9;`,
			`RegExp["$&"];`,
			`RegExp.lastMatch;`,
			`globalThis.RegExp.input;`,
		].map((code) => ({ code, errors: [{ messageId: "static" as const }] })),
	],
	valid: [
		`RegExp.prototype;`,
		`RegExp.$10;`,
		`RegExp[$1];`,
		`RegExp[1];`,
		`class RegExp { static $1 = ""; } RegExp.$1;`,
		`other.$1;`,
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
