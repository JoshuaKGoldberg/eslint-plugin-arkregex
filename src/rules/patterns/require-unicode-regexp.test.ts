import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./require-unicode-regexp.ts";

const ruleTester = createRuleTester();

ruleTester.run("require-unicode-regexp", rule, {
	invalid: [
		// u would make regex() reject these
		{
			code: `
import { regex } from "arkregex";
regex("^[^\\\\s\u200b]+$");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		// The result's type would have to change too
		{
			code: `
import { regex, type Regex } from "arkregex";
const r: Regex<string, { flags: "y" }> = regex("a", "y");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const r = regex("a", "y") satisfies Regex<string, { flags: "y" }>;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
function f(): Regex<string, { flags: "y" }> {
	return regex("a", "y");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const f = (): Regex<string, { flags: "y" }> => regex("a", "y");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
class C {
	r: Regex<string, { flags: "y" }> = regex("a", "y");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const o: { r: Regex<string, { flags: "y" }> } = { r: regex("a", "y") };
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const r: Regex = regex.as("a", "y");
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex, type Regex } from "arkregex";
const r: Regex = regex.as("a", "uy");
`,
		},
		{
			code: `
import { regex } from "arkregex";
function f(RegExp) {
	return regex("foo");
}
`,
			errors: [{ column: 9, endColumn: 21, line: 4, messageId: "require" }],
			// What functions return may be relied on
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo");
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "gimy");
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "gimuy");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo');
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex('foo', "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "");
`,
			errors: [{ column: 14, endColumn: 16, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo', 'gimy');
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex('foo', 'gimuy');
`,
		},
		{
			code: `
import { regex } from "arkregex";
const flags = "gi";
regex("foo", flags);
`,
			errors: [{ column: 16, endColumn: 18, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
const flags = "giu";
regex("foo", flags);
`,
		},
		// regex.as() types need flags in order
		{
			code: `
import { regex } from "arkregex";
regex.as("foo", "y");
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex.as("foo", "uy");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex.as("foo", "gimy");
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex.as("foo", "gimuy");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("\u2764\ufe0f");
`,
			errors: [{ column: 1, endColumn: 12, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("\u2764\ufe0f", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "i");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("foo", "iu");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("ab+c");
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("ab+c", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a.*b");
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("a.*b", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("<[^<>]+>");
`,
			errors: [{ column: 1, endColumn: 18, line: 3, messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("<[^<>]+>", "u");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("k", "i");
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "i");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\bfoo", "i");
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[😃]");
`,
			errors: [{ column: 1, endColumn: 14, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("😃+");
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{Ll}");
`,
			errors: [{ column: 1, endColumn: 17, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("<[^<>]>");
`,
			errors: [{ column: 1, endColumn: 17, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[s]+)+", "i");
`,
			errors: [{ column: 21, endColumn: 22, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(".+");
`,
			errors: [{ column: 1, endColumn: 12, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("as?", "i");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a.+");
`,
			errors: [{ column: 1, endColumn: 13, line: 3, messageId: "require" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^s]+", "i");
`,
			errors: [{ column: 17, endColumn: 18, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[0-\\uFFFF]+");
`,
			errors: [{ column: 1, endColumn: 22, line: 3, messageId: "require" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("([^a-\\uF0FF])");
`,
			errors: [{ column: 1, endColumn: 24, line: 3, messageId: "require" }],
		},
		// Escapes that u doesn't allow
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\-");
`,
			errors: [{ messageId: "require" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("foo", "u");
`,
		`
import { regex } from "arkregex";
regex("foo", "gimuy");
`,
		`
import { regex } from "arkregex";
regex("", "u");
`,
		`
import { regex } from "arkregex";
regex("", "gimuy");
`,
		`
import { regex } from "arkregex";
const flags = "u";
regex("", flags);
`,
		`
import { regex } from "arkregex";
const flags = "g";
regex("", flags + "u");
`,
		`
import { regex } from "arkregex";
const flags = "gimu";
regex("foo", flags[3]);
`,
		`
import { regex } from "arkregex";
regex("", flags);
`,
		`
import { regex } from "arkregex";
function f(flags) {
	return regex("", flags);
}
`,
		`
import { regex } from "arkregex";
regex("foo", "v");
`,
		`
import { regex } from "arkregex";
regex('foo', 'v');
`,
		`
import { regex } from "arkregex";
const flags = "gimu";
regex("foo", flags[0]);
`,
	],
});
