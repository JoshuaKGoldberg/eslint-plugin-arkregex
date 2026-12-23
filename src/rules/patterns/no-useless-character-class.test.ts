import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-character-class.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-character-class", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: `
import { regex } from "arkregex";
regex("a");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: `
import { regex } from "arkregex";
regex("a");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d]");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\^]A]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 14,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\^A]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[A]--[B]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[A--B]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A[&]&B]", "v");
regex("[A&&[&]]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 12,
					endColumn: 15,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[A\\&&B]", "v");
regex("[A&&\\&]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A[&-&]&B]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[A\\&&B]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[&]&&[&]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\&&&\\&]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 9,
					endColumn: 14,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[abc]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[A&&B]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 16,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[A&&B]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\q{abc}]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 9,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[^\\w&&\\d]]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 21,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[^\\w&&\\d]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[abc]]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^abc]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[abc]d]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[^abcd]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc][def]ghi]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 14,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
				{
					column: 14,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: [
				`
import { regex } from "arkregex";
regex("[abc[def]ghi]", "v");
`,
				`
import { regex } from "arkregex";
regex("[abcdefghi]", "v");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc[def]ghi]", "v");
`,
			errors: [
				{
					column: 12,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: `
import { regex } from "arkregex";
regex("[abcdefghi]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc&]&[&bd]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
				{
					column: 16,
					endColumn: 21,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[abc\\&&\\&bd]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc!-&]&[&-1bd]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
				{
					column: 18,
					endColumn: 25,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[abc!-\\&&\\&-1bd]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[]^]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: [
				String.raw`
import { regex } from "arkregex";
regex("[\\^]", "v");
`,
				String.raw`
import { regex } from "arkregex";
regex("\\^", "v");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[&[]&]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 12,
					line: 3,
					messageId: "unexpectedUnnecessaryNestingCharacterClass",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[&\\&]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[=]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: `
import { regex } from "arkregex";
regex("=");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\D]");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: ["\\d"] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\D");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]",
);
`,
			errors: [
				{
					column: 3,
					endColumn: 6,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 7,
					endColumn: 10,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 11,
					endColumn: 14,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 15,
					endColumn: 18,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 19,
					endColumn: 24,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 25,
					endColumn: 28,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 29,
					endColumn: 32,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 33,
					endColumn: 36,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 37,
					endColumn: 40,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 41,
					endColumn: 44,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 45,
					endColumn: 48,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 49,
					endColumn: 52,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 53,
					endColumn: 56,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 57,
					endColumn: 60,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 61,
					endColumn: 64,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 65,
					endColumn: 70,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 75,
					endColumn: 81,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"\\. \\* \\+ \\? \\^ = ! : \\$ \\{ } \\( \\) \\| \\[ \\] [/] \\\\",
);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]",
	"u",
);
`,
			errors: [
				{
					column: 3,
					endColumn: 6,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 7,
					endColumn: 10,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 11,
					endColumn: 14,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 15,
					endColumn: 18,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 19,
					endColumn: 24,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 25,
					endColumn: 28,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 29,
					endColumn: 32,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 33,
					endColumn: 36,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 37,
					endColumn: 40,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 41,
					endColumn: 44,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 45,
					endColumn: 48,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 49,
					endColumn: 52,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 53,
					endColumn: 56,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 57,
					endColumn: 60,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 61,
					endColumn: 64,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 65,
					endColumn: 70,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 75,
					endColumn: 81,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"\\. \\* \\+ \\? \\^ = ! : \\$ \\{ \\} \\( \\) \\| \\[ \\] [/] \\\\",
	"u",
);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [\\{] [\\}] [\\(] [\\)] [\\|] [\\[] [\\]] [\\/] [\\\\]",
	"v",
);
`,
			errors: [
				{
					column: 3,
					endColumn: 6,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 7,
					endColumn: 10,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 11,
					endColumn: 14,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 15,
					endColumn: 18,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 19,
					endColumn: 24,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 25,
					endColumn: 28,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 29,
					endColumn: 32,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 33,
					endColumn: 36,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 37,
					endColumn: 40,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 41,
					endColumn: 46,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 47,
					endColumn: 52,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 53,
					endColumn: 58,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 59,
					endColumn: 64,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 65,
					endColumn: 70,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 71,
					endColumn: 76,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 77,
					endColumn: 82,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 89,
					endColumn: 95,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			// Past the step limit, where arkregex's types may already be at TypeScript's limit
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[.-.]", "u");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\.", "u");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[.] [*] [+] [?] [\\^] [=] [!] [:]" +
		" [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]",
);
`,
			errors: [
				{
					column: 3,
					endColumn: 6,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 7,
					endColumn: 10,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 11,
					endColumn: 14,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 15,
					endColumn: 18,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 19,
					endColumn: 24,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 25,
					endColumn: 28,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 29,
					endColumn: 32,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 33,
					endColumn: 36,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 5,
					endColumn: 8,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 9,
					endColumn: 12,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 13,
					endColumn: 16,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 17,
					endColumn: 20,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 21,
					endColumn: 24,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 25,
					endColumn: 28,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 29,
					endColumn: 32,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 33,
					endColumn: 38,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 43,
					endColumn: 49,
					line: 5,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"\\. \\* \\+ \\? \\^ = ! :" +
		" \\$ \\{ } \\( \\) \\| \\[ \\] [/] \\\\",
);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\"]" + '[\']');
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 17,
					endColumn: 21,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\"" + '\'');
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[ [.] [*] [+] [?] [\\^] [=] [!] [:] [$] [\\{] [\\}] [\\(] [\\)] [\\|] [\\[] [\\]] [\\/] [\\\\] ]",
	"v",
);
`,
			errors: [
				{
					column: 5,
					endColumn: 8,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 9,
					endColumn: 12,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 13,
					endColumn: 16,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 17,
					endColumn: 20,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 21,
					endColumn: 26,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 27,
					endColumn: 30,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 31,
					endColumn: 34,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 35,
					endColumn: 38,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 39,
					endColumn: 42,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 43,
					endColumn: 48,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 49,
					endColumn: 54,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 55,
					endColumn: 60,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 61,
					endColumn: 66,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 67,
					endColumn: 72,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 73,
					endColumn: 78,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 79,
					endColumn: 84,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 85,
					endColumn: 90,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 91,
					endColumn: 97,
					line: 4,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			// Past the step limit, where arkregex's types may already be at TypeScript's limit
			output: null,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp");
`,
		`
import { regex } from "arkregex";
regex("[^a]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]");
`,
		`
import { regex } from "arkregex";
regex("[a-z]");
`,
		`
import { regex } from "arkregex";
regex("[=]"); // ignore
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\b]"); // backspace
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)[\\1]"); // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)(,)(,)(,)(,) (,)(,)(,)(,)(,) (,)[\\7]"); // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)(,)(,)(,)(,) (,)(,)(,)(,)(,) (,)[\\11]"); // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\1[0]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0[1]");
`,
		`
import { regex } from "arkregex";
regex("a{[0]}");
`,
		`
import { regex } from "arkregex";
regex("a{123[0]}");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\xF[F]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\xf[f]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x4[4]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\uF[F]FF");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\uf[f]ff");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u4[4]44");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[M]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[A]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[Z]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[m]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v");
`,
		{
			code: `
import { regex } from "arkregex";
regex("[a]");
`,
			options: [{ ignores: ["a"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d]");
`,
			options: [{ ignores: ["\\d"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\u0061]");
`,
			options: [{ ignores: ["a"] }],
		},
		String.raw`
import { regex } from "arkregex";
regex("(,)[\\0]");
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)[\\01]");
`,
		`
import { regex } from "arkregex";
regex("[[]]", "v");
`,
	],
});
