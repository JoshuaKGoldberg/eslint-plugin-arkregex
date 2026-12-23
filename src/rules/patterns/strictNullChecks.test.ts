import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import "../ruleTester.ts";
import { rule as matchAny } from "./match-any.ts";
import { rule as noUselessCharacterClass } from "./no-useless-character-class.ts";
import { rule as noUselessNonCapturingGroup } from "./no-useless-non-capturing-group.ts";
import { rule as preferCharacterClass } from "./prefer-character-class.ts";
import { rule as preferSetOperation } from "./prefer-set-operation.ts";
import { rule as requireUnicodeRegexp } from "./require-unicode-regexp.ts";

// Without strictNullChecks, arkregex rejects character classes in regex()
const looseRuleTester = new RuleTester({
	languageOptions: {
		parserOptions: {
			projectService: {
				allowDefaultProject: ["*.ts"],
				defaultProject: fileURLToPath(
					new URL("../fixtures/tsconfig.loose.json", import.meta.url),
				),
			},
			tsconfigRootDir: fileURLToPath(new URL("../../..", import.meta.url)),
		},
	},
});

looseRuleTester.run(
	"prefer-character-class without strictNullChecks",
	preferCharacterClass,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex.as("^(?:a|b|c)$", "u");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex.as("^(?:[abc])$", "u");
`,
			},
		],
		// Its advice can't be followed, so it isn't given
		valid: [
			`
import { regex } from "arkregex";
regex("^(?:a|b|c)$", "u");
`,
			// Negated classes of characters are accepted, but don't let classes in
			`
import { regex } from "arkregex";
regex("[^,](?:a|b|c)");
`,
		],
	},
);

looseRuleTester.run(
	"prefer-set-operation without strictNullChecks",
	preferSetOperation,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("(?!a)\\w", "v");
`,
		],
	},
);

// It accepts negated classes of escapes, as in [^\s], but not with u or v
looseRuleTester.run(
	"require-unicode-regexp without strictNullChecks",
	requireUnicodeRegexp,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("^[^\\]a]+$");
`,
				errors: [{ messageId: "require" }],
				output: String.raw`
import { regex } from "arkregex";
regex("^[^\\]a]+$", "u");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("^[^@]+$");
`,
				errors: [{ messageId: "require" }],
				output: `
import { regex } from "arkregex";
regex("^[^@]+$", "u");
`,
			},
		],
		// The u flag would make arkregex reject these classes, so it isn't advised
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("^[^\\s@]+$");
`,
			String.raw`
import { regex } from "arkregex";
regex("<[^\\n]*>", "g");
`,
		],
	},
);

looseRuleTester.run("match-any without strictNullChecks", matchAny, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("a[^]b");
`,
	],
});

looseRuleTester.run(
	"no-useless-character-class without strictNullChecks",
	noUselessCharacterClass,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("[{]a");
`,
				errors: [{ messageId: "unexpectedCharacterClassWith" }],
				output: String.raw`
import { regex } from "arkregex";
regex("\\{a");
`,
			},
		],
		valid: [],
	},
);

looseRuleTester.run(
	"no-useless-non-capturing-group without strictNullChecks",
	noUselessNonCapturingGroup,
	{
		invalid: [
			// Fixes don't add to why it rejects patterns, even if it already does
			{
				code: `
import { regex } from "arkregex";
regex("[a](?:b)");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex("[a]b");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("a{(?:b)");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex("a{b");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("[^-](?:b)");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex("[^-]b");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("[^a](?:b)", "v");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex("[^a]b", "v");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("[^](?:b)", "v");
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
regex("[^]b", "v");
`,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[\\w--\\d](?:b)", "v");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("[\\w--\\d]b", "v");
`,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}(?:b)", "u");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("\\p{ASCII}b", "u");
`,
			},
		],
		valid: [],
	},
);
