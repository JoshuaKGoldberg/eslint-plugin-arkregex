import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-escape.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-escape", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\a");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("a");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x7");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u41");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u{[41]}");
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"[ \\^ \\/ \\. \\$ \\* \\+ \\? \\[ \\{ \\} \\| \\( \\) \\k<title> \\B \\8 \\9]",
);
`,
			errors: [
				{ column: 5, endColumn: 7, line: 4, messageId: "unnecessary" },
				{ column: 9, endColumn: 11, line: 4, messageId: "unnecessary" },
				{ column: 13, endColumn: 15, line: 4, messageId: "unnecessary" },
				{ column: 17, endColumn: 19, line: 4, messageId: "unnecessary" },
				{ column: 21, endColumn: 23, line: 4, messageId: "unnecessary" },
				{ column: 25, endColumn: 27, line: 4, messageId: "unnecessary" },
				{ column: 29, endColumn: 31, line: 4, messageId: "unnecessary" },
				{ column: 33, endColumn: 35, line: 4, messageId: "unnecessary" },
				{ column: 37, endColumn: 39, line: 4, messageId: "unnecessary" },
				{ column: 41, endColumn: 43, line: 4, messageId: "unnecessary" },
				{ column: 45, endColumn: 47, line: 4, messageId: "unnecessary" },
				{ column: 49, endColumn: 51, line: 4, messageId: "unnecessary" },
				{ column: 53, endColumn: 55, line: 4, messageId: "unnecessary" },
				{ column: 57, endColumn: 59, line: 4, messageId: "unnecessary" },
				{ column: 68, endColumn: 70, line: 4, messageId: "unnecessary" },
				{ column: 72, endColumn: 74, line: 4, messageId: "unnecessary" },
				{ column: 76, endColumn: 78, line: 4, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"[ ^ / . $ * + ? [ { } | ( ) \\k<title> B 8 9]",
);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}");
regex("[\\p{ASCII}]");
regex("\\P{ASCII}");
regex("[\\P{ASCII}]");
`,
			errors: [
				{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" },
				{ column: 9, endColumn: 11, line: 4, messageId: "unnecessary" },
				{ column: 8, endColumn: 10, line: 5, messageId: "unnecessary" },
				{ column: 9, endColumn: 11, line: 6, messageId: "unnecessary" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\$]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[$]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\&\\&]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[&\\&]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\!\\!]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[!\\!]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\#\\#]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[#\\#]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\%\\%]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[%\\%]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\*\\*]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[*\\*]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\+\\+]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[+\\+]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\,\\,]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[,\\,]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.\\.]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[.\\.]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\:\\:]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[:\\:]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\;\\;]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[;\\;]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\<\\<]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[<\\<]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\=\\=]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[=\\=]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\>\\>]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[>\\>]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\?\\?]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[?\\?]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\@\\@]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[@\\@]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\\\\\`\\\\\`]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[\`\\\\\`]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\~\\~]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[~\\~]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\^\\^]", "v");
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[^^\\^]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[_\\^\\^]", "v");
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[_^\\^]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\^]", "v");
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[^^]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\&\\&&\\&]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[&\\&&\\&]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}--\\.]", "v");
`,
			errors: [
				{ column: 21, endColumn: 23, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}--.]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}&&\\.]", "v");
`,
			errors: [
				{ column: 21, endColumn: 23, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}&&.]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.--[.&]]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[.--[.&]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.&&[.&]]", "v");
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[.&&[.&]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.--\\.--\\.]", "v");
`,
			errors: [
				{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" },
				{ column: 14, endColumn: 16, line: 3, messageId: "unnecessary" },
				{ column: 19, endColumn: 21, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[.--.--.]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.&&\\.&&\\.]", "v");
`,
			errors: [
				{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" },
				{ column: 14, endColumn: 16, line: 3, messageId: "unnecessary" },
				{ column: 19, endColumn: 21, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[.&&.&&.]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\.&]--[\\.&]]", "v");
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
				{ column: 18, endColumn: 20, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[[.&]--[.&]]", "v");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\.&]&&[\\.&]]", "v");
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
				{ column: 18, endColumn: 20, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[[.&]&&[.&]]", "v");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\\\");
regex("[\\\\]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\^");
regex("[\\^]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\/");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\.");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\$");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\*");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\+");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\?");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\[\\]");
regex("[[\\]]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\{\\}");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\|b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\(\\)");
`,
		String.raw`
import { regex } from "arkregex";
regex("[a\\-b]");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\b]");
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\B");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\cM");
regex("[\\cM]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d");
regex("[\\d]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\D");
regex("[\\D]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\f");
regex("[\\f]");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<title>\\w+), yes \\k<title>");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\n");
regex("[\\n]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}", "u");
regex("[\\p{ASCII}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\P{ASCII}", "u");
regex("[\\P{ASCII}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\r");
regex("[\\r]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\s");
regex("[\\s]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\S");
regex("[\\S]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\t");
regex("[\\t]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\v");
regex("[\\v]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w");
regex("[\\w]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\W");
regex("[\\W]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x77");
regex("[\\x77]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u0041");
regex("[\\u0041]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u{41}", "u");
regex("[\\u{41}]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()\\2");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()\\3");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()\\4");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()\\5");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()\\6");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()\\7");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()\\8");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()()\\9");
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()()()\\10");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0");
regex("[\\0]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\1");
regex("[\\1]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\2");
regex("[\\2]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\3");
regex("[\\3]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\4");
regex("[\\4]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\5");
regex("[\\5]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\6");
regex("[\\6]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\7");
regex("[\\7]");
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1\\8");
regex("()\\1\\9");
`,
		`
import { regex } from "arkregex";
regex("[\\\\^-\`]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\(]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\)]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\{]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\]]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\/]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\-]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\|]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\$$]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\&&]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\!!]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\##]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\%%]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\**]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\++]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\,,]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\..]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\::]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\;;]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\<<]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\==]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\>>]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\??]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\@@]", "v");
`,
		`
import { regex } from "arkregex";
regex("[\\\\\`\`]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\~~]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\^^]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[_\\^^]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[$\\$]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[&\\&]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[!\\!]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[#\\#]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[%\\%]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[*\\*]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[+\\+]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[,\\,]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[.\\.]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[:\\:]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[;\\;]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[<\\<]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[=\\=]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[>\\>]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[?\\?]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[@\\@]", "v");
`,
		`
import { regex } from "arkregex";
regex("[\`\\\\\`]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[~\\~]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[^^\\^]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[_^\\^]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\&&&\\&]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[[\\-]\\-]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\^]", "v");
`,
	],
});
