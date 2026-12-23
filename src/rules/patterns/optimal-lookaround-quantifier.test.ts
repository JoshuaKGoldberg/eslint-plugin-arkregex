import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./optimal-lookaround-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("optimal-lookaround-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?=ba*)");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "remove",
					suggestions: [
						{
							messageId: "suggestRemove",
							output: `
import { regex } from "arkregex";
regex("(?=b)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=ba*)", "v");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "remove",
					suggestions: [
						{
							messageId: "suggestRemove",
							output: `
import { regex } from "arkregex";
regex("(?=b)", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?:a|b|abc*))");
`,
			errors: [
				{
					column: 20,
					endColumn: 22,
					line: 3,
					messageId: "remove",
					suggestions: [
						{
							messageId: "suggestRemove",
							output: `
import { regex } from "arkregex";
regex("(?=(?:a|b|ab))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?:a|b|abc+))");
`,
			errors: [
				{
					column: 20,
					endColumn: 22,
					line: 3,
					messageId: "replacedWith",
					suggestions: [
						{
							messageId: "suggestReplace",
							output: `
import { regex } from "arkregex";
regex("(?=(?:a|b|abc))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?:a|b|abc{4,9}))");
`,
			errors: [
				{
					column: 20,
					endColumn: 26,
					line: 3,
					messageId: "replacedWith",
					suggestions: [
						{
							messageId: "suggestReplace",
							output: `
import { regex } from "arkregex";
regex("(?=(?:a|b|abc{4}))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=[a-c]*)");
`,
			errors: [
				{
					column: 12,
					endColumn: 18,
					line: 3,
					messageId: "remove",
					suggestions: [
						{
							messageId: "suggestRemove",
							output: `
import { regex } from "arkregex";
regex("(?<=)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=(?:d|c)*ab)");
`,
			errors: [
				{
					column: 12,
					endColumn: 20,
					line: 3,
					messageId: "remove",
					suggestions: [
						{
							messageId: "suggestRemove",
							output: `
import { regex } from "arkregex";
regex("(?<=ab)");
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
regex("(?=(a*))\\w+\\1");
`,
		`
import { regex } from "arkregex";
regex("(?<=a{4})");
`,
		`
import { regex } from "arkregex";
regex("(?=a(?:(a)|b)*)");
`,
	],
});
