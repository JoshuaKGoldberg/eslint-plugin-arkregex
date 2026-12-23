import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-invisible-character.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-invisible-character", rule, {
	invalid: [
		// Strings held in variables are checked too
		{
			code: "\nimport { regex } from \"arkregex\";\nconst a = '' + '\t';\nregex(a)\n",
			errors: [{ column: 17, line: 3, messageId: "unexpected" }],
			output:
				"\nimport { regex } from \"arkregex\";\nconst a = '' + '\\t';\nregex(a)\n",
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("\u00a0")\n',
			errors: [{ column: 8, endColumn: 9, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\xa0")
`,
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\\t\u00a0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\u0085\u200b]")\n',
			errors: [
				{ column: 11, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 12, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 14, line: 3, messageId: "unexpected" },
				{ column: 14, endColumn: 15, line: 3, messageId: "unexpected" },
				{ column: 15, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" },
				{ column: 17, endColumn: 18, line: 3, messageId: "unexpected" },
				{ column: 18, endColumn: 19, line: 3, messageId: "unexpected" },
				{ column: 19, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 20, endColumn: 21, line: 3, messageId: "unexpected" },
				{ column: 21, endColumn: 22, line: 3, messageId: "unexpected" },
				{ column: 22, endColumn: 23, line: 3, messageId: "unexpected" },
				{ column: 23, endColumn: 24, line: 3, messageId: "unexpected" },
				{ column: 24, endColumn: 25, line: 3, messageId: "unexpected" },
				{ column: 25, endColumn: 26, line: 3, messageId: "unexpected" },
				{ column: 26, endColumn: 27, line: 3, messageId: "unexpected" },
				{ column: 27, endColumn: 28, line: 3, messageId: "unexpected" },
				{ column: 28, endColumn: 29, line: 3, messageId: "unexpected" },
				{ column: 29, endColumn: 30, line: 3, messageId: "unexpected" },
				{ column: 30, endColumn: 31, line: 3, messageId: "unexpected" },
			],
			output: [
				'\nimport { regex } from "arkregex";\nregex("[\\t\\xa0\u1680\\u180e\u2000\\u2001\u2002\\u2003\u2004\\u2005\u2006\\u2007\u2008\\u2009\u200a\\u202f\u205f\\u3000\ufeff\\x85\u200b]")\n',
				String.raw`
import { regex } from "arkregex";
regex("[\t\xa0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\x85\u200b]")
`,
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\\\\t\u00a0\\\\u1680\u180e\\\\u2000\u2001\\\\u2002\u2003\\\\u2004\u2005\\\\u2006\u2007\\\\u2008\u2009\\\\u200a\u202f\\\\u205f\u3000\\\\ufeff\u0085\\\\u200b]")\n',
			errors: [
				{ column: 12, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 20, endColumn: 21, line: 3, messageId: "unexpected" },
				{ column: 28, endColumn: 29, line: 3, messageId: "unexpected" },
				{ column: 36, endColumn: 37, line: 3, messageId: "unexpected" },
				{ column: 44, endColumn: 45, line: 3, messageId: "unexpected" },
				{ column: 52, endColumn: 53, line: 3, messageId: "unexpected" },
				{ column: 60, endColumn: 61, line: 3, messageId: "unexpected" },
				{ column: 68, endColumn: 69, line: 3, messageId: "unexpected" },
				{ column: 76, endColumn: 77, line: 3, messageId: "unexpected" },
				{ column: 84, endColumn: 85, line: 3, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\t\xa0\\u1680\u180e\\u2000\u2001\\u2002\u2003\\u2004\u2005\\u2006\u2007\\u2008\u2009\\u200a\u202f\\u205f\u3000\\ufeff\x85\\u200b]")
`,
		},
		{
			code: "\nimport { regex } from \"arkregex\";\nregex('\t\u00a0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\u0085\u200b')\n",
			errors: [
				{ column: 8, endColumn: 9, line: 3, messageId: "unexpected" },
				{ column: 9, endColumn: 10, line: 3, messageId: "unexpected" },
				{ column: 10, endColumn: 11, line: 3, messageId: "unexpected" },
				{ column: 11, endColumn: 12, line: 3, messageId: "unexpected" },
				{ column: 12, endColumn: 13, line: 3, messageId: "unexpected" },
				{ column: 13, endColumn: 14, line: 3, messageId: "unexpected" },
				{ column: 14, endColumn: 15, line: 3, messageId: "unexpected" },
				{ column: 15, endColumn: 16, line: 3, messageId: "unexpected" },
				{ column: 16, endColumn: 17, line: 3, messageId: "unexpected" },
				{ column: 17, endColumn: 18, line: 3, messageId: "unexpected" },
				{ column: 18, endColumn: 19, line: 3, messageId: "unexpected" },
				{ column: 19, endColumn: 20, line: 3, messageId: "unexpected" },
				{ column: 20, endColumn: 21, line: 3, messageId: "unexpected" },
				{ column: 21, endColumn: 22, line: 3, messageId: "unexpected" },
				{ column: 22, endColumn: 23, line: 3, messageId: "unexpected" },
				{ column: 23, endColumn: 24, line: 3, messageId: "unexpected" },
				{ column: 24, endColumn: 25, line: 3, messageId: "unexpected" },
				{ column: 25, endColumn: 26, line: 3, messageId: "unexpected" },
				{ column: 26, endColumn: 27, line: 3, messageId: "unexpected" },
				{ column: 27, endColumn: 28, line: 3, messageId: "unexpected" },
				{ column: 28, endColumn: 29, line: 3, messageId: "unexpected" },
			],
			output: [
				"\nimport { regex } from \"arkregex\";\nregex('\\t\u00a0\\u1680\u180e\\u2000\u2001\\u2002\u2003\\u2004\u2005\\u2006\u2007\\u2008\u2009\\u200a\u202f\\u205f\u3000\\ufeff\u0085\\u200b')\n",
				String.raw`
import { regex } from "arkregex";
regex('\t\xa0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\x85\u200b')
`,
			],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a")
`,
		`
import { regex } from "arkregex";
regex(" ")
`,
		`
import { regex } from "arkregex";
regex("[a]")
`,
		`
import { regex } from "arkregex";
regex("[ ]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\t")
`,
		String.raw`
import { regex } from "arkregex";
regex('\t')
`,
		`
import { regex } from "arkregex";
regex(' ')
`,
		`
import { regex } from "arkregex";
regex('a')
`,
		`
import { regex } from "arkregex";
regex('[ ]')
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{\\t}]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\t]")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{\t}]", "v")
`,
	],
});
