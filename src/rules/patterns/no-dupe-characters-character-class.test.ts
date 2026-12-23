import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-dupe-characters-character-class.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-dupe-characters-character-class", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
var re = regex("[\\\\(\\\\)]");
`,
			errors: [{ column: 23, endColumn: 27, line: 3, messageId: "duplicate" }],
			output: String.raw`
import { regex } from "arkregex";
var re = regex("[\\\\()]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const re = regex("[a-z\\\\s]");
`,
			errors: [{ column: 27, endColumn: 28, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
const re = regex("[a-z\\\\]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[aaa]");
`,
			errors: [
				{ column: 10, endColumn: 11, line: 3, messageId: "duplicate" },
				{ column: 11, endColumn: 12, line: 3, messageId: "duplicate" },
			],
			output: [
				`
import { regex } from "arkregex";
regex("[aa]");
`,
				`
import { regex } from "arkregex";
regex("[a]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[0-9\\d]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\d]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\f\\u000C]");
`,
			errors: [
				{
					column: 12,
					endColumn: 19,
					line: 3,
					messageId: "duplicateNonObvious",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\f]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[\\s \\f\\n\\r\\t\\v\\u00a0\\u1680\\u180e\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]",
);
`,
			errors: [
				{ column: 7, endColumn: 8, line: 4, messageId: "subset" },
				{ column: 8, endColumn: 11, line: 4, messageId: "subset" },
				{ column: 11, endColumn: 14, line: 4, messageId: "subset" },
				{ column: 14, endColumn: 17, line: 4, messageId: "subset" },
				{ column: 17, endColumn: 20, line: 4, messageId: "subset" },
				{ column: 20, endColumn: 23, line: 4, messageId: "subset" },
				{ column: 23, endColumn: 30, line: 4, messageId: "subset" },
				{ column: 30, endColumn: 37, line: 4, messageId: "subset" },
				{ column: 44, endColumn: 59, line: 4, messageId: "subset" },
				{ column: 59, endColumn: 66, line: 4, messageId: "subset" },
				{ column: 66, endColumn: 73, line: 4, messageId: "subset" },
				{ column: 73, endColumn: 80, line: 4, messageId: "subset" },
				{ column: 80, endColumn: 87, line: 4, messageId: "subset" },
				{ column: 87, endColumn: 94, line: 4, messageId: "subset" },
				{ column: 94, endColumn: 101, line: 4, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\s\\f\\r\\v\\u1680\\u180e\\u2028\\u202f\\u3000]",
);
`,
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\s\\r\\u1680\\u180e\\u202f]",
);
`,
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\s\\u1680\\u180e]",
);
`,
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\s\\u180e]",
);
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\t\t \\u0009]");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "duplicateNonObvious",
				},
				{
					column: 15,
					endColumn: 22,
					line: 3,
					messageId: "duplicateNonObvious",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\t ]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\wA-Z a-z:0-9,_]");
`,
			errors: [
				{ column: 12, endColumn: 15, line: 3, messageId: "subset" },
				{ column: 16, endColumn: 19, line: 3, messageId: "subset" },
				{ column: 20, endColumn: 23, line: 3, messageId: "subset" },
				{ column: 24, endColumn: 25, line: 3, messageId: "subset" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w :,]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[!-z_abc-]");
`,
			errors: [
				{ column: 12, endColumn: 13, line: 3, messageId: "subset" },
				{ column: 13, endColumn: 14, line: 3, messageId: "subset" },
				{ column: 14, endColumn: 15, line: 3, messageId: "subset" },
				{ column: 15, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 16, endColumn: 17, line: 3, messageId: "subset" },
			],
			output: [
				`
import { regex } from "arkregex";
regex("[!-zac]");
`,
				`
import { regex } from "arkregex";
regex("[!-zc]");
`,
				`
import { regex } from "arkregex";
regex("[!-z]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w_abc-][\\s \\t\\r\\n\\u2000\\u3000]");
`,
			errors: [
				{ column: 12, endColumn: 13, line: 3, messageId: "subset" },
				{ column: 13, endColumn: 14, line: 3, messageId: "subset" },
				{ column: 14, endColumn: 15, line: 3, messageId: "subset" },
				{ column: 15, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 22, endColumn: 23, line: 3, messageId: "subset" },
				{ column: 23, endColumn: 26, line: 3, messageId: "subset" },
				{ column: 26, endColumn: 29, line: 3, messageId: "subset" },
				{ column: 29, endColumn: 32, line: 3, messageId: "subset" },
				{ column: 32, endColumn: 39, line: 3, messageId: "subset" },
				{ column: 39, endColumn: 46, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\wac-][\\s\\t\\n\\u3000]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\wc-][\\s\\n]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\w-][\\s]");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-z a-z]");
`,
			errors: [{ column: 13, endColumn: 16, line: 3, messageId: "duplicate" }],
			output: `
import { regex } from "arkregex";
regex("[a-z ]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-z A-Z]", "i");
`,
			errors: [
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "duplicateNonObvious",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[a-z ]", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-d e-h_d-e+c-d]");
`,
			errors: [
				{ column: 17, endColumn: 20, line: 3, messageId: "subsetOfMany" },
				{ column: 21, endColumn: 24, line: 3, messageId: "subset" },
			],
			output: `
import { regex } from "arkregex";
regex("[a-d e-h_+]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[3-6 3-6_2-4+5-7]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "subsetOfMany" },
				{ column: 13, endColumn: 16, line: 3, messageId: "duplicate" },
			],
			output: `
import { regex } from "arkregex";
regex("[ _2-4+5-7]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[3-6 3-6_5-7]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "overlap" },
				{ column: 13, endColumn: 16, line: 3, messageId: "duplicate" },
			],
			output: `
import { regex } from "arkregex";
regex("[3-6 _5-7]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\s \\s]");
`,
			errors: [
				{ column: 12, endColumn: 15, line: 3, messageId: "duplicate" },
				{ column: 15, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 16, endColumn: 19, line: 3, messageId: "duplicate" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\s ]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\s]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\S\\S \\sa]");
`,
			errors: [
				{ column: 12, endColumn: 15, line: 3, messageId: "duplicate" },
				{ column: 15, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 19, endColumn: 20, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\S \\s]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\S\\s]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d 0-9_!-z]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "subset" },
				{ column: 13, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 16, endColumn: 17, line: 3, messageId: "subset" },
			],
			output: [
				`
import { regex } from "arkregex";
regex("[ _!-z]");
`,
				`
import { regex } from "arkregex";
regex("[ !-z]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\W\\W\\w \\d\\d\\D]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "subset" },
				{ column: 12, endColumn: 15, line: 3, messageId: "duplicate" },
				{ column: 18, endColumn: 19, line: 3, messageId: "subset" },
				{ column: 19, endColumn: 22, line: 3, messageId: "subset" },
				{ column: 22, endColumn: 25, line: 3, messageId: "duplicate" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\W\\w\\d\\D]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\w\\D]");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[\\p{ASCII}\\P{ASCII}\\p{Script=Hiragana}\\P{Script=Hiragana}\\p{ASCII}\\p{Script=Hiragana}]",
	"u",
);
`,
			errors: [
				{ column: 4, endColumn: 14, line: 4, messageId: "subset" },
				{ column: 24, endColumn: 44, line: 4, messageId: "subset" },
				{ column: 64, endColumn: 74, line: 4, messageId: "duplicate" },
				{ column: 74, endColumn: 94, line: 4, messageId: "duplicate" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\P{ASCII}\\P{Script=Hiragana}\\p{Script=Hiragana}]",
	"u",
);
`,
				String.raw`
import { regex } from "arkregex";
regex(
	"[\\P{ASCII}\\P{Script=Hiragana}]",
	"u",
);
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII} abc\\P{ASCII}]", "u");
`,
			errors: [
				{ column: 19, endColumn: 20, line: 3, messageId: "subset" },
				{ column: 20, endColumn: 21, line: 3, messageId: "subset" },
				{ column: 21, endColumn: 22, line: 3, messageId: "subset" },
				{ column: 22, endColumn: 23, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}ac\\P{ASCII}]", "u");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}c\\P{ASCII}]", "u");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}\\P{ASCII}]", "u");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\P{Script=Hiragana} abc\\p{Script=Hiragana}]", "u");
`,
			errors: [
				{ column: 29, endColumn: 30, line: 3, messageId: "subset" },
				{ column: 30, endColumn: 31, line: 3, messageId: "subset" },
				{ column: 31, endColumn: 32, line: 3, messageId: "subset" },
				{ column: 32, endColumn: 33, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\P{Script=Hiragana}ac\\p{Script=Hiragana}]", "u");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\P{Script=Hiragana}c\\p{Script=Hiragana}]", "u");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\P{Script=Hiragana}\\p{Script=Hiragana}]", "u");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w /-7+8-:]");
`,
			errors: [
				{ column: 13, endColumn: 16, line: 3, messageId: "overlap" },
				{ column: 17, endColumn: 20, line: 3, messageId: "overlap" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ -/\\s]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\wA-_]");
`,
			errors: [{ column: 12, endColumn: 15, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w0-z]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: `
import { regex } from "arkregex";
regex("[0-z]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\t-\\uFFFF\\s]");
`,
			errors: [{ column: 20, endColumn: 23, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\t-\\uFFFF]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\Sa]");
`,
			errors: [{ column: 12, endColumn: 13, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\S]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[α-ω\\p{Script=Greek}]", "u");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{Script=Greek}]", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d\\p{ASCII}]", "u");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}]", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\t\\s]");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[A-Z a-\\uFFFF]", "i");
`,
			errors: [{ column: 9, endColumn: 12, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[ a-\\uFFFF]", "i");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\xA0-\\uFFFF\\s]");
`,
			errors: [{ column: 9, endColumn: 22, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\u1fff-\\u2005\\s]");
`,
			errors: [{ column: 9, endColumn: 24, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a^\\w]");
`,
			errors: [{ column: 9, endColumn: 10, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\^\\w]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0a-a-9a-z]");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[0\\-9a-z]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a:^\\w]");
`,
			errors: [{ column: 9, endColumn: 10, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[:^\\w]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\sa-\\w]");
`,
			errors: [{ column: 12, endColumn: 13, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s-\\w]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x01\\d-\\x03\\w]");
`,
			errors: [{ column: 14, endColumn: 17, line: 3, messageId: "subset" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\x01\\-\\x03\\w]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x01-\\d\\x03\\w]");
`,
			errors: [{ column: 15, endColumn: 18, line: 3, messageId: "subset" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s0-\\s9]");
`,
			errors: [{ column: 14, endColumn: 17, line: 3, messageId: "duplicate" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x0x9]");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "duplicateNonObvious",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}aa-c[\\w--b][\\w&&a]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 15, line: 3, messageId: "subset" },
				{ column: 15, endColumn: 16, line: 3, messageId: "subset" },
				{ column: 16, endColumn: 19, line: 3, messageId: "overlap" },
				{ column: 27, endColumn: 35, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[aa-c[\\w--b]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[a-c[\\w--b]]", "v");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}\\q{abc|ab}[\\q{abc}--b][\\q{abc}&&\\q{abc|ab}]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 17, line: 3, messageId: "subset" },
				{ column: 28, endColumn: 41, line: 3, messageId: "subset" },
				{ column: 41, endColumn: 64, line: 3, messageId: "subset" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\q{abc|ab}[\\q{abc}&&\\q{abc|ab}]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\q{abc|ab}]", "v");
`,
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
var re = regex("[a-zA-Z0-9\\s]");
`,
		`
import { regex } from "arkregex";
regex("[abc]");
`,
		`
import { regex } from "arkregex";
regex("[a][a][a]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[0-9\\D]");
`,
		String.raw`
import { regex } from "arkregex";
regex(
	"[\\S \\f\\n\\r\\t\\v\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]",
);
`,
		String.raw`
import { regex } from "arkregex";
regex(
	"\\s \\f\\n\\r\\t\\v\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff",
);
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\WA-Za-z0-9_]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\w \\/-:]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\w\\p{L}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}abc", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\u1fff-\\u2020\\s]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a}\\q{ab}\\q{abc}[\\w--[ab]][\\w&&b]]", "v");
`,
		String.raw`
import { regex } from "arkregex";
var r = regex("[\\wA-Za-z0-9_][invalid");
`,
	],
});
