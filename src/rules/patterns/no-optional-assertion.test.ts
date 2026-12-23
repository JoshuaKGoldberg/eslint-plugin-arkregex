import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-optional-assertion.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-optional-assertion", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?=a))?");
`,
			errors: [
				{ column: 11, endColumn: 14, line: 3, messageId: "optionalAssertion" },
				{ column: 15, endColumn: 20, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|a)?");
`,
			errors: [
				{ column: 11, endColumn: 14, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:^|a)*");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:((?:(\\b|a)))|b)?");
`,
			errors: [
				{ column: 16, endColumn: 19, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:((?:(\\b|a)))|b)*");
`,
			errors: [
				{ column: 16, endColumn: 19, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("((\\b)+){0,}");
`,
			errors: [
				{ column: 10, endColumn: 13, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:(?=[\\q{a}]))?", "v");
`,
			errors: [
				{ column: 11, endColumn: 23, line: 3, messageId: "optionalAssertion" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(^$)*");
`,
			errors: [
				{ column: 9, endColumn: 10, line: 3, messageId: "optionalAssertion" },
				{ column: 10, endColumn: 11, line: 3, messageId: "optionalAssertion" },
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("fo(?:o\\b)?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:a|(\\b|-){2})?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:a|(?:\\b|a)+)?");
`,
		String.raw`
import { regex } from "arkregex";
regex("fo(?:o\\b)");
`,
		String.raw`
import { regex } from "arkregex";
regex("fo(?:o\\b){1}");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:(?=[\\q{a}]))", "v");
`,
	],
});
