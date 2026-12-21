import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule } from "./no-untyped-as.ts";
import { ruleTester } from "./ruleTester.ts";

const zeroWidthSpace = "\u200b";

function invalid(code: string, output?: string) {
	return {
		code: `import { regex, type Regex } from "arkregex"; ${code}`,
		errors: [
			{
				messageId: "untyped" as const,
				suggestions: output
					? [
							{
								messageId: "useRegex" as const,
								output: `import { regex, type Regex } from "arkregex"; ${output}`,
							},
						]
					: null,
			},
		],
	};
}

ruleTester.run("no-untyped-as", rule, {
	invalid: [
		// A bare Regex type has no types for the pattern
		{
			code: `import { type Regex, regex } from "arkregex"; const a: Regex = regex.as("a");`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { type Regex, regex } from "arkregex"; const a: Regex = regex("a");`,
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
			code: `import * as ark from "arktype"; ark.regex.as("a");`,
			errors: [
				{
					messageId: "untyped",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import * as ark from "arktype"; ark.regex("a");`,
						},
					],
				},
			],
		},
		invalid(
			'(regex as typeof regex).as("a");',
			'(regex as typeof regex)("a");',
		),
		invalid('(<typeof regex>regex).as("a");', '(<typeof regex>regex)("a");'),
		invalid('regex!.as("a");', 'regex!("a");'),
		invalid('regex?.as("a");', 'regex("a");'),
		invalid('regex.as?.("a");', 'regex?.("a");'),
		invalid(`regex.as('a', "g");`, `regex('a', "g");`),
		invalid(`regex.as("\\\\/");`, `regex("/");`),
		invalid(`regex.as(String.raw\`\\d\`);`, `regex("\\\\d");`),
		invalid(
			`const a: RegExp = regex.as("a");`,
			`const a: RegExp = regex("a");`,
		),
		invalid(
			`const a = regex.as("a") as RegExp;`,
			`const a = regex("a") as RegExp;`,
		),
		invalid(
			`function get() { return regex.as("a"); }`,
			`function get() { return regex("a"); }`,
		),
		invalid(
			`function get(): RegExp { return regex.as("a"); }`,
			`function get(): RegExp { return regex("a"); }`,
		),
		invalid(`class A { b = regex.as("a"); }`, `class A { b = regex("a"); }`),
		invalid(`const a = () => regex.as("a");`, `const a = () => regex("a");`),
		invalid(`const a = { b: regex.as("a") };`, `const a = { b: regex("a") };`),
		invalid(
			`const a = b ? [regex.as("a")] : c;`,
			`const a = b ? [regex("a")] : c;`,
		),
		invalid(
			`function get(a: RegExp = regex.as("a")) {}`,
			`function get(a: RegExp = regex("a")) {}`,
		),
		invalid(`use(regex.as("a"));`, `use(regex("a"));`),
		invalid(`regex.as("a" + "b");`),
		invalid(`regex.as("\\ba");`),
		invalid(`regex.as("\\\\h");`),
	],
	valid: [
		// regex() would reject these
		`import { regex } from "arkregex"; regex.as("[${zeroWidthSpace}-\u200d]", "g");`,
		// no-invalid-regex reports invalid flags
		`import { regex } from "arkregex"; regex.as("a", "gg");`,
		`import { regex } from "arkregex"; regex.as("a\\u200b");`,
		`import { regex } from "./regex"; regex.as("a");`,
		`regex.as("a");`,
		...[
			`regex("a");`,
			`regex.as();`,
			`regex.as(source);`,
			`regex.as("a", flags);`,
			`regex.as("(");`,
			`regex.as("a^b");`,
			`regex.as<"a">("a");`,
			`const a: Regex<"a"> = regex.as("a");`,
			`const a = regex.as("a") as Regex<"a">;`,
			`const a = regex.as("a") satisfies Regex<"a">;`,
			`const a = <Regex<"a">>regex.as("a");`,
			`const a = (): Regex<"a"> => regex.as("a");`,
			`function get(): Regex<"a"> { return regex.as("a"); }`,
			`function get(): Regex<"a"> { if (b) { return regex.as("a"); } }`,
			`class A { b: Regex<"a"> = regex.as("a"); }`,
			`const a: { b: Regex<"a"> } = { b: regex.as("a") };`,
			`const a: Regex<"a">[] = [regex.as("a")];`,
			`const a: Regex<"a"> = b ? regex.as("a") : c;`,
			`const a: Regex<"a"> = b ?? regex.as("a");`,
			`function get(a: Regex<"a"> = regex.as("a")) {}`,
			`let a: Regex<"a">; a = regex.as("a");`,
			`const { a = regex.as("a") } = b;`,
			`const [a = regex.as("a")] = b;`,
			`const a: Regex<"a"> = regex.as("a")!;`,
			`const a: Regex<"a"> = regex?.as("a");`,
			`class A { accessor b: Regex<"a"> = regex.as("a"); }`,
			`const parts = ["a"]; add(parts); regex.as(parts.join(""));`,
		].map((code) => `import { regex, type Regex } from "arkregex"; ${code}`),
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
	valid: [`import { regex } from "arkregex"; regex.as("^[ab]$");`],
});
