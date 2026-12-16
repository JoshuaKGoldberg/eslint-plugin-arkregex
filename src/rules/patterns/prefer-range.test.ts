import { ruleTester } from "../ruleTester.ts";
import { rule } from "./prefer-range.ts";

ruleTester.run("prefer-range", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[abcd]")
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-d]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ABCD abcd]")
`,
			errors: [
				{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 14, endColumn: 18, line: 3, messageId: "unexpected" },
			],
			output: `
import { regex } from "arkregex";
regex("[A-D a-d]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ABCD abcd]", "v")
`,
			errors: [
				{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 14, endColumn: 18, line: 3, messageId: "unexpected" },
			],
			output: `
import { regex } from "arkregex";
regex("[A-D a-d]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc-f]")
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-f]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-cd-f]")
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-f]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[d-fa-c]")
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-f]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc_d-f]")
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
			],
			output: `
import { regex } from "arkregex";
regex("[a-f_]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc_d-f_h-j_k-m]")
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 17, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 21, endColumn: 24, line: 3, messageId: "unexpected" },
			],
			output: `
import { regex } from "arkregex";
regex("[a-f__h-m_]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-d_d-f_h-k_j-m]")
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 17, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 21, endColumn: 24, line: 3, messageId: "unexpected" },
			],
			output: `
import { regex } from "arkregex";
regex("[a-f__h-m_]")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[0-2\\d3-4]")
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 15, endColumn: 18, line: 3, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[0-4\\d]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[3-4560-2]")
`,
			errors: [{ column: 9, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[0-6]")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "[0-23-4\\d]"
            regex(s)
`,
			errors: [{ column: 13, endColumn: 19, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "[0-4\\d]"
            regex(s)
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "[0-23" + "-4\\d]"
            regex(s)
`,
			errors: [{ column: 19, endColumn: 20, line: 4, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ !\"#$]")
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
			options: [{ target: "all" }],
			output: `
import { regex } from "arkregex";
regex("[ -$]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abcd ①②③④⑤⑥⑦⑧⑨10⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳]")
`,
			errors: [
				{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 14, endColumn: 23, line: 3, messageId: "unexpected" },
				{ column: 25, endColumn: 35, line: 3, messageId: "unexpected" },
			],
			options: [{ target: ["alphanumeric", "①-⑳"] }],
			output: `
import { regex } from "arkregex";
regex("[a-d ①-⑨10⑪-⑳]")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[😀😁😂😃😄 😆😇😈😉😊]", "u")
`,
			errors: [
				{ column: 9, endColumn: 19, line: 3, messageId: "unexpected" },
				{ column: 20, endColumn: 30, line: 3, messageId: "unexpected" },
			],
			options: [{ target: ["alphanumeric", "😀-😏"] }],
			output: `
import { regex } from "arkregex";
regex("[😀-😄 😆-😊]", "u")
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("[a]")
`,
		`
import { regex } from "arkregex";
regex("[ab]")
`,
		`
import { regex } from "arkregex";
regex("[abc]")
`,
		`
import { regex } from "arkregex";
regex("[a-b]")
`,
		`
import { regex } from "arkregex";
regex("[a-c]")
`,
		`
import { regex } from "arkregex";
regex("[a-d]")
`,
		`
import { regex } from "arkregex";
regex("[0-9]")
`,
		`
import { regex } from "arkregex";
regex("[A-Z]")
`,
		`
import { regex } from "arkregex";
regex("[a-zA-ZZ-a]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[ !\"#$]")
`,
		`
import { regex } from "arkregex";
regex("[ -$]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|b|c|d|e|f|abcdef}]", "v")
`,
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ !\"#$]")
`,
			options: [{ target: "alphanumeric" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ !\"#$]")
`,
			options: [{ target: ["alphanumeric"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ !\"#$]")
`,
			options: [{ target: ["alphanumeric", "①-⑳"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ -$]")
`,
			options: [{ target: "all" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ -$]")
`,
			options: [{ target: ["all"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0123456789 abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ]")
`,
			options: [{ target: ["😀-😏"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[а-яА-Я][А-Яа-я]")
`,
			options: [{ target: ["alphanumeric", "а-я", "А-Я"] }],
		},
		`
import { regex } from "arkregex";
regex("[😀😁😂😃😄 😆😇😈😉😊]", "u")
`,
	],
});
