import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-super-linear-move.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-super-linear-move", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a*b", "i");
`,
			errors: [{ data: { attack: "/A+/i" }, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?i:a*b)");
`,
			errors: [{ data: { attack: "/A+/" }, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?-i:a*b)", "i");
`,
			errors: [{ data: { attack: "/a+/" }, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?i:a*)(?-i:b)", "i");
`,
			errors: [{ data: { attack: "/A+/" }, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\s*:");
`,
			errors: [
				{ data: { attack: String.raw`/\s+/` }, messageId: "unexpected" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*:");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^\\s*(\\w+)\\s*[:=]", "m");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("((?:\\\\{2})*)(\\\\?)\\|", "g");
`,
			errors: [{ column: 9, endColumn: 21, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-z_][A-Z_0-9]*(?=\\s*\\()", "i");
`,
			errors: [{ column: 14, endColumn: 24, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\d)\\w+(?=\\s*\\()", "i");
`,
			errors: [{ column: 15, endColumn: 19, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]+a", "v");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
export default regex("a*");
`,
			errors: [{ column: 23, endColumn: 25, line: 3, messageId: "unexpected" }],
			options: [{ report: "potential" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*b").source;
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
			options: [{ ignorePartial: false }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*b", "y");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
			options: [{ ignoreSticky: false }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:(?:ab|c$)+)d", "v");
`,
			errors: [{ column: 11, endColumn: 21, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("()+");
`,
		`
import { regex } from "arkregex";
regex("[]+");
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1");
`,
		`
import { regex } from "arkregex";
regex("(?=)*");
`,
		// Patterns with more than eight backreferences would take too long to fully check
		String.raw`
import { regex } from "arkregex";
regex("(a)(\\1\\1)(\\2\\2)(\\3\\3)(\\4\\4)(\\5\\5)");
`,
		`
import { regex } from "arkregex";
regex("regexp");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\ba*:");
`,
		`
import { regex } from "arkregex";
regex("a*");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]+", "v");
`,
		{
			code: `
import { regex } from "arkregex";
regex("a*").test(input);
`,
			options: [{ report: "potential" }],
		},
		{
			code: `
import { regex } from "arkregex";
export default regex("a*");
`,
			options: [{ report: "certain" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*b").source;
`,
			options: [{ ignorePartial: true }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*b", "y");
`,
			options: [{ ignoreSticky: true }],
		},
		String.raw`
import { regex } from "arkregex";
regex("(?:(n)^\\1)+", "v");
`,
	],
});
