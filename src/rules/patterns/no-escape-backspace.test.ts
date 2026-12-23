import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-escape-backspace.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-escape-backspace", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\b]");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "suggest",
							output: String.raw`
import { regex } from "arkregex";
regex("[\x08]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{\\b}]", "v");
`,
			errors: [
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "suggest",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{\x08}]", "v");
`,
						},
					],
				},
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x08");
`,
		String.raw`
import { regex } from "arkregex";
regex("\x08");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\ch");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\cH");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{\\x08}]", "v");
`,
	],
});
