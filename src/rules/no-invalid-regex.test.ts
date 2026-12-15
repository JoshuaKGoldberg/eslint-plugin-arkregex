import { rule } from "./no-invalid-regex.ts";
import { ruleTester } from "./ruleTester.ts";

const importRegex = `import { regex } from "arkregex"; `;

ruleTester.run("no-invalid-regex", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(");
`,
			errors: [
				{
					column: 7,
					data: {
						error: "Invalid regular expression: /(/: Unterminated group",
					},
					endColumn: 10,
					endLine: 3,
					line: 3,
					messageId: "invalid",
				},
			],
		},
		...[
			`regex("a", "gg");`,
			`regex("a", "uv");`,
			`regex("\\\\p{Nope}", "u");`,
			`regex("[a&&&b]", "v");`,
			`regex(source, "x");`,
			`regex("(", flags);`,
			`regex.as("(");`,
			`regex.as<string>("(");`,
			`const source = "("; regex(source);`,
		].map((code) => ({
			code: importRegex + code,
			errors: [{ messageId: "invalid" as const }],
		})),
	],
	valid: [
		`regex("(");`,
		`import { type } from "arktype"; type("string[");`,
		`import * as z from "zod"; z.regex("(");`,
		`new RegExp("(");`,
		...[
			`regex();`,
			`regex("a", "dgimsuy");`,
			`regex("[a--b]", "v");`,
			`regex("[a--b]", flags);`,
			`regex("\\\\h", flags);`,
			`regex("[(]\\\\u{61}+", flags);`,
			`const parts = ["("]; add(parts); regex(parts.join(""));`,
			`regex("(?<a>b)|(?<a>c)");`,
			`regex("(?i:a)");`,
			`regex(source);`,
			`regex(...values);`,
			`regex.as(source);`,
		].map((code) => importRegex + code),
	],
});
