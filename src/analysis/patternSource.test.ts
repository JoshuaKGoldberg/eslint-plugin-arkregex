import { describe, expect, it } from "vitest";

import { rule as noDupeDisjunctions } from "../rules/patterns/no-dupe-disjunctions.ts";
import { rule as noUselessCharacterClass } from "../rules/patterns/no-useless-character-class.ts";
import { rule as noUselessFlag } from "../rules/patterns/no-useless-flag.ts";
import { rule as preferD } from "../rules/patterns/prefer-d.ts";
import { rule as requireUnicodeRegexp } from "../rules/patterns/require-unicode-regexp.ts";
import { createRuleTester } from "../rules/ruleTester.ts";
import { getSplitAstral } from "./patternSource.ts";

const ruleTester = createRuleTester();

ruleTester.run("pattern sources", preferD, {
	invalid: [
		// How regex() is imported and called
		{
			code: `
import { regex } from "arktype";
regex("[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arktype";
regex("\\d");
`,
		},
		{
			code: `
import { regex as re } from "arkregex";
re("[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex as re } from "arkregex";
re("\\d");
`,
		},
		{
			code: `
import * as ark from "arkregex";
ark.regex("[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import * as ark from "arkregex";
ark.regex("\\d");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex.as("[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex.as("\\d");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<\`\${number}\`>('[0-9]');
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex.as<\`\${number}\`>('\\\\d');
`,
		},
		// How the pattern is written
		{
			code: `
import { regex } from "arkregex";
const digit = "[0-9]";
regex(digit);
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const digit = "\\d";
regex(digit);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a" + "[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a" + "\\d");
`,
		},
		{
			code: `
import { regex } from "arkregex";
const a = "a";
regex(a + "[0-9]" + a);
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const a = "a";
regex(a + "\\d" + a);
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\n[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\n\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\v\f\r\t\0[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\v\f\r\t\0\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\x61[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\x61\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\u0061[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\u0061\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\u{1f600}[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\u{1f600}\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\'\"\a[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\'\"\a\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\\\[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\\\\\d");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"\
[0-9]",
);
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex(
	"\
\\d",
);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("\\\r
[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("\\\r
\\\\d");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("👍[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("👍\\d");
`,
		},
	],
	valid: [
		`new RegExp("[0-9]");`,
		`/[0-9]/;`,
		`regex("[0-9]");`,
		`
import { regex } from "other";
regex("[0-9]");
`,
		`
import { regex } from "arkregex";
{
	const regex = RegExp;
	regex("[0-9]");
}
`,
		`
import { regex } from "arkregex";
regex(unknown);
`,
		`
import { regex } from "arkregex";
regex("[0-9]" + unknown);
`,
		`
import { regex } from "arkregex";
regex("[0-9", "u");
`,
		`
import { regex } from "arkregex";
regex();
`,
		`
import { regex } from "arkregex";
regex(...["[0-9]"]);
`,
	],
});

ruleTester.run("withheld fixes", preferD, {
	invalid: [
		// The pattern isn't in a string literal
		{
			code: `
import { regex } from "arkregex";
regex(\`[0-9]\`);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// The range is in multiple strings
		{
			code: `
import { regex } from "arkregex";
regex("[0-" + "9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// The variable is used elsewhere
		{
			code: `
import { regex } from "arkregex";
const a = "[0-9]";
regex(a);
log(a);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
export const a = "[0-9]";
regex(a);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// The types of groups could become wrong
		{
			code: `
import { regex } from "arkregex";
regex.as<string, { captures: [string] }>("([0-9])");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("flags", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("1", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex("1");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<"1", { flags: "i" }>("1", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		// Fixes to flags also write the pattern, so they need it to be a string literal
		{
			code: `
import { regex } from "arkregex";
regex(\`1\`, "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		// Patterns at the limit of arkregex's types, which only i, u and v change
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d", "gm");
`,
			errors: [{ messageId: "uselessMultilineFlag" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d", "g");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d\\d", "gi");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a", "i");
`,
		`
import { regex } from "arkregex";
regex("1", flags);
`,
	],
});

ruleTester.run("flags that aren't string literals", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a", \`g\`);
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("replacements", noUselessCharacterClass, {
	invalid: [],
	valid: [
		// Without the class, the escape would be invalid with the u flag
		String.raw`
import { regex } from "arkregex";
regex("[\\-]", "u");
`,
	],
});

ruleTester.run("raw templates", noDupeDisjunctions, {
	invalid: [
		// Surrogates that aren't in pairs, at the end
		{
			code: `
import { regex } from "arkregex";
regex(String.raw\`a|\ud83d|\ud83d\`);
`,
			errors: [{ column: 22, endColumn: 23, line: 3, messageId: "duplicate" }],
		},
	],
	valid: [],
});

describe(getSplitAstral, () => {
	it.each([
		["\u{1f600}?", "u", ["quantifier \u{1f600}?"]],
		["[\u{1f600}]", "u", ["class [\u{1f600}]"]],
		["[0-9\\d\u{1f600}]+", "v", ["class [0-9\\d\u{1f600}]"]],
	])("finds splits in %s with flags: %s", (pattern, flags, expected) => {
		expect(getSplitAstral(pattern, flags)).toEqual(expected);
	});

	it.each([
		["a?", "u"],
		["\u{1f600}", "u"],
		["\u{1f600}?", ""],

		// Classes arkregex types as string
		["[^\u{1f600}]", "u"],
		["[a-z\u{1f600}]", "u"],
		["[0-\u{1f600}\u{1f601}]", "u"],
		["[\\w\u{1f600}]", "u"],
		["[\\D\u{1f600}]", "u"],
		["[\\x41\u{1f600}]", "u"],
		["[[\u{1f600}]--a]", "v"],

		// Patterns that aren't valid
		["(\u{1f600}?", "u"],
	])("finds none in %s with flags: %s", (pattern, flags) => {
		expect(getSplitAstral(pattern, flags)).toEqual([]);
	});
});
