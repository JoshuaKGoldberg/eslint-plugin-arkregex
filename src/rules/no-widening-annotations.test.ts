import { rule } from "./no-widening-annotations.ts";
import { ruleTester } from "./ruleTester.ts";

const importRegex = `import { type Regex, regex } from "arkregex"; `;

ruleTester.run("no-widening-annotations", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
const a: RegExp = regex("a");
`,
			errors: [
				{
					column: 10,
					data: { type: "RegExp" },
					endColumn: 16,
					endLine: 3,
					line: 3,
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import { regex } from "arkregex";
const a = regex("a");
`,
						},
					],
				},
			],
		},
		...[
			[`const a: Regex = regex("a");`, `const a = regex("a");`],
			[
				`const a: RegExp = regex.as<"a">("a");`,
				`const a = regex.as<"a">("a");`,
			],
			[
				`const a: RegExp = regex("a"); a.test("");`,
				`const a = regex("a"); a.test("");`,
			],
			// arkregex's regex type is the same as Regex
			[`const a: regex = regex("a");`, `const a = regex("a");`],
		].map(([code, output]) => ({
			code: importRegex + code,
			errors: [
				{
					messageId: "widening" as const,
					suggestions: [
						{
							messageId: "removeAnnotation" as const,
							output: importRegex + output,
						},
					],
				},
			],
		})),
		{
			code: `import * as ark from "arkregex"; const a: ark.Regex = ark.regex("a");`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `import * as ark from "arkregex"; const a = ark.regex("a");`,
						},
					],
				},
			],
		},
	],
	valid: [
		`const a: RegExp = regex("a");`,
		`import { regex } from "arkregex"; import { Regex } from "./regex"; const a: Regex = regex("a");`,
		...[
			`const a = regex("a");`,
			`const a: Regex<"a"> = regex("a");`,
			`const a: RegExp = /a/;`,
			`const a: RegExp = regex.as(source);`,
			`const a: RegExp | undefined = regex("a");`,
			`const a: ark.Regex = regex("a");`,
			`const a: unknown = regex("a");`,
			`let a: RegExp = regex("a");`,
			`let a: RegExp;`,
			`export const a: RegExp = regex("a");`,
			`const a: RegExp = regex("a"); export { a };`,
			`const a: RegExp = regex("a"); export { a as b };`,
			`const a: RegExp = regex("a"); export default a;`,
			`const a: RegExp = regex("a"); export = a;`,
		].map((code) => importRegex + code),
	],
});
