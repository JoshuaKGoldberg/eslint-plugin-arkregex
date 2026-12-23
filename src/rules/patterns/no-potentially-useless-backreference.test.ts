import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-potentially-useless-backreference.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-potentially-useless-backreference", rule, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
var foo = regex("(a+)b\\1");

var foo = regex("(a)?b\\1");
var foo = regex("((a)|c)+b\\2");
`,
			errors: [
				{
					column: 23,
					endColumn: 26,
					line: 5,
					messageId: "potentiallyUselessBackreference",
				},
				{
					column: 27,
					endColumn: 30,
					line: 6,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)?\\1");
`,
			errors: [
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)*\\1");
`,
			errors: [
				{
					column: 12,
					endColumn: 15,
					line: 3,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:(a)|b)\\1");
`,
			errors: [
				{
					column: 17,
					endColumn: 20,
					line: 3,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:(a)|b)+\\1");
`,
			errors: [
				{
					column: 18,
					endColumn: 21,
					line: 3,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:([\\q{a}])|b)\\1", "v");
`,
			errors: [
				{
					column: 24,
					endColumn: 27,
					line: 3,
					messageId: "potentiallyUselessBackreference",
				},
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("()\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a*)(?:a|\\1)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a)+\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=(a))\\1");
`,
		String.raw`
import { regex } from "arkregex";
regex("([\\q{a}])\\1", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("(a+)b|\\1");
`,
	],
});
