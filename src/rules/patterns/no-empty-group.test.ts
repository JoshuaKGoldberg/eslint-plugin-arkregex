import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-empty-group.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-empty-group", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("()");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:)");
`,
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(|)");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:|)");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(a)");
`,
		`
import { regex } from "arkregex";
regex("(a|)");
`,
		`
import { regex } from "arkregex";
regex("(?:a|)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:a|[\\q{}])", "v");
`,
	],
});
