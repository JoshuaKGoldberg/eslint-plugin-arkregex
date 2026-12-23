import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-character-class.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-character-class", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|b|c|\\d");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[abc\\d]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a|b|c|\\d)");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("([abc\\d])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|b|c|\\d)");
`,
			errors: [{ column: 11, endColumn: 20, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[abc\\d])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=a|b|c|\\d)");
`,
			errors: [{ column: 11, endColumn: 20, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?=[abc\\d])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=a|b|c|\\d)");
`,
			errors: [{ column: 12, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?<=[abc\\d])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|b|c|\\d|[d-f]");
`,
			errors: [{ column: 8, endColumn: 23, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[abc\\dd-f]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|-|c|\\d|c|[-d-f]");
`,
			errors: [{ column: 8, endColumn: 26, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\-c\\dc\\-d-f]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|[.]|c|\\d|c|[-d-f]");
`,
			errors: [{ column: 8, endColumn: 28, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a.c\\dc\\-d-f]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "a|b|\\d|c";
regex(s);
`,
			errors: [{ column: 12, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "[ab\\dc]";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a|b|" + "c";
regex(s);
`,
			errors: [{ column: 12, endColumn: 22, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|b|c");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abc]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("]|a|b");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\]ab]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("-|a|c");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\-ac]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|-|c");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\-c]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[-]|c");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[a\\-c]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b|c)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?:[abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a|b|c)");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("([abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<name>a|b|c)");
`,
			errors: [{ column: 16, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<name>[abc])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|b|c|d\\b)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[abc]|d\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|b\\b|[c]|d)");
`,
			errors: [{ column: 11, endColumn: 23, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[acd]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|\\w|\\s|[\"'])");
`,
			errors: [{ column: 11, endColumn: 26, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[a\\w\\s\"'])");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w|-|\\+|\\*|\\/)+");
`,
			errors: [{ column: 11, endColumn: 28, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\w\\-\\+\\*\\/])+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|b|c)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=[abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a|b|c)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?![abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=a|b|c)");
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=[abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!a|b|c)");
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<![abc])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|b|c|dd|e)");
`,
			errors: [{ column: 11, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=[abce]|dd)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a|b|c|dd|e)");
`,
			errors: [{ column: 11, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?![abce]|dd)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=a|b|c|dd|e)");
`,
			errors: [{ column: 12, endColumn: 22, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=[abce]|dd)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!a|b|c|dd|e)");
`,
			errors: [{ column: 12, endColumn: 22, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<![abce]|dd)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc]|d");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abcd]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc]|d|ee");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abcd]|ee");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|\\w|b\\b)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[a\\w]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w|a|b\\b)");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\wa]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w|b\\b|a)");
`,
			errors: [{ column: 11, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\wa]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\s|\\S|b\\b)");
`,
			errors: [{ column: 11, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\s\\S]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w|\\D|b\\b)");
`,
			errors: [{ column: 11, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\w\\D]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w|\\W|b\\b)");
`,
			errors: [{ column: 11, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\w\\W]|b\\b)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"--?|-=|\\+\\+?|\\+=|!=?|~|\\*\\*?|\\*=|\\/=?|%=?|<<=?|>>=?|<=?|>=?|==?|&&?|&=|\\^=?|\\|\\|?|\\|=|\\?|:",
);
`,
			errors: [
				{ column: 27, endColumn: 105, line: 4, messageId: "unexpected" },
			],
			// Past the step limit, where arkregex's types may already be at TypeScript's limit
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("--?|\\+\\+?|!=?=?|<=?|>=?|==?=?|&&|\\|\\|?|\\?|\\*|\\/|~|\\^|%");
`,
			errors: [{ column: 51, endColumn: 70, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("--?|\\+\\+?|!=?=?|<=?|>=?|==?=?|&&|\\|\\|?|[\\?\\*\\/~\\^%]");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("1|2|3|[\\w--\\d]", "v");
`,
			errors: [{ column: 8, endColumn: 24, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[123[\\w--\\d]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("1|&|&|[\\w--\\d]", "v");
`,
			errors: [{ column: 8, endColumn: 24, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[1\\&&[\\w--\\d]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("1|~|~|[\\w--\\d]|[\\q{abc}]", "v");
`,
			errors: [{ column: 8, endColumn: 24, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[1\\~~[\\w--\\d]]|[\\q{abc}]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo|bar|a|b|c|baz");
`,
			errors: [{ column: 16, endColumn: 21, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("foo|bar|[abc]|baz");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b)");
`,
			errors: [{ column: 11, endColumn: 14, line: 3, messageId: "unexpected" }],
			options: [{ minAlternatives: 2 }],
			output: `
import { regex } from "arkregex";
regex("(?:[ab])");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[d]|[]");
`,
			errors: [{ column: 12, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[d]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[]|[<]");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[<]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[]|[^b]", "v");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[[^b]]", "v");
`,
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`x|[\n]|a|b`);\n',
			errors: [
				{
					column: 8,
					endColumn: 6,
					endLine: 4,
					line: 3,
					messageId: "unexpected",
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex(`(?:\n|a|\\\\s)`);\n',
			errors: [
				{
					column: 11,
					endColumn: 7,
					endLine: 4,
					line: 3,
					messageId: "unexpected",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(".|a", "s");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[^]", "s");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|c|b?|d");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[ac]|b?|d");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp");
`,
		`
import { regex } from "arkregex";
regex("[regexp]");
`,
		`
import { regex } from "arkregex";
regex("reg|exp");
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:a|b|c\\b)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:[ab]|c\\b)");
`,
		`
import { regex } from "arkregex";
regex("(?:[ab]|cd)");
`,
		`
import { regex } from "arkregex";
regex("(?:[ab]|(c))");
`,
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|b|c|\\d");
`,
			options: [{ minAlternatives: 5 }],
		},
		`
import { regex } from "arkregex";
regex("a|.|", "s");
`,
		`
import { regex } from "arkregex";
regex("a|[^b]");
`,
		`
import { regex } from "arkregex";
regex("a|cd|ef|b");
`,
		`
import { regex } from "arkregex";
regex("a|b?|c");
`,
		`
import { regex } from "arkregex";
regex("a|cd|ef|[ce]");
`,
	],
});
