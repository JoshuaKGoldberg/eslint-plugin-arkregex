import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-string-literal.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-string-literal", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}]", "v");
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|bc}]", "v");
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\q{bc}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|c}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[c\\q{ab}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|c|de}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[c\\q{ab|de}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a\\q{ab|\\-}]", "v");
`,
			errors: [{ column: 17, endColumn: 20, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\-\\q{ab}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|^}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\^\\q{ab}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|c}&&\\q{ab}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[[c\\q{ab}]&&\\q{ab}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[A&&\\q{&}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[A&&\\&]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{&}&&A]", "v");
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\&&&A]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[A&&\\q{^|ab}]", "v");
`,
			errors: [{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[A&&[\\^\\q{ab}]]", "v");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|}]", "v");
`,
	],
});
