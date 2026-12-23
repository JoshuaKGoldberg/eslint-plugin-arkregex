import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule } from "./no-untyped-as.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-untyped-as", rule, {
	invalid: [
		// A bare Regex type has no types for the pattern
		{
			code: `
import { type Regex, regex } from "arkregex";
const a: Regex = regex.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { type Regex, regex } from "arkregex";
const a: Regex = regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as("a");
`,
			errors: [
				{
					column: 1,
					endColumn: 9,
					endLine: 3,
					line: 3,
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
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
import * as ark from "arktype";
ark.regex.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import * as ark from "arktype";
ark.regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
(regex as typeof regex).as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
(regex as typeof regex)("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
(<typeof regex>regex).as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
(<typeof regex>regex)("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex!.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
regex!("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex?.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex.as?.("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
regex?.("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex.as('a', "g");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
regex('a', "g");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex, type Regex } from "arkregex";
regex.as("\\/");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
regex("/");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex.as(String.raw\`\\d\`);
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: String.raw`
import { regex, type Regex } from "arkregex";
regex("\\d");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const a: RegExp = regex.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
const a: RegExp = regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const a = regex.as("a") as RegExp;
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
const a = regex("a") as RegExp;
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
function get() {
	return regex.as("a");
}
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
function get() {
	return regex("a");
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
function get(): RegExp {
	return regex.as("a");
}
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
function get(): RegExp {
	return regex("a");
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
class A {
	b = regex.as("a");
}
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
class A {
	b = regex("a");
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const a = () => regex.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
const a = () => regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const a = { b: regex.as("a") };
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
const a = { b: regex("a") };
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
const a = b ? [regex.as("a")] : c;
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
const a = b ? [regex("a")] : c;
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
function get(a: RegExp = regex.as("a")) {}
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex, type Regex } from "arkregex";
function get(a: RegExp = regex("a")) {}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
use(regex.as("a"));
`,
			errors: [
				{
					messageId: "untyped",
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
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
regex.as("a" + "b");
`,
			errors: [{ messageId: "untyped", suggestions: null }],
		},
		{
			code: String.raw`
import { regex, type Regex } from "arkregex";
regex.as("\ba");
`,
			errors: [{ messageId: "untyped", suggestions: null }],
		},
		{
			code: String.raw`
import { regex, type Regex } from "arkregex";
regex.as("\\h");
`,
			errors: [{ messageId: "untyped", suggestions: null }],
		},
		// Patterns whose types could be too complex, or wrong
		{
			code: `
import { regex } from "arkregex";
regex.as("(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegexComplex",
							output: `
import { regex } from "arkregex";
regex("(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)(?:a|b|c|d|e|f|g|h|i|j)");
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as("\u03c3", "i");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegexUntypedCases",
							output: String.raw`
import { regex } from "arkregex";
regex("\u03c3", "i");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as("\u{1f600}?", "u");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegexSplitAstral",
							output: `
import { regex } from "arkregex";
regex("\u{1f600}?", "u");
`,
						},
					],
				},
			],
		},
		// TypeScript reports returns outside of functions, but they still parse
		{
			code: `
import { regex } from "arkregex";
return regex.as("a");
`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `
import { regex } from "arkregex";
return regex("a");
`,
						},
					],
				},
			],
		},
	],
	valid: [
		// regex() would reject these
		`
import { regex } from "arkregex";
regex.as("[\u200b-\u200d]", "g");
`,
		// no-invalid-regex reports invalid flags
		`
import { regex } from "arkregex";
regex.as("a", "gg");
`,
		String.raw`
import { regex } from "arkregex";
regex.as("a\u200b");
`,
		`
import { regex } from "./regex";
regex.as("a");
`,
		`regex.as("a");`,
		`
import { regex, type Regex } from "arkregex";
regex("a");
`,
		`
import { regex, type Regex } from "arkregex";
regex.as();
`,
		`
import { regex, type Regex } from "arkregex";
regex.as(source);
`,
		`
import { regex, type Regex } from "arkregex";
regex.as("a", flags);
`,
		`
import { regex, type Regex } from "arkregex";
regex.as("(");
`,
		`
import { regex, type Regex } from "arkregex";
regex.as("a^b");
`,
		`
import { regex, type Regex } from "arkregex";
regex.as<"a">("a");
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a"> = regex.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
const a = regex.as("a") as Regex<"a">;
`,
		`
import { regex, type Regex } from "arkregex";
const a = regex.as("a") satisfies Regex<"a">;
`,
		`
import { regex, type Regex } from "arkregex";
const a = <Regex<"a">>regex.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
const a = (): Regex<"a"> => regex.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
function get(): Regex<"a"> {
	return regex.as("a");
}
`,
		`
import { regex, type Regex } from "arkregex";
function get(): Regex<"a"> {
	if (b) {
		return regex.as("a");
	}
}
`,
		`
import { regex, type Regex } from "arkregex";
class A {
	b: Regex<"a"> = regex.as("a");
}
`,
		`
import { regex, type Regex } from "arkregex";
const a: { b: Regex<"a"> } = { b: regex.as("a") };
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a">[] = [regex.as("a")];
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a"> = b ? regex.as("a") : c;
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a"> = b ?? regex.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
function get(a: Regex<"a"> = regex.as("a")) {}
`,
		`
import { regex, type Regex } from "arkregex";
let a: Regex<"a">;
a = regex.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
const { a = regex.as("a") } = b;
`,
		`
import { regex, type Regex } from "arkregex";
const [a = regex.as("a")] = b;
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a"> = regex.as("a")!;
`,
		`
import { regex, type Regex } from "arkregex";
const a: Regex<"a"> = regex?.as("a");
`,
		`
import { regex, type Regex } from "arkregex";
class A {
	accessor b: Regex<"a"> = regex.as("a");
}
`,
		`
import { regex, type Regex } from "arkregex";
const parts = ["a"];
add(parts);
regex.as(parts.join(""));
`,
	],
});

// Without strictNullChecks, arkregex's types reject character classes, so regex.as() is needed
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

looseRuleTester.run("no-untyped-as without strictNullChecks", rule, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex.as("^[ab]$");
`,
	],
});
