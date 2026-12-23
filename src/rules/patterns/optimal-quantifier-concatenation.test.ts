import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./optimal-quantifier-concatenation.ts";

const ruleTester = createRuleTester();

ruleTester.run("optimal-quantifier-concatenation", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[a-fA-F][a-fA-F]?");
`,
			errors: [
				{
					column: 8,
					endColumn: 25,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("[a-fA-F]{1,2}");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\d*\\d*a");
`,
			errors: [
				{
					column: 13,
					endColumn: 17,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\d*a");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\d+");
`,
			errors: [
				{
					column: 12,
					endColumn: 16,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+\\d");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\d?");
`,
			errors: [
				{
					column: 12,
					endColumn: 16,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a+\\w+");
`,
			errors: [
				{
					column: 8,
					endColumn: 14,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\d*");
`,
			errors: [
				{
					column: 12,
					endColumn: 16,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d*\\w+)");
`,
			errors: [
				{
					column: 9,
					endColumn: 17,
					line: 3,
					messageId: "removeLeft",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("(\\w+)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(";+.*");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex(";.*");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+(?:a|bb)+");
`,
			errors: [
				{
					column: 8,
					endColumn: 19,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a(?:a|bb)+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+(?:a|b)+");
`,
			errors: [
				{
					column: 12,
					endColumn: 20,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+(?:a|b)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d{3,5}\\w*");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\d{3}\\w*");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w\\w*");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w*\\w");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\w");
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w{2,}");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\w{4}");
`,
			errors: [
				{
					column: 8,
					endColumn: 18,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w{5,}");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+\\w{4}?");
`,
			errors: [
				{
					column: 8,
					endColumn: 19,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w{5,}");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w{4}\\w{4}?");
`,
			errors: [
				{
					column: 8,
					endColumn: 21,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w{8}");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ab]*(?:a|b)");
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("[ab]+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("aa*");
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*a*");
`,
			errors: [
				{
					column: 10,
					endColumn: 12,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a*");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a?a?a?");
`,
			errors: [
				{
					column: 8,
					endColumn: 12,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a{0,2}a?");
`,
						},
					],
				},
				{
					column: 10,
					endColumn: 14,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a?a{0,2}");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a.{1,3}?.{2,4}?c");
`,
			errors: [
				{
					column: 9,
					endColumn: 23,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a.{3,7}?c");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a.{1,3}.{2,4}c");
`,
			errors: [
				{
					column: 9,
					endColumn: 21,
					line: 3,
					messageId: "replace",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a.{3,7}c");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+(?:foo|bar)?");
`,
			errors: [
				{
					column: 12,
					endColumn: 24,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ab]*(?:a|bb)+");
`,
			errors: [
				{
					column: 13,
					endColumn: 22,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("[ab]*(?:a|bb)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\d+|abc)\\w+");
`,
			errors: [
				{
					column: 11,
					endColumn: 15,
					line: 3,
					messageId: "nestedReplace",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("(?:\\d|abc)\\w+");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(^[ \\t]*)[a-z\\d].+(?::{2,4}|;;)(?=\\s)", "im");
`,
			errors: [
				{
					column: 31,
					endColumn: 37,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("(^[ \\t]*)[a-z\\d].+(?::{2}|;;)(?=\\s)", "im");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(^[\\t ]*)#(?:const|else(?:[\\t ]+if)?|end[\\t ]+if|error|if).*", "im");
`,
			errors: [
				{
					column: 32,
					endColumn: 46,
					line: 3,
					messageId: "nestedRemove",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("(^[\\t ]*)#(?:const|else|end[\\t ]+if|error|if).*", "im");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(&(?:\\r\\n?|\\n)\\s*)!.*");
`,
			errors: [
				{
					column: 16,
					endColumn: 20,
					line: 3,
					messageId: "nestedRemove",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("(&(?:\\r|\\n)\\s*)!.*");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\s*(?=\\r?\\n|\\r)");
`,
			errors: [
				{
					column: 16,
					endColumn: 20,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("a\\s*(?=\\n|\\r)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"(^|[^\\w.])[a-z][\\w.]*(?:Error|Exception):.*(?:(?:\\r\\n?|\\n)[ \\t]*(?:at[ \\t].+|\\.{3}.*|Caused by:.*))+(?:(?:\\r\\n?|\\n)[ \\t]*\\.\\.\\. .*)?",
);
`,
			errors: [
				{
					column: 111,
					endColumn: 150,
					line: 4,
					messageId: "removeQuant",
					// Removing a group from a pattern this long could join chains of steps for
					// arkregex's types past TypeScript's limit
					suggestions: [],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("&key\\s+\\S+(?:\\s+\\S+)*(?:\\s+&allow-other-keys)?");
`,
			errors: [
				{
					column: 33,
					endColumn: 59,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("&key\\s+\\S+(?:\\s+\\S+)*");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)a*");
`,
			errors: [
				{
					column: 22,
					endColumn: 24,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)(?:a*b)?");
`,
			errors: [
				{
					column: 25,
					endColumn: 27,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)(?:b)?");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+(?:a*z+[ay]*)*b");
`,
			errors: [
				{
					column: 13,
					endColumn: 15,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("a+(?:z+[ay]*)*b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)(?:a*z[ac]*|xy[za]+)+b");
`,
			errors: [
				{
					column: 25,
					endColumn: 27,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("(?:xa+|y[ab]*)(?:z[ac]*|xy[za]+)+b");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\w+(?:(a)|b)*");
`,
			errors: [
				{ column: 12, endColumn: 22, line: 3, messageId: "removeQuant" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)*\\w+");
`,
			errors: [{ column: 8, endColumn: 18, line: 3, messageId: "removeLeft" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)\\d+");
`,
			errors: [{ column: 8, endColumn: 17, line: 3, messageId: "combine" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d+(\\d*)");
`,
			errors: [
				{ column: 13, endColumn: 17, line: 3, messageId: "removeQuant" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d+(\\d*)", "v");
`,
			errors: [
				{ column: 13, endColumn: 17, line: 3, messageId: "removeQuant" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:ab)*(?:ab)*", "v");
`,
			errors: [
				{
					column: 15,
					endColumn: 22,
					line: 3,
					messageId: "removeQuant",
					suggestions: [
						{
							messageId: "widen",
							output: `
import { regex } from "arkregex";
regex("(?:ab)*", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a+[a\\q{}]+", "v");
`,
			errors: [
				{
					column: 10,
					endColumn: 19,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("a+[a\\q{}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ab]*[\\q{a|bb}]+", "v");
`,
			errors: [
				{
					column: 13,
					endColumn: 25,
					line: 3,
					messageId: "replaceQuant",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("[ab]*[\\q{a|bb}]", "v");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+()*");
`,
			errors: [{ column: 8, endColumn: 13, line: 3, messageId: "removeRight" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(.+)a+");
`,
			errors: [
				{ column: 12, endColumn: 14, line: 3, messageId: "replaceQuant" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a+(\\1?)");
`,
			errors: [
				{ column: 11, endColumn: 15, line: 3, messageId: "nestedRemove" },
			],
		},
	],
	valid: [
		// An odd number of characters needs both
		`
import { regex } from "arkregex";
regex("(?:aa)+a?");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+\\d{4}");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w+a");
`,
		// Characters in strings can't match by themselves
		String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|ba}]+b*", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w{3,5}\\d{2,4}");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w{3,5}\\d*");
`,
		`
import { regex } from "arkregex";
regex("a+b+c+d+[abc]+");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:a|::)?\\w+");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d+(?:\\w+|-\\d+)");
`,
		`
import { regex } from "arkregex";
regex("aa?");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w?\\w");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(?:\\[\\[\\[?.+?\\]?\\]\\]|<<.+?>>)$");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\s*?(?=\\r?\\n|\\r)");
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)?c", "v");
`,
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)\\d+");
`,
			options: [{ capturingGroups: "ignore" }],
		},
		`
import { regex } from "arkregex";
regex("a*(|$)|");
`,
		{
			code: `
import { regex } from "arkregex";
regex("(.+)a+");
`,
			options: [{ capturingGroups: "ignore" }],
		},
	],
});
