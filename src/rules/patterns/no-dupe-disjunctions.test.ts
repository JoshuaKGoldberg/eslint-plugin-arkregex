import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-dupe-disjunctions.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-dupe-disjunctions", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("($)*|");
`,
			errors: [{ column: 13, endColumn: 13, line: 3, messageId: "subset" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("]?|($)*");
`,
			errors: [
				{ column: 11, endColumn: 15, line: 3, messageId: "prefixSubset" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("|(a||$)");
`,
			errors: [
				{ column: 9, endColumn: 15, line: 3, messageId: "prefixSubset" },
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("|(a|)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(|$)|a?");
`,
			errors: [
				{
					column: 10,
					endColumn: 11,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("()|a?");
`,
						},
					],
				},
				{ column: 13, endColumn: 15, line: 3, messageId: "prefixSubset" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*(|$)|");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a*()|");
`,
						},
					],
				},
				{ column: 15, endColumn: 15, line: 3, messageId: "subset" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a?|(.|\\b)");
`,
			errors: [
				{ column: 11, endColumn: 18, line: 3, messageId: "prefixSubset" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("($)?|(^)*");
`,
			errors: [
				{ column: 13, endColumn: 17, line: 3, messageId: "prefixSubset" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("|(|$)");
`,
			errors: [
				{ column: 9, endColumn: 13, line: 3, messageId: "prefixSubset" },
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("|()");
`,
						},
					],
				},
			],
			options: [
				{ report: "interesting", reportExponentialBacktracking: "none" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("|");
`,
			errors: [
				{
					column: 9,
					endColumn: 9,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("");
`,
						},
					],
				},
			],
			options: [
				{ report: "interesting", reportExponentialBacktracking: "none" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[ac]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[ac]");
`,
						},
					],
				},
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|[c]");
`,
						},
					],
				},
			],
			options: [
				{ report: "interesting", reportExponentialBacktracking: "none" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("b|()\\S");
`,
			errors: [{ column: 10, endColumn: 15, line: 3, messageId: "superset" }],
			options: [{ report: "all" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[0-a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[0-a]");
`,
						},
					],
				},
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("a|[0-\\x60]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[0a-a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[0a-a]");
`,
						},
					],
				},
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|[0]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[0-^a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[0-^a]");
`,
						},
					],
				},
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|[0-^]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w|[a-b-]");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|[b-]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[-]|[,--]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[,--]");
`,
						},
					],
				},
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: `
import { regex } from "arkregex";
regex("[-]|[,]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w|[[D]&]", "v");
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|[[]&]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|a");
`,
			errors: [
				{
					column: 10,
					endColumn: 11,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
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
regex("(a|a)");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|a)");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=[a-c])|(?=a)");
`,
			errors: [
				{
					column: 18,
					endColumn: 23,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?=[a-c])");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=a|a)");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?=a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?<=a|a)");
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?<=a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:(?:aa)+|aa+)b");
`,
			errors: [
				{
					column: 11,
					endColumn: 18,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:aa+)b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[ab]|[ab])");
`,
			errors: [
				{
					column: 16,
					endColumn: 20,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:[ab])");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[ab]|[ba])");
`,
			errors: [
				{
					column: 16,
					endColumn: 20,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:[ab])");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:[\\da-z]|[a-z\\d])");
`,
			errors: [
				{
					column: 20,
					endColumn: 28,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:[\\da-z])");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("((?:ab|ba)|(?:ab|ba))");
`,
			errors: [
				{
					column: 19,
					endColumn: 28,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("((?:ab|ba))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("((?:ab|ba)|(?:ab|ba))", "v");
`,
			errors: [
				{
					column: 19,
					endColumn: 28,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("((?:ab|ba))", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("((?:ab|ba)|(?:ba|ab))");
`,
			errors: [
				{
					column: 19,
					endColumn: 28,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("((?:ab|ba))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:(a)|(a))");
`,
			errors: [{ column: 15, endColumn: 18, line: 3, messageId: "duplicate" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|ab)");
`,
			errors: [
				{
					column: 13,
					endColumn: 15,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:.|a|b)");
`,
			errors: [
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:.|b)");
`,
						},
					],
				},
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:.|a)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(".|abc");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex(".");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|abc");
`,
			errors: [
				{
					column: 10,
					endColumn: 13,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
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
regex("\\w|abc|123|_|[A-Z]|\\$| ");
`,
			errors: [
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|123|_|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|abc|_|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 20,
					endColumn: 21,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|abc|123|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 22,
					endColumn: 27,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w|abc|123|_|\\$| ");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\W|abc|123|_|[A-Z]|\\$| ");
`,
			errors: [
				{
					column: 28,
					endColumn: 31,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\W|abc|123|_|[A-Z]| ");
`,
						},
					],
				},
				{
					column: 32,
					endColumn: 33,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\W|abc|123|_|[A-Z]|\\$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\s|abc|123|_|[A-Z]|\\$| ");
`,
			errors: [
				{
					column: 32,
					endColumn: 33,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\s|abc|123|_|[A-Z]|\\$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\S|abc|123|_|[A-Z]|\\$| ");
`,
			errors: [
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\S|123|_|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 16,
					endColumn: 19,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\S|abc|_|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 20,
					endColumn: 21,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\S|abc|123|[A-Z]|\\$| ");
`,
						},
					],
				},
				{
					column: 22,
					endColumn: 27,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\S|abc|123|_|\\$| ");
`,
						},
					],
				},
				{
					column: 28,
					endColumn: 31,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\S|abc|123|_|[A-Z]| ");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\S]|abc|123|_|[A-Z]|\\$| ");
`,
			errors: [
				{
					column: 35,
					endColumn: 36,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[^\\S]|abc|123|_|[A-Z]|\\$");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\r]|.");
`,
			errors: [
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[^\\r]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\s|\\S|.");
`,
			errors: [
				{
					column: 16,
					endColumn: 17,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\s|\\S");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:ya?ml|yml)$");
`,
			errors: [
				{
					column: 17,
					endColumn: 20,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:ya?ml)$");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:yml|ya?ml)$");
`,
			errors: [
				{
					column: 11,
					endColumn: 14,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:ya?ml)$");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:yml|ya?ml)");
`,
			errors: [
				{
					column: 11,
					endColumn: 14,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:ya?ml)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\p{Lu}\\p{L}*|[A-Z]\\w*)", "u");
`,
			errors: [
				{
					column: 26,
					endColumn: 35,
					line: 3,
					messageId: "prefixSubset",
					// refa's data for \p{L} and \p{Lu} is older than the engine's
					suggestions: [],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("FOO|foo(?:bar)?", "i");
`,
			errors: [
				{
					column: 12,
					endColumn: 23,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("FOO", "i");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo(?:bar)?|foo");
`,
			errors: [
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("foo(?:bar)?");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?=[\\t ]+[\\S]{1,}|[\\t ]+['\"][\\S]|[\\t ]+$|$)");
`,
			errors: [
				{
					column: 28,
					endColumn: 45,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?=[\\t ]+[\\S]{1,}|[\\t ]+$|$)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+(?:\\s+(?:\\S+|\"[^\"]*\"))*");
`,
			errors: [{ column: 27, endColumn: 37, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\b(?:\\d|foo|\\w+)\\b");
`,
			errors: [
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\b(?:foo|\\w+)\\b");
`,
						},
					],
				},
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\b(?:\\d|\\w+)\\b");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d|[a-z]|_|\\w", "i");
`,
			errors: [
				{
					column: 20,
					endColumn: 23,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("\\d|[a-z]|_", "i");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("((?:ab|ba)|(?:ba|ac))");
`,
			errors: [
				{
					column: 22,
					endColumn: 24,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("((?:ab|ba)|(?:ac))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+|a|b|c");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a+|b|c");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+|(?:a|b|c)");
`,
			errors: [
				{
					column: 14,
					endColumn: 15,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a+|(?:b|c)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+|[abc]");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a+|[bc]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+|[a-c]");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "nestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: `
import { regex } from "arkregex";
regex("a+|[b-c]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|aa|ba");
`,
			errors: [
				{
					column: 10,
					endColumn: 12,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|ba");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|(a|b)a");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|(b)a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|(?:(a)|b)a");
`,
			errors: [
				{ column: 13, endColumn: 16, line: 3, messageId: "prefixNestedSubset" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|[ab]a");
`,
			errors: [
				{
					column: 11,
					endColumn: 12,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|[b]a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:js|jso?n?)$");
`,
			errors: [
				{
					column: 11,
					endColumn: 13,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:jso?n?)$");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("A+_|A*_");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("A*_");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:A+|A*)_");
`,
			errors: [
				{
					column: 11,
					endColumn: 13,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:A*)_");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|bb}]|bb", "v");
`,
			errors: [
				{
					column: 20,
					endColumn: 22,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{a|bb}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("ab|[\\q{cd|ab}]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 10,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{cd|ab}]", "v");
`,
						},
					],
				},
				{
					column: 19,
					endColumn: 21,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("ab|[\\q{cd}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("ab|[b\\q{ab}]", "v");
`,
			errors: [
				{
					column: 17,
					endColumn: 19,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("ab|[b[]]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\p{Lu}\\p{L}*|[A-Z]\\w*):", "u");
`,
			errors: [{ column: 26, endColumn: 35, line: 3, messageId: "overlap" }],
			options: [{ report: "all" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const partialPattern = regex("(?:ac?|\\wb?)a"); // overlap but not exp. backtracking
const bar = regex("^(?:" + partialPattern.source + ")+$"); // exp backtracking
`,
			errors: [{ column: 38, endColumn: 43, line: 3, messageId: "overlap" }],
			options: [{ reportExponentialBacktracking: "potential" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const partialPattern = regex("(?:ac?|\\wb?)a"); // overlap but not exp. backtracking
const bar = regex("^(?:" + partialPattern.source + ")+$"); // exp backtracking
`,
			errors: [{ column: 38, endColumn: 43, line: 3, messageId: "overlap" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const partialPattern = regex("(?:ac?|\\wb?)a"); // overlap but not exp. backtracking
const bar = regex("^(?:" + partialPattern.source + ")+$"); // exp backtracking
`,
			errors: [{ column: 38, endColumn: 43, line: 3, messageId: "overlap" }],
			options: [{ report: "all", reportExponentialBacktracking: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst foo3 = regex("(?:ac?|\\\\wb?)a").source;\nconst bar = regex(`^(?:${foo3})+$`);\n',
			errors: [{ column: 28, endColumn: 33, line: 3, messageId: "overlap" }],
			options: [
				{ report: "interesting", reportExponentialBacktracking: "potential" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const partialPattern = regex("(?:(?:ac?|\\wb?)a)+"); // overlap and backtracking.
const bar = regex("^" + partialPattern.source + "$");
`,
			errors: [{ column: 41, endColumn: 46, line: 3, messageId: "overlap" }],
			options: [{ reportExponentialBacktracking: "certain" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const foo4 = regex("(?:ac?|\\wb?)a"); // overlap exp.
const bar = regex("^(?:(?:ac?|\\wb?)a)+$"); // overlap exp backtracking
`,
			errors: [{ column: 31, endColumn: 36, line: 4, messageId: "overlap" }],
			options: [{ reportExponentialBacktracking: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst a = regex("a|aa").source;\nconst b = regex(`\\b(${a})\\b`);\n',
			errors: [
				{
					column: 20,
					endColumn: 22,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output:
								'\nimport { regex } from "arkregex";\nconst a = regex("a").source;\nconst b = regex(`\\b(${a})\\b`);\n',
						},
					],
				},
			],
			options: [{ report: "all", reportUnreachable: "potential" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst a = regex("a|a").source;\nconst b = regex(`\\b(${a})\\b`);\n',
			errors: [
				{
					column: 20,
					endColumn: 21,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output:
								'\nimport { regex } from "arkregex";\nconst a = regex("a").source;\nconst b = regex(`\\b(${a})\\b`);\n',
						},
					],
				},
			],
			options: [{ report: "all", reportUnreachable: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst partial = regex("a?|a+").source;\nconst whole = regex(`^(?:${partial})+$`);\n',
			errors: [
				{
					column: 27,
					endColumn: 29,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output:
								'\nimport { regex } from "arkregex";\nconst partial = regex("a?").source;\nconst whole = regex(`^(?:${partial})+$`);\n',
						},
					],
				},
				{ column: 27, endColumn: 29, line: 3, messageId: "overlap" },
			],
			options: [
				{
					reportExponentialBacktracking: "potential",
					reportUnreachable: "potential",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?=ab)c|(?=abc)c");
`,
			errors: [
				{
					column: 16,
					endColumn: 24,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?=ab)c");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:|b){1}");
`,
			errors: [
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:){1}");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:c|cb)?");
`,
			errors: [
				{
					column: 13,
					endColumn: 15,
					line: 3,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:c)?");
`,
						},
					],
				},
			],
		},
		// What's left of a range is escaped if it'd change what the class matches
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\]|[\\]-^]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\]-^]");
`,
						},
					],
				},
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\]|[\\^]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(",|[a,--b]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[a,--b]");
`,
						},
					],
				},
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex(",|[a\\-b]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x01|[\\0-\\x011]");
`,
			errors: [
				{
					column: 8,
					endColumn: 13,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\0-\\x011]");
`,
						},
					],
				},
				{
					column: 19,
					endColumn: 24,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\x01|[\\x001]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("%|[&%-&]", "v");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[&%-&]", "v");
`,
						},
					],
				},
				{
					column: 12,
					endColumn: 13,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("%|[&\\&]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\]|[a\\]-^]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[a\\]-^]");
`,
						},
					],
				},
				{
					column: 14,
					endColumn: 17,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\]|[a^]");
`,
						},
					],
				},
			],
		},
		// [\00-9] would start with an octal escape
		{
			code: String.raw`
import { regex } from "arkregex";
regex("/|[\\0/-9]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\0/-9]");
`,
						},
					],
				},
				{ column: 14, endColumn: 15, line: 3, messageId: "prefixNestedSubset" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a|[\\0-a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\0-a]");
`,
						},
					],
				},
				{
					column: 15,
					endColumn: 16,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("a|[\\0-\\x60]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\0|[\\0-a]");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\0-a]");
`,
						},
					],
				},
				{
					column: 13,
					endColumn: 16,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\0|[\\x01-a]");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\u0103|[\u0100-\u0103]");
`,
			errors: [
				{
					column: 8,
					endColumn: 9,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("[\u0100-\u0103]");
`,
						},
					],
				},
				{
					column: 13,
					endColumn: 14,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: `
import { regex } from "arkregex";
regex("\u0103|[\u0100-\\\\u0102]");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u{1f603}|[\\u{1f600}-\\u{1f603}]", "u");
`,
			errors: [
				{
					column: 8,
					endColumn: 18,
					line: 3,
					messageId: "subset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\u{1f600}-\\u{1f603}]", "u");
`,
						},
					],
				},
				{
					column: 31,
					endColumn: 41,
					line: 3,
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "replaceRange",
							output: String.raw`
import { regex } from "arkregex";
regex("\\u{1f603}|[\\u{1f600}-\\u{1f602}]", "u");
`,
						},
					],
				},
			],
		},
		// The first of several strings
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:[a])|[\\q{a|}]", "v");
`,
			errors: [
				{
					messageId: "prefixNestedSubset",
					suggestions: [
						{
							messageId: "remove",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:[a])|[\\q{}]", "v");
`,
						},
					],
				},
			],
		},
		// The rest of a pattern is still checked when part of it is too large to compare,
		// unlike a{2} and a+, or [^c]*a[^c]{2} and b*a[^c]{2}
		{
			code: `
import { regex } from "arkregex";
regex("(?:a{20000}|a+|(?:b|b))c");
`,
			errors: [
				{
					column: 28,
					endColumn: 29,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:a{20000}|a+|(?:b))c");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[^c]*a[^c]{17}|(?:b*a[^c]{17}|c)|(?:b|b))c");
`,
			errors: [
				{
					column: 49,
					endColumn: 50,
					line: 3,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:[^c]*a[^c]{17}|(?:b*a[^c]{17}|c)|(?:b))c");
`,
						},
					],
				},
			],
		},
		// The overlap is too complex to write as a pattern
		{
			code: `
import { regex } from "arkregex";
regex("(?:(?:a[ab]{8}|b[ab]{10})*c|(?:a{3}|b{5}|ab)*c)*d");
`,
			errors: [
				{
					column: 36,
					data: {
						cap: "",
						exp: " This ambiguity is likely to cause exponential backtracking.",
						expr: "'<ERROR>'",
						others: "'(?:a[ab]{8}|b[ab]{10})*c'",
					},
					endColumn: 54,
					line: 3,
					messageId: "overlap",
				},
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(?<!())");
`,
		`
import { regex } from "arkregex";
regex("(b)|[[^]]", "v");
`,
		// Prefixes only cover alternatives if nothing has to match right after them
		`
import { regex } from "arkregex";
regex("^(?:a|b)c|^(?:aa|b)c");
`,
		// Lookbehinds' alternatives have to end right before what's after them
		`
import { regex } from "arkregex";
regex("(?<=a|ab)c");
`,
		`
import { regex } from "arkregex";
regex("(?<=ab)c|(?<=abd)c");
`,
		`
import { regex } from "arkregex";
regex("a|b");
`,
		`
import { regex } from "arkregex";
regex("(a|b)");
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)");
`,
		`
import { regex } from "arkregex";
regex("(?:js|json)$");
`,
		`
import { regex } from "arkregex";
regex("(?:js|json)abc");
`,
		`
import { regex } from "arkregex";
regex("(?:js|json)?abc");
`,
		String.raw`
import { regex } from "arkregex";
regex("<(\"[^\"]*\"|'[^']*'|[^'\">])*>", "g");
`,
		`
import { regex } from "arkregex";
regex("c+|[a-f]");
`,
		`
import { regex } from "arkregex";
regex("c+|[a-f]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("b+(?:\\w+|[+-]?\\d+)");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d*\\.\\d+_|\\d+\\.\\d*_");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d*\\.\\d+|\\d+\\.\\d*");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\d*\\.\\d+|\\d+\\.\\d*)_");
`,
		{
			code: '\nimport { regex } from "arkregex";\nconst a = regex("a|aa").source;\nconst b = regex(`\\b(${a})\\b`);\n',
			options: [{ reportUnreachable: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst a = regex("a|aa").source;\nconst b = regex(`\\b(${a})\\b`);\n',
			options: [{}],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst a = regex("a|aa").source;\nconst b = regex(`\\b(${a})\\b`);\n',
			options: [{ report: "all", reportUnreachable: "certain" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const partialPattern = regex("(?:ac?|\\wb?)a"); // overlap but not exp. backtracking
const bar = regex("^(?:" + partialPattern.source + ")+$"); // exp backtracking
`,
			options: [{ reportExponentialBacktracking: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst foo1 = regex("(?:ac?|\\\\wb?)a").source;\nconst bar = regex(`^(?:${foo1})+$`);\n',
			options: [{ reportExponentialBacktracking: "certain" }],
		},
		{
			code: '\nimport { regex } from "arkregex";\nconst foo2 = regex("(?:ac?|\\\\wb?)a").source;\nconst bar = regex(`^(?:${foo2})+$`);\n',
			options: [
				{ report: "interesting", reportExponentialBacktracking: "certain" },
			],
		},
		// Optional groups skip alternatives that match nothing, so these match the "b" in "b"
		`
import { regex } from "arkregex";
regex("(?:|b)?");
`,
		`
import { regex } from "arkregex";
regex("(?:(?=b)|b)?");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a?)(?:\\1|b)?");
`,
	],
});
