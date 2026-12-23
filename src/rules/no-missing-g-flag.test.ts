import { rule } from "./no-missing-g-flag.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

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
		{
			code: `
import { regex } from "arkregex";
value.replaceAll(regex("a", "i"), "");
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
value.replaceAll(regex.as<"a">("a"), "");
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
value.replaceAll(regex(source), "");
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
value.matchAll(a);
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a") as RegExp;
value.matchAll(a);
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
value.matchAll(regex("a") as RegExp);
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
value.matchAll(regex("a", undefined));
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const flags = "i" as const;
value.matchAll(regex("a", flags));
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = <RegExp>(regex("a")!);
value.matchAll(a);
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a") satisfies RegExp;
value.matchAll(a);
`,
			errors: [{ messageId: "missing" }],
		},
		{
			code: `
import { regex } from "arkregex";
const flags = "i";
value.matchAll(regex("a", flags));
`,
			errors: [{ messageId: "missing" }],
		},
	],
	valid: [
		`value.matchAll(regex("a"));`,
		`
import { regex } from "arkregex";
value.matchAll();
`,
		`
import { regex } from "arkregex";
value.matchAll("a");
`,
		`
import { regex } from "arkregex";
value.match(regex("a"));
`,
		`
import { regex } from "arkregex";
value.replace(regex("a"), "");
`,
		`
import { regex } from "arkregex";
value.matchAll(regex("a", "g"));
`,
		`
import { regex } from "arkregex";
value.matchAll(regex("a", flags));
`,
		`
import { regex } from "arkregex";
value.matchAll(regex(...values));
`,
		`
import { regex } from "arkregex";
const options = { flags: "" };
parse(options);
value.matchAll(regex.as("a", options.flags));
`,
		`
import { regex } from "arkregex";
value.matchAll(other(regex("a")));
`,
		`
import { regex } from "arkregex";
const a = regex("a", "g");
value.matchAll(a);
`,
		`
import { regex } from "arkregex";
let a = regex("a");
value.matchAll(a);
`,
		`
import { regex } from "arkregex";
const { a } = regex("a");
value.matchAll(a);
`,
		`
import { regex } from "arkregex";
const a = /a/;
value.matchAll(a);
`,
		`
import { regex } from "arkregex";
matchAll(regex("a"));
`,
	],
});
