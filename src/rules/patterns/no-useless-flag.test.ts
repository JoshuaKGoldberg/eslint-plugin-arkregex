import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-flag.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-flag", rule, {
	invalid: [
		// The result's type would have to change too
		{
			code: `
import { regex, type Regex } from "arkregex";
const r: Regex<string, { flags: "i" }> = regex("0", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w \\W \\s \\S \\d \\D . \\b", "i");
`,
			errors: [
				{
					column: 41,
					endColumn: 42,
					line: 3,
					messageId: "uselessIgnoreCaseFlag",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w \\W \\s \\S \\d \\D . \\b");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("K", "i");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "uselessIgnoreCaseFlag",
				},
			],
			// arkregex's types would lose its Lowercase, k
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "m");
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessMultilineFlag",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "s");
`,
			errors: [
				{ column: 15, endColumn: 16, line: 3, messageId: "uselessDotAllFlag" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "ims");
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessIgnoreCaseFlag",
				},
				{
					column: 16,
					endColumn: 17,
					line: 3,
					messageId: "uselessMultilineFlag",
				},
				{ column: 17, endColumn: 18, line: 3, messageId: "uselessDotAllFlag" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("\\w", "ms");
`,
				String.raw`
import { regex } from "arkregex";
regex("\\w", "s");
`,
				String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "ms");
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessMultilineFlag",
				},
				{ column: 16, endColumn: 17, line: 3, messageId: "uselessDotAllFlag" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("\\w", "s");
`,
				String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
/* ✓ GOOD */
const regex1 = regex("foo", "g");
const str = "table football, foosball";
while ((array = regex1.exec(str)) !== null) {
	//
}

const regex2 = regex("foo", "g");
regex2.test(string);
regex2.test(string);

str.replace(regex("foo", "g"), "bar");
str.replaceAll(regex("foo", "g"), "bar");

/* ✗ BAD */
regex("foo", "g").test(string);
const regex3 = regex("foo", "g");
regex3.test(string); // You have used it only once.

regex("foo", "g").exec(string);
const regex4 = regex("foo", "g");
regex4.exec(string); // You have used it only once.

regex("foo", "g").test(string);

str.search(regex("foo", "g"));
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 18,
					messageId: "uselessGlobalFlagForTest",
				},
				{
					column: 30,
					endColumn: 31,
					line: 19,
					messageId: "uselessGlobalFlagForTest",
				},
				{
					column: 15,
					endColumn: 16,
					line: 22,
					messageId: "uselessGlobalFlagForExec",
				},
				{
					column: 30,
					endColumn: 31,
					line: 23,
					messageId: "uselessGlobalFlagForExec",
				},
				{
					column: 15,
					endColumn: 16,
					line: 26,
					messageId: "uselessGlobalFlagForTest",
				},
				{
					column: 26,
					endColumn: 27,
					line: 28,
					messageId: "uselessGlobalFlagForSearch",
				},
			],
			output: `
import { regex } from "arkregex";
/* ✓ GOOD */
const regex1 = regex("foo", "g");
const str = "table football, foosball";
while ((array = regex1.exec(str)) !== null) {
	//
}

const regex2 = regex("foo", "g");
regex2.test(string);
regex2.test(string);

str.replace(regex("foo", "g"), "bar");
str.replaceAll(regex("foo", "g"), "bar");

/* ✗ BAD */
regex("foo").test(string);
const regex3 = regex("foo", "g");
regex3.test(string); // You have used it only once.

regex("foo").exec(string);
const regex4 = regex("foo", "g");
regex4.exec(string); // You have used it only once.

regex("foo").test(string);

str.search(regex("foo"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "g").test(bar);
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessGlobalFlagForTest",
				},
			],
			output: `
import { regex } from "arkregex";
regex("foo").test(bar);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "g").exec(bar);
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessGlobalFlagForExec",
				},
			],
			output: `
import { regex } from "arkregex";
regex("foo").exec(bar);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('foo', 'g').test(bar);
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessGlobalFlagForTest",
				},
			],
			output: `
import { regex } from "arkregex";
regex('foo').test(bar);
`,
		},
		{
			code: `
import { regex } from "arkregex";
"foo foo".search(regex("foo", "g"));
`,
			errors: [
				{
					column: 32,
					endColumn: 33,
					line: 3,
					messageId: "uselessGlobalFlagForSearch",
				},
			],
			output: `
import { regex } from "arkregex";
"foo foo".search(regex("foo"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("foo", "g");
"str".split(a);
`,
			errors: [
				{
					column: 25,
					endColumn: 26,
					line: 3,
					messageId: "uselessGlobalFlagForSplit",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("foo", "g");
"str".split(a);
"str".split(a);
`,
			errors: [
				{
					column: 25,
					endColumn: 26,
					line: 3,
					messageId: "uselessGlobalFlagForSplit",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
/* ✓ GOOD */
const regex1 = regex("foo", "y");
const str = "table football, foosball";
regex1.lastIndex = 6;
var array = regex1.exec(str);

const regex2 = regex("foo", "y");
regex2.test(string);
regex2.test(string);

str.replace(regex("foo", "y"), "bar");
str.replaceAll(regex("foo", "gy"), "bar");

const regexp3 = regex("foo", "y");
str.search(regexp3);

/* ✗ BAD */
str.split(regex("foo", "y"));
`,
			errors: [
				{ column: 25, endColumn: 26, line: 20, messageId: "uselessStickyFlag" },
			],
			output: `
import { regex } from "arkregex";
/* ✓ GOOD */
const regex1 = regex("foo", "y");
const str = "table football, foosball";
regex1.lastIndex = 6;
var array = regex1.exec(str);

const regex2 = regex("foo", "y");
regex2.test(string);
regex2.test(string);

str.replace(regex("foo", "y"), "bar");
str.replaceAll(regex("foo", "gy"), "bar");

const regexp3 = regex("foo", "y");
str.search(regexp3);

/* ✗ BAD */
str.split(regex("foo"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
"str".split(regex("foo", "y"));
`,
			errors: [
				{ column: 27, endColumn: 28, line: 3, messageId: "uselessStickyFlag" },
			],
			output: `
import { regex } from "arkregex";
"str".split(regex("foo"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
"str".split(regex('foo', 'y'));
`,
			errors: [
				{ column: 27, endColumn: 28, line: 3, messageId: "uselessStickyFlag" },
			],
			output: `
import { regex } from "arkregex";
"str".split(regex('foo'));
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const orig = regex("\\w", "iy");
const clone = regex(orig, "");
`,
			errors: [
				{
					column: 28,
					endColumn: 29,
					line: 3,
					messageId: "uselessIgnoreCaseFlag",
				},
			],
			// regex() may take the copy's types from it
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const orig = regex("\\w", "i");
const clone = regex(orig);
`,
			errors: [
				{
					column: 28,
					endColumn: 29,
					line: 3,
					messageId: "uselessIgnoreCaseFlag",
				},
			],
			// regex() may take the copy's types from it
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const notStr = {};
notStr.split(regex("foo", "g"));

maybeStr.split(regex("foo", "g"));
`,
			errors: [
				{
					column: 30,
					endColumn: 31,
					line: 6,
					messageId: "uselessGlobalFlagForSplit",
				},
			],
			options: [{ strictTypes: false }],
			output: `
import { regex } from "arkregex";
const notStr = {};
notStr.split(regex("foo", "g"));

maybeStr.split(regex("foo"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
/** @param {object} obj */
function fn1(obj) {
	obj.search(regex("foo", "g"));
}
function fn2(maybeStr) {
	maybeStr.split(regex("foo", "g"));
}
`,
			errors: [
				{
					column: 27,
					endColumn: 28,
					line: 5,
					messageId: "uselessGlobalFlagForSearch",
				},
				{
					column: 31,
					endColumn: 32,
					line: 8,
					messageId: "uselessGlobalFlagForSplit",
				},
			],
			options: [{ strictTypes: false }],
			output: `
import { regex } from "arkregex";
/** @param {object} obj */
function fn1(obj) {
	obj.search(regex("foo"));
}
function fn2(maybeStr) {
	maybeStr.split(regex("foo"));
}
`,
		},
		{
			code: `
import { regex } from "arkregex";
const notStr = {};
notStr.split(regex("foo", "y"));

maybeStr.split(regex("foo", "y"));
`,
			errors: [
				{ column: 30, endColumn: 31, line: 6, messageId: "uselessStickyFlag" },
			],
			options: [{ strictTypes: false }],
			output: `
import { regex } from "arkregex";
const notStr = {};
notStr.split(regex("foo", "y"));

maybeStr.split(regex("foo"));
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]*", "s");
`,
			errors: [
				{ column: 21, endColumn: 22, line: 3, messageId: "uselessDotAllFlag" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]*");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\B", "m");
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "uselessMultilineFlag",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\B");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = regex("a", "g");
"a".split(pattern);
"a".search(pattern);
`,
			errors: [
				{ column: 29, endColumn: 30, line: 3, messageId: "uselessGlobalFlag" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = regex("a", "y");
"a".split(pattern);
`,
			errors: [
				{ column: 29, endColumn: 30, line: 3, messageId: "uselessStickyFlag" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = regex("a", "y");
"a".split(pattern);
"b".split(pattern);
`,
			errors: [
				{ column: 29, endColumn: 30, line: 3, messageId: "uselessStickyFlag" },
			],
		},
	],
	valid: [
		// Callbacks aren't the functions that they're parameters of
		`
import { regex } from "arkregex";
export function run(value, callback) {
	value.test("a");
	callback(regex("a", "g"));
}
`,
		`
import { regex } from "arkregex";
regex("foo", "i");
`,
		`
import { regex } from "arkregex";
regex("BAR", "i");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w\\W", "iu");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{Lu}", "i");
`,
		`
import { regex } from "arkregex";
regex("K", "iu");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b", "iu");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x41", "i");
`,
		`
import { regex } from "arkregex";
regex("[a-zA-Z]", "i");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{Ll}", "iu");
`,
		`
import { regex } from "arkregex";
regex("^foo", "m");
`,
		`
import { regex } from "arkregex";
regex("foo$", "m");
`,
		`
import { regex } from "arkregex";
regex("^foo$", "m");
`,
		`
import { regex } from "arkregex";
regex(".", "s");
`,
		`
import { regex } from "arkregex";
const notStr = {};
notStr.split(regex("foo", "g"));

maybeStr.split(regex("foo", "g"));
`,
		`
import { regex } from "arkregex";
regex("a", "u");
`,
		`
import { regex } from "arkregex";
regex("a", "v");
`,
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "i");
`,
			options: [{ ignore: ["i"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "m");
`,
			options: [{ ignore: ["m"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w", "s");
`,
			options: [{ ignore: ["s"] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo", "g").test(string);
`,
			options: [{ ignore: ["g"] }],
		},
		String.raw`
import { regex } from "arkregex";
const orig = regex("\\w");
const clone = regex(orig, "i");
`,
		`
import { regex } from "arkregex";
export const pattern = regex("a", "g");
`,
		`
import { regex } from "arkregex";
regex("a", "g");
`,
		{
			code: `
import { regex } from "arkregex";
"a".split(regex("a", "y"));
`,
			options: [{ ignore: ["y"] }],
		},
	],
});
