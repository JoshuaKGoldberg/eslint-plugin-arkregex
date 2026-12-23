import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-invisible-character.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-invisible-character", rule, {
	invalid: [
		// Strings held in variables are checked too
		{
			code: `
import { regex } from "arkregex";
const a = "" + "	";
regex(a);
`,
			errors: [{ column: 17, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const a = "" + "\t";
regex(a);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("\u00a0");
`,
			errors: [{ column: 8, endColumn: 9, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\xa0");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\\t\u00a0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\u0085\u200b]");
`,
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
				`
import { regex } from "arkregex";
regex("[\\t\\xa0\u1680\\u180e\u2000\\u2001\u2002\\u2003\u2004\\u2005\u2006\\u2007\u2008\\u2009\u200a\\u202f\u205f\\u3000\ufeff\\x85\u200b]");
`,
				String.raw`
import { regex } from "arkregex";
regex("[\t\xa0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\x85\u200b]");
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(
	"[\\\\t\u00a0\\\\u1680\u180e\\\\u2000\u2001\\\\u2002\u2003\\\\u2004\u2005\\\\u2006\u2007\\\\u2008\u2009\\\\u200a\u202f\\\\u205f\u3000\\\\ufeff\u0085\\\\u200b]",
);
`,
			errors: [
				{ column: 7, endColumn: 8, line: 4, messageId: "unexpected" },
				{ column: 15, endColumn: 16, line: 4, messageId: "unexpected" },
				{ column: 23, endColumn: 24, line: 4, messageId: "unexpected" },
				{ column: 31, endColumn: 32, line: 4, messageId: "unexpected" },
				{ column: 39, endColumn: 40, line: 4, messageId: "unexpected" },
				{ column: 47, endColumn: 48, line: 4, messageId: "unexpected" },
				{ column: 55, endColumn: 56, line: 4, messageId: "unexpected" },
				{ column: 63, endColumn: 64, line: 4, messageId: "unexpected" },
				{ column: 71, endColumn: 72, line: 4, messageId: "unexpected" },
				{ column: 79, endColumn: 80, line: 4, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"[\\t\xa0\\u1680\u180e\\u2000\u2001\\u2002\u2003\\u2004\u2005\\u2006\u2007\\u2008\u2009\\u200a\u202f\\u205f\u3000\\ufeff\x85\\u200b]",
);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex('	\u00a0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\u0085\u200b');
`,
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
				`
import { regex } from "arkregex";
regex('\\t\u00a0\\u1680\u180e\\u2000\u2001\\u2002\u2003\\u2004\u2005\\u2006\u2007\\u2008\u2009\\u200a\u202f\\u205f\u3000\\ufeff\u0085\\u200b');
`,
				String.raw`
import { regex } from "arkregex";
regex('\t\xa0\u1680\u180e\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u202f\u205f\u3000\ufeff\x85\u200b');
`,
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\u00a0" + "a");
`,
			errors: [{ column: 8, endColumn: 9, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\xa0" + "a");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a");
`,
		`
import { regex } from "arkregex";
regex(" ");
`,
		`
import { regex } from "arkregex";
regex("[a]");
`,
		`
import { regex } from "arkregex";
regex("[ ]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\t");
`,
		String.raw`
import { regex } from "arkregex";
regex('\t');
`,
		`
import { regex } from "arkregex";
regex(' ');
`,
		`
import { regex } from "arkregex";
regex('a');
`,
		`
import { regex } from "arkregex";
regex('[ ]');
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{\\t}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\t]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{\t}]", "v");
`,
	],
});
