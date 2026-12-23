import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./match-any.ts";

const ruleTester = createRuleTester();

ruleTester.run("match-any", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\S\\s]");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\S\\s]", "v");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\S\\s\\q{a|b|c}]", "v");
`,
			errors: [{ column: 8, endColumn: 26, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\S\\s\\q{abc}]--\\q{abc}]", "v");
`,
			errors: [{ column: 8, endColumn: 36, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^]");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d\\D]");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\0-\\uFFFF]");
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S][\\S\\s][^].", "s");
`,
			errors: [
				{ column: 16, endColumn: 24, line: 3, messageId: "unexpected" },
				{ column: 24, endColumn: 27, line: 3, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S][\\s\\S][\\s\\S].", "s");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}\\P{ASCII}]", "u");
`,
			errors: [{ column: 8, endColumn: 30, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{Script=Hiragana}\\P{Script=Hiragana}]", "u");
`,
			errors: [{ column: 8, endColumn: 50, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S\\0-\\uFFFF]");
`,
			errors: [{ column: 8, endColumn: 27, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w\\D]");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\P{ASCII}\\w\\0-AZ-\\xFF]", "u");
`,
			errors: [{ column: 8, endColumn: 35, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S][\\S\\s][^].", "s");
`,
			errors: [
				{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 16, endColumn: 24, line: 3, messageId: "unexpected" },
				{ column: 27, endColumn: 28, line: 3, messageId: "unexpected" },
			],
			options: [{ allows: ["[^]"] }],
			output: `
import { regex } from "arkregex";
regex("[^][^][^][^]", "s");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S] [\\S\\s] [^] .", "s");
`,
			errors: [
				{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 17, endColumn: 25, line: 3, messageId: "unexpected" },
				{ column: 26, endColumn: 29, line: 3, messageId: "unexpected" },
			],
			options: [{ allows: ["dotAll"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(". [\\S\\s] [^] .", "s");
`,
			errors: [
				{ column: 10, endColumn: 18, line: 3, messageId: "unexpected" },
				{ column: 19, endColumn: 22, line: 3, messageId: "unexpected" },
			],
			options: [{ allows: ["dotAll"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(". . [^] .", "s");
`,
			errors: [{ column: 12, endColumn: 15, line: 3, messageId: "unexpected" }],
			options: [{ allows: ["dotAll"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex('[^]', 's');
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			options: [{ allows: ["dotAll"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "[\\s\\S][\\S\\s][^].";
regex(s, 's');
`,
			errors: [
				{ column: 12, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 20, endColumn: 28, line: 3, messageId: "unexpected" },
				{ column: 31, endColumn: 32, line: 3, messageId: "unexpected" },
			],
			options: [{ allows: ["[^]"] }],
			output: `
import { regex } from "arkregex";
const s = "[^][^][^][^]";
regex(s, 's');
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "[\\s\\S]" + "[\\S\\s][^].";
regex(s, 's');
`,
			errors: [
				{ column: 12, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 25, endColumn: 33, line: 3, messageId: "unexpected" },
				{ column: 36, endColumn: 37, line: 3, messageId: "unexpected" },
			],
			options: [{ allows: ["[^]"] }],
			output: `
import { regex } from "arkregex";
const s = "[^]" + "[^][^][^]";
regex(s, 's');
`,
		},
		{
			code: `
import { regex } from "arkregex";
const match = regex("[^]").exec(value);
`,
			errors: [{ column: 22, endColumn: 25, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const match = regex("[\\s\\S]").exec(value);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex(".", "s");
`,
			errors: [{ column: 8, endColumn: 9, line: 3, messageId: "unexpected" }],
			options: [{ allows: ["[^]"] }],
			output: `
import { regex } from "arkregex";
regex("[^]", "s");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = "[^]";
regex(pattern);
console.log(pattern);
`,
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = ".";
regex(pattern, "s");
console.log(pattern);
`,
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "unexpected" }],
			options: [{ allows: ["[^]"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const pattern = "[\\s\\S]";
regex(pattern);
console.log(pattern);
`,
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "unexpected" }],
			options: [{ allows: ["[^]"] }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		`
import { regex } from "arkregex";
regex(".", "s");
`,
		`
import { regex } from "arkregex";
regex(".");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\S\\s");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\1-\\uFFFF]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\S\\s]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\d\\D]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\D\\d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\w\\W]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\W\\w]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\0-\\uFFFF]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\p{ASCII}\\P{ASCII}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\P{ASCII}\\p{ASCII}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\s\\S\\0-\\uFFFF]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\S\\s\\q{abc}]", "v");
`,
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\S\\s]");
`,
			options: [{ allows: ["[\\S\\s]"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^]");
`,
			options: [{ allows: ["[^]"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S][\\S\\s][^].", "s");
`,
			options: [{ allows: ["[\\s\\S]", "[\\S\\s]", "[^]", "dotAll"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\s\\S]");
`,
			options: [{ allows: ["[^]"] }],
		},
	],
});
