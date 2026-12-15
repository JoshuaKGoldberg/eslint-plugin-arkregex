import { rule } from "./prefer-exec.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

const declarations = `import { regex } from "arkregex"; declare const value: string; `;

typedRuleTester.run("prefer-exec", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
value.match(regex("a"));
`,
			errors: [
				{
					column: 7,
					endColumn: 12,
					endLine: 4,
					line: 4,
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex("a").exec(value);
`,
						},
					],
				},
			],
		},
		...[
			[
				`const a = regex("a"); value.match(a)?.[0];`,
				`const a = regex("a"); a.exec(value)?.[0];`,
			],
			[`"a".match(regex("a", "i"));`, `regex("a", "i").exec("a");`],
			[
				`(value as "a" | "b").match(regex("a"));`,
				`regex("a").exec(value as "a" | "b");`,
			],
			[`(0, value).match(regex("a"));`, `regex("a").exec((0, value));`],
			[`value.match(regex.as<"a">("a"));`, `regex.as<"a">("a").exec(value);`],
		].map(([code, output]) => ({
			code: declarations + code,
			errors: [
				{
					messageId: "preferExec" as const,
					suggestions: [
						{
							messageId: "useExec" as const,
							output: declarations + output,
						},
					],
				},
			],
		})),
	],
	valid: [
		`value.match(regex("a"));`,
		...[
			`value.match("a");`,
			`value.match(/a/);`,
			`value.match();`,
			`value.match(regex("a"), 0);`,
			`value.search(regex("a"));`,
			`value.match(regex("a", "g"));`,
			`value.match(regex.as("a", "g"));`,
			`declare const flags: "g"; value.match(regex("a", flags));`,
			`const a = regex("a") as RegExp; value.match(a);`,
			`declare const a: any; a.match(regex("a"));`,
			`declare const a: never; a.match(regex("a"));`,
			`declare const a: string | undefined; a?.match(regex("a"));`,
			`declare const a: { match(b: unknown): void }; a.match(regex("a"));`,
		].map((code) => declarations + code),
	],
});
