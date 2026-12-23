import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-dollar-replacements.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-dollar-replacements", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
const str = "John Smith";

/* ✗ BAD */
var newStr = str.replace(regex("(\\w+)\\s(\\w+)"), "$3, $1 $2");
// newStr = '$3, John Smith'
var newStr = str.replace(
	regex("(?<first>\\w+)\\s(?<last>\\w+)"),
	"$<last>, $<first> $<middle>",
);
// newStr = 'Smith, John '
`,
			errors: [
				{ column: 53, endColumn: 55, line: 6, messageId: "numberRef" },
				{ column: 21, endColumn: 30, line: 10, messageId: "namedRef" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const str = "John Smith";
var newStr = str.replace(regex("(\\w+)\\s(\\w+)"), "$03, $01 $02");
`,
			errors: [{ column: 53, endColumn: 56, line: 4, messageId: "numberRef" }],
		},
		{
			code: `
import { regex } from "arkregex";
"abc".replaceAll(regex("()()(()())()()(.)", "g"), "$9"); // "$9$9$9"
`,
			errors: [{ column: 52, endColumn: 54, line: 3, messageId: "numberRef" }],
		},
		{
			code: `
import { regex } from "arkregex";
"abc".replaceAll(regex("()()(()())()()(.)", "g"), "$09"); // "$09$09$09"
`,
			errors: [{ column: 52, endColumn: 55, line: 3, messageId: "numberRef" }],
		},
		{
			code: `
import { regex } from "arkregex";
const regexp = regex(".", "g");
"abc".replaceAll(regexp, "$1");
`,
			errors: [
				{
					column: 27,
					endColumn: 29,
					line: 4,
					messageId: "numberRefCapturingNotFound",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
"abc".replaceAll(regex("(.)", "g"), "$<a>");
`,
			errors: [
				{
					column: 38,
					endColumn: 42,
					line: 3,
					messageId: "namedRefNamedCapturingNotFound",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const str = "John Smith";
var newStr = str.replace(regex("([[\\w]]+)[\\s](\\w+)", "v"), "$3, $1 $2");
`,
			errors: [{ column: 64, endColumn: 66, line: 4, messageId: "numberRef" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
const str = "John Smith";

/* ✓ GOOD */
var newStr = str.replace(regex("(\\w+)\\s(\\w+)"), "$2, $1");
// newStr = 'Smith, John'
var newStr = str.replace(
	regex("(?<first>\\w+)\\s(?<last>\\w+)"),
	"$<last>, $<first>",
);
// newStr = 'Smith, John'
`,
		String.raw`
import { regex } from "arkregex";
const str = "John Smith";

var newStr = str.replace(regex("(\\w+)\\s(\\w+)"), "$$3, $1 $2");
var newStr = str.replace(
	regex("(?<first>\\w+)\\s(?<last>\\w+)"),
	"$<last>, $<first> $$<middle>",
);
`,
		`
import { regex } from "arkregex";
"abc".foo(regex("."), "$1");
`,
		`
import { regex } from "arkregex";
"abc".replace(regex("."));
`,
		`
import { regex } from "arkregex";
const s = "$1";
"abc".replace(regex("."), s);
`,
		`
import { regex } from "arkregex";
const r = regex(".");
"abc".replace(...r, "$1");
`,
		`
import { regex } from "arkregex";
str.replace(regex("."), "$1");
`,
		`
import { regex } from "arkregex";
const str = "0123456789_";
str.replace(regex("(0)(1)(2)(3)(4)(5)(6)(7)(8)(9)(_)"), "_$11_"); // "___"
`,
		`
import { regex } from "arkregex";
const str = "0123456789_";
str.replace(regex("(0)(1)(2)(3)(4)(5)(6)(7)(8)(9)(_)"), "_$12_"); // "_02_"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex(".", "g"), "$"); // "$$$"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex(".", "g"), "$_"); // "$_$_$_"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex(".", "g"), "$0"); // "$0$0$0"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex(".", "g"), "$0_"); // "$0_$0_$0_"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex("()()(()())()()((.))", "g"), "$9"); // "abc"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex("()()(()())()()((.))", "g"), "$09"); // "abc"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex("(.)", "g"), "$<"); // "$<$<$<"
`,
		`
import { regex } from "arkregex";
"abc".replaceAll(regex("(.)", "g"), "$<foo"); // "$<foo$<foo$<foo"
`,
		`
import { regex } from "arkregex";
var regexp = regex(".", "g");
regexp = "a";
"abc".replaceAll(regexp, "$1");
`,
		`
import { regex } from "arkregex";
const regexp = regex("(.)", "g");
regexp = "a";
"abc".replaceAll(regexp, "foo");
`,
		String.raw`
import { regex } from "arkregex";
const str = "John Smith";
var newStr = str.replace(regex("(\\w+)\\s(\\w+)", "v"), "$2, $1");
`,
	],
});
