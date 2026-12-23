import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule } from "./prefer-regex.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

ruleTester.run("prefer-regex", rule, {
	invalid: [
		// Characters that join the one before are kept as escapes before quantifiers and in
		// classes, where they'd look like the whole grapheme was quantified or matched
		{
			code: String.raw`import { regex } from "arkregex";
/e\u0301?/.exec("");`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`import { regex } from "arkregex";
regex("e\u0301?").exec("");`,
		},
		{
			code: String.raw`import { regex } from "arkregex";
/\u2764\uFE0F?/.exec("");`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`import { regex } from "arkregex";
regex("❤\ufe0f?").exec("");`,
		},
		{
			code: String.raw`import { regex } from "arkregex";
/[e\u0301]/.exec("");`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`import { regex } from "arkregex";
regex("[e\\u0301]").exec("");`,
		},
		// Conjuncts join a consonant to the one before, after a sign that removes its vowel
		{
			code: `import { regex } from "arkregex";
/क्ष?/u.exec("");`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`import { regex } from "arkregex";
regex("क्\u0937?", "u").exec("");`,
		},
		// Safe uses, which are fixed
		{
			code: `
import { value } from "./value";

value.match(/a+/g);
`,
			errors: [
				{
					column: 13,
					endColumn: 18,
					endLine: 4,
					line: 4,
					messageId: "preferRegex",
				},
			],
			output: `
import { value } from "./value";
import { regex } from "arkregex";

value.match(regex("a+", "g"));
`,
		},
		{
			code: `import { regex } from "arkregex";
value.matchAll(/a/g, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.matchAll(regex("a", "g"), "");`,
		},
		{
			code: `import { regex } from "arkregex";
value.replace(/a/g, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.replace(regex("a", "g"), "");`,
		},
		{
			code: `import { regex } from "arkregex";
value.replaceAll(/a/g, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.replaceAll(regex("a", "g"), "");`,
		},
		{
			code: `import { regex } from "arkregex";
value.search(/a/g, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.search(regex("a", "g"), "");`,
		},
		{
			code: `import { regex } from "arkregex";
value.split(/a/g, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.split(regex("a", "g"), "");`,
		},
		{
			code: `import { regex } from "arkregex";
/a/.exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
regex("a").exec(value);`,
		},
		{
			code: `
import { regex } from "arkregex";
const matcher = /a/;
matcher.exec(value);
value.replace(matcher, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
const matcher = regex("a");
matcher.exec(value);
value.replace(matcher, "");
`,
		},
		{
			code: `import { regex } from "arkregex";
new RegExp("a").exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
regex("a").exec(value);`,
		},

		// What .test() and .exec() give is unused
		{
			code: `import { regex } from "arkregex";
/a/.test(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
regex("a").test(value);`,
		},
		// Other uses, which could take its types, as where .test() narrows to never
		{
			code: `import { regex } from "arkregex";
if (/a/.test(value)) value;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
if (regex("a").test(value)) value;`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
const first = /(a)/.exec(value)?.[1];`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
const first = regex("(a)").exec(value)?.[1];`,
						},
					],
				},
			],
			output: null,
		},
		// .index takes no types from what it matches
		{
			code: `import { regex } from "arkregex";
const at = /a/.exec(value)?.index;`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
const at = regex("a").exec(value)?.index;`,
		},
		// arkregex types .input as what it matches
		{
			code: `import { regex } from "arkregex";
const input = /a/.exec(value)?.input;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
const input = regex("a").exec(value)?.input;`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
/a/.exec;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
regex("a").exec;`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/a/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a"));`,
						},
					],
				},
			],
			output: null,
		},
		// Without typed linting, which parameters take any RegExp isn't known
		{
			code: `
import { regex } from "arkregex";
declare function check(pattern: string | RegExp): void;
check(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
declare function check(pattern: string | RegExp): void;
check(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		// arkregex's types split 😀 into halves under quantifiers and in classes it lists
		{
			code: `import { regex } from "arkregex";
/^😀?$/u.exec(value);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexSplitAstral",
							output: `import { regex } from "arkregex";
regex("^😀?$", "u").exec(value);`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
/^[😀😁]$/v.exec(value);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexSplitAstral",
							output: `import { regex } from "arkregex";
regex("^[😀😁]$", "v").exec(value);`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
/^😀$/u.exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
regex("^😀$", "u").exec(value);`,
		},
		// arkregex's types list σ and Σ for σ with i, but not ς
		{
			code: `import { regex } from "arkregex";
/^σ$/i.exec(value);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexUntypedCases",
							output: `import { regex } from "arkregex";
regex("^σ$", "i").exec(value);`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
/ǅ/i.exec(value);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexUntypedCases",
							output: `import { regex } from "arkregex";
regex("ǅ", "i").exec(value);`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
value.replace("a", /a/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
value.replace("a", regex("a"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const matcher = /a/;
matcher.exec(value);
matcher.test(value);
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
const matcher = regex("a");
matcher.exec(value);
matcher.test(value);
`,
		},
		{
			code: `
import { regex } from "arkregex";
let matcher = /a/;
matcher.exec(value);
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
let matcher = regex("a");
matcher.exec(value);
`,
		},
		{
			code: `
import { regex } from "arkregex";
var matcher = /a/;
matcher.exec(value);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
var matcher = regex("a");
matcher.exec(value);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const matcher: RegExp = /a/;
matcher.exec(value);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
const matcher: RegExp = regex("a");
matcher.exec(value);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const matcher = /a/;
export { matcher };
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
const matcher = regex("a");
export { matcher };
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
const { source } = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
const { source } = regex("a");`,
						},
					],
				},
			],
			output: null,
		},

		// Patterns that TypeScript might not be able to infer
		{
			code: `import { regex } from "arkregex";
value.match(/first|second|third|fourth|fifth|sixth|seventh/);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.match(regex("first|second|third|fourth|fifth|sixth|seventh"));`,
		},
		{
			code: `import { regex } from "arkregex";
value.match(/first|second|third|fourth|fifth/i);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
value.match(regex("first|second|third|fourth|fifth", "i"));`,
		},
		// Shapes that are too deep for arkregex's types
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/(ab)(\1\1)\2\2\2/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("(ab)(\\1\\1)\\2\\2\\2", "i"));`,
						},
					],
				},
			],
			output: null,
		},
		// Each escape and run of text takes arkregex's types another step
		// Under i, each character takes one, as do {, } and ] without u or v
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/^v1-550e8400-e29b-41d4-a716-446655440000-\d+\.json$/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("^v1-550e8400-e29b-41d4-a716-446655440000-\\d+\\.json$", "i"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
value.match(/^{a}{b}{c}{d}{e}{f}{g}{h}{i}{j}{k}{l}{m}{n}{o}{p}$/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("^{a}{b}{c}{d}{e}{f}{g}{h}{i}{j}{k}{l}{m}{n}{o}{p}$"));`,
						},
					],
				},
			],
			output: null,
		},
		// What capturing groups contain adds to the steps after them, and
		// alternatives add up
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)/u,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)(a\\.b\\.c)", "u"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.)\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.)\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(?:\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.|\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(?:\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.|\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/a\.b\.c\.d\.e\.f\.g\.h\.i\.j\.k\.l\.m\.n\.o\.p\.q\.r\.s\.t\.u\.v\.w\.x\.y/g,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("a\\.b\\.c\\.d\\.e\\.f\\.g\\.h\\.i\\.j\\.k\\.l\\.m\\.n\\.o\\.p\\.q\\.r\\.s\\.t\\.u\\.v\\.w\\.x\\.y", "g"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		// Chains like this took seconds to count, as each group counted the ones before it again
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/(a)(\1\1\1\1\1)(\2\2\2\2\2)(\3\3\3\3\3)(\4\4\4\4\4)(\5\5\5\5\5)(\6\6\6\6\6)(\7\7\7\7\7)(\8\8\8\8\8)(\9\9\9\9\9)(\10\10\10\10\10)(\11\11\11\11\11)/i,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("(a)(\\1\\1\\1\\1\\1)(\\2\\2\\2\\2\\2)(\\3\\3\\3\\3\\3)(\\4\\4\\4\\4\\4)(\\5\\5\\5\\5\\5)(\\6\\6\\6\\6\\6)(\\7\\7\\7\\7\\7)(\\8\\8\\8\\8\\8)(\\9\\9\\9\\9\\9)(\\10\\10\\10\\10\\10)(\\11\\11\\11\\11\\11)", "i"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/(1|2|3|4|abcd)\1\1\1x?/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("(1|2|3|4|abcd)\\1\\1\\1x?", "i"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/(abcd)\1\1\1\1/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("(abcd)\\1\\1\\1\\1", "i"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/(ab)(?i:\1\1\1\1\1\1\1\1\1)/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("(ab)(?i:\\1\\1\\1\\1\\1\\1\\1\\1\\1)"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/^(kk)-(ss)-(ks)(?:-(\w+))?$/iu);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("^(kk)-(ss)-(ks)(?:-(\\w+))?$", "iu"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(sm:|md:|lg:|xl:)?(dark:)?(hover:)?(focus:)?(-)?(m|p)([b-t])?-(\d+)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(sm:|md:|lg:|xl:)?(dark:)?(hover:)?(focus:)?(-)?(m|p)([b-t])?-(\\d+)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(?i:(?:january|february|march|april|may|june|july|august|september|october|november|december)) (\d+)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(?i:(?:january|february|march|april|may|june|july|august|september|october|november|december)) (\\d+)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/(\.js|\.jsx|\.ts|\.tsx|\.mjs|\.cjs|\.mts|\.cts|\.json|\.md|\.css|\.scss|\.less|\.html|\.vue|\.yml|\.yaml|\.toml|\.xml|\.svg|\.png|\.jpg)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("(\\.js|\\.jsx|\\.ts|\\.tsx|\\.mjs|\\.cjs|\\.mts|\\.cts|\\.json|\\.md|\\.css|\\.scss|\\.less|\\.html|\\.vue|\\.yml|\\.yaml|\\.toml|\\.xml|\\.svg|\\.png|\\.jpg)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/\s(?:\ba\b|\ban\b|\bthe\b|\bof\b|\bin\b|\bon\b|\bat\b|\bto\b|\bby\b|\bor\b|\band\b|\bis\b|\bit\b|\bas\b|\bbe\b|\bso\b|\bif\b|\bno\b)\s/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("\\s(?:\\ba\\b|\\ban\\b|\\bthe\\b|\\bof\\b|\\bin\\b|\\bon\\b|\\bat\\b|\\bto\\b|\\bby\\b|\\bor\\b|\\band\\b|\\bis\\b|\\bit\\b|\\bas\\b|\\bbe\\b|\\bso\\b|\\bif\\b|\\bno\\b)\\s"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(ctrl-)?(alt-)?(shift-)?(meta-)?(cmd-)?(opt-)?(fn-)?(super-)?(hyper-)?(win-)?(\w)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(ctrl-)?(alt-)?(shift-)?(meta-)?(cmd-)?(opt-)?(fn-)?(super-)?(hyper-)?(win-)?(\\w)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
value.match(
	/^(mon|tue|wed)?-(tue|wed|thu)?-(wed|thu|fri)?-(thu|fri|sat)?-(fri|sat|sun)?$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
value.match(
	regex("^(mon|tue|wed)?-(tue|wed|thu)?-(wed|thu|fri)?-(thu|fri|sat)?-(fri|sat|sun)?$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
value.match(
	/(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|b))))))))))))/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
value.match(
	regex("(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|b))))))))))))"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(\\d+)(px|em|rem|%|vh|vw)\\s+(\\d+)(px|em|rem|%|vh|vw)\\s+(\\d+)(px|em|rem|%|vh|vw)\\s+(\\d+)(px|em|rem|%|vh|vw)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/^(?!(?:break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try)$)[A-Za-z_$][\\w$]*$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("^(?!(?:break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try)$)[A-Za-z_$][\\\\w$]*$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		// cspell:disable -- the ends of month names
		{
			code: `
import { regex } from "arkregex";
value.match(
	/^(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
value.match(
	regex("^(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		// cspell:enable
		{
			code: `import { regex } from "arkregex";
value.match(/d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/\\b(?:x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29|x30)\\b/g,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("\\\\b(?:x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29|x30)\\\\b", "g"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
value.match(/a?b?c?d?e?f?g?h?i?j?k?l?m?n?o?p?q?/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("a?b?c?d?e?f?g?h?i?j?k?l?m?n?o?p?q?"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
value.match(/a{999}/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("a{999}"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
value.match(
	/(x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29)\\1/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
value.match(
	regex("(x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29)\\\\1"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		// Astral characters take two steps under i, and classes with v one for each two
		{
			code: `import { regex } from "arkregex";
value.match(/😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀/iu);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀", "iu"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
value.match(
	/[一丁丂七丄丅丆万丈三上下丌不与丏丐丑丒专且丕世丗丘丙业丛东丝丞丟丠両丢丣两严並丧丨丩个丫丬中丮丯丰丱串丳临丵丶丷丸丹为主丼丽举丿乀乁乂乃乄久乆乇么义乊之乌乍乎乏乐乑乒乓乔乕乖乗乘乙乚乛乜九]/v,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
value.match(
	regex("[一丁丂七丄丅丆万丈三上下丌不与丏丐丑丒专且丕世丗丘丙业丛东丝丞丟丠両丢丣两严並丧丨丩个丫丬中丮丯丰丱串丳临丵丶丷丸丹为主丼丽举丿乀乁乂乃乄久乆乇么义乊之乌乍乎乏乐乑乒乓乔乕乖乗乘乙乚乛乜九]", "v"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		// regexp-ast-analysis can't measure some groups with duplicate names
		{
			code: String.raw`import { regex } from "arkregex";
value.match(/(?:(?<a>x)|(?<a>yy))(?<b>\k<a>)\k<b>/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`import { regex } from "arkregex";
value.match(regex("(?:(?<a>x)|(?<a>yy))(?<b>\\k<a>)\\k<b>", "i"));`,
						},
					],
				},
			],
			output: null,
		},
		// arkregex's types list every string, as in 7 ** 6 days
		{
			code: `
import { regex } from "arkregex";
value.match(
	/^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$/,
);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
value.match(
	regex("^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$"),
);
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
value.match(
	/^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$/,
);
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
value.match(
	regex("^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$"),
);
`,
		},
		{
			code: `import { regex } from "arkregex";
value.match(/first|second|third|fourth|fifth|sixth|seventh/i);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `import { regex } from "arkregex";
value.match(regex("first|second|third|fourth|fifth|sixth|seventh", "i"));`,
						},
					],
				},
			],
			output: null,
		},

		// Ways to write patterns
		{
			code: String.raw`import { regex } from "arkregex";
use(new RegExp("a\\d", "ig"));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`import { regex } from "arkregex";
use(regex("a\\d", "gi"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp('a'));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex('a'));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp(\`a\`));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex(\`a\`));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp(String.raw\`\\d\`));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`import { regex } from "arkregex";
use(regex("\\d"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(RegExp("\\/"));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("/"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(new RegExp(/a/gi));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a", "gi"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(new RegExp(/a/gi, "u"));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a", "u"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(new RegExp(/a/gi, ""));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/"\/\x2e\n/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`import { regex } from "arkregex";
use(regex("\"/\\.\n"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
function get() {
	return/a/;
}
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
function get() {
	return regex("a");
}
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp("a" + "b"));`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const source = "a";
use(RegExp(source));
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp(/* comment */ "a"));`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp("("));`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp("a", "gg"));`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const b = "b";
use(RegExp(\`a\${b}\`));
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const b = "b";
use(RegExp(String.raw\`a\${b}\`));
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const flags = "g";
use(RegExp("a", flags));
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const flags = "g";
use(RegExp(/a/, flags));
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/<\/script>/);`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp("a", undefined));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a"));`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(RegExp(/a/g, undefined));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
use(regex("a", "g"));`,
						},
					],
				},
			],
			output: null,
		},

		// Likely mistakes that shouldn't be hidden
		{
			code: String.raw`import { regex } from "arkregex";
use(RegExp("\ba\b"));`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/\p{L}/);`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(RegExp("[\b]"));`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`import { regex } from "arkregex";
use(regex("[\b]"));`,
						},
					],
				},
			],
			output: null,
		},

		// Patterns that arkregex's types reject
		{
			code: `import { regex } from "arkregex";
use(/a^b/);`,
			errors: [
				{
					data: { syntax: "^ in the middle of a pattern" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/a$b/);`,
			errors: [
				{
					data: { syntax: "$ in the middle of a pattern" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/[]/);`,
			errors: [
				{
					data: { syntax: "empty character classes" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(new RegExp("[\\s\u200b]+"));`,
			errors: [
				{
					data: { syntax: "zero-width spaces in classes" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/[\u200b]/);`,
			errors: [
				{
					data: { syntax: "zero-width spaces in classes" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/x\u200b/);`,
			errors: [
				{
					data: { syntax: "trailing zero-width spaces" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/x\u200b/);`,
			errors: [
				{
					data: { syntax: "trailing zero-width spaces" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/(?=a)*/);`,
			errors: [
				{
					data: { syntax: "quantified lookaheads" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/\1(a)/);`,
			errors: [
				{
					data: { syntax: "references to later groups" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/(a\1)/);`,
			errors: [
				{
					data: { syntax: "references to the group they're in" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use(/[0-9]/v);`,
			errors: [
				{
					data: { syntax: "classes of only digit ranges with the v flag" },
					messageId: "unsupported",
					suggestions: null,
				},
			],
			output: null,
		},
		{
			code: String.raw`import { regex } from "arkregex";
use(/a$\n^b/m);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`import { regex } from "arkregex";
use(regex("a$\n^b", "m"));`,
						},
					],
				},
			],
			output: null,
		},

		// Existing imports
		{
			code: `
import { regex as re } from "arkregex";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex as re } from "arkregex";
use(re("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { regex } from "arktype";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arktype";
use(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import * as ark from "arkregex";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import * as ark from "arkregex";
use(ark.regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { type Regex } from "arkregex";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
use(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import type { Regex } from "arkregex";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import type { Regex } from "arkregex";
import { regex } from "arkregex";
use(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import ark from "arkregex";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import ark from "arkregex";
import { regex } from "arkregex";
use(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
import { type } from "arktype";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type } from "arktype";
use(regex("a"));
`,
						},
					],
				},
			],
			options: [{ importSource: "arktype" }],
			output: null,
		},
		{
			code: `export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arktype";
export const matcher = regex("a");`,
						},
					],
				},
			],
			options: [{ importSource: "arktype" }],
			output: null,
		},

		// New imports
		{
			code: `#!/usr/bin/env node
// License
"use strict";

// Comment
export const matcher = /a/;
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `#!/usr/bin/env node
// License
"use strict";

import { regex } from "arkregex";
// Comment
export const matcher = regex("a");
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/** Description */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/** @file */

export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `/** @file */

import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},

		{
			code: `// @ts-expect-error
import a from "a"; // a
// @ts-expect-error
import b from "b"; /* b */ // c

/** Description */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// @ts-expect-error
import a from "a"; // a
// @ts-expect-error
import b from "b"; /* b */ // c
import { regex } from "arkregex";

/** Description */
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/** Description */
// @ts-expect-error
export const matcher = /a/ satisfies string;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
/** Description */
// @ts-expect-error
export const matcher = regex("a") satisfies string;`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `#!/usr/bin/env node
export const matcher = /a/;
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `#!/usr/bin/env node
import { regex } from "arkregex";
export const matcher = regex("a");
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// @ts-nocheck
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// @ts-nocheck
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/// <reference types='node' />
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `/// <reference types='node' />
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright
// Licensed under the MIT License.
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright
// Licensed under the MIT License.
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright 2026

/** Description */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright 2026

import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright 2026

// @ts-expect-error
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright 2026

import { regex } from "arkregex";
// @ts-expect-error
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright 2026
/** Description */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright 2026
import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `// Copyright 2026
// All rights reserved.
// @ts-expect-error
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `// Copyright 2026
// All rights reserved.
import { regex } from "arkregex";
// @ts-expect-error
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/**
 * @fileoverview Description
 * @license MIT
 */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `/**
 * @fileoverview Description
 * @license MIT
 */
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `"use client"; // why
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `"use client"; // why
import { regex } from "arkregex";
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `/** Gets the copyright. */
export const matcher = /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
/** Gets the copyright. */
export const matcher = regex("a");`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `
export * from "./a";
use(/a/);
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
export * from "./a";
use(regex("a"));
`,
						},
					],
				},
			],
			output: null,
		},
		{
			code: `export default /a/;`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
export default regex("a");`,
						},
					],
				},
			],
			output: null,
		},

		// Names that are already used
		{
			code: `
const regex = 0;
export const matcher = /a/;
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `export const matcher = (regex) => /a/;`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
export const matcher = () => /a/;
regex();
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `import { regex } from "arkregex";
use((regex) => /a/);`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `
import * as ark from "arkregex";
export const matcher = (ark) => /a/;
`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},

		// Files that might not be modules
		{
			code: `use(/a/);`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},
		{
			code: `module.exports = /a/;`,
			errors: [{ messageId: "preferRegex", suggestions: null }],
			output: null,
		},

		// Dynamic patterns
		{
			code: `use(new RegExp(source));`,
			errors: [{ messageId: "dynamic", suggestions: null }],
			options: [{ checkDynamic: true }],
			output: null,
		},
		{
			code: `use(RegExp("a", flags));`,
			errors: [{ messageId: "dynamic", suggestions: null }],
			options: [{ checkDynamic: true }],
			output: null,
		},
		{
			code: `use(RegExp(...values));`,
			errors: [{ messageId: "dynamic", suggestions: null }],
			options: [{ checkDynamic: true }],
			output: null,
		},
		// Groups in lookarounds and groups with modifiers
		{
			code: `
import { regex } from "arkregex";
text.replace(/(?=(a))b/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(?=(a))b"), "");
`,
		},
		{
			code: `
import { regex } from "arkregex";
text.replace(/(?=(a))b/i, "");
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
text.replace(regex("(?=(a))b", "i"), "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
text.replace(/(?i:(a))b/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(?i:(a))b"), "");
`,
		},
		{
			code: `
import { regex } from "arkregex";
text.replace(/(?-i:(a))b/i, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(?-i:(a))b", "i"), "");
`,
		},
		{
			code: `
import { regex } from "arkregex";
text.replace(/(?s:(.))b/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(?s:(.))b"), "");
`,
		},
		// Repeated groups
		{
			code: `
import { regex } from "arkregex";
text.replace(/(a){2}/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(a){2}"), "");
`,
		},
		{
			code: `
import { regex } from "arkregex";
text.replace(/(a)*/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
text.replace(regex("(a)*"), "");
`,
		},
		// Backreferences, whose variants are counted with the i flag
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(a)\1/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(a)\\1"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/([ab1])\1/i, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("([ab1])\\1", "i"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/([k1])\1/iu, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("([k1])\\1", "iu"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(k)\1/iu, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(k)\\1", "iu"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(\d)\1/i, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(\\d)\\1", "i"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(a{2})\1/i, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(a{2})\\1", "i"), "");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(a+)\1/i, "");
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(a+)\\1", "i"), "");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/(a{6})\1/i, "");
`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: String.raw`
import { regex } from "arkregex";
text.replace(regex("(a{6})\\1", "i"), "");
`,
						},
					],
				},
			],
		},
		// Classes
		{
			code: String.raw`
import { regex } from "arkregex";
text.replace(/[^a][\da]/, "");
`,
			errors: [{ messageId: "preferRegex" }],
			output: String.raw`
import { regex } from "arkregex";
text.replace(regex("[^a][\\da]"), "");
`,
		},
	],
	valid: [
		`import { regex } from "arkregex";
regex("a");`,
		`import { regex } from "arkregex";
regex.as("a");`,
		`new RegExp(source);`,
		`new RegExp("a", flags);`,
		`new RegExp();`,
		`
const options = { flags: "" };
parse(options);
RegExp("a", options.flags);
`,
		`
const parts = ["a"];
add(parts);
RegExp(parts.join(""));
`,
		`
const { source } = value;
RegExp(source);
`,
		`
let source = "a";
RegExp(source);
`,
		`
const source = source;
RegExp(source);
`,
		`RegExp("a" - "b");`,
		`RegExp(0);`,
		`export const a = (prefix) => new RegExp(\`^\${prefix}\`);`,
		`RegExp(other\`a\`);`,
		`RegExp(String.other\`a\`);`,
		`
const String = other;
RegExp(String.raw\`a\`);
`,
		`RegExp;`,
		`other("a");`,
		`"a";`,
		`
import { RegExp } from "./regexp";
new RegExp("a");
`,
		{
			code: `RegExp();`,
			options: [{ checkDynamic: true }],
		},
	],
});

// arkregex's types need strictNullChecks, without which they reject character classes
const looseRuleTester = new RuleTester({
	languageOptions: {
		parserOptions: {
			projectService: {
				allowDefaultProject: ["*.ts"],
				defaultProject: fileURLToPath(
					new URL("fixtures/tsconfig.loose.json", import.meta.url),
				),
			},
			tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
		},
	},
});

looseRuleTester.run("prefer-regex without strictNullChecks", rule, {
	invalid: [],
	valid: [
		String.raw`import { regex } from "arkregex";
value.split(/[\s,]+/);`,
	],
});
