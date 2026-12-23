import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./negation.ts";

const ruleTester = createRuleTester();

ruleTester.run("negation", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\d]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\D")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\D]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\w]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\W")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\W]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\s]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\S")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\S]")
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\s")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\p{ASCII}]", "u")
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\P{ASCII}", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\P{ASCII}]", "u")
`,
			errors: [{ column: 8, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\p{Script=Hiragana}]", "u")
`,
			errors: [{ column: 8, endColumn: 31, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\P{Script=Hiragana}", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\P{Script=Hiragana}]", "u")
`,
			errors: [{ column: 8, endColumn: 31, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\p{Script=Hiragana}", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\P{Lt}]", "u");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\p{Lt}", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\P{White_Space}]", "iu");
`,
			errors: [{ column: 8, endColumn: 27, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\p{White_Space}", "iu");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s ="[^\\w]"
            regex(s)
`,
			errors: [{ column: 11, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s ="\\W"
            regex(s)
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s ="[^\\w]"
            regex(s)
            regex(s)
`,
			errors: [
				{ column: 19, endColumn: 20, line: 4, messageId: "unexpected" },
				{ column: 19, endColumn: 20, line: 5, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s ="[^\\w]"
            regex(s, "i")
            regex(s)
`,
			errors: [
				{ column: 19, endColumn: 20, line: 4, messageId: "unexpected" },
				{ column: 19, endColumn: 20, line: 5, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s ="[^\\w]"
            Number(s)
            regex(s)
`,
			errors: [{ column: 19, endColumn: 20, line: 5, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\P{Titlecase_Letter}]", "iv")
`,
			errors: [{ column: 8, endColumn: 32, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\p{Titlecase_Letter}", "iv")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[^abc]]", "v")
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abc]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^\\q{a|1|A}&&\\w]]", "v")
`,
			errors: [{ column: 8, endColumn: 29, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|1|A}&&\\w]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[^a]]", "iv")
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]", "iv")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^\\P{Titlecase_Letter}]]", "iv")
`,
			errors: [
				{ column: 8, endColumn: 35, line: 3, messageId: "unexpected" },
				{ column: 10, endColumn: 34, line: 3, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\P{Titlecase_Letter}]", "iv")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^[\\p{Titlecase_Letter}&&[ABC]]]]", "iv")
`,
			errors: [{ column: 8, endColumn: 44, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[[\\p{Titlecase_Letter}&&[ABC]]]", "iv")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^[\\p{Titlecase_Letter}&&A]--B]]", "iv")
`,
			errors: [{ column: 8, endColumn: 43, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[[\\p{Titlecase_Letter}&&A]--B]", "iv")
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\d]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\d\\s]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\p{ASCII}]", "iu")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\P{Lt}]", "iu")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\p{Basic_Emoji}]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\P{Titlecase_Letter}]", "iu")
`,
		`
import { regex } from "arkregex";
regex("[^[^a][^b]]", "v")
`,
	],
});
