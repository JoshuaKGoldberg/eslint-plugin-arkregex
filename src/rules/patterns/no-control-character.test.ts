import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-control-character.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-control-character", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\cA");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\01");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x07");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`\\x1f\`);
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\cJ");
`,
			errors: [
				{
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex("\n");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x09");
`,
			errors: [
				{
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex("\t");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u000b");
`,
			errors: [
				{
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex("\v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x0c");
`,
			errors: [
				{
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex("\f");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x0d");
`,
			errors: [
				{
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex("\r");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x1f");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\\\\\x1f\\\\x1e");
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\\\\\x1fFOO\\\\x00");
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("FOO\\\\\\x1fFOO\\\\x1f");
`,
			errors: [{ column: 15, endColumn: 20, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1f\x1e');
`,
			errors: [
				{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 12, endColumn: 16, line: 3, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1fFOO\x00');
`,
			// NULs written as escapes are fine, as prefer-regex writes them
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('FOO\x1fFOO\x1f');
`,
			errors: [
				{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" },
				{ column: 18, endColumn: 22, line: 3, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1f');
`,
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\x1f');
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\\x1f');
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x0a');
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex('\n');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\x0a');
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex('\n');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\\x0a');
`,
			errors: [
				{
					column: 8,
					endColumn: 14,
					line: 3,
					messageId: "unexpected",
					suggestions: [
						{
							messageId: "escape",
							output: String.raw`
import { regex } from "arkregex";
regex('\n');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{\\x1f}]", "v");
`,
			errors: [{ column: 13, endColumn: 18, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(regex("\u0001").source);
`,
			errors: [{ column: 14, endColumn: 20, line: 3, messageId: "unexpected" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst a = "\\u0001" as const;\nregex(`${a}b`);\nconsole.log(a);\n',
			errors: [{ column: 7, endColumn: 14, line: 4, messageId: "unexpected" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\0");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0");
`,
		String.raw`
import { regex } from "arkregex";
regex("\t");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\t");
`,
		String.raw`
import { regex } from "arkregex";
regex("\v");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\v");
`,
		String.raw`
import { regex } from "arkregex";
regex("\f");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\f");
`,
		String.raw`
import { regex } from "arkregex";
regex("\r");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\r");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\b]");
`,
		String.raw`
import { regex } from "arkregex";
regex('\t');
`,
		`
import { regex } from "arkregex";
regex(\`\\t\`);
`,
		`
import { regex } from "arkregex";
regex(\`a\\n\`);
`,
		`
import { regex } from "arkregex";
regex(\`\\\\t\`);
`,
		`
import { regex } from "arkregex";
regex(\`[\\\\b]\`);
`,
		// no-unescaped-boundaries reports "\b" string escapes
		String.raw`
import { regex } from "arkregex";
regex("\b");
`,
		// Backspaces, which are often intended, written as escapes
		`
import { regex } from "arkregex";
regex(\`\\\\x08\`);
`,
		`
import { regex } from "arkregex";
regex(\`\\\\u0008\`);
`,
		`
import { regex } from "arkregex";
regex(\`\\x08\`);
`,
		String.raw`
import { regex } from "arkregex";
regex("\u{8}");
`,
		`
import { regex } from "arkregex";
regex("x1f");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\\\x1f");
`,
		`
import { regex } from "arkregex";
regex('x1f');
`,
		`
import { regex } from "arkregex";
regex('[');
`,
		String.raw`
import { regex } from "arkregex";
regex('\n');
`,
		String.raw`
import { regex } from "arkregex";
regex('\\n');
`,
	],
});
