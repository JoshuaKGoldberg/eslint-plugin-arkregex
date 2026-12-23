import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-misleading-unicode-character.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-misleading-unicode-character", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[👍]");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("👍");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]foo");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("👍foo");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]|foo");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("👍|foo");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍a]foo");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("(?:👍|[a])foo");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍a]|foo");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("👍|[a]|foo");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[fooo👍bar]baz");
`,
			errors: [
				{
					column: 13,
					endColumn: 15,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("(?:👍|[fooobar])baz");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("👍+");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "quantifierSurrogate",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: `
import { regex } from "arkregex";
regex("(?:👍)+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A\u0301]");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("A\u0301");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A\u0301]", "u");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("A\u0301", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u2747\ufe0f]");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u2747\ufe0f");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u2747\ufe0f]", "u");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u2747\ufe0f", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\u2747\ufe0f+", "u");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: `
import { regex } from "arkregex";
regex("(?:\u2747\ufe0f)+", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("🇯🇵");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]", "u");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("🇯🇵", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("👨\u200d👩\u200d👦");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "u");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("👨\u200d👩\u200d👦", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+");
`,
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:👨\u200d👩\u200d👦)+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+", "u");
`,
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:👨\u200d👩\u200d👦)+", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u7ac8\u9580\u79b0\udb40\udd00\u8c46\u5b50]|[\u7149\udb40\udd01\u7344\u674f\u5bff\u90ce]");
`,
			errors: [
				{
					column: 11,
					endColumn: 14,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u79b0\\u{e0100}|[\u7ac8\u9580\u8c46\u5b50]|[\u7149\udb40\udd01\u7344\u674f\u5bff\u90ce]");
`,
						},
					],
				},
				{
					column: 19,
					endColumn: 22,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("[\u7ac8\u9580\u79b0\udb40\udd00\u8c46\u5b50]|\u7149\\u{e0101}|[\u7344\u674f\u5bff\u90ce]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]", "");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("👍", "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[A\u0301]", "");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("A\u0301", "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u2747\ufe0f]", "");
`,
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u2747\ufe0f", "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]", "");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("🇯🇵", "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("👨\u200d👩\u200d👦", "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[👶🏻]]", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 14,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[[\\q{👶🏻}]]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc76\ud83c\udffb[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{👶🏻}[👨\u200d👩\u200d👦]]", "v");
`,
						},
					],
				},
				{
					column: 14,
					endColumn: 22,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[👶🏻[\\q{👨\u200d👩\u200d👦}]]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc76\ud83c\udffb\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 21,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{👶🏻|👨\u200d👩\u200d👦}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc76\ud83c\udffb&\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 22,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{👶🏻|👨\u200d👩\u200d👦}&]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^\ud83d\udc76\ud83c\udffb&\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v");
`,
			errors: [
				{ column: 10, endColumn: 23, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v");
`,
			errors: [
				{ column: 10, endColumn: 18, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{👨\u200d👩\u200d👦}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+", "v");
`,
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:👨\u200d👩\u200d👦)+", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u200d-\u{1f466}]");
`,
			errors: [
				{ column: 11, endColumn: 13, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\\\\\u{1f466}]");
`,
			errors: [
				{ column: 11, endColumn: 13, line: 3, messageId: "characterClass" },
			],
		},
		// Longer characters go first, as they'd never match after ones they start with
		{
			code: `
import { regex } from "arkregex";
regex("[\u{1f44d}\u{1f44d}\u{1f3fb}]");
`,
			errors: [
				{
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u{1f44d}\u{1f3fb}|\u{1f44d}");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\u{1f44d}\u{1f3fb}^]");
`,
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: `
import { regex } from "arkregex";
regex("\u{1f44d}\u{1f3fb}|[\\\\^]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^\u{1f44d}\u{1f3fb}]");
`,
			errors: [
				{ column: 10, endColumn: 14, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\\\\d\u{1f44d}\u{1f3fb}+");
`,
			errors: [
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output: `
import { regex } from "arkregex";
regex("\\\\d(?:\u{1f44d}\u{1f3fb})+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
const pattern = "\u{1f44d}\u{1f3fb}+";
regex(pattern);
console.log(pattern);
`,
			errors: [
				{ column: 7, endColumn: 14, line: 4, messageId: "quantifierMulti" },
			],
		},
	],
	valid: [
		// Characters written as escapes don't look like one grapheme, as with pattern escapes
		String.raw`
import { regex } from "arkregex";
regex("[\uD83D\uDC4D]", "");
`,
		String.raw`
import { regex } from "arkregex";
regex("\r\n?|\n", "");
`,
		String.raw`
import { regex } from "arkregex";
regex("e\u0301?");
`,
		`
import { regex } from "arkregex";
regex("[👍]", "u");
`,
		`
import { regex } from "arkregex";
regex("👍+", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\uD83D\\uDC4D]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\u{1F44D}]", "u");
`,
		`
import { regex } from "arkregex";
regex("\u2747\ufe0f");
`,
		`
import { regex } from "arkregex";
regex("A\u0301");
`,
		`
import { regex } from "arkregex";
regex("[❇]");
`,
		`
import { regex } from "arkregex";
regex("🇯🇵");
`,
		`
import { regex } from "arkregex";
regex("[JP]");
`,
		`
import { regex } from "arkregex";
regex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\ud83d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\udc4d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\ud83d]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\udc4d]", "u");
`,
		`
import { regex } from "arkregex";
regex("[\u0301]");
`,
		`
import { regex } from "arkregex";
regex("[\ufe0f]");
`,
		`
import { regex } from "arkregex";
regex("[\u0301]", "u");
`,
		`
import { regex } from "arkregex";
regex("[\ufe0f]", "u");
`,
		`
import { regex } from "arkregex";
regex("[🏻]", "u");
`,
		`
import { regex } from "arkregex";
regex("[🇯]", "u");
`,
		`
import { regex } from "arkregex";
regex("[🇵]", "u");
`,
		`
import { regex } from "arkregex";
regex("[\u200d]");
`,
		`
import { regex } from "arkregex";
regex("[\u200d]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\uD83D\\uDC4D]");
`,
		`
import { regex } from "arkregex";
var r = regex("[👍]", "v");
`,
		String.raw`
import { regex } from "arkregex";
var r = regex("^[\\q{👶🏻}]$", "v");
`,
		String.raw`
import { regex } from "arkregex";
var r = regex("[🇯\\q{abc}🇵]", "v");
`,
		`
import { regex } from "arkregex";
var r = regex("[🇯[A]🇵]", "v");
`,
		`
import { regex } from "arkregex";
var r = regex("[🇯[A--B]🇵]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[}\u0300-\u036f]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[a\u200d^]");
`,
	],
});
