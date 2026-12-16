import { ruleTester } from "../ruleTester.ts";
import { rule } from "./no-control-character.ts";

ruleTester.run("no-control-character", rule, {
	invalid: [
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
			errors: [
				{ column: 8, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 15, endColumn: 19, line: 3, messageId: "unexpected" },
			],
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
