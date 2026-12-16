import { ruleTester } from "../ruleTester.ts";
import { rule } from "./no-misleading-unicode-character.ts";

ruleTester.run("no-misleading-unicode-character", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[👍]")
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
regex("👍")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]foo")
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
regex("👍foo")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]|foo")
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
regex("👍|foo")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍a]foo")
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
regex("(?:👍|[a])foo")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍a]|foo")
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
regex("👍|[a]|foo")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[fooo👍bar]baz")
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
regex("(?:👍|[fooobar])baz")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("👍+")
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
regex("(?:👍)+")
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[A\u0301]")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output: '\nimport { regex } from "arkregex";\nregex("A\u0301")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[A\u0301]", "u")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("A\u0301", "u")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\u2747\ufe0f]")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\u2747\ufe0f")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\u2747\ufe0f]", "u")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\u2747\ufe0f", "u")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("\u2747\ufe0f+", "u")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output:
								'\nimport { regex } from "arkregex";\nregex("(?:\u2747\ufe0f)+", "u")\n',
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]")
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
regex("🇯🇵")
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]", "u")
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
regex("🇯🇵", "u")
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]")\n',
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "u")\n',
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66", "u")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+")\n',
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output:
								'\nimport { regex } from "arkregex";\nregex("(?:\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66)+")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+", "u")\n',
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output:
								'\nimport { regex } from "arkregex";\nregex("(?:\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66)+", "u")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\u7ac8\u9580\u79b0\udb40\udd00\u8c46\u5b50]|[\u7149\udb40\udd01\u7344\u674f\u5bff\u90ce]")\n',
			errors: [
				{
					column: 11,
					endColumn: 14,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\u79b0\udb40\udd00|[\u7ac8\u9580\u8c46\u5b50]|[\u7149\udb40\udd01\u7344\u674f\u5bff\u90ce]")\n',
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
							output:
								'\nimport { regex } from "arkregex";\nregex("[\u7ac8\u9580\u79b0\udb40\udd00\u8c46\u5b50]|\u7149\udb40\udd01|[\u7344\u674f\u5bff\u90ce]")\n',
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[👍]", "")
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
regex("👍", "")
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\uD83D\uDC4D]", "")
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
							output: `
import { regex } from "arkregex";
regex("👍", "")
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[A\u0301]", "")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("A\u0301", "")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\u2747\ufe0f]", "")\n',
			errors: [
				{
					column: 9,
					endColumn: 11,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\u2747\ufe0f", "")\n',
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[🇯🇵]", "")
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
regex("🇯🇵", "")
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "")\n',
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66", "")\n',
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[[👶🏻]]", "v")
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
regex("[[\\q{👶🏻}]]", "v")
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc76\ud83c\udffb[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]]", "v")\n',
			errors: [
				{
					column: 9,
					endColumn: 13,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("[\\\\q{\ud83d\udc76\ud83c\udffb}[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]]", "v")\n',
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
							output:
								'\nimport { regex } from "arkregex";\nregex("[\ud83d\udc76\ud83c\udffb[\\\\q{\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66}]]", "v")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc76\ud83c\udffb\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v")\n',
			errors: [
				{
					column: 9,
					endColumn: 21,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("[\\\\q{\ud83d\udc76\ud83c\udffb|\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66}]", "v")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc76\ud83c\udffb&\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v")\n',
			errors: [
				{
					column: 9,
					endColumn: 22,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("[\\\\q{\ud83d\udc76\ud83c\udffb|\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66}&]", "v")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[^\ud83d\udc76\ud83c\udffb&\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v")\n',
			errors: [
				{ column: 10, endColumn: 23, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[^\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v")\n',
			errors: [
				{ column: 10, endColumn: 18, line: 3, messageId: "characterClass" },
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66]", "v")\n',
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "characterClass",
					suggestions: [
						{
							messageId: "fixCharacterClass",
							output:
								'\nimport { regex } from "arkregex";\nregex("[\\\\q{\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66}]", "v")\n',
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66+", "v")\n',
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "quantifierMulti",
					suggestions: [
						{
							messageId: "fixQuantifier",
							output:
								'\nimport { regex } from "arkregex";\nregex("(?:\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66)+", "v")\n',
						},
					],
				},
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("[👍]", "u")
`,
		`
import { regex } from "arkregex";
regex("👍+", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\uD83D\\uDC4D]", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\u{1F44D}]", "u")
`,
		'\nimport { regex } from "arkregex";\nregex("\u2747\ufe0f")\n',
		'\nimport { regex } from "arkregex";\nregex("A\u0301")\n',
		`
import { regex } from "arkregex";
regex("[❇]")
`,
		`
import { regex } from "arkregex";
regex("🇯🇵")
`,
		`
import { regex } from "arkregex";
regex("[JP]")
`,
		'\nimport { regex } from "arkregex";\nregex("\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc66")\n',
		String.raw`
import { regex } from "arkregex";
regex("[\ud83d]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\udc4d]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\ud83d]", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\udc4d]", "u")
`,
		'\nimport { regex } from "arkregex";\nregex("[\u0301]")\n',
		'\nimport { regex } from "arkregex";\nregex("[\ufe0f]")\n',
		'\nimport { regex } from "arkregex";\nregex("[\u0301]", "u")\n',
		'\nimport { regex } from "arkregex";\nregex("[\ufe0f]", "u")\n',
		`
import { regex } from "arkregex";
regex("[🏻]", "u")
`,
		`
import { regex } from "arkregex";
regex("[🇯]", "u")
`,
		`
import { regex } from "arkregex";
regex("[🇵]", "u")
`,
		'\nimport { regex } from "arkregex";\nregex("[\u200d]")\n',
		'\nimport { regex } from "arkregex";\nregex("[\u200d]", "u")\n',
		String.raw`
import { regex } from "arkregex";
regex("[\\uD83D\\uDC4D]")
`,
		`
import { regex } from "arkregex";
var r = regex("[👍]", "v")
`,
		String.raw`
import { regex } from "arkregex";
var r = regex("^[\\q{👶🏻}]$", "v")
`,
		String.raw`
import { regex } from "arkregex";
var r = regex("[🇯\\q{abc}🇵]", "v")
`,
		`
import { regex } from "arkregex";
var r = regex("[🇯[A]🇵]", "v")
`,
		`
import { regex } from "arkregex";
var r = regex("[🇯[A--B]🇵]", "v")
`,
	],
});
