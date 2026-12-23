import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-useless-non-capturing-group.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-useless-non-capturing-group", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?:abcd)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("abcd").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:abcd)", "v").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("abcd", "v").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[abcd])").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abcd]").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:ab|cd)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("ab|cd").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a(?:ab|(?:.|a|b))");
`,
			errors: [{ column: 15, endColumn: 18, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a(?:ab|.|a|b)");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[abcd]+?)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abcd]+?").test(str);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:0)").test(str);
regex("\\1(?:0)").test(str);
regex("(?:1)").test(str);
regex("\\1(?:1)").test(str);
`,
			errors: [
				{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" },
				{ column: 8, endColumn: 11, line: 5, messageId: "unexpected" },
			],
			output: String.raw`
import { regex } from "arkregex";
regex("0").test(str);
regex("\\1(?:0)").test(str);
regex("1").test(str);
regex("\\1(?:1)").test(str);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a\\n)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\\n").test(str);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "(?:a\\n)";
regex(s).test(str);
`,
			errors: [{ column: 12, endColumn: 15, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const s = "a\\n";
regex(s).test(str);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const s = "(?:a" + "\\n)";
regex(s).test(str);
`,
			errors: [{ column: 12, endColumn: 15, line: 3, messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a)+");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a+");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:\\w)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\w").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:[abc])*");
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[abc]*");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo(?:[abc]*)bar");
`,
			errors: [{ column: 11, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("foo[abc]*bar");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("foo(?:bar)");
`,
			errors: [{ column: 11, endColumn: 14, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("foobar");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b)").test(str);
`,
			errors: [{ column: 8, endColumn: 11, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a|b").test(str);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|(?:b|c)");
`,
			errors: [{ column: 10, endColumn: 13, line: 3, messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a|b|c");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex("(?:a|b)" + "c");
foo.exec(str);
bar.exec(str);
// { allowTop: "partial" }
`,
			errors: [{ column: 20, endColumn: 23, line: 3, messageId: "unexpected" }],
			options: [{ allowTop: "partial" }],
			output: `
import { regex } from "arkregex";
const foo = regex("a|b");
const bar = regex("(?:a|b)" + "c");
foo.exec(str);
bar.exec(str);
// { allowTop: "partial" }
`,
		},
		{
			code: `
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex(foo.source + "c");
foo.exec(str);
bar.exec(str);
// { allowTop: "never" }
`,
			errors: [{ column: 20, endColumn: 23, line: 3, messageId: "unexpected" }],
			options: [{ allowTop: "never" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(?:abcd)?").test(str);
`,
		`
import { regex } from "arkregex";
regex("(?:)").test(str);
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)");
`,
		`
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex(foo.source + "c");
foo.test(str);
bar.test(str);
`,
		`
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex(foo.source + "c");
foo.exec("a");
bar.exec("a");
`,
		String.raw`
import { regex } from "arkregex";
regex("()\\1(?:0)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\1(?:0)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0(?:1)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("(\\d)(?=(?:\\d{3})+(?!\\d))", "g").test(str);
`,
		`
import { regex } from "arkregex";
regex("(?:a{2})+").test(str);
`,
		`
import { regex } from "arkregex";
regex("{(?:2)}").test(str);
`,
		`
import { regex } from "arkregex";
regex("{(?:2,)}").test(str);
`,
		`
import { regex } from "arkregex";
regex("{(?:2,5)}").test(str);
`,
		`
import { regex } from "arkregex";
regex("{2,(?:5)}").test(str);
`,
		`
import { regex } from "arkregex";
regex("a{(?:5})").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u{(?:41)}").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("(.)\\1(?:2\\s)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\0(?:2)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x4(?:1)*").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x4(?:1)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:\\x4)1").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x(?:4)1").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\x(?:41\\w+)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u004(?:1)").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u00(?:4)1").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u0(?:0)41").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\u(?:0)041").test(str);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\c(?:A)").test(str);
`,
		`
import { regex } from "arkregex";
regex("(?:a|b)c").test(str);
`,
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b)").test(str);
`,
			options: [{ allowTop: "always" }],
		},
		{
			code: `
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex(foo.source + "c");
foo.test(str);
bar.test(str);
`,
			options: [{ allowTop: "partial" }],
		},
		{
			code: `
import { regex } from "arkregex";
const foo = regex("(?:a|b)");
const bar = regex(foo.source + "c");
foo.exec("a");
bar.exec("a");
`,
			options: [{ allowTop: "partial" }],
		},
		`
import { regex } from "arkregex";
regex("(?:|)*");
`,
	],
});
