import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-contradiction-with-assertion.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-contradiction-with-assertion", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("$(a?)", "m");
`,
			errors: [
				{
					column: 10,
					endColumn: 12,
					line: 3,
					messageId: "cannotEnterQuantifier",
					suggestions: [
						{
							messageId: "removeQuantifier",
							output: `
import { regex } from "arkregex";
regex("$()", "m");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\b-?a");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "alwaysEnterQuantifier",
					suggestions: [
						{
							messageId: "changeQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\b-{1}a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\b(a|-)");
`,
			errors: [
				{ column: 13, endColumn: 14, line: 3, messageId: "alternative" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\ba*-");
`,
			errors: [
				{
					column: 12,
					endColumn: 14,
					line: 3,
					messageId: "cannotEnterQuantifier",
					suggestions: [
						{
							messageId: "removeQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\b-");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\b[a\\q{foo|bar}]*-", "v");
`,
			errors: [
				{
					column: 12,
					endColumn: 28,
					line: 3,
					messageId: "cannotEnterQuantifier",
					suggestions: [
						{
							messageId: "removeQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\b-", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"(^[\\t ]*)#(?:comments-start|cs)[\\s\\S]*?^[ \\t]*#(?:comments-end|ce)",
	"m",
);
`,
			errors: [
				{
					column: 35,
					endColumn: 45,
					line: 4,
					messageId: "alwaysEnterQuantifier",
					suggestions: [
						{
							messageId: "changeQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex(
	"(^[\\t ]*)#(?:comments-start|cs)[\\s\\S]+?^[ \\t]*#(?:comments-end|ce)",
	"m",
);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a(?!b)){1}b?");
`,
			errors: [
				{
					column: 21,
					endColumn: 23,
					line: 3,
					messageId: "cannotEnterQuantifier",
					suggestions: [
						{
							messageId: "removeQuantifier",
							output: `
import { regex } from "arkregex";
regex("(?:a(?!b)){1}");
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
regex("(?<=)^", "m");
`,
		`
import { regex } from "arkregex";
regex("($)?", "m");
`,
		`
import { regex } from "arkregex";
regex("()?^", "m");
`,
		`
import { regex } from "arkregex";
regex("$($)", "m");
`,
		`
import { regex } from "arkregex";
regex("(?=^)", "m");
`,
		`
import { regex } from "arkregex";
regex("a{0}^", "m");
`,
		`
import { regex } from "arkregex";
regex("(?:$)+a?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:-\\b)+a?");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\ba");
`,
		`
import { regex } from "arkregex";
regex("(?!)a");
`,
		`
import { regex } from "arkregex";
regex("(?=)a");
`,
		`
import { regex } from "arkregex";
regex("$a");
`,
		`
import { regex } from "arkregex";
regex("$a", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("(^|[\\s\\S])\\bfoo");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:aa|a\\b)-?a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:aa|a\\b)-?a", "v");
`,
		// These match "b" by skipping the group with the assertion
		`
import { regex } from "arkregex";
regex("(?:a(?!b))?b?");
`,
		`
import { regex } from "arkregex";
regex("(?:a(?!b))?(?:b|c)");
`,
		`
import { regex } from "arkregex";
regex("(?=a)?b?");
`,
	],
});
