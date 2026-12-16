import { ruleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-alternative.ts";

ruleTester.run("no-empty-alternative", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("|||||")
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("(?:||||)??")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a+|b+|)")
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("((?:a+|b+)?)")
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\|\\|||\\|)")
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<name>a|b|)")
`,
			errors: [
				{
					column: 19,
					endColumn: 20,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("(?<name>(?:a|b)?)")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b|)f")
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("(?:a|b)?f")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b|)+f")
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("(?:(?:a|b)?)+f")
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|}]", "v")
`,
			errors: [{ column: 14, endColumn: 15, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{|a}]", "v")
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a||b}]", "v")
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "empty" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("()|(?:)|(?=)")
`,
		`
import { regex } from "arkregex";
regex("(?:)")
`,
		`
import { regex } from "arkregex";
regex("a*|b+")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|b}]", "v")
`,
	],
});
