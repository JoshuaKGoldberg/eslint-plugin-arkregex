import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-obscure-range.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-obscure-range", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[а-я А-Я]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\1-\\x13]");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x20-\\113]");
`,
			errors: [{ column: 9, endColumn: 20, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\n-\\r]");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\cA-Z]");
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A-z]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-A]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[Z-a]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[A-\\x43]");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[*+-/]");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[ -\\/]--+]", "v");
`,
			errors: [{ column: 10, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[а-я А-Я]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
			],
			options: [{ allowed: "alphanumeric" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\d\\0-\\x1f\\cA-\\cZ\\2-\\5\\012-\\123\\x10-\\uffff a-z a-f]");
`,
		`
import { regex } from "arkregex";
regex("[[0-9]--[6-8]]", "v");
`,
		{
			code: `
import { regex } from "arkregex";
regex("[а-я А-Я]");
`,
			options: [{ allowed: ["alphanumeric", "а-я", "А-Я"] }],
		},
		`
import { regex } from "arkregex";
regex("[a-a]");
`,
	],
});
