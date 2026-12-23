import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-trivially-nested-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-trivially-nested-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?:a?)+");
`,
			errors: [{ column: 8, endColumn: 15, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{1,2})*");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{1,2})+");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{1,2}){3,4}");
`,
			errors: [{ column: 8, endColumn: 23, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a{3,8}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{2,}){4}");
`,
			errors: [{ column: 8, endColumn: 20, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a{8,}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{4,}){5}");
`,
			errors: [{ column: 8, endColumn: 20, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a{20,}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{3}){4}");
`,
			errors: [{ column: 8, endColumn: 19, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("a{12}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a+|b)*");
`,
			errors: [{ column: 11, endColumn: 13, line: 3, messageId: "childOne" }],
			output: `
import { regex } from "arkregex";
regex("(?:a|b)*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a?|b)*");
`,
			errors: [{ column: 11, endColumn: 13, line: 3, messageId: "childOne" }],
			output: `
import { regex } from "arkregex";
regex("(?:a|b)*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{0,4}|b)*");
`,
			errors: [{ column: 11, endColumn: 17, line: 3, messageId: "childOne" }],
			output: `
import { regex } from "arkregex";
regex("(?:a|b)*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{0,4}|b)+");
`,
			errors: [
				{ column: 11, endColumn: 17, line: 3, messageId: "childSimpler" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:a?|b)+");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{0,4}?|b)+?");
`,
			errors: [
				{ column: 11, endColumn: 18, line: 3, messageId: "childSimpler" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:a??|b)+?");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:[\\q{a}]+)+", "v");
`,
			errors: [{ column: 8, endColumn: 22, line: 3, messageId: "nested" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a}]+", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[a]+)*", "i");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("[a]*", "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:(a)+)?");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("(a)*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[^]+)*");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("[^]*");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\p{L}+)+", "u");
`,
			errors: [{ column: 8, endColumn: 20, line: 3, messageId: "nested" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:-|b{0,5}){0,5}");
`,
			errors: [
				{ column: 13, endColumn: 19, line: 3, messageId: "childSimpler" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:-|b{1,5}){0,5}");
`,
		},
	],
	valid: [
		// b c can start after one b, but not after several
		`
import { regex } from "arkregex";
regex("(?:b c|b*)+");
`,
		`
import { regex } from "arkregex";
regex("(?:B c|(?i:b)*)+");
`,
		`
import { regex } from "arkregex";
regex("(?:(?=b)|b*)+");
`,
		`
import { regex } from "arkregex";
regex("(a?)+");
`,
		`
import { regex } from "arkregex";
regex("(?:a{2})+");
`,
		`
import { regex } from "arkregex";
regex("(?:a{3,4})+");
`,
		`
import { regex } from "arkregex";
regex("(?:a+?)+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:[\\q{a}])+", "v");
`,
		`
import { regex } from "arkregex";
regex("(?:a{1})+");
`,
		`
import { regex } from "arkregex";
regex("(?:a??|)+");
`,
		// arkregex's types would list repeats of b differently
		`
import { regex } from "arkregex";
regex("(?:-|b{0,5}){0,5}", "i");
`,
	],
});
