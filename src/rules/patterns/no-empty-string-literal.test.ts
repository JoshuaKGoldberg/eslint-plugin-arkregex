import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-string-literal.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-string-literal", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{}]", "v");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{|}]", "v");
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc|}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{|a}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{|abc}]", "v");
`,
	],
});
