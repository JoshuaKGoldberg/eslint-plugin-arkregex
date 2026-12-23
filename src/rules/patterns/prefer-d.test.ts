import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-d.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-d", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^0-9]");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\D");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9]";
regex(s);
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "\\d";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-" + "9]";
regex(s);
`,
			errors: [{ column: 11, endColumn: 23, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]", "v");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[0-9]--[0-7]]", "v");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\d--[0-7]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[0-:]--:]", "v");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{0|1|2|3|4|5|6|7|8|9}]", "v");
`,
			errors: [{ column: 8, endColumn: 34, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^0-9\\w]");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "unexpected" }],
			options: [{ insideCharacterClass: "d" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[^\\d\\w]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-z]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			options: [{ insideCharacterClass: "d" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\da-z]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\da-z]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: `
import { regex } from "arkregex";
regex("[0-9a-z]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\da-z]--0]", "v");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: `
import { regex } from "arkregex";
regex("[[0-9a-z]--0]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[0-9a-z]--0]", "v");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "unexpected" }],
			options: [{ insideCharacterClass: "d" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[[\\da-z]--0]", "v");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\d");
`,
		`
import { regex } from "arkregex";
regex("[1-9]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^0-9\\w]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{0|1|2|3|4|5|6|7|8}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{0|1|2|3|4|5|6|7|8|9|a}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{0|1|2|3|4|5|6|7|8|9|abc}]", "v");
`,
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-z]");
`,
			options: [{ insideCharacterClass: "ignore" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\da-z]");
`,
			options: [{ insideCharacterClass: "ignore" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-z]");
`,
			options: [{ insideCharacterClass: "range" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\da-z]");
`,
			options: [{ insideCharacterClass: "d" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d--0]", "v");
`,
			options: [{ insideCharacterClass: "range" }],
		},
	],
});
