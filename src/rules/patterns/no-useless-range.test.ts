import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-range.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-range", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[a-a]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-a]", "v");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-b]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[ab]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-b]", "v");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[ab]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-a-c-c]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\-c]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-abc]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abc]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[a-a-c]";
regex(s);
`,
			errors: [{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "[a\\-c]";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "[a-" + "a]";
regex(s);
`,
			errors: [{ column: 11, endColumn: 23, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[,--b]");
regex("[a-a-z]");
regex("[a-a--z]");
regex("[\\c-d]");
regex("[\\x6-7]");
regex("[\\u002-3]");
regex("[A-\\u004-5]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 9, endColumn: 12, line: 4, messageId: "unexpected" },
				{ column: 9, endColumn: 12, line: 5, messageId: "unexpected" },
				{ column: 11, endColumn: 14, line: 6, messageId: "unexpected" },
				{ column: 12, endColumn: 15, line: 7, messageId: "unexpected" },
				{ column: 14, endColumn: 17, line: 8, messageId: "unexpected" },
				{ column: 16, endColumn: 19, line: 9, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[,\\-b]");
regex("[a\\-z]");
regex("[a\\--z]");
regex("[\\c-d]");
regex("[\\x6-7]");
regex("[\\u002-3]");
regex("[A-\\u004-5]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[,-\\-b]");
regex("[c-d]");
regex("[x6-7]");
regex("[\\x 6-7]");
regex("[u002-3]");
regex("[\\u 002-3]");
`,
			errors: [
				{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" },
				{ column: 9, endColumn: 12, line: 4, messageId: "unexpected" },
				{ column: 10, endColumn: 13, line: 5, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 6, messageId: "unexpected" },
				{ column: 12, endColumn: 15, line: 7, messageId: "unexpected" },
				{ column: 15, endColumn: 18, line: 8, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[,\\-b]");
regex("[cd]");
regex("[x67]");
regex("[\\x 67]");
regex("[u0023]");
regex("[\\u 0023]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[.-.]", "i");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[.]", "i");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("[a]");
`,
		`
import { regex } from "arkregex";
regex("[ab]");
`,
		`
import { regex } from "arkregex";
regex("[a-c]");
`,
	],
});
