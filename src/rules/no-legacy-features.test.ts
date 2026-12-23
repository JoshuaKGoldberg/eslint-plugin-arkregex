import { rule } from "./no-legacy-features.ts";
import { createRuleTester } from "./ruleTester.ts";
import { createTypedRuleTester } from "./typedRuleTester.ts";

const ruleTester = createRuleTester();

const typedRuleTester = createTypedRuleTester();

ruleTester.run("no-legacy-features", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a").compile("b");
`,
			errors: [{ messageId: "compile" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
a.compile("b");
`,
			errors: [{ messageId: "compile" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a">("a").compile("b");
`,
			errors: [{ messageId: "compile" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a")["compile"]("b");
`,
			errors: [{ messageId: "compile" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a")[\`compile\`]("b");
`,
			errors: [{ messageId: "compile" }],
		},
		{
			code: `
import { regex } from "arkregex";
const { compile } = regex("a");
`,
			errors: [{ messageId: "compile" }],
		},
		{ code: `RegExp.$1;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp.$9;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp["$&"];`, errors: [{ messageId: "static" }] },
		{ code: `RegExp.lastMatch;`, errors: [{ messageId: "static" }] },
		{ code: `(RegExp as any).$1;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp!.lastMatch;`, errors: [{ messageId: "static" }] },
		{ code: `globalThis.RegExp.input;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp[\`$1\`];`, errors: [{ messageId: "static" }] },
		{
			code: `
const key = "$1";
RegExp[key];
`,
			errors: [{ messageId: "static" }],
		},
		{ code: `const { $1 } = RegExp;`, errors: [{ messageId: "static" }] },
		{
			code: `
let $1;
({ $1 } = RegExp);
`,
			errors: [{ messageId: "static" }],
		},
		{ code: `const { $1 } = RegExp!;`, errors: [{ messageId: "static" }] },
		{
			code: `function f({ $1 } = RegExp) {}`,
			errors: [{ messageId: "static" }],
		},
		{ code: `RegExp.$_;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp["$'"];`, errors: [{ messageId: "static" }] },
		{ code: 'RegExp["$`"];', errors: [{ messageId: "static" }] },
		{ code: `RegExp["$+"];`, errors: [{ messageId: "static" }] },
		{ code: `RegExp.leftContext;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp.rightContext;`, errors: [{ messageId: "static" }] },
		{ code: `RegExp.lastParen;`, errors: [{ messageId: "static" }] },
	],
	valid: [
		`RegExp.prototype;`,
		`RegExp.$10;`,
		`RegExp[$1];`,
		`RegExp[1];`,
		`
class RegExp {
	static $1 = "";
}
RegExp.$1;
`,
		`other.$1;`,
		`const { $1 } = other;`,
		`const { prototype } = RegExp;`,
		`other.compile("a");`,
		`
class A {
	static #a = 1;
	a = A.#a;
}
`,
		`
import { regex } from "arkregex";
regex("a").test("a");
`,
		// Destructuring of values that aren't known
		`
function last({ $1 }) {}
`,
		`
for (const { $1 } of [RegExp]) {
}
`,
		`
const [{ $1 }] = [RegExp];
`,
	],
});

typedRuleTester.run("no-legacy-features with types", rule, {
	invalid: [
		{
			code: `
import type { Regex } from "arkregex";
declare const a: Regex<"a">;
a.compile("b");
`,
			errors: [{ messageId: "compile" }],
		},
	],
	valid: [
		`
declare const a: { compile(a: string): void };
a.compile("b");
`,
	],
});
