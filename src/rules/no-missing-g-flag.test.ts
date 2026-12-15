import { rule } from "./no-missing-g-flag.ts";
import { ruleTester } from "./ruleTester.ts";

const importRegex = `import { regex } from "arkregex"; `;

ruleTester.run("no-missing-g-flag", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
value.matchAll(regex("a"));
`,
			errors: [
				{
					column: 16,
					data: { method: "matchAll" },
					endColumn: 26,
					endLine: 3,
					line: 3,
					messageId: "missing",
				},
			],
		},
		...[
			`value.replaceAll(regex("a", "i"), "");`,
			`value.replaceAll(regex.as<"a">("a"), "");`,
			`value.replaceAll(regex(source), "");`,
			`const a = regex("a"); value.matchAll(a);`,
			`const a = regex("a") as RegExp; value.matchAll(a);`,
			`value.matchAll(regex("a") as RegExp);`,
			`value.matchAll(regex("a", undefined));`,
			`const flags = "i" as const; value.matchAll(regex("a", flags));`,
			`const a = <RegExp>(regex("a")!); value.matchAll(a);`,
			`const a = regex("a") satisfies RegExp; value.matchAll(a);`,
			`const flags = "i"; value.matchAll(regex("a", flags));`,
		].map((code) => ({
			code: importRegex + code,
			errors: [{ messageId: "missing" as const }],
		})),
	],
	valid: [
		`value.matchAll(regex("a"));`,
		...[
			`value.matchAll();`,
			`value.matchAll("a");`,
			`value.match(regex("a"));`,
			`value.replace(regex("a"), "");`,
			`value.matchAll(regex("a", "g"));`,
			`value.matchAll(regex("a", flags));`,
			`value.matchAll(regex(...values));`,
			`const options = { flags: "" }; parse(options); value.matchAll(regex.as("a", options.flags));`,
			`value.matchAll(other(regex("a")));`,
			`const a = regex("a", "g"); value.matchAll(a);`,
			`let a = regex("a"); value.matchAll(a);`,
			`const { a } = regex("a"); value.matchAll(a);`,
			`const a = /a/; value.matchAll(a);`,
			`matchAll(regex("a"));`,
		].map((code) => importRegex + code),
	],
});
