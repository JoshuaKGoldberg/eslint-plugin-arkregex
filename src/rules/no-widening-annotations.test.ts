import { rule } from "./no-widening-annotations.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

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
		{
			code: `
import { type Regex, regex } from "arkregex";
const a: Regex = regex("a");
`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import { type Regex, regex } from "arkregex";
const a = regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { type Regex, regex } from "arkregex";
const a: RegExp = regex.as<"a">("a");
`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import { type Regex, regex } from "arkregex";
const a = regex.as<"a">("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { type Regex, regex } from "arkregex";
const a: RegExp = regex("a");
a.test("");
`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import { type Regex, regex } from "arkregex";
const a = regex("a");
a.test("");
`,
						},
					],
				},
			],
		},
		// arkregex's regex type is the same as Regex
		{
			code: `
import { type Regex, regex } from "arkregex";
const a: regex = regex("a");
`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import { type Regex, regex } from "arkregex";
const a = regex("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import * as ark from "arkregex";
const a: ark.Regex = ark.regex("a");
`,
			errors: [
				{
					messageId: "widening",
					suggestions: [
						{
							messageId: "removeAnnotation",
							output: `
import * as ark from "arkregex";
const a = ark.regex("a");
`,
						},
					],
				},
			],
		},
	],
	valid: [
		`const a: RegExp = regex("a");`,
		`
import { regex } from "arkregex";
import { Regex } from "./regex";
const a: Regex = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a: Regex<"a"> = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = /a/;
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = regex.as(source);
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp | undefined = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a: ark.Regex = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a: unknown = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
let a: RegExp = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
let a: RegExp;
`,
		`
import { type Regex, regex } from "arkregex";
export const a: RegExp = regex("a");
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = regex("a");
export { a };
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = regex("a");
export { a as b };
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = regex("a");
export default a;
`,
		`
import { type Regex, regex } from "arkregex";
const a: RegExp = regex("a");
export = a;
`,
	],
});
