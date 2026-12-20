import { ruleTester } from "./ruleTester.ts";
import { rule } from "./valid-as-types.ts";

const importRegex = `import { regex } from "arkregex"; `;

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
			code: `${importRegex}regex.as<"a">("a", "g");`,
			errors: [{ data: { actual: "", expected: "g" }, messageId: "flags" }],
		},
		{
			code: `${importRegex}regex.as<string, { flags: "i" }>(source, "g");`,
			errors: [{ data: { actual: "i", expected: "g" }, messageId: "flags" }],
		},
		{
			code: `${importRegex}regex.as<"a">("(a)");`,
			errors: [{ data: { actual: 0, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `${importRegex}regex.as<"a", { captures: ["a", "b"] }>("(a)");`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		// Groups don't depend on flags, so they're checked when flags aren't known
		{
			code: `${importRegex}declare const flags: string; regex.as<"a", { captures: ["a", "b"] }>("(a)", flags);`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `${importRegex}regex.as<"a", { captures: ["a"] | ["a", "b"] }>("(a)");`,
			errors: [
				{
					data: { actual: 2, expected: 1 },
					messageId: "captures",
				},
			],
		},
		{
			code: `${importRegex}regex.as<"a", { captures: readonly ["a", "b"] }>("(a)");`,
			errors: [{ data: { actual: 2, expected: 1 }, messageId: "captures" }],
		},
		{
			code: `${importRegex}regex.as<"a", { "flags": "g" }>("a", "i");`,
			errors: [{ data: { actual: "g", expected: "i" }, messageId: "flags" }],
		},
		{
			code: `${importRegex}regex.as<"a", { captures: ["a"] }>("(?<b>a)");`,
			errors: [{ data: { names: "b" }, messageId: "missingNames" }],
		},
		{
			code: `${importRegex}regex.as<"a", { captures: ["a"]; names: { c: "a" } }>("(?<b>a)");`,
			errors: [
				{ data: { names: "b" }, messageId: "missingNames" },
				{ data: { names: "c" }, messageId: "unknownNames" },
			],
		},
	],
	valid: [
		`regex.as<"a">("(a)");`,
		...[
			`regex.as("(a)", "g");`,
			`regex.as<"a">();`,
			`regex.as<"a">("a");`,
			`regex.as<"a">("a", flags);`,
			`regex.as<"a">(...values);`,
			`regex.as<"a">("(");`,
			`regex.as<"a", {}>("a");`,
			`regex.as<"a", Context>("(a)", "g");`,
			`regex.as<"a", { [key: string]: never }>("(a)");`,
			`regex.as<"a", { flags: Flags }>("a", "g");`,
			`regex.as<"a", { flags: "ig" }>("a", "gi");`,
			`regex.as<string, { captures: [string] }>(source);`,
			`regex.as<"a", { captures: ["a"] }>("(a)");`,
			`regex.as<"a", { captures: ["a"] | ["b"] }>("(a)");`,
			`regex.as<"a", { captures: string[] }>("(a)");`,
			`regex.as<"a", { captures: readonly string[] }>("(a)");`,
			`regex.as<"a", { captures: ["a"]; names: { "b": "a" } }>("(?<b>a)");`,
			`regex.as<"a", { captures: [...string[]] }>("(a)(b)");`,
			`regex.as<"a", { captures: [...rest: string[]] }>("(a)(b)");`,
			`regex.as<"a", { captures: ["a"]; names: { b: "a" } }>("(?<b>a)");`,
			`regex.as<"a", { captures: ["a"]; names: Names }>("(?<b>a)");`,
			`regex.as<"a", { captures: ["a", undefined] | [undefined, "a"]; names: { b: "a" } }>("(?<b>a)|(?<b>c)");`,
		].map((code) => importRegex + code),
	],
});
