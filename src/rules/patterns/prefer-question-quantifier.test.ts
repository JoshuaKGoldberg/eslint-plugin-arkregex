import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./prefer-question-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-question-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{0,1}");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{0,1}?");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a??");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,1}");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,1}", "v");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)?", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(a){0,1}?");
`,
			errors: [{ column: 11, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("(a)??");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:abc|)");
`,
			errors: [
				{ column: 8, endColumn: 16, line: 3, messageId: "unexpectedGroup" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:abc)?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:abc|def|)");
`,
			errors: [
				{ column: 8, endColumn: 20, line: 3, messageId: "unexpectedGroup" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:abc|def)?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:abc|def||)");
`,
			errors: [
				{ column: 8, endColumn: 21, line: 3, messageId: "unexpectedGroup" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:abc|def)?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:abc|def|)?");
`,
			errors: [
				{ column: 8, endColumn: 21, line: 3, messageId: "unexpectedGroup" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:abc|def)?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{0,1}";
regex(s);
`,
			errors: [{ column: 13, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
const s = "a?";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "a{0," + "1}";
regex(s);
`,
			errors: [{ column: 11, endColumn: 24, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
const s = "(?:abc|def|)";
regex(s);
`,
			errors: [
				{ column: 12, endColumn: 24, line: 3, messageId: "unexpectedGroup" },
			],
			output: `
import { regex } from "arkregex";
const s = "(?:abc|def)?";
regex(s);
`,
		},
		{
			code: `
import { regex } from "arkregex";
const s = "(?:abc|" + "def|)";
regex(s);
`,
			errors: [
				{ column: 11, endColumn: 30, line: 3, messageId: "unexpectedGroup" },
			],
		},
	],
	valid: [
		// A quantifier tries the next alternative after an empty match, as in a lookahead
		`
import { regex } from "arkregex";
regex("(?:(?=b)|b|)");
`,
		`
import { regex } from "arkregex";
regex("a?");
`,
		`
import { regex } from "arkregex";
regex("a??");
`,
		`
import { regex } from "arkregex";
regex("(a?)");
`,
		`
import { regex } from "arkregex";
regex("(a??)");
`,
		`
import { regex } from "arkregex";
regex("[a{0,1}]");
`,
		`
import { regex } from "arkregex";
regex("a{0,}");
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)");
`,
		`
import { regex } from "arkregex";
regex("a(?:|a)");
`,
		`
import { regex } from "arkregex";
regex("(?:abc||def)");
`,
		`
import { regex } from "arkregex";
regex("(?:)");
`,
		`
import { regex } from "arkregex";
regex("(?:||)");
`,
		`
import { regex } from "arkregex";
regex("(?:abc|def|)+");
`,
		`
import { regex } from "arkregex";
regex("(?:abc|def|)??");
`,
		`
import { regex } from "arkregex";
regex("(?:abc||def|)");
`,
	],
});
