import { rule } from "./prefer-regex.ts";
import { createTypedRuleTester } from "./typedRuleTester.ts";

const typedRuleTester = createTypedRuleTester();

typedRuleTester.run("prefer-regex with typed linting", rule, {
	invalid: [
		// Parameters that take any RegExp don't take its types
		{
			code: `import { regex } from "arkregex";
declare function check(pattern: string | RegExp): void;
check(/a/);`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
declare function check(pattern: string | RegExp): void;
check(regex("a"));`,
		},
		// Generic parameters and methods that aren't the standard library's do
		{
			code: `import { regex } from "arkregex";
declare function same<T>(pattern: T): T;
same(/a/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
declare function same<T>(pattern: T): T;
same(regex("a"));`,
						},
					],
				},
			],
		},
		{
			code: `import { regex } from "arkregex";
declare const store: { match<T>(pattern: T): T };
store.match(/a/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
declare const store: { match<T>(pattern: T): T };
store.match(regex("a"));`,
						},
					],
				},
			],
		},
		{
			code: `import { regex } from "arkregex";
declare function check(pattern: RegExp | number): void;
check(/a/);`,
			errors: [
				{
					messageId: "preferRegex",
					suggestions: [
						{
							messageId: "useRegex",
							output: `import { regex } from "arkregex";
declare function check(pattern: RegExp | number): void;
check(regex("a"));`,
						},
					],
				},
			],
		},
		// Parameters that only take RegExps
		{
			code: `
import { regex } from "arkregex";
declare function check(pattern: RegExp): void;
check(/a/);
`,
			errors: [{ messageId: "preferRegex" }],
			output: `
import { regex } from "arkregex";
declare function check(pattern: RegExp): void;
check(regex("a"));
`,
		},
	],
	valid: [],
});
