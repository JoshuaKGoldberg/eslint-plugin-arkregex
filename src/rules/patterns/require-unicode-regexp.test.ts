import { ruleTester } from "../ruleTester.ts";
import { rule } from "./require-unicode-regexp.ts";

ruleTester.run("require-unicode-regexp", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
function f(RegExp) { return regex('foo') }
`,
			errors: [{ column: 29, endColumn: 41, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
function f(RegExp) { return regex('foo', "u") }
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo")
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "u")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "gimy")
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "gimuy")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo')
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex('foo', "u")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo', '')
`,
			errors: [{ column: 14, endColumn: 16, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex('foo', 'u')
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo', 'gimy')
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex('foo', 'gimuy')
`,
		},
		{
			code: `
import { regex } from "arkregex";
const flags = 'gi'; regex('foo', flags)
`,
			errors: [{ column: 16, endColumn: 18, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
const flags = 'giu'; regex('foo', flags)
`,
		},
		// regex.as() types need flags in order
		...[
			["y", "uy"],
			["gimy", "gimuy"],
		].map(([before, after]) => ({
			code: `import { regex } from "arkregex"; regex.as("foo", "${before}");`,
			errors: [{ messageId: "require" as const }],
			output: `import { regex } from "arkregex"; regex.as("foo", "${after}");`,
		})),
		{
			code: '\nimport { regex } from "arkregex";\nregex("\u2764\ufe0f")\n',
			errors: [{ column: 1, endColumn: 12, line: 3, messageId: "require" }],
			output:
				'\nimport { regex } from "arkregex";\nregex("\u2764\ufe0f", "u")\n',
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "i")
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "iu")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("ab+c")
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("ab+c", "u")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a.*b")
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("a.*b", "u")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("<[^<>]+>")
`,
			errors: [{ column: 1, endColumn: 18, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("<[^<>]+>", "u")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("k", "i")
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "i")
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\bfoo", "i")
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[😃]")
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("😃+")
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{Ll}")
`,
			errors: [{ column: 1, endColumn: 17, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("<[^<>]>")
`,
			errors: [{ column: 1, endColumn: 17, line: 3, messageId: "require" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("foo", "u")
`,
		`
import { regex } from "arkregex";
regex("foo", "gimuy")
`,
		`
import { regex } from "arkregex";
regex('', 'u')
`,
		`
import { regex } from "arkregex";
regex('', 'gimuy')
`,
		`
import { regex } from "arkregex";
const flags = 'u'; regex('', flags)
`,
		`
import { regex } from "arkregex";
const flags = 'g'; regex('', flags + 'u')
`,
		`
import { regex } from "arkregex";
const flags = 'gimu'; regex('foo', flags[3])
`,
		`
import { regex } from "arkregex";
regex('', flags)
`,
		`
import { regex } from "arkregex";
function f(flags) { return regex('', flags) }
`,
		`
import { regex } from "arkregex";
regex("foo", "v")
`,
		`
import { regex } from "arkregex";
regex('foo', 'v')
`,
		`
import { regex } from "arkregex";
const flags = 'gimu'; regex('foo', flags[0])
`,
	],
});
