import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-character-class.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-character-class", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[]")
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("abc[]")
`,
			errors: [{ column: 11, endColumn: 13, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("([])")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[]");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "empty" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\s\\S]")
`,
			errors: [
				{ column: 8, endColumn: 17, line: 3, messageId: "cannotMatchAny" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\da-zA-Z_\\W]")
`,
			errors: [
				{ column: 8, endColumn: 24, line: 3, messageId: "cannotMatchAny" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a[[a&&b]]", "v")
`,
			errors: [
				{ column: 9, endColumn: 17, line: 3, messageId: "cannotMatchAny" },
				{ column: 10, endColumn: 16, line: 3, messageId: "cannotMatchAny" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a[a&&b]", "v")
`,
			errors: [
				{ column: 9, endColumn: 15, line: 3, messageId: "cannotMatchAny" },
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("[a]")
`,
		`
import { regex } from "arkregex";
regex("[a-z]")
`,
		`
import { regex } from "arkregex";
regex("[a]?")
`,
		`
import { regex } from "arkregex";
regex("[a]*")
`,
		`
import { regex } from "arkregex";
regex("[[]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\[]")
`,
		`
import { regex } from "arkregex";
regex("[^]")
`,
		`
import { regex } from "arkregex";
regex("[()]")
`,
		`
import { regex } from "arkregex";
regex("[ ]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\da-zA-Z_\\W]")
`,
		`
import { regex } from "arkregex";
regex("a[[[ab]&&b]]", "v")
`,
		`
import { regex } from "arkregex";
regex("a[[ab]&&b]", "v")
`,
	],
});
