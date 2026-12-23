import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-lookarounds-assertion.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-lookarounds-assertion", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("x(?=)");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x(?!)");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=)x");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!)x");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x(?=|)");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x(?!|)");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=|)x");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!|)x");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x(?=y|)");
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x(?!y|)");
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=y|)x");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!y|)x");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a*)");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|b*)");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("x(?=[\\q{}])", "v");
`,
			errors: [{ column: 9, endColumn: 20, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("x(?=y)");
`,
		`
import { regex } from "arkregex";
regex("x(?!y)");
`,
		`
import { regex } from "arkregex";
regex("(?<=y)x");
`,
		`
import { regex } from "arkregex";
regex("(?<!y)x");
`,
		`
import { regex } from "arkregex";
regex("(^)x");
`,
		`
import { regex } from "arkregex";
regex("x($)");
`,
		`
import { regex } from "arkregex";
regex("(?=(?=.).*)");
`,
		`
import { regex } from "arkregex";
regex("(?=$|a)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\ba*\\b)");
`,
		String.raw`
import { regex } from "arkregex";
regex("b?r(#*)\"(?:[^\"]|\"(?!\\1))*\"\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("x(?=[\\q{a}])", "v");
`,
	],
});
