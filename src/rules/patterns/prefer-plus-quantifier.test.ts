import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-plus-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-plus-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{1,}");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{1,}?");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a+?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){1,}");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){1,}", "v");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)+", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){1,}?");
`,
			errors: [{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)+?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{1,}";
regex(s);
`,
			errors: [{ column: 13, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
const s = "a+";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{1" + ",}";
regex(s);
`,
			errors: [{ column: 11, endColumn: 23, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a+");
`,
		`
import { regex } from "arkregex";
regex("a+?");
`,
		`
import { regex } from "arkregex";
regex("(a+)");
`,
		`
import { regex } from "arkregex";
regex("(a+?)");
`,
		`
import { regex } from "arkregex";
regex("[a{1,}]");
`,
		`
import { regex } from "arkregex";
regex("a{1,2}");
`,
	],
});
