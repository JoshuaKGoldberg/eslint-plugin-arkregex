import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-w.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-w", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-zA-Z_]");
`,
			errors: [{ column: 8, endColumn: 20, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-zA-Z_#]");
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w#]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\da-zA-Z_#]");
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w#]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[0-9a-z_[\\s&&\\p{ASCII}]]", "iv");
`,
			errors: [{ column: 8, endColumn: 34, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w[\\s&&\\p{ASCII}]]", "iv");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9a-z_]", "i");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^0-9a-zA-Z_]");
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\W");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^0-9A-Z_]", "i");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\W", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9A-Z_]";
regex(s, "i");
`,
			errors: [{ column: 12, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "\\w";
regex(s, "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9" + "A-Z_]";
regex(s, "i");
`,
			errors: [{ column: 11, endColumn: 27, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9A-Z_c]";
regex(s, "i");
`,
			errors: [{ column: 12, endColumn: 22, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "\\w";
regex(s, "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9" + "A-Z_c]";
regex(s, "i");
`,
			errors: [{ column: 11, endColumn: 28, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[0-9A-Z_-]";
regex(s, "i");
`,
			errors: [{ column: 12, endColumn: 22, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "[\\w-]";
regex(s, "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = "[0-9a-zA-Z_]";
regex(pattern);
console.log(pattern);
`,
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "unexpected" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst digits = "0-9";\nregex(`[${digits}a-zA-Z_]`);\nconsole.log(digits);\n',
			errors: [{ column: 7, endColumn: 27, line: 4, messageId: "unexpected" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`[0-9a-zA-Z_-]`);\n',
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\Da-zA-Z_#]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\Da-zA-Z_#]", "v");
`,
	],
});
