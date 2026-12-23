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
		{
			code: `
import { regex } from "arkregex";
regex("(?<!a+.*)");
`,
			errors: [
				{
					column: 12,
					endColumn: 16,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: `
import { regex } from "arkregex";
regex("(?<!a.*)");
`,
						},
					],
				},
			],
			options: [{ report: "potential" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("~+.*c", "i");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: `
import { regex } from "arkregex";
regex("~.*c", "i");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
while (regex("a+.*1").exec(value)) {}
`,
			errors: [
				{
					column: 15,
					endColumn: 19,
					line: 3,
					messageId: "trade",
					suggestions: [
						{
							messageId: "replace",
							output: `
import { regex } from "arkregex";
while (regex("a.*1").exec(value)) {}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?i:(a*)(\\1))+b");
`,
			errors: [{ column: 13, endColumn: 15, line: 3, messageId: "self" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`a+\n.*a+b`, "s");\n',
			errors: [{ column: 1, endColumn: 5, line: 4, messageId: "trade" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`a+(?:\n?a+)b`);\n',
			errors: [
				{ column: 8, endColumn: 4, endLine: 4, line: 3, messageId: "trade" },
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`a+(?:\n?a+\n?a+)b`);\n',
			errors: [
				{ column: 8, endColumn: 4, endLine: 4, line: 3, messageId: "trade" },
				{ column: 8, endColumn: 4, endLine: 5, line: 3, messageId: "trade" },
				{ column: 2, endColumn: 4, endLine: 5, line: 4, messageId: "trade" },
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`(?<=ba+\n?a+)`);\n',
			errors: [
				{ column: 13, endColumn: 4, endLine: 4, line: 3, messageId: "trade" },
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
