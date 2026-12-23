import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-set-operation.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-set-operation", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!a)\\w", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\w--a]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w(?<=\\d)", "v");
`,
			errors: [
				{
					column: 11,
					endColumn: 19,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\w&&\\d]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!-)&", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\&--\\-]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a)bc", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("[b--a]c", "v");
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
regex("a\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\b", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\b", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!a)\\w");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!a)\\w", "u");
`,
	],
});
