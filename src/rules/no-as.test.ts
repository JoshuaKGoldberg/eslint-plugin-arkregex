import { rule } from "./no-as.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-as", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"a">("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as(unknown);
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex as re } from "arktype";
re.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import * as ark from "arkregex";
ark.regex.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex["as"]("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex[\`as\`]("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as!("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
const f = regex.as;
f("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as.call(null, "a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
const { as } = regex;
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex!.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import * as ark from "arkregex";
ark!.regex.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import * as ark from "arkregex";
(ark as any).regex.as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
(regex as typeof regex).as("a");
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
const { as } = regex!;
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
let as;
({ as } = regex);
`,
			errors: [{ messageId: "as" }],
		},
		{
			code: `
import { regex } from "arkregex";
function f({ as } = regex) {}
`,
			errors: [{ messageId: "as" }],
		},
		// Imports with string names
		{
			code: `
import { "regex" as re } from "arkregex";
re.as("a");
`,
			errors: [{ messageId: "as" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a");
`,
		`
import { regex } from "other";
regex.as("a");
`,
		`
import { regex } from "arkregex";
other.as("a");
`,
		`
import { regex } from "arkregex";
regex.raw;
`,
		`
import { regex } from "arkregex";
const { as } = other;
`,
	],
});
