import * as parser from "@typescript-eslint/parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule } from "./no-never-narrowing.ts";
import { createTypedRuleTester } from "./typedRuleTester.ts";

const typedRuleTester = createTypedRuleTester();

typedRuleTester.run("no-never-narrowing", rule, {
	invalid: [
		// Patterns that only sometimes have g or y, which don't always match the same strings
		{
			code: `
import { regex } from "arkregex";
declare const value: "a";
declare const global: boolean;
const pattern = regex("^a$", global ? "g" : "");
if (!pattern.test(value)) {
	value;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: "a";
declare const global: boolean;
const pattern = regex("^a$", global ? "g" : "");
if (pattern.exec(value) === null) {
	value;
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: "a";
declare const global: boolean;
const pattern = regex("^a$", global ? "y" : "i");
if (!pattern.test(value)) {
	value;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: "a";
declare const global: boolean;
const pattern = regex("^a$", global ? "y" : "i");
if (pattern.exec(value) === null) {
	value;
}
`,
						},
					],
				},
			],
		},
		// Lookarounds and modifiers are run in the engine on short strings
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "ab";
if (!regex("\\b(?=\\w{3})(?=a)", "").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "ab";
if (regex("\\b(?=\\w{3})(?=a)", "").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
if (!regex("(?=ab)(?=a)", "").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
if (regex("(?=ab)(?=a)", "").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "\n";
if (!regex("^(?-s:.)$", "s").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "\n";
if (regex("^(?-s:.)$", "s").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "b";
if (!regex("^(?!b)[ab]$", "v").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "b";
if (regex("^(?!b)[ab]$", "v").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		// The engine could take exponential time on these, so they're matched in linear time
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!";
if (!regex("^(?:a|a)*$").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!";
if (regex("^(?:a|a)*$").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!";
if (!regex("^(?:a+)+$").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!";
if (regex("^(?:a+)+$").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (!regex("\\\\w").test(value)) {
	console.log(value.length);
}
`,
			errors: [
				{
					column: 6,
					data: { value: "value" },
					endColumn: 30,
					endLine: 4,
					line: 4,
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
if (regex("\\\\w").exec(value) === null) {
	console.log(value.length);
}
`,
						},
					],
				},
			],
		},

		// Branches where the test failed
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value)) {
} else {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.exec(value) !== null) {
} else {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.test(value) ? 0 : value.length;`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.exec(value) !== null ? 0 : value.length;`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
!word.test(value) ? value.length : 0;`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.exec(value) === null ? value.length : 0;`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
!word.test(value) && value.length;`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.exec(value) === null && value.length;`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.test(value) || value.length;`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.exec(value) !== null || value.length;`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
while (!word.test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
while (word.exec(value) === null) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (other && !word.test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (other && word.exec(value) === null) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value) || other) {
} else {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.exec(value) !== null || other) {
} else {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value) === false) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if ((word.exec(value) !== null) === false) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (true !== word.test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (true !== (word.exec(value) !== null)) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!!!word.test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!!(word.exec(value) === null)) {
	value.length;
}
`,
						},
					],
				},
			],
		},

		// Statements after the branch where the test passed
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.test(value)) return;
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.exec(value) !== null) return;
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.test(value)) {
		return;
	}
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.exec(value) !== null) {
		return;
	}
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.test(value)) throw new Error();
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.exec(value) !== null) throw new Error();
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.test(value)) {
		if (other) {
			return;
		} else {
			throw new Error();
		}
	}
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function check(value: string) {
	if (word.exec(value) !== null) {
		if (other) {
			return;
		} else {
			throw new Error();
		}
	}
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (const value of values) {
	if (word.test(value)) {
		continue;
	}
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (const value of values) {
	if (word.exec(value) !== null) {
		continue;
	}
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
switch (other) {
	case true:
		if (word.test(value)) break;
		value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
switch (other) {
	case true:
		if (word.exec(value) !== null) break;
		value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value)) {
	throw new Error();
}
value.length;
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.exec(value) !== null) {
	throw new Error();
}
value.length;
`,
						},
					],
				},
			],
		},

		// Other values
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const object = { value };
if (!word.test(object.value)) {
	object.value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const object = { value };
if (word.exec(object.value) === null) {
	object.value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!word.test(value)) {
	console.log({ value });
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.exec(value) === null) {
	console.log({ value });
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
const matcher = regex("^a$", "g");
if (!matcher.test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
const matcher = regex("^a$", "g");
if (matcher.exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},

		// Functions whose inferred type predicates are never
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => !word.test(line));`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => word.exec(line) === null);`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => line.length > 0 && !word.test(line));`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => line.length > 0 && word.exec(line) === null);`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => word.test(line) === false);`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => (word.exec(line) !== null) === false);`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter(function (line) {
	return !word.test(line);
});
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter(function (line) {
	return word.exec(line) === null;
});
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function isBlank(line: string) {
	return !word.test(line);
}
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function isBlank(line: string) {
	return word.exec(line) === null;
}
`,
						},
					],
				},
			],
		},

		// Other control flow, patterns and receivers
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (x === "") {
		return;
	} else if (word.test(x)) {
		return;
	}
	x.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (x === "") {
		return;
	} else if (word.exec(x) !== null) {
		return;
	}
	x.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (x !== "") {
		if (word.test(x)) {
			return;
		}
	} else {
		return;
	}
	x.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (x !== "") {
		if (word.exec(x) !== null) {
			return;
		}
	} else {
		return;
	}
	x.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	while (word.test(x)) {
		x = x.slice(1);
	}
	x.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	while (word.exec(x) !== null) {
		x = x.slice(1);
	}
	x.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	do {
		x = x.slice(1);
	} while (word.test(x));
	x.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	do {
		x = x.slice(1);
	} while (word.exec(x) !== null);
	x.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (; !word.test(value);) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (; word.exec(value) === null;) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (; word.test(value);) {}
value.length;
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (; word.exec(value) !== null;) {}
value.length;
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
{
	if (word.test(value)) {
		throw new Error();
	}
}
value.length;
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
{
	if (word.exec(value) !== null) {
		throw new Error();
	}
}
value.length;
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
label: if (word.test(value)) {
	throw new Error();
}
value.length;
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
label: if (word.exec(value) !== null) {
	throw new Error();
}
value.length;
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function fail(): never {
	throw new Error();
}
if (word.test(value)) fail();
value.length;
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function fail(): never {
	throw new Error();
}
if (word.exec(value) !== null) fail();
value.length;
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (word.test(x)) {
		return;
		function a() {}
	}
	x.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (word.exec(x) !== null) {
		return;
		function a() {}
	}
	x.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	static {
		if (word.test(value)) {
			throw new Error();
		}
		value.length;
	}
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	static {
		if (word.exec(value) !== null) {
			throw new Error();
		}
		value.length;
	}
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
namespace A {
	if (word.test(value)) {
		throw new Error();
	}
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
namespace A {
	if (word.exec(value) !== null) {
		throw new Error();
	}
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value) || value.length > 3) {
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.exec(value) !== null || value.length > 3) {
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
use((word.test(value) || value.length > 3) ? 1 : 0);`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
use((word.exec(value) !== null || value.length > 3) ? 1 : 0);`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const all = { a: regex("\\w"), b: regex("\\d", "i") };
declare const key: "a" | "b";
if (!all[key].test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const all = { a: regex("\\w"), b: regex("\\d", "i") };
declare const key: "a" | "b";
if (all[key].exec(value) === null) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f<T extends typeof word>(a: T) {
	if (!a.test(value)) {
		value.length;
	}
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f<T extends typeof word>(a: T) {
	if (a.exec(value) === null) {
		value.length;
	}
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
const matcher = regex("^a$", "y");
if (!matcher.test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
const matcher = regex("^a$", "y");
if (matcher.exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	b = regex("^a$", "g");
	c(a: "a") {
		if (!this.b.test(a)) {
			a;
		}
	}
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	b = regex("^a$", "g");
	c(a: "a") {
		if (this.b.exec(a) === null) {
			a;
		}
	}
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
if (!regex("^(?!a)a$").test(a)) {
	a;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
if (regex("^(?!a)a$").exec(a) === null) {
	a;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!(other ? word : regex("a")).test(value)) {
	value.length;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if ((other ? word : regex("a")).exec(value) === null) {
	value.length;
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
async function f() {
	if (!(await Promise.resolve(word)).test(value)) {
		value.length;
	}
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
async function f() {
	if ((await Promise.resolve(word)).exec(value) === null) {
		value.length;
	}
}
`,
						},
					],
				},
			],
		},

		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return !word.test(line);
});
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return word.exec(line) === null;
});
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return!word.test(line);
});
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return word.exec(line) === null;
});
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return ! // comment
	word.test(line);
});
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	return ( // comment
	word.exec(line) === null);
});
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.find((line) => !word.test(line));`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.find((line) => word.exec(line) === null);`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	b(line: string) {
		return !word.test(line);
	}
}
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	b(line: string) {
		return word.exec(line) === null;
	}
}
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare function memo<T extends (...values: any[]) => any>(a: T): T;
memo((line: string) => !word.test(line));
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare function memo<T extends (...values: any[]) => any>(a: T): T;
memo((line: string) => word.exec(line) === null);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a = {
	b(line: string) {
		return !word.test(line);
	},
};
`,
			errors: [
				{
					messageId: "neverPredicate",
					suggestions: [
						{
							messageId: "useExec",
							output: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a = {
	b(line: string) {
		return word.exec(line) === null;
	},
};
`,
						},
					],
				},
			],
		},
		// Loose comparisons
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (regex(".").test(value) != true) {
	value;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
if ((regex(".").exec(value) !== null) != true) {
	value;
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (regex(".").test(value) == false) {
	value;
}
`,
			errors: [
				{
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
if ((regex(".").exec(value) !== null) == false) {
	value;
}
`,
						},
					],
				},
			],
		},
	],
	valid: [
		// Patterns that never have g or y
		`
import { regex } from "arkregex";
declare const value: "a";
declare const global: boolean;
const pattern = regex("^a$", global ? "i" : "");
if (!pattern.test(value)) {
	value;
}
`,
		`
declare const value: string;
if (!/a/.test(value)) {
	value.length;
}
`,

		// The value isn't used
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.test(value);`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.test();`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
word.exec(value);`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value)) {
	value.length;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!word.test(value)) {
	throw new Error();
}
value.length;
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!word.test(value)) {
	({ value: 0 }).value;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value)) {
	other;
}
value.length;
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value) && other) {
} else {
	value.length;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const result = word.test(value);
if (!result) {
	other;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (word.test(value) == null) {
	other;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
for (; word.test(value);) {
	value.length;
}
`,
		// The value isn't narrowed to never
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!regex("^a").test(value)) {
	value.length;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: string | undefined;
if (!word.test(a!)) {
	a;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const matcher: RegExp = word;
if (!matcher.test(value)) {
	value.length;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (!word.test(value.trim())) {
	value.trim();
}
`,
		// Something else already narrowed it
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
if (typeof value !== "string") {
	if (!word.test(value)) {
		value;
	}
}
`,
		// All possible strings match
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a" | "b";
if (!regex("^(a|b)$").test(a)) {
	a;
}
`,
		// Patterns that would be unsafe to run, which are left to the types
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
if (!regex("(?<!b)(?<=a)").test(a)) {
	a;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "YES";
if (!regex("^(?i:yes|no)$").test(a)) {
	a;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "x\ny";
if (!regex("^x(?s:.)y$").test(a)) {
	a;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "hello world";
if (!regex("^(?:\\w+\\s?)+$").test(a)) {
	a;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const a: "a";
const r = regex.as<"a">("^a$", "x" as any);
if (!r.test(a)) {
	a;
}
`,
		// Other causes of never, and correct ones
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string, k: "a") {
	if (!word.test(x)) {
		if (k !== "a") {
			k;
		}
	}
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const o: { value: never };
if (!word.test(value)) {
	o.value;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(d: "l" | "r") {
	if (word.test(d)) {
		other;
	}
	if (d === "l") return;
	if (d === "r") return;
	d;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: string) {
	if (!regex("^a").test(x)) {
		if (typeof x !== "string") {
			x;
		}
	}
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line): line is never => !word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(d: string) {
	if (other) {
		if (word.test(d)) return;
	}
	if (typeof d === "string") return;
	d;
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => !word.test(value) && typeof line !== "string");`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function f(x: "left" | "right") {
	if (!word.test(x)) {
		x;
	}
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
class A {
	b = regex("^a$");
	c(a: "a") {
		if (!this.b.test(a)) {
			a;
		}
	}
}
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
switch (true) {
	case word.test(value):
		break;
	default:
		value.length;
}
`,
		// Functions whose type predicates aren't used
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.some((line) => !word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.findIndex((line) => !word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const isBlank: (line: string) => boolean = (line) => !word.test(line);`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
function a(b?: (line: string) => boolean) {}
a((line) => !word.test(line));
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: { b?: (line: string) => boolean } = { b: (line) => !word.test(line) };`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: { b(line: string): boolean } = {
	b(line) {
		return !word.test(line);
	},
};
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: { b?: (line: string) => boolean } = {
	b(line) {
		return !word.test(line);
	},
};
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: Record<string, (line: string) => boolean> = {
	b(line) {
		return !word.test(line);
	},
};
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: string | { b?(line: string): boolean } = {
	b(line) {
		return !word.test(line);
	},
};
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: { b?(line: string): boolean; c: 0 } | { c: 1 } = {
	b(line) {
		return !word.test(line);
	},
	c: 0,
};
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
Promise.resolve("a").then((line) => !word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
const a: { b: (line: string) => boolean } = { b: (line) => !word.test(line) };`,
		// Other functions named test
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
declare const guard: { test(a: string): a is string };
if (!guard.test(value)) {
	value.length;
}
`,
		// Functions that don't return never
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => !!word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line): boolean => !word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => !word.test(line) || other);`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.filter((line) => {
	!word.test(line);
	return true;
});
`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.map((line) => [!word.test(line)]);`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.map((line) => -word.test(line));`,
		String.raw`
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\w");
values.map((line) => word.test(line) > other);`,
		`
import { regex } from "arkregex";
declare const value: string;
if (regex(".").test(value) > false) {
	value;
}
`,
		// Conditions that only give one of a choice of values
		`
import { regex } from "arkregex";
declare const value: string;
declare const check: boolean;
if (check ? regex(".").test(value) : false) {
	value;
}
`,
		`
import { regex } from "arkregex";
declare const value: string;
for (; ; regex(".").test(value)) {
	value;
}
`,
		// Functions that return the test
		`
import { regex } from "arkregex";
declare const value: string;
export function check(text: string) {
	return regex(".").test(text);
}
`,
		// Methods with names that aren't known
		`
import { regex } from "arkregex";
declare const name: string;
declare function use(checks: Record<string, (value: string) => boolean>): void;
use({
	[name](value) {
		return !regex(".").test(value);
	},
});
`,
		`
import { regex } from "arkregex";
declare function use(checks: { check(value: string): boolean }): void;
use({
	["che" + "ck"](value) {
		return !regex(".").test(value);
	},
});
`,
	],
});

// Parsers don't have to list the keys of every type of node
const looseKeysRuleTester = new RuleTester({
	languageOptions: {
		parser: {
			...parser,
			parseForESLint(
				...parameters: Parameters<typeof parser.parseForESLint>
			): ReturnType<typeof parser.parseForESLint> {
				const result = parser.parseForESLint(...parameters);

				return {
					...result,
					visitorKeys: { ...result.visitorKeys, Identifier: undefined },
				};
			},
		},
		parserOptions: {
			projectService: { allowDefaultProject: ["*.ts"] },
			tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
		},
	},
});

looseKeysRuleTester.run("no-never-narrowing without some keys", rule, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
declare const other: string;
declare const value: string;
if (!regex(".").test(value)) {
	other;
}
`,
	],
});
