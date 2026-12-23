import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./simplify-set-operations.ts";

const ruleTester = createRuleTester();

ruleTester.run("simplify-set-operations", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[a&&[^b]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 16, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[a--[b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&b&&[^c]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 19, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a&&b]--[c]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&[^b]&&c]", "v");
`,
			errors: [
				{ column: 9, endColumn: 19, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a&&c]--[b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&b&&[^c]&&d]", "v");
`,
			errors: [
				{ column: 9, endColumn: 22, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a&&b&&d]--[c]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^a]&&b&&c]", "v");
`,
			errors: [
				{ column: 9, endColumn: 19, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[b&&c]--[a]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^b]&&a]", "v");
`,
			errors: [
				{ column: 9, endColumn: 16, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[a--[b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc]&&[^def]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 22, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[abc]--[def]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a--[^b]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 16, line: 3, messageId: "toIntersection" },
			],
			output: `
import { regex } from "arkregex";
regex("[a&&[b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a--[^b]--c]", "v");
`,
			errors: [
				{ column: 9, endColumn: 16, line: 3, messageId: "toIntersection" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a&&[b]]--c]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a--b--[^c]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 19, line: 3, messageId: "toIntersection" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a--b]&&[c]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc]--[^def]]", "v");
`,
			errors: [
				{ column: 9, endColumn: 22, line: 3, messageId: "toIntersection" },
			],
			output: `
import { regex } from "arkregex";
regex("[[abc]&&[def]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^a]&&[^b]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^[a][b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[^a]&&[^b]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 21,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[[a][b]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[^a]&&[^b]&&\\D]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 25,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[^[a][b]\\d]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^a]&&[^b]&&\\D]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 26,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[[a][b]\\d]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[^a]&&\\D&&b]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 18,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[[^[a]\\d]&&b]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[b--[[a]\\d]]", "v");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[^abc]&&[^def]&&\\D]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 29,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[^[abc][def]\\d]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^a]&&[b]&&[^c]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 24,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: [
				`
import { regex } from "arkregex";
regex("[[^[a][c]]&&[b]]", "v");
`,
				`
import { regex } from "arkregex";
regex("[[b]--[[a][c]]]", "v");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^a][^b]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 18,
					line: 3,
					messageId: "toNegationOfConjunction",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^[a]&&[b]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^abc][^def]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 22,
					line: 3,
					messageId: "toNegationOfConjunction",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^[abc]&&[def]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[^a][^b]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 19,
					line: 3,
					messageId: "toNegationOfConjunction",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[[a]&&[b]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\S\\P{ASCII}]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 24,
					line: 3,
					messageId: "toNegationOfConjunction",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\s&&\\p{ASCII}]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&[^b]&&[^c]&&d]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 22,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: [
				`
import { regex } from "arkregex";
regex("[[^[b][c]]&&a&&d]", "v");
`,
				`
import { regex } from "arkregex";
regex("[[a&&d]--[[b][c]]]", "v");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[^bc]&&a&&d]", "v");
`,
			errors: [
				{ column: 9, endColumn: 20, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[[a&&d]--[bc]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^a&&[^]]", "v");
`,
			errors: [
				{ column: 10, endColumn: 16, line: 3, messageId: "toSubtraction" },
			],
			output: `
import { regex } from "arkregex";
regex("[^a--[]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^[^]&&\\D&&a]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 18,
					line: 3,
					messageId: "toNegationOfDisjunction",
				},
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[^[^[]\\d]&&a]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[^a--[[]\\d]]", "v");
`,
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("[[abc]]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\d]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\d]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a--b]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a&&b]", "v");
`,
		`
import { regex } from "arkregex";
regex("[^ab]", "v");
`,
		`
import { regex } from "arkregex";
regex("[^a&&b]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\p{ASCII}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\S\\P{ASCII}]", "u");
`,
		`
import { regex } from "arkregex";
regex("[^[]]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a&&b&&[c]]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a--b--[c]]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[[^^]\\D]", "v");
`,
		// [^--[a]] would start with a negation
		`
import { regex } from "arkregex";
regex("[[^a]&&^]", "v");
`,
	],
});
