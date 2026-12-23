import { rule } from "./no-invalid-regex.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-invalid-regex", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(");
`,
			errors: [
				{
					column: 7,
					data: {
						error: "Invalid regular expression: /(/: Unterminated group",
					},
					endColumn: 10,
					endLine: 3,
					line: 3,
					messageId: "invalid",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a", "gg");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a", "uv");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{Nope}", "u");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&&b]", "v");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(source, "x");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(", flags);
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as("(");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<string>("(");
`,
			errors: [{ messageId: "invalid" }],
		},
		{
			code: `
import { regex } from "arkregex";
const source = "(";
regex(source);
`,
			errors: [{ messageId: "invalid" }],
		},
	],
	valid: [
		`regex("(");`,
		`
import { type } from "arktype";
type("string[");
`,
		`
import * as z from "zod";
z.regex("(");
`,
		`new RegExp("(");`,
		`
import { regex } from "arkregex";
regex();
`,
		`
import { regex } from "arkregex";
regex("a", "dgimsuy");
`,
		`
import { regex } from "arkregex";
regex("[a--b]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a--b]", flags);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\h", flags);
`,
		String.raw`
import { regex } from "arkregex";
regex("[(]\\u{61}+", flags);
`,
		`
import { regex } from "arkregex";
const parts = ["("];
add(parts);
regex(parts.join(""));
`,
		`
import { regex } from "arkregex";
regex("(?<a>b)|(?<a>c)");
`,
		`
import { regex } from "arkregex";
regex("(?i:a)");
`,
		`
import { regex } from "arkregex";
regex(source);
`,
		`
import { regex } from "arkregex";
regex(...values);
`,
		`
import { regex } from "arkregex";
regex.as(source);
`,
	],
});
