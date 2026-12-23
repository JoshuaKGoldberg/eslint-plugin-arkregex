import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-super-linear-backtracking.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-super-linear-backtracking", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("b(?:a+)+b");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "self",
					suggestions: [
						{
							messageId: "replace",
							output: `
import { regex } from "arkregex";
regex("ba+b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:ba+|a+b){2}");
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\ba+a+$");
`,
			errors: [
				{
					column: 11,
					endColumn: 15,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: String.raw`
import { regex } from "arkregex";
regex("\\ba{2,}$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+a\\w+$");
`,
			errors: [
				{
					column: 11,
					endColumn: 20,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: String.raw`
import { regex } from "arkregex";
regex("\\b\\w[\\dA-Z_b-z]*a\\w+$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+a?b{4}\\w+$");
`,
			errors: [{ column: 11, endColumn: 25, line: 3, messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}]*b?[\\q{a}]+$", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 28,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\q{a}]+(?:b[\\q{a}]+)?|b[\\q{a}]+)$", "v");
`,
						},
					],
				},
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp");
`,
		`
import { regex } from "arkregex";
regex("a+b+a+b+");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+\\b[\\w-]+");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{ab}]*[\\q{ab}]*$", "v");
`,
	],
});
