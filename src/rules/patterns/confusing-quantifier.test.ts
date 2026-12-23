import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./confusing-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("confusing-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(a?){5}");
`,
			errors: [
				{ column: 12, endColumn: 15, line: 3, messageId: "confusingCapturing" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a?){5}");
`,
			errors: [{ column: 14, endColumn: 17, line: 3, messageId: "confusing" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a?b*|c+){4}");
`,
			errors: [{ column: 19, endColumn: 22, line: 3, messageId: "confusing" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|}]+", "v");
`,
			errors: [{ column: 17, endColumn: 18, line: 3, messageId: "confusing" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a+");
`,
		`
import { regex } from "arkregex";
regex("a?");
`,
		`
import { regex } from "arkregex";
regex("(a|b?)*");
`,
		`
import { regex } from "arkregex";
regex("(a?){0,3}");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a|\\b)+");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|b}]+", "v");
`,
	],
});
