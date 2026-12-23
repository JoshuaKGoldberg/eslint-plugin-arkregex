import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-zero-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-zero-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{0}");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "unexpected",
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
			code: `
import { regex } from "arkregex";
regex("a{0}", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:)", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{0,0}");
`,
			errors: [
				{
					column: 8,
					endColumn: 14,
					line: 3,
					messageId: "unexpected",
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
			code: `
import { regex } from "arkregex";
regex("a{0,0}?b");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0}");
`,
			errors: [
				{ column: 8, endColumn: 14, line: 3, messageId: "withCapturingGroup" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("{2{0},");
`,
			errors: [{ column: 9, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a{0,1}");
`,
		`
import { regex } from "arkregex";
regex("a{0,}");
`,
	],
});
