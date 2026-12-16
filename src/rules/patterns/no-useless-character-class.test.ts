import { ruleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-character-class.ts";

ruleTester.run("no-useless-character-class", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[a]")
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
regex("a")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-a]")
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
regex("a")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d]")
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
regex("\\d")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(,)[\\0]")
`,
			errors: [
				{
					column: 11,
					endColumn: 16,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(,)[\\01]")
`,
			errors: [
				{
					column: 11,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\^]A]", "v")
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
regex("[\\^A]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[A]--[B]]", "v")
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
regex("[A--B]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A[&]&B]", "v"); regex("[A&&[&]]", "v")
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 36,
					endColumn: 39,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[A\\&&B]", "v"); regex("[A&&\\&]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A[&-&]&B]", "v")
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
regex("[A\\&&B]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[&]&&[&]]", "v")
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
regex("[\\&&&\\&]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc]]", "v")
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
regex("[abc]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[A&&B]]", "v")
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
regex("[A&&B]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\q{abc}]]", "v")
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
regex("[\\q{abc}]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[^\\w&&\\d]]", "v")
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
regex("[^\\w&&\\d]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[abc]]", "v")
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
regex("[^abc]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^[abc]d]", "v")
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
regex("[^abcd]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc][def]ghi]", "v")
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
regex("[abc[def]ghi]", "v")
`,
				`
import { regex } from "arkregex";
regex("[abcdefghi]", "v")
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[abc[def]ghi]", "v")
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
regex("[abcdefghi]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc&]&[&bd]]", "v")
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
regex("[abc\\&&\\&bd]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[abc!-&]&[&-1bd]]", "v")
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
regex("[abc!-\\&&\\&-1bd]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[]^]", "v")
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
regex("[\\^]", "v")
`,
				String.raw`
import { regex } from "arkregex";
regex("\\^", "v")
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[&[]&]", "v")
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
regex("[&\\&]", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[=]")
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
regex("=")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\D]")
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
regex("\\D")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]")
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 24,
					endColumn: 29,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 30,
					endColumn: 33,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 34,
					endColumn: 37,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 38,
					endColumn: 41,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 42,
					endColumn: 45,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 46,
					endColumn: 49,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 50,
					endColumn: 53,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 54,
					endColumn: 57,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 58,
					endColumn: 61,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 62,
					endColumn: 65,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 66,
					endColumn: 69,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 70,
					endColumn: 75,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 76,
					endColumn: 79,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 80,
					endColumn: 86,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\. \\* \\+ \\? \\^ = ! : \\$ \\{ } \\( \\) \\| \\[ \\] [/] \\\\")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]", "u")
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 24,
					endColumn: 29,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 30,
					endColumn: 33,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 34,
					endColumn: 37,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 38,
					endColumn: 41,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 42,
					endColumn: 45,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 46,
					endColumn: 49,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 50,
					endColumn: 53,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 54,
					endColumn: 57,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 58,
					endColumn: 61,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 62,
					endColumn: 65,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 66,
					endColumn: 69,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 70,
					endColumn: 75,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 76,
					endColumn: 79,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 80,
					endColumn: 86,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\. \\* \\+ \\? \\^ = ! : \\$ \\{ \\} \\( \\) \\| \\[ \\] [/] \\\\", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[.] [*] [+] [?] [\\^] [=] [!] [:] [$] [\\{] [\\}] [\\(] [\\)] [\\|] [\\[] [\\]] [\\/] [\\\\]", "v")
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 24,
					endColumn: 29,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 30,
					endColumn: 33,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 34,
					endColumn: 37,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 38,
					endColumn: 41,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 42,
					endColumn: 45,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 46,
					endColumn: 51,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 52,
					endColumn: 57,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 58,
					endColumn: 63,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 64,
					endColumn: 69,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 70,
					endColumn: 75,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 76,
					endColumn: 81,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 82,
					endColumn: 87,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 88,
					endColumn: 93,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 94,
					endColumn: 100,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\. \\* \\+ \\? \\^ = ! : \\$ \\{ \\} \\( \\) \\| \\[ \\] [\\/] \\\\", "v")
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[.-.]", "u")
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
regex("\\.", "u")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[.] [*] [+] [?] [\\^] [=] [!] [:]" + " [$] [{] [}] [(] [)] [|] [[] [\\]] [/] [\\\\]")
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 24,
					endColumn: 29,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 30,
					endColumn: 33,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 34,
					endColumn: 37,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 38,
					endColumn: 41,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 47,
					endColumn: 50,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 51,
					endColumn: 54,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 55,
					endColumn: 58,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 59,
					endColumn: 62,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 63,
					endColumn: 66,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 67,
					endColumn: 70,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 71,
					endColumn: 74,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 75,
					endColumn: 80,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 81,
					endColumn: 84,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 85,
					endColumn: 91,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\. \\* \\+ \\? \\^ = ! :" + " \\$ \\{ } \\( \\) \\| \\[ \\] [/] \\\\")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\"]" + '[\']')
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
regex("\"" + '\'')
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ [.] [*] [+] [?] [\\^] [=] [!] [:] [$] [\\{] [\\}] [\\(] [\\)] [\\|] [\\[] [\\]] [\\/] [\\\\] ]", "v")
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 22,
					endColumn: 25,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 26,
					endColumn: 31,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 32,
					endColumn: 35,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 36,
					endColumn: 39,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 40,
					endColumn: 43,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 44,
					endColumn: 47,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 48,
					endColumn: 53,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 54,
					endColumn: 59,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 60,
					endColumn: 65,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 66,
					endColumn: 71,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 72,
					endColumn: 77,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 78,
					endColumn: 83,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 84,
					endColumn: 89,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 90,
					endColumn: 95,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
				{
					column: 96,
					endColumn: 102,
					line: 3,
					messageId: "unexpectedCharacterClassWith",
				},
			],
			options: [{ ignores: [] }],
			output: String.raw`
import { regex } from "arkregex";
regex("[ . * + ? \\^ = ! : $ \\{ \\} \\( \\) \\| \\[ \\] \\/ \\\\ ]", "v")
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("regexp")
`,
		`
import { regex } from "arkregex";
regex("[^a]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\d]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\s\\S]")
`,
		`
import { regex } from "arkregex";
regex("[a-z]")
`,
		`
import { regex } from "arkregex";
regex("[=]") // ignore
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\b]") // backspace
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)[\\1]") // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)(,)(,)(,)(,) (,)(,)(,)(,)(,) (,)[\\7]") // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("(,)(,)(,)(,)(,) (,)(,)(,)(,)(,) (,)[\\11]") // back reference escape
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\1[0]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0[1]")
`,
		`
import { regex } from "arkregex";
regex("a{[0]}")
`,
		`
import { regex } from "arkregex";
regex("a{123[0]}")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\xF[F]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\xf[f]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x4[4]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\uF[F]FF")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\uf[f]ff")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u4[4]44")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[M]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[A]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[Z]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c[m]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v")
`,
		{
			code: `
import { regex } from "arkregex";
regex("[a]")
`,
			options: [{ ignores: ["a"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\d]")
`,
			options: [{ ignores: ["\\d"] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\u0061]")
`,
			options: [{ ignores: ["a"] }],
		},
	],
});
