import { ruleTester } from "../ruleTester.ts";
import { rule } from "./no-control-character.ts";

// Each is source code between regex( and ), so String.raw`"\t"` is the string escape \t
const validPatterns = [
	String.raw`"\0"`,
	String.raw`"\\0"`,
	String.raw`"\t"`,
	String.raw`"\\t"`,
	String.raw`"\v"`,
	String.raw`"\\v"`,
	String.raw`"\f"`,
	String.raw`"\\f"`,
	String.raw`"\r"`,
	String.raw`"\\r"`,
	String.raw`"[\\b]"`,
	String.raw`'\t'`,
	"`\\t`",
	"`a\\n`",
	"`\\\\t`",
	"`[\\\\b]`",
	// no-unescaped-boundaries reports "\b" string escapes
	String.raw`"\b"`,
	// Backspaces, which are often intended, written as escapes
	"`\\\\x08`",
	"`\\\\u0008`",
	"`\\x08`",
	String.raw`"\u{8}"`,
];

ruleTester.run("no-control-character", rule, {
	invalid: [
		...[
			String.raw`import { regex } from "arkregex"; regex("\\cA");`,
			String.raw`import { regex } from "arkregex"; regex("\\01");`,
			String.raw`import { regex } from "arkregex"; regex("\\x07");`,
			'import { regex } from "arkregex"; regex(`\\x1f`);',
		].map((code) => ({ code, errors: [{ messageId: "unexpected" as const }] })),
		...[
			[String.raw`"\\cJ"`, String.raw`"\n"`],
			[String.raw`"\\x09"`, String.raw`"\t"`],
			[String.raw`"\\u000b"`, String.raw`"\v"`],
			[String.raw`"\\x0c"`, String.raw`"\f"`],
			[String.raw`"\\x0d"`, String.raw`"\r"`],
		].map(([pattern, fixed]) => ({
			code: `import { regex } from "arkregex"; regex(${pattern});`,
			errors: [
				{
					messageId: "unexpected" as const,
					suggestions: [
						{
							messageId: "escape" as const,
							output: `import { regex } from "arkregex"; regex(${fixed});`,
						},
					],
				},
			],
		})),
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x1f")
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\\\\\x1f\\\\x1e")
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\\\\\x1fFOO\\\\x00")
`,
			errors: [{ column: 12, endColumn: 17, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("FOO\\\\\\x1fFOO\\\\x1f")
`,
			errors: [{ column: 15, endColumn: 20, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1f\x1e')
`,
			errors: [
				{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 12, endColumn: 16, line: 3, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1fFOO\x00')
`,
			// NULs written as escapes are fine, as prefer-regex writes them
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('FOO\x1fFOO\x1f')
`,
			errors: [
				{ column: 11, endColumn: 15, line: 3, messageId: "unexpected" },
				{ column: 18, endColumn: 22, line: 3, messageId: "unexpected" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x1f')
`,
			errors: [{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\x1f')
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\\x1f')
`,
			errors: [{ column: 8, endColumn: 14, line: 3, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\x0a')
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
regex('\n')
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\x0a')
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
regex('\n')
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\\x0a')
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
regex('\n')
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{\\x1f}]", "v")
`,
			errors: [{ column: 13, endColumn: 18, line: 3, messageId: "unexpected" }],
		},
	],
	valid: [
		...validPatterns.map(
			(pattern) => `import { regex } from "arkregex"; regex(${pattern});`,
		),
		`
import { regex } from "arkregex";
regex("x1f")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\\\x1f")
`,
		`
import { regex } from "arkregex";
regex('x1f')
`,
		`
import { regex } from "arkregex";
regex('[')
`,
		String.raw`
import { regex } from "arkregex";
regex('\n')
`,
		String.raw`
import { regex } from "arkregex";
regex('\\n')
`,
	],
});
