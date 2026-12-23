import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-backreference.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-backreference", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(b)(\\2a)");
`,
			errors: [{ column: 12, endColumn: 15, line: 3, messageId: "nested" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a\\1)");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "nested" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\b)a\\1");
`,
			errors: [{ column: 14, endColumn: 17, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("([\\q{}])a\\1", "v");
`,
			errors: [{ column: 18, endColumn: 21, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\b|a{0})a\\1");
`,
			errors: [{ column: 19, endColumn: 22, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)b|\\1");
`,
			errors: [
				{ column: 13, endColumn: 16, line: 3, messageId: "disjunctive" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:(a)b|\\1)");
`,
			errors: [
				{ column: 16, endColumn: 19, line: 3, messageId: "disjunctive" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=(a)b|\\1)");
`,
			errors: [
				{ column: 17, endColumn: 20, line: 3, messageId: "disjunctive" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\1(a)");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "forward" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\1(a))+");
`,
			errors: [{ column: 11, endColumn: 14, line: 3, messageId: "forward" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=(a)\\1)b");
`,
			errors: [{ column: 15, endColumn: 18, line: 3, messageId: "backward" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!(a))\\w\\1");
`,
			errors: [
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "intoNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!(?!(a)))\\w\\1");
`,
			errors: [
				{
					column: 22,
					endColumn: 25,
					line: 3,
					messageId: "intoNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\1(?<=())");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "forward" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(((?<a>)|(?<a>))\\k<a>)");
`,
			errors: [{ column: 24, endColumn: 30, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:(?<a>)|(?<a>)|(?<a>))\\k<a>");
`,
			errors: [{ column: 32, endColumn: 38, line: 3, messageId: "empty" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex(".(?=(b))\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:(a)|b)\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a)?\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a)\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=(a))\\w\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!(a)\\1)");
`,
	],
});
