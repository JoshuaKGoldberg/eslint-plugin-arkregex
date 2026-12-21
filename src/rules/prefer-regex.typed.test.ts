import { rule } from "./prefer-regex.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

const importRegex = `import { regex } from "arkregex";\n`;

typedRuleTester.run("prefer-regex with typed linting", rule, {
	invalid: [
		// Parameters that take any RegExp don't take its types
		{
			code: `${importRegex}declare function check(pattern: string | RegExp): void;\ncheck(/a/);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}declare function check(pattern: string | RegExp): void;\ncheck(regex("a"));`,
		},
		// Generic parameters and methods that aren't the standard library's do
		...[
			"declare function same<T>(pattern: T): T;\nsame(/a/);",
			"declare const store: { match<T>(pattern: T): T };\nstore.match(/a/);",
			"declare function check(pattern: RegExp | number): void;\ncheck(/a/);",
		].map((code) => ({
			code: `${importRegex}${code}`,
			errors: [
				{
					messageId: "preferRegex" as const,
					suggestions: [
						{
							messageId: "useRegex" as const,
							output: `${importRegex}${code.replace("/a/", 'regex("a")')}`,
						},
					],
				},
			],
		})),
	],
	valid: [],
});
