import { createRuleTester } from "./ruleTester.ts";
import { rule } from "./valid-as-types.ts";

const ruleTester = createRuleTester();

ruleTester.run("valid-as-types", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { flags: "g" }>("a", "i");
`,
			errors: [
				{
					column: 24,
					data: { actual: "g", expected: "i" },
					endColumn: 27,
					endLine: 3,
					line: 3,
					messageId: "flags",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a">("a", "g");
`,
			errors: [{ data: { actual: "", expected: "g" }, messageId: "flags" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<string, { flags: "i" }>(source, "g");
`,
			errors: [{ data: { actual: "i", expected: "g" }, messageId: "flags" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a">("(a)");
`,
			errors: [{ data: { actual: 0, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { captures: ["a", "b"] }>("(a)");
`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		// Groups don't depend on flags, so they're checked when flags aren't known
		{
			code: `
import { regex } from "arkregex";
declare const flags: string;
regex.as<"a", { captures: ["a", "b"] }>("(a)", flags);
`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"] | ["a", "b"] }>("(a)");
`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { captures: readonly ["a", "b"] }>("(a)");
`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { "flags": "g" }>("a", "i");
`,
			errors: [{ data: { actual: "g", expected: "i" }, messageId: "flags" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"] }>("(?<b>a)");
`,
			errors: [{ data: { names: "b" }, messageId: "missingNames" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"]; names: { c: "a" } }>("(?<b>a)");
`,
			errors: [
				{ data: { names: "b" }, messageId: "missingNames" },
				{ data: { names: "c" }, messageId: "unknownNames" },
			],
		},
	],
	valid: [
		`regex.as<"a">("(a)");`,
		`
import { regex } from "arkregex";
regex.as("(a)", "g");
`,
		`
import { regex } from "arkregex";
regex.as<"a">();
`,
		`
import { regex } from "arkregex";
regex.as<"a">("a");
`,
		`
import { regex } from "arkregex";
regex.as<"a">("a", flags);
`,
		`
import { regex } from "arkregex";
regex.as<"a">(...values);
`,
		`
import { regex } from "arkregex";
regex.as<"a">("(");
`,
		`
import { regex } from "arkregex";
regex.as<"a", {}>("a");
`,
		`
import { regex } from "arkregex";
regex.as<"a", Context>("(a)", "g");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { [key: string]: never }>("(a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { flags: Flags }>("a", "g");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { flags: "ig" }>("a", "gi");
`,
		`
import { regex } from "arkregex";
regex.as<string, { captures: [string] }>(source);
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"] }>("(a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"] | ["b"] }>("(a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: string[] }>("(a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: readonly string[] }>("(a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"]; names: { "b": "a" } }>("(?<b>a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: [...string[]] }>("(a)(b)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: [...rest: string[]] }>("(a)(b)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"]; names: { b: "a" } }>("(?<b>a)");
`,
		`
import { regex } from "arkregex";
regex.as<"a", { captures: ["a"]; names: Names }>("(?<b>a)");
`,
		`
import { regex } from "arkregex";
regex.as<
	"a",
	{ captures: ["a", undefined] | [undefined, "a"]; names: { b: "a" } }
>("(?<b>a)|(?<b>c)");
`,
	],
});
