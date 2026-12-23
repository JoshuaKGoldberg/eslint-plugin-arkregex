import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-trivially-nested-assertion.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-trivially-nested-assertion", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?=$)");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("$");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=^)");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=$)");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("$");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=^)");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\b)");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\b)");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\B");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=\\b)");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<!\\b)");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\B");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?=a))");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?!a))");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?<=a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=(?<!a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!(?=a))");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!(?!a))");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!(?<=a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!(?<!a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=(?=a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=(?!a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=(?<=a))");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=(?<!a))");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!(?=a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!(?!a))");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?=a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!(?<=a))");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<!a)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!(?<!a))");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(?<=a)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\B)");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(?=(?=a)b)");
`,
		`
import { regex } from "arkregex";
regex("(?!$)");
`,
		`
import { regex } from "arkregex";
regex("(?<!$)");
`,
		`
import { regex } from "arkregex";
regex("(?!^)");
`,
		`
import { regex } from "arkregex";
regex("(?<!^)");
`,
		`
import { regex } from "arkregex";
regex("(?!(?!(a)))");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=[\\q{$}])", "v");
`,
		`
import { regex } from "arkregex";
regex("(?=)?");
`,
		`
import { regex } from "arkregex";
regex("(?=|)");
`,
	],
});
