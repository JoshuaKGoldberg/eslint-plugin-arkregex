import { rule } from "./no-as.ts";
import { ruleTester } from "./ruleTester.ts";

ruleTester.run("no-as", rule, {
	invalid: [
		`import { regex } from "arkregex"; regex.as("a");`,
		`import { regex } from "arkregex"; regex.as<"a">("a");`,
		`import { regex } from "arkregex"; regex.as(unknown);`,
		`import { regex as re } from "arktype"; re.as("a");`,
		`import * as ark from "arkregex"; ark.regex.as("a");`,
		`import { regex } from "arkregex"; regex["as"]("a");`,
		'import { regex } from "arkregex"; regex[`as`]("a");',
		`import { regex } from "arkregex"; regex.as!("a");`,
		`import { regex } from "arkregex"; const f = regex.as; f("a");`,
		`import { regex } from "arkregex"; regex.as.call(null, "a");`,
		`import { regex } from "arkregex"; const { as } = regex;`,
		`import { regex } from "arkregex"; regex!.as("a");`,
		`import * as ark from "arkregex"; ark!.regex.as("a");`,
		`import * as ark from "arkregex"; (ark as any).regex.as("a");`,
		`import { regex } from "arkregex"; (regex as typeof regex).as("a");`,
		`import { regex } from "arkregex"; const { as } = regex!;`,
		`import { regex } from "arkregex"; let as; ({ as } = regex);`,
		`import { regex } from "arkregex"; function f({ as } = regex) {}`,
	].map((code) => ({ code, errors: [{ messageId: "as" as const }] })),
	valid: [
		`import { regex } from "arkregex"; regex("a");`,
		`import { regex } from "other"; regex.as("a");`,
		`import { regex } from "arkregex"; other.as("a");`,
		`import { regex } from "arkregex"; regex.raw;`,
		`import { regex } from "arkregex"; const { as } = other;`,
	],
});
