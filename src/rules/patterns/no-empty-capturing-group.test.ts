import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-capturing-group.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-capturing-group", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(\\b)");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a($)");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(^)a");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("()a");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\b\\b|(?:\\B|$))a");
`,
			errors: [{ column: 8, endColumn: 26, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a([\\q{}])", "v");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(a)");
`,
		String.raw`
import { regex } from "arkregex";
regex("a(\\bb)");
`,
		String.raw`
import { regex } from "arkregex";
regex("a(\\b|b)");
`,
		String.raw`
import { regex } from "arkregex";
regex("a([\\q{a}])", "v");
`,
	],
});
