import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-predefined-assertion.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-predefined-assertion", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(?=\\w)");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\\B");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(?!\\w)");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\\b");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=\\w)a");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\Ba");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<!\\w)a");
`,
			errors: [{ column: 8, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\ba");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(?=\\W).");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\\b.");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(?!\\W).");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\\B.");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(".(?<=\\W)a");
`,
			errors: [{ column: 9, endColumn: 17, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex(".\\ba");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(".(?<!\\W)a");
`,
			errors: [{ column: 9, endColumn: 17, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex(".\\Ba");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(".(?<!\\W)a", "v");
`,
			errors: [{ column: 9, endColumn: 17, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex(".\\Ba", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a+(?!\\w)(?:\\s|bc+)+");
`,
			errors: [{ column: 10, endColumn: 17, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a+\\b(?:\\s|bc+)+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!.)(?![^])");
`,
			errors: [{ column: 13, endColumn: 20, line: 3, messageId: "replace" }],
			output: `
import { regex } from "arkregex";
regex("(?!.)$");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<!.)(?<![^])", "m");
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "replace" }],
			output: `
import { regex } from "arkregex";
regex("^(?<![^])", "m");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("-(?!\\w)");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "replace" }],
			output: String.raw`
import { regex } from "arkregex";
regex("-\\B");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("a(?=\\W)");
`,
		String.raw`
import { regex } from "arkregex";
regex("a(?=\\W)", "v");
`,
		`
import { regex } from "arkregex";
regex("(?!(?=))");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!\\d)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?![\\w])");
`,
		`
import { regex } from "arkregex";
regex("(?=|)");
`,
		`
import { regex } from "arkregex";
regex("(?=.)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!\\w)*");
`,
		String.raw`
import { regex } from "arkregex";
regex(".(?=\\w)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=[^\\w])");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=[\\q{}])", "v");
`,
	],
});
