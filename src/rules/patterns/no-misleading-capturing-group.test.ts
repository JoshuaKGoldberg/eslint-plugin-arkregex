import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-misleading-capturing-group.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-misleading-capturing-group", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d+(\\d*)");
`,
			errors: [
				{
					column: 13,
					endColumn: 17,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "suggestionRemove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\d+()");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:!\\d+|%\\w+)(\\d*)");
`,
			errors: [
				{
					column: 24,
					endColumn: 28,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "suggestionRemove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:!\\d+|%\\w+)()");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("^(a*).+", "u");
`,
			errors: [{ column: 10, endColumn: 12, line: 3, messageId: "trading" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^([\\t ]*).+", "gmu");
`,
			errors: [{ column: 10, endColumn: 17, line: 3, messageId: "trading" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("('{2,5}).+?\\1");
`,
			errors: [{ column: 9, endColumn: 15, line: 3, messageId: "trading" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(---.*(?:\\n|\\r\\n?))[\\s\\S]+?(?=(?:\\n|\\r\\n?)^---$)", "m");
`,
			errors: [{ column: 25, endColumn: 29, line: 3, messageId: "trading" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(^~~?)[\\s\\S]+(?=\\1$)", "m");
`,
			errors: [{ column: 11, endColumn: 13, line: 3, messageId: "trading" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^([a\\q{abc}]*).+", "v");
`,
			errors: [{ column: 10, endColumn: 22, line: 3, messageId: "trading" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(".*((a)?)");
`,
			errors: [
				{ column: 11, endColumn: 15, line: 3, messageId: "removeQuant" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*(a+)");
`,
			errors: [
				{
					column: 11,
					endColumn: 13,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "suggestionReplace",
							output: `
import { regex } from "arkregex";
regex("a*(a)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+(\\d{3,})");
`,
			errors: [
				{
					column: 13,
					endColumn: 20,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "suggestionReplace",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+(\\d{3})");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*(a{2,}b)");
`,
			errors: [
				{
					column: 11,
					endColumn: 16,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "suggestionReplace",
							output: `
import { regex } from "arkregex";
regex("a*(a{2}b)");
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
regex("a+a+");
`,
		`
import { regex } from "arkregex";
regex("(a+a+)");
`,
		`
import { regex } from "arkregex";
regex("(a+a+)b+");
`,
		`
import { regex } from "arkregex";
regex("^(a*(?!a)).+", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("(^~~?)(?!~)[\\s\\S]+(?=\\1$)", "m");
`,
		String.raw`
import { regex } from "arkregex";
regex("(^~~?(?!~))[\\s\\S]+(?=\\1$)", "m");
`,
		String.raw`
import { regex } from "arkregex";
regex("(^~(?:~|(?!~)))[\\s\\S]+(?=\\1$)", "m");
`,
		{
			code: `
import { regex } from "arkregex";
regex("^(a*).+", "u");
`,
			options: [{ reportBacktrackingEnds: false }],
		},
		String.raw`
import { regex } from "arkregex";
regex("(\\w*|)*");
`,
		`
import { regex } from "arkregex";
regex("((a{0}b)?)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(\\w+?)");
`,
		`
import { regex } from "arkregex";
regex("(a{2})");
`,
		String.raw`
import { regex } from "arkregex";
regex("(.)(\\1)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a*)[\\q{}]", "v");
`,
		`
import { regex } from "arkregex";
regex("((?:aa)*)");
`,
		`
import { regex } from "arkregex";
regex("(a+)*b(a{2,})");
`,
		`
import { regex } from "arkregex";
regex("(aba)+");
`,
	],
});
