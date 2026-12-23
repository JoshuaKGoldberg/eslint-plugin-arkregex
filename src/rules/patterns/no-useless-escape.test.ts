import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-escape.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-escape", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\a")
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("a")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\x7")
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u41")
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\u{[41]}")
`,
			errors: [{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[ \\^ \\/ \\. \\$ \\* \\+ \\? \\[ \\{ \\} \\| \\( \\) \\k<title> \\B \\8 \\9]")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
				{ column: 14, endColumn: 16, line: 3, messageId: "unnecessary" },
				{ column: 18, endColumn: 20, line: 3, messageId: "unnecessary" },
				{ column: 22, endColumn: 24, line: 3, messageId: "unnecessary" },
				{ column: 26, endColumn: 28, line: 3, messageId: "unnecessary" },
				{ column: 30, endColumn: 32, line: 3, messageId: "unnecessary" },
				{ column: 34, endColumn: 36, line: 3, messageId: "unnecessary" },
				{ column: 38, endColumn: 40, line: 3, messageId: "unnecessary" },
				{ column: 42, endColumn: 44, line: 3, messageId: "unnecessary" },
				{ column: 46, endColumn: 48, line: 3, messageId: "unnecessary" },
				{ column: 50, endColumn: 52, line: 3, messageId: "unnecessary" },
				{ column: 54, endColumn: 56, line: 3, messageId: "unnecessary" },
				{ column: 58, endColumn: 60, line: 3, messageId: "unnecessary" },
				{ column: 62, endColumn: 64, line: 3, messageId: "unnecessary" },
				{ column: 73, endColumn: 75, line: 3, messageId: "unnecessary" },
				{ column: 77, endColumn: 79, line: 3, messageId: "unnecessary" },
				{ column: 81, endColumn: 83, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[ ^ / . $ * + ? [ { } | ( ) \\k<title> B 8 9]")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}"); regex("[\\p{ASCII}]"); regex("\\P{ASCII}"); regex("[\\P{ASCII}]")
`,
			errors: [
				{ column: 8, endColumn: 10, line: 3, messageId: "unnecessary" },
				{ column: 30, endColumn: 32, line: 3, messageId: "unnecessary" },
				{ column: 52, endColumn: 54, line: 3, messageId: "unnecessary" },
				{ column: 74, endColumn: 76, line: 3, messageId: "unnecessary" },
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
regex("[\\$]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[$]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\&\\&]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[&\\&]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\!\\!]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[!\\!]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\#\\#]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[#\\#]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\%\\%]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[%\\%]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\*\\*]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[*\\*]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\+\\+]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[+\\+]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\,\\,]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[,\\,]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.\\.]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[.\\.]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\:\\:]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[:\\:]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\;\\;]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[;\\;]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\<\\<]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[<\\<]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\=\\=]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[=\\=]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\>\\>]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[>\\>]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\?\\?]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[?\\?]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\@\\@]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[@\\@]", "v")
`,
		},
		{
			code: '\nimport { regex } from "arkregex";\nregex("[\\\\`\\\\`]", "v")\n',
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: '\nimport { regex } from "arkregex";\nregex("[`\\\\`]", "v")\n',
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\~\\~]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[~\\~]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\^\\^]", "v")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[^^\\^]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[_\\^\\^]", "v")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[_^\\^]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[^\\^]", "v")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[^^]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\&\\&&\\&]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[&\\&&\\&]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}--\\.]", "v")
`,
			errors: [
				{ column: 21, endColumn: 23, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}--.]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}&&\\.]", "v")
`,
			errors: [
				{ column: 21, endColumn: 23, line: 3, messageId: "unnecessary" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("[\\p{ASCII}&&.]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.--[.&]]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[.--[.&]]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.&&[.&]]", "v")
`,
			errors: [{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" }],
			output: `
import { regex } from "arkregex";
regex("[.&&[.&]]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.--\\.--\\.]", "v")
`,
			errors: [
				{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" },
				{ column: 14, endColumn: 16, line: 3, messageId: "unnecessary" },
				{ column: 19, endColumn: 21, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[.--.--.]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\.&&\\.&&\\.]", "v")
`,
			errors: [
				{ column: 9, endColumn: 11, line: 3, messageId: "unnecessary" },
				{ column: 14, endColumn: 16, line: 3, messageId: "unnecessary" },
				{ column: 19, endColumn: 21, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[.&&.&&.]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\.&]--[\\.&]]", "v")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
				{ column: 18, endColumn: 20, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[[.&]--[.&]]", "v")
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\.&]&&[\\.&]]", "v")
`,
			errors: [
				{ column: 10, endColumn: 12, line: 3, messageId: "unnecessary" },
				{ column: 18, endColumn: 20, line: 3, messageId: "unnecessary" },
			],
			output: `
import { regex } from "arkregex";
regex("[[.&]&&[.&]]", "v")
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\\\\"); regex("[\\\\]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\^"); regex("[\\^]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\/")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\.")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\$")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\*")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\+")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\?")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\[\\]"); regex("[[\\]]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\{\\}")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\|b")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\(\\)")
`,
		String.raw`
import { regex } from "arkregex";
regex("[a\\-b]")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\b")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\b]")
`,
		String.raw`
import { regex } from "arkregex";
regex("a\\B")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\cM"); regex("[\\cM]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\d"); regex("[\\d]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\D"); regex("[\\D]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\f"); regex("[\\f]")
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<title>\\w+), yes \\k<title>")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\n"); regex("[\\n]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}", "u"); regex("[\\p{ASCII}]", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\P{ASCII}", "u"); regex("[\\P{ASCII}]", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\r"); regex("[\\r]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\s"); regex("[\\s]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\S"); regex("[\\S]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\t"); regex("[\\t]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\v"); regex("[\\v]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\w"); regex("[\\w]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\W"); regex("[\\W]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x77"); regex("[\\x77]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u0041"); regex("[\\u0041]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u{41}", "u"); regex("[\\u{41}]", "u")
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()\\2")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()\\3")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()\\4")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()\\5")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()\\6")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()\\7")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()\\8")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()()\\9")
`,
		String.raw`
import { regex } from "arkregex";
regex("()()()()()()()()()()\\10")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0"); regex("[\\0]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\1"); regex("[\\1]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\2"); regex("[\\2]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\3"); regex("[\\3]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\4"); regex("[\\4]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\5"); regex("[\\5]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\6"); regex("[\\6]")
`,
		String.raw`
import { regex } from "arkregex";
regex("\\7"); regex("[\\7]")
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1\\8"); regex("()\\1\\9")
`,
		'\nimport { regex } from "arkregex";\nregex("[\\\\^-`]")\n',
		String.raw`
import { regex } from "arkregex";
regex("[\\q{abc}]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\(]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\)]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\{]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\]]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\}]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\/]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\-]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\|]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\$$]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\&&]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\!!]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\##]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\%%]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\**]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\++]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\,,]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\..]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\::]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\;;]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\<<]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\==]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\>>]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\??]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\@@]", "v")
`,
		'\nimport { regex } from "arkregex";\nregex("[\\\\``]", "v")\n',
		String.raw`
import { regex } from "arkregex";
regex("[\\~~]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^\\^^]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[_\\^^]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[$\\$]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[&\\&]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[!\\!]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[#\\#]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[%\\%]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[*\\*]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[+\\+]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[,\\,]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[.\\.]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[:\\:]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[;\\;]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[<\\<]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[=\\=]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[>\\>]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[?\\?]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[@\\@]", "v")
`,
		'\nimport { regex } from "arkregex";\nregex("[`\\\\`]", "v")\n',
		String.raw`
import { regex } from "arkregex";
regex("[~\\~]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[^^\\^]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[_^\\^]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\&&&\\&]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[[\\-]\\-]", "v")
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\^]", "v")
`,
	],
});
