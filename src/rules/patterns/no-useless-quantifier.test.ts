import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{1}");
`,
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "constOne" }],
			output: `
import { regex } from "arkregex";
regex("a");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{1,1}?");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "constOne" }],
			output: `
import { regex } from "arkregex";
regex("a");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:)+");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:[\\q{}])+", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\q{}])", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:|(?:)){5,9}");
`,
			errors: [
				{
					column: 8,
					endColumn: 22,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:|(?:))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:|()()())*");
`,
			errors: [{ column: 8, endColumn: 20, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a+b*|c*)?");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "emptyQuestionMark",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:a+b*|c*)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b?c?d?e?f?)?");
`,
			errors: [
				{
					column: 8,
					endColumn: 25,
					line: 3,
					messageId: "emptyQuestionMark",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:a|b?c?d?e?f?)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b)+");
`,
			errors: [
				{
					column: 8,
					endColumn: 16,
					line: 3,
					messageId: "zeroLength",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\b)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b){5,100}");
`,
			errors: [
				{
					column: 8,
					endColumn: 22,
					line: 3,
					messageId: "zeroLength",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\b)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!a))+");
`,
			errors: [
				{
					column: 8,
					endColumn: 22,
					line: 3,
					messageId: "zeroLength",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!a))");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!)){6}");
`,
			errors: [
				{
					column: 8,
					endColumn: 23,
					line: 3,
					messageId: "zeroLength",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!))");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)(?:\\1|b?)?");
`,
			errors: [
				{
					column: 11,
					endColumn: 22,
					line: 3,
					messageId: "emptyQuestionMark",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(a)(?:\\1|b?)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\1?a)");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(\\1a)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("()\\1?1");
`,
			errors: [{ column: 10, endColumn: 14, line: 3, messageId: "empty" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a*");
`,
		`
import { regex } from "arkregex";
regex("(?:a)?");
`,
		`
import { regex } from "arkregex";
regex("(?:a|b?)??");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\b|a)?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\b)*");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!a))*");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\b|(?!))*");
`,
		String.raw`
import { regex } from "arkregex";
regex("#[\\da-z]+|#(?:-|([+/\\\\*~<>=@%|&?!])\\1?)|#(?=\\()");
`,
		// The quantifiers skip the first alternatives if they match nothing
		`
import { regex } from "arkregex";
regex("(?:(?=b)|b?)?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a?)(?:\\1|b?)?");
`,
	],
});
