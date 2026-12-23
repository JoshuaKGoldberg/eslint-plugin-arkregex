import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-assertions.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-assertions", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\bb");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\b[\\q{foo}]", "v");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(",\\b,");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByNonWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(",\\bb");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex(",b");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\b,");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a,");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\Bb");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("ab");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(",\\B,");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex(",,");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(",\\Bb");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\B,");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w^foo", "m");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysRejectByNonLineTerminator",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\n^foo", "m");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptByLineTerminator",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\nfoo", "m");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w^foo");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\n^foo");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo$\\w", "m");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysRejectByNonLineTerminator",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo$\\n", "m");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptByLineTerminator",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("foo\\n", "m");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo$\\w");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo$\\n");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\w)hello");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("hello");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\w)\\d");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\d");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\w)\\w");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\w)(?:a+|b*c?|\\d)d");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:a+|b*c?|\\d)d");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\w)hello");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\w)\\d");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\w)\\w");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\w)(?:a+|b*c?|\\d)d");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=\\w),");
`,
			errors: [
				{ column: 8, endColumn: 15, line: 3, messageId: "alwaysForLookaround" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a)(,|b|c|(da)+)a");
`,
			errors: [
				{ column: 8, endColumn: 13, line: 3, messageId: "alwaysForLookaround" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?!\\w),");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex(",");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a)(,|b|c|(da)+)a");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("(,|b|c|(da)+)a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)(?=\\w)\\1");
`,
			errors: [
				{
					column: 13,
					endColumn: 20,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("(\\d)\\1");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)(?!\\w)\\1");
`,
			errors: [
				{
					column: 13,
					endColumn: 20,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*\\b(?=\\s*;)");
`,
			errors: [
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?=\\s*;)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?!\\\\)(?=\\s*;)");
`,
			errors: [
				{
					column: 18,
					endColumn: 26,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?=\\s*;)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?!\\\\)\\b(?=\\s*;)");
`,
			errors: [
				{
					column: 18,
					endColumn: 26,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*\\b(?=\\s*;)");
`,
						},
					],
				},
				{
					column: 26,
					endColumn: 29,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?!\\\\)(?=\\s*;)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*\\b(?!\\\\)(?=\\s*;)");
`,
			errors: [
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*(?!\\\\)(?=\\s*;)");
`,
						},
					],
				},
				{
					column: 21,
					endColumn: 29,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("[a-z_]\\w*\\b(?=\\s*;)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|$)b", "u");
`,
			errors: [
				{ column: 8, endColumn: 15, line: 3, messageId: "alwaysForLookaround" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("^^a$$");
`,
			errors: [
				{ column: 9, endColumn: 10, line: 3, messageId: "alwaysAcceptByChar" },
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptByChar",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("^^a$");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("^^a$$", "m");
`,
			errors: [
				{
					column: 9,
					endColumn: 10,
					line: 3,
					messageId: "alwaysAcceptByLineTerminatorOrEdge",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("^a$$", "m");
`,
						},
					],
				},
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptByLineTerminatorOrEdge",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("^^a$", "m");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b^a\\b$", "u");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("^a\\b$", "u");
`,
						},
					],
				},
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\b^a$", "u");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^\\ba$\\b");
`,
			errors: [
				{
					column: 9,
					endColumn: 12,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("^a$\\b");
`,
						},
					],
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("^\\ba$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b\\ba\\b\\b", "u");
`,
			errors: [
				{
					column: 11,
					endColumn: 14,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\ba\\b\\b", "u");
`,
						},
					],
				},
				{
					column: 15,
					endColumn: 18,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\b\\ba\\b", "u");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("Java(?=Script)$");
`,
			errors: [
				{
					column: 12,
					endColumn: 22,
					line: 3,
					messageId: "alwaysForLookaround",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("Java$(?=Script)");
`,
			errors: [
				{ column: 12, endColumn: 13, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a$(?!.)", "s");
`,
			errors: [
				{
					column: 9,
					endColumn: 10,
					line: 3,
					messageId: "alwaysAcceptByChar",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a(?!.)", "s");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a(?!.)$", "s");
`,
			errors: [
				{
					column: 9,
					endColumn: 14,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a$", "s");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\b|\\B-[a-z]{1,10}-)((?:repeating-)?(?:linear|radial)-gradient)");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("^(|\\B-[a-z]{1,10}-)((?:repeating-)?(?:linear|radial)-gradient)");
`,
						},
					],
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByNonWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("^(\\b|-[a-z]{1,10}-)((?:repeating-)?(?:linear|radial)-gradient)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!$)$");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|$)a");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=(?=[a-f])(?=a|A)[\\w%])a");
`,
			errors: [
				{
					column: 8,
					endColumn: 34,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=(?=[a-f])(?=[aA])\\w(?<=[aA])(?<=[a-f]))a");
`,
			errors: [
				{
					column: 8,
					endColumn: 51,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo(?:\\.(?!$)|$)$");
`,
			errors: [
				{
					column: 17,
					endColumn: 22,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("foo(?:$)$");
`,
						},
					],
				},
				{
					column: 23,
					endColumn: 24,
					line: 3,
					messageId: "alwaysAcceptByChar",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("foo(?:\\.(?!$)|)$");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a)+a");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a)*a");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "alwaysForNegativeLookaround",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(\\B)b");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: `
import { regex } from "arkregex";
regex("a()b");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(\\b)b");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("foo|b(?:a(?:\\br)|oo)|baz");
`,
			errors: [
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "alwaysAcceptOrRejectPrecededByWordFollowedByWord",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("foo|b(?:oo)|baz");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a^)a");
`,
			errors: [
				{ column: 12, endColumn: 13, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a^)a");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		// Removing the \b would create a {1,2} quantifier
		{
			code: String.raw`
import { regex } from "arkregex";
regex("((?:)){1,\\b2}");
`,
			errors: [
				{
					column: 17,
					endColumn: 20,
					line: 3,
					messageId: "alwaysAcceptOrRejectFollowedByWord",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=$a)+");
`,
			errors: [
				{ column: 8, endColumn: 14, line: 3, messageId: "alwaysForLookaround" },
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:$a)+");
`,
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a^)?");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("$(?<!)a");
`,
			errors: [
				{ column: 8, endColumn: 9, line: 3, messageId: "alwaysRejectByChar" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:$)?\\f");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("\\f");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a^)?");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a$b|c)");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("(?:c)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:c|a$b)");
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("(?:c)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a$b|c)");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("(?=c)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?!a$b|c)");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "alwaysRejectByChar",
					suggestions: [
						{
							messageId: "rejectSuggestion",
							output: `
import { regex } from "arkregex";
regex("(?!c)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=(?=a)\\w(?<=[ab])(?<=b?a))a");
`,
			errors: [
				{
					column: 19,
					endColumn: 28,
					line: 3,
					messageId: "alwaysForLookaround",
					suggestions: [
						{
							messageId: "acceptSuggestion",
							output: String.raw`
import { regex } from "arkregex";
regex("(?=(?=a)\\w(?<=b?a))a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a(?=b)c)a");
`,
			errors: [
				{
					column: 12,
					endColumn: 17,
					line: 3,
					messageId: "alwaysForLookaround",
				},
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\b(?:aaa|\\w|\\d)\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b(?:,|:)\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b.\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\B(?:aaa|\\w|\\d)\\B");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\B(?:,|:)\\B");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\B.\\B");
`,
		`
import { regex } from "arkregex";
regex("^foo$");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\s^foo$\\s", "m");
`,
		String.raw`
import { regex } from "arkregex";
regex(".\\s*^foo$\\s*.", "m");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+(?=\\s*;)");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+(?=a)");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+(?!a)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<=;\\s*)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<=a)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<!a)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w)\\d?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!\\d)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\d)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=hello)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w)[\\d:]");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!\\w)[\\d:]");
`,
		String.raw`
import { regex } from "arkregex";
regex("([\"'])(?:\\\\(?:\\r\\n|[\\s\\S])|(?!\\1)[^\\\\\\r\\n])*\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(\\w)(?=\\1)\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:-|\\w(?!b))*a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:-|\\w(?!b))+a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:-|\\w(?!b)){2}a");
`,
		String.raw`
import { regex } from "arkregex";
regex(
	"((((((((((((((((((((((((((((((((((((((((((((((((\\b)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+)+",
);
`,
		String.raw`
import { regex } from "arkregex";
const orig = regex("^https?:\\/\\/", "i");
const clone = regex(orig);
`,
		`
import { regex } from "arkregex";
regex("(?=ab)a");
`,
		`
import { regex } from "arkregex";
regex("(?=a$)a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=a\\b)a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w(?=))h");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?!()^|[\\S\\s])");
`,
		`
import { regex } from "arkregex";
regex("a(?<!^.)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w(?:$))a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w\\b)a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w(?:\\b))a");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=(?!b)\\w{2})a");
`,
	],
});
