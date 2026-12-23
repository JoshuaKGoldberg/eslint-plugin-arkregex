import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./use-ignore-case.ts";

const ruleTester = createRuleTester();

ruleTester.run("use-ignore-case", rule, {
	invalid: [
		// Without the letters, what's left would mean something else, as in [A-C1-9]
		{
			code: `
import { regex } from "arkregex";
regex("[A-C1a-c-9]");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A^-a]");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a\\0A1]");
`,
			errors: [{ messageId: "unexpected" }],
		},
		// Or wouldn't be valid
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[B-C1b-c-\\d]", "u");
`,
			errors: [{ messageId: "unexpected" }],
		},
		// Classes and strings that can be removed as a whole
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[A\\q{a}1]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}1]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A[a]1]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[[a]1]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[a]1[A]]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[[a]1]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[1[Aa]]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[1[A]]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-zA-Z]");
`,
			errors: [{ column: 1, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-z]", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[aA][aA][aA][aA][aA]");
`,
			errors: [{ column: 1, endColumn: 30, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a][a][a][a][a]", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[aA]", "u");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]", "iu");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[aA]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]", "iv");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b0[xX][a-fA-F0-9]+\\b");
`,
			errors: [{ column: 1, endColumn: 33, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b0[x][a-f0-9]+\\b", "i");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|A}]", "v");
`,
			errors: [{ column: 22, endColumn: 23, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[xX]", "g");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[x]", "gi");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{A}\\q{a}]", "v");
`,
			errors: [{ column: 26, endColumn: 27, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{A}]", "iv");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|1}\\q{A|2}]", "v");
`,
			errors: [{ column: 30, endColumn: 31, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|1}\\q{2}]", "iv");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|1}\\q{2|A}]", "v");
`,
			errors: [{ column: 30, endColumn: 31, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|1}\\q{2}]", "iv");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp");
`,
		`
import { regex } from "arkregex";
regex("[aA]", "i");
`,
		`
import { regex } from "arkregex";
regex("[aA]a");
`,
		`
import { regex } from "arkregex";
regex("[aAb]");
`,
		`
import { regex } from "arkregex";
regex("[aaaa]");
`,
		`
import { regex } from "arkregex";
regex("regexp", "u");
`,
		`
import { regex } from "arkregex";
regex("[aA]", "iu");
`,
		`
import { regex } from "arkregex";
regex("[aA]a", "u");
`,
		`
import { regex } from "arkregex";
regex("[aAb]", "u");
`,
		`
import { regex } from "arkregex";
regex("[aaaa]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b[aA]", "u");
`,
		`
import { regex } from "arkregex";
regex("[a-zA-Z]", "u");
`,
		`
import { regex } from "arkregex";
regex("regexp", "v");
`,
		`
import { regex } from "arkregex";
regex("[aA]", "iv");
`,
		`
import { regex } from "arkregex";
regex("[aA]a", "v");
`,
		`
import { regex } from "arkregex";
regex("[aAb]", "v");
`,
		`
import { regex } from "arkregex";
regex("[aaaa]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b[aA]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a-zA-Z]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a-zA-Z]").source;
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\Da]");
`,
		`
import { regex } from "arkregex";
const flags = "g";
regex("[xX]", flags);
console.log(flags);
`,
	],
});
