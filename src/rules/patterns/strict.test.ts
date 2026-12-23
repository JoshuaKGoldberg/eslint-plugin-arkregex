import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./strict.ts";

const ruleTester = createRuleTester();

ruleTester.run("strict", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "unescapedSourceCharacter",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("{");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "unescapedSourceCharacter",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\{");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("}");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "unescapedSourceCharacter",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\}");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u{42}");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "incompleteEscapeSequence",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u000;");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "incompleteEscapeSequence",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x4");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "incompleteEscapeSequence",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\c;");
`,
			errors: [
				{
					column: 8,
					endColumn: 10,
					line: 3,
					messageId: "invalidControlEscape",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "invalidPropertyEscape",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{H}");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "invalidPropertyEscape",
				},
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "unescapedSourceCharacter",
				},
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "unescapedSourceCharacter",
				},
			],
			// arkregex's types say \p{H} needs u or v, which escaping the braces would hide
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\012");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "octalEscape",
					suggestions: [
						{
							messageId: "hexEscapeSuggestion",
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
regex("\\12");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "octalEscape",
					suggestions: [
						{
							messageId: "hexEscapeSuggestion",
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
regex("\\k<foo");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "incompleteBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\k<foo>");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "incompleteBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\; \\_ \\a \\- \\'");
`,
			errors: [
				{ column: 8, endColumn: 11, line: 3, messageId: "uselessEscape" },
				{ column: 12, endColumn: 15, line: 3, messageId: "uselessEscape" },
				{ column: 16, endColumn: 19, line: 3, messageId: "uselessEscape" },
				{ column: 20, endColumn: 23, line: 3, messageId: "uselessEscape" },
				{ column: 24, endColumn: 27, line: 3, messageId: "uselessEscape" },
			],
			output: `
import { regex } from "arkregex";
regex("; _ a - '");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\; \\_ \\a \\']");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "uselessEscape" },
				{ column: 13, endColumn: 16, line: 3, messageId: "uselessEscape" },
				{ column: 17, endColumn: 20, line: 3, messageId: "uselessEscape" },
				{ column: 21, endColumn: 24, line: 3, messageId: "uselessEscape" },
			],
			output: `
import { regex } from "arkregex";
regex("[; _ a ']");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\w-a]");
`,
			errors: [
				{ column: 9, endColumn: 12, line: 3, messageId: "invalidRange" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-\\w]");
`,
			errors: [
				{ column: 11, endColumn: 14, line: 3, messageId: "invalidRange" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a)+");
`,
			errors: [
				{ column: 8, endColumn: 14, line: 3, messageId: "quantifiedAssertion" },
			],
			output: `
import { regex } from "arkregex";
regex("(?:(?!a))+");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\00");
`,
			errors: [
				{ column: 7, endColumn: 13, line: 3, messageId: "regexMessage" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\52");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "octalEscape",
					suggestions: [
						{
							messageId: "hexEscapeSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\*");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\7]");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "octalEscape",
					suggestions: [
						{
							messageId: "hexEscapeSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[\u0007]");
`,
						},
					],
				},
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\{\\}\\]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[-\\w-]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[a-b-\\w]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0");
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<foo>)\\k<foo>");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{L}", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex(" \\( \\) \\[ \\] \\{ \\} \\| \\* \\+ \\? \\^ \\$ \\\\ \\/ \\.");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\( \\) \\[ \\] \\{ \\} \\| \\* \\+ \\? \\^ \\$ \\\\ \\/ \\. \\-]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u000f");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x000f");
`,
		`
import { regex } from "arkregex";
regex("[A--B]", "v");
`,
	],
});
