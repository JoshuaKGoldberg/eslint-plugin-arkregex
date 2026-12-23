import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-two-nums-quantifier.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-two-nums-quantifier", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a{1,1}");
`,
			errors: [{ column: 9, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{1}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{42,42}");
`,
			errors: [{ column: 9, endColumn: 16, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{42}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{042,42}");
`,
			errors: [{ column: 9, endColumn: 17, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{42}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{042,042}");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{42}");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{100,100}?");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{100}?");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{100,100}?", "v");
`,
			errors: [{ column: 9, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a{100}?", "v");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a{1,2}");
`,
		`
import { regex } from "arkregex";
regex("a{1,}");
`,
		`
import { regex } from "arkregex";
regex("a{1}");
`,
		`
import { regex } from "arkregex";
regex("a?");
`,
	],
});
