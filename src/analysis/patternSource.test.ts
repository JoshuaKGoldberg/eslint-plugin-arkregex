import { rule as noUselessFlag } from "../rules/patterns/no-useless-flag.ts";
import { rule as preferD } from "../rules/patterns/prefer-d.ts";
import { ruleTester } from "../rules/ruleTester.ts";

ruleTester.run("pattern sources", preferD, {
	invalid: [
		// How regex() is imported and called
		[
			String.raw`import { regex } from "arktype"; regex("[0-9]");`,
			String.raw`import { regex } from "arktype"; regex("\\d");`,
		],
		[
			String.raw`import { regex as re } from "arkregex"; re("[0-9]");`,
			String.raw`import { regex as re } from "arkregex"; re("\\d");`,
		],
		[
			String.raw`import * as ark from "arkregex"; ark.regex("[0-9]");`,
			String.raw`import * as ark from "arkregex"; ark.regex("\\d");`,
		],
		[
			String.raw`import { regex } from "arkregex"; regex.as("[0-9]");`,
			String.raw`import { regex } from "arkregex"; regex.as("\\d");`,
		],
		[
			"import { regex } from \"arkregex\"; regex.as<`${number}`>('[0-9]');",
			"import { regex } from \"arkregex\"; regex.as<`${number}`>('\\\\d');",
		],

		// How the pattern is written
		[
			String.raw`import { regex } from "arkregex"; const digit = "[0-9]"; regex(digit);`,
			String.raw`import { regex } from "arkregex"; const digit = "\\d"; regex(digit);`,
		],
		[
			String.raw`import { regex } from "arkregex"; regex("a" + "[0-9]");`,
			String.raw`import { regex } from "arkregex"; regex("a" + "\\d");`,
		],
		[
			String.raw`import { regex } from "arkregex"; const a = "a"; regex(a + "[0-9]" + a);`,
			String.raw`import { regex } from "arkregex"; const a = "a"; regex(a + "\\d" + a);`,
		],
		...[
			String.raw`\n`,
			String.raw`\v\f\r\t\0`,
			String.raw`\x61`,
			String.raw`\u0061`,
			String.raw`\u{1f600}`,
			String.raw`\'\"\a`,
			String.raw`\\\\`,
			"\\\n",
			"\\\r\n",
			"👍",
		].map((before) => [
			`import { regex } from "arkregex"; regex("${before}[0-9]");`,
			`import { regex } from "arkregex"; regex("${before}\\\\d");`,
		]),
	].map(([code, output]) => ({
		code,
		errors: [{ messageId: "unexpected" as const }],
		output,
	})),
	valid: [
		`new RegExp("[0-9]");`,
		`/[0-9]/;`,
		`regex("[0-9]");`,
		`import { regex } from "other"; regex("[0-9]");`,
		`import { regex } from "arkregex"; { const regex = RegExp; regex("[0-9]"); }`,
		`import { regex } from "arkregex"; regex(unknown);`,
		`import { regex } from "arkregex"; regex("[0-9]" + unknown);`,
		`import { regex } from "arkregex"; regex("[0-9", "u");`,
		`import { regex } from "arkregex"; regex();`,
		`import { regex } from "arkregex"; regex(...["[0-9]"]);`,
	],
});

ruleTester.run("withheld fixes", preferD, {
	invalid: [
		// The pattern isn't in a string literal
		'import { regex } from "arkregex"; regex(`[0-9]`);',

		// The range is in multiple strings
		`import { regex } from "arkregex"; regex("[0-" + "9]");`,

		// The variable is used elsewhere
		`import { regex } from "arkregex"; const a = "[0-9]"; regex(a); log(a);`,
		`import { regex } from "arkregex"; export const a = "[0-9]"; regex(a);`,

		// The types of groups could become wrong
		`import { regex } from "arkregex"; regex.as<string, { captures: [string] }>("([0-9])");`,
	].map((code) => ({
		code,
		errors: [{ messageId: "unexpected" as const }],
		output: null,
	})),
	valid: [],
});

ruleTester.run("flags", noUselessFlag, {
	invalid: [
		{
			code: `import { regex } from "arkregex"; regex("1", "i");`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `import { regex } from "arkregex"; regex("1", "");`,
		},
		{
			code: `import { regex } from "arkregex"; regex.as<"1", { flags: "i" }>("1", "i");`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
	],
	valid: [
		`import { regex } from "arkregex"; regex("a", "i");`,
		`import { regex } from "arkregex"; regex("1", flags);`,
	],
});
