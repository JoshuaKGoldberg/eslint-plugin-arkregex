import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-lazy.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-lazy", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{1}?");
`,
			errors: [{ column: 12, endColumn: 13, line: 3, messageId: "constant" }],
			output: `
import { regex } from "arkregex";
regex("a{1}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{1}?", "v");
`,
			errors: [{ column: 12, endColumn: 13, line: 3, messageId: "constant" }],
			output: `
import { regex } from "arkregex";
regex("a{1}", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{4}?");
`,
			errors: [{ column: 12, endColumn: 13, line: 3, messageId: "constant" }],
			output: `
import { regex } from "arkregex";
regex("a{4}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{2,2}?");
`,
			errors: [{ column: 14, endColumn: 15, line: 3, messageId: "constant" }],
			output: `
import { regex } from "arkregex";
regex("a{2,2}");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "\\d{1}?";
regex(s);
`,
			errors: [{ column: 18, endColumn: 19, line: 3, messageId: "constant" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "\\d{1}";
regex(s);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "\\d" + "{1}?";
regex(s);
`,
			errors: [{ column: 23, endColumn: 24, line: 3, messageId: "constant" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "\\d" + "{1}";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+?b+");
`,
			errors: [{ column: 10, endColumn: 11, line: 3, messageId: "possessive" }],
			output: `
import { regex } from "arkregex";
regex("a+b+");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{aa|ab}]+?b+", "v");
`,
			errors: [{ column: 21, endColumn: 22, line: 3, messageId: "possessive" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{aa|ab}]+b+", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*?b+");
`,
			errors: [{ column: 10, endColumn: 11, line: 3, messageId: "possessive" }],
			output: `
import { regex } from "arkregex";
regex("a*b+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|cd)+?(?:b+|zzz)");
`,
			errors: [{ column: 17, endColumn: 18, line: 3, messageId: "possessive" }],
			output: `
import { regex } from "arkregex";
regex("(?:a|cd)+(?:b+|zzz)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+?(?=\\W)");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "possessive" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+(?=\\W)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+?(?!\\w)");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "possessive" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+(?!\\w)");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+?\\b");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "possessive" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+\\b");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+?$");
`,
			errors: [{ column: 15, endColumn: 16, line: 3, messageId: "possessive" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\b\\w+$");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = "a{2}?";
regex(pattern);
console.log(pattern);
`,
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "constant" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a*?");
`,
		`
import { regex } from "arkregex";
regex("a+?");
`,
		`
import { regex } from "arkregex";
regex("a{4,}?");
`,
		`
import { regex } from "arkregex";
regex("a{2,4}?");
`,
		`
import { regex } from "arkregex";
regex("a{2,2}");
`,
		`
import { regex } from "arkregex";
regex("a{3}");
`,
		`
import { regex } from "arkregex";
regex("a+?b*");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]+?bar");
`,
		`
import { regex } from "arkregex";
regex("a??a?");
`,
		`
import { regex } from "arkregex";
regex("()+?");
`,
	],
});
