import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-set-operand.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-set-operand", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w&&\\d]", "v");
`,
			errors: [
				{ column: 9, endColumn: 17, line: 3, messageId: "intersectionSubset" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\d]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w&&\\s]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "intersectionDisjoint",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\w&&\\s]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 18,
					line: 3,
					messageId: "intersectionDisjoint",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w&&[\\d\\s]]", "v");
`,
			errors: [
				{ column: 18, endColumn: 21, line: 3, messageId: "subtractionRemove" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\w&&[\\d]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[[\\d]]", "v");
`,
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w&&[^\\d\\s]]", "v");
`,
			errors: [
				{ column: 19, endColumn: 22, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w&&[^\\d]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--\\s]", "v");
`,
			errors: [
				{ column: 9, endColumn: 17, line: 3, messageId: "subtractionDisjoint" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d--\\w]", "v");
`,
			errors: [
				{ column: 9, endColumn: 17, line: 3, messageId: "subtractionSubset" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\d--\\w]", "v");
`,
			errors: [
				{ column: 10, endColumn: 18, line: 3, messageId: "subtractionSubset" },
			],
			output: `
import { regex } from "arkregex";
regex("[^]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--[\\d\\s]]", "v");
`,
			errors: [
				{ column: 18, endColumn: 21, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w--[\\d]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--[^\\d\\s]]", "v");
`,
			errors: [
				{ column: 19, endColumn: 22, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w--[^\\d]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--[a\\q{aa|b}]]", "v");
`,
			errors: [
				{ column: 20, endColumn: 22, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w--[a\\q{b}]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--[a\\q{aa}]]", "v");
`,
			errors: [
				{ column: 20, endColumn: 22, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w--[a]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--\\q{a|aa}]", "v");
`,
			errors: [
				{ column: 20, endColumn: 22, line: 3, messageId: "subtractionRemove" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\w--\\q{a}]", "v");
`,
		},
		// Removing the [\)] would make the class start with ^
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w--[[\\)]^\\d\\s]]", "v");
`,
			errors: [
				{ column: 15, endColumn: 20, line: 3, messageId: "subtractionRemove" },
				{ column: 16, endColumn: 19, line: 3, messageId: "subtractionRemove" },
				{ column: 20, endColumn: 21, line: 3, messageId: "subtractionRemove" },
				{ column: 24, endColumn: 27, line: 3, messageId: "subtractionRemove" },
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\w--[[]^\\d\\s]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\w--[[]\\d\\s]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\w--[\\d\\s]]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\\w--[\\d]]", "v");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&a]", "v");
`,
			errors: [
				{ column: 9, endColumn: 13, line: 3, messageId: "intersectionSubset" },
			],
			output: `
import { regex } from "arkregex";
regex("[a]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a&&b&&c]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 16,
					line: 3,
					messageId: "intersectionDisjoint",
				},
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "intersectionDisjoint",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[[]&&c]", "v");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\w--\\d]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[[[^a]]&&\\D]", "v");
`,
	],
});
