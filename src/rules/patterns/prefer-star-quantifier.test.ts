import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-star-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-star-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{0,}");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{0,}?");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a*?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,}");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,}", "v");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)*", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,}?");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)*?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{0,}";
regex(s);
`,
			errors: [{ column: 13, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
const s = "a*";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{0" + ",}";
regex(s);
`,
			errors: [{ column: 11, endColumn: 23, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a*");
`,
		`
import { regex } from "arkregex";
regex("a*?");
`,
		`
import { regex } from "arkregex";
regex("(a*)");
`,
		`
import { regex } from "arkregex";
regex("(a*?)");
`,
		`
import { regex } from "arkregex";
regex("[a{0,}]");
`,
		`
import { regex } from "arkregex";
regex("a{0,10}");
`,
	],
});
