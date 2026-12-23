import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-alternative.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-alternative", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("|||||");
`,
			errors: [{ column: 8, endColumn: 9, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a+|b+|)");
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
regex("((?:a+|b+)?)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\|\\|||\\|)");
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<name>a|b|)");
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
regex("(?<name>(?:a|b)?)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b|)f");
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
regex("(?:a|b)?f");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b|)+f");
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
regex("(?:(?:a|b)?)+f");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|}]", "v");
`,
			errors: [{ column: 14, endColumn: 15, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{|a}]", "v");
`,
			errors: [{ column: 13, endColumn: 14, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a||b}]", "v");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "empty" }],
		},
		// (?:(?=b)|b)? would skip the lookahead and match "b"
		{
			code: `
import { regex } from "arkregex";
regex("(?:(?=b)|b|)");
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "empty" }],
		},
		// (a?)(?:\1|b)? would skip the backreference and match "b"
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a?)(?:\\1|b|)");
`,
			errors: [{ column: 20, endColumn: 21, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)?(?:\\1|b|)");
`,
			errors: [{ column: 20, endColumn: 21, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)(?:\\1|b|)");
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
							output: String.raw`
import { regex } from "arkregex";
regex("(a)(?:\\1|b)?");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:(a)b|c|)");
`,
			errors: [
				{
					column: 17,
					endColumn: 18,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "suggest",
							output: `
import { regex } from "arkregex";
regex("(?:(a)b|c)?");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{0}|b|)");
`,
			errors: [{ column: 17, endColumn: 18, line: 3, messageId: "empty" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("()|(?:)|(?=)");
`,
		`
import { regex } from "arkregex";
regex("(?:)");
`,
		`
import { regex } from "arkregex";
regex("a*|b+");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|b}]", "v");
`,
	],
});
