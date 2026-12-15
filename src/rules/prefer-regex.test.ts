import { rule } from "./prefer-regex.ts";
import { ruleTester } from "./ruleTester.ts";

/** A pattern that's reported without any change to make. */
function reported(
	code: string,
	messageId: "dynamic" | "preferRegex" = "preferRegex",
) {
	return { code, errors: [{ messageId, suggestions: null }], output: null };
}

/** A pattern that's reported with a suggestion. */
function suggested(code: string, output: string) {
	return {
		code,
		errors: [
			{
				messageId: "preferRegex" as const,
				suggestions: [{ messageId: "useRegex" as const, output }],
			},
		],
		output: null,
	};
}

function unsupported(code: string, syntax: string) {
	return {
		code,
		errors: [
			{
				data: { syntax },
				messageId: "unsupported" as const,
				suggestions: null,
			},
		],
		output: null,
	};
}

const importRegex = `import { regex } from "arkregex";\n`;

ruleTester.run("prefer-regex", rule, {
	invalid: [
		// Safe uses, which are fixed
		{
			code: `
import { value } from "./value";

value.match(/a+/g);
`,
			errors: [
				{
					column: 13,
					endColumn: 18,
					endLine: 4,
					line: 4,
					messageId: "preferRegex",
				},
			],
			output: `
import { regex } from "arkregex";
import { value } from "./value";

value.match(regex("a+", "g"));
`,
		},
		...["matchAll", "replace", "replaceAll", "search", "split"].map(
			(method) => ({
				code: `${importRegex}value.${method}(/a/g, "");`,
				errors: [{ messageId: "preferRegex" as const }],
				output: `${importRegex}value.${method}(regex("a", "g"), "");`,
			}),
		),
		{
			code: `${importRegex}/a/.exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}regex("a").exec(value);`,
		},
		{
			code: `${importRegex}const matcher = /a/; matcher.exec(value); value.replace(matcher, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}const matcher = regex("a"); matcher.exec(value); value.replace(matcher, "");`,
		},
		{
			code: `${importRegex}new RegExp("a").exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}regex("a").exec(value);`,
		},

		// Other uses, which could introduce never types
		suggested(
			`${importRegex}/a/.test(value);`,
			`${importRegex}regex("a").test(value);`,
		),
		suggested(`${importRegex}/a/.exec;`, `${importRegex}regex("a").exec;`),
		suggested(`${importRegex}use(/a/);`, `${importRegex}use(regex("a"));`),
		suggested(
			`${importRegex}value.replace("a", /a/);`,
			`${importRegex}value.replace("a", regex("a"));`,
		),
		suggested(
			`${importRegex}const matcher = /a/; matcher.exec(value); matcher.test(value);`,
			`${importRegex}const matcher = regex("a"); matcher.exec(value); matcher.test(value);`,
		),
		suggested(
			`${importRegex}let matcher = /a/; matcher.exec(value);`,
			`${importRegex}let matcher = regex("a"); matcher.exec(value);`,
		),
		suggested(
			`${importRegex}const matcher: RegExp = /a/; matcher.exec(value);`,
			`${importRegex}const matcher: RegExp = regex("a"); matcher.exec(value);`,
		),
		suggested(
			`${importRegex}export const matcher = /a/;`,
			`${importRegex}export const matcher = regex("a");`,
		),
		suggested(
			`${importRegex}const matcher = /a/; export { matcher };`,
			`${importRegex}const matcher = regex("a"); export { matcher };`,
		),
		suggested(
			`${importRegex}const { source } = /a/;`,
			`${importRegex}const { source } = regex("a");`,
		),

		// Ways to write patterns
		suggested(
			`${importRegex}use(new RegExp("a\\\\d", "ig"));`,
			`${importRegex}use(regex("a\\\\d", "gi"));`,
		),
		suggested(
			`${importRegex}use(RegExp('a'));`,
			`${importRegex}use(regex('a'));`,
		),
		suggested(
			`${importRegex}use(RegExp(\`a\`));`,
			`${importRegex}use(regex(\`a\`));`,
		),
		suggested(
			`${importRegex}use(RegExp(String.raw\`\\d\`));`,
			`${importRegex}use(regex("\\\\d"));`,
		),
		suggested(
			`${importRegex}use(RegExp("\\\\/"));`,
			`${importRegex}use(regex("/"));`,
		),
		suggested(
			`${importRegex}use(new RegExp(/a/gi));`,
			`${importRegex}use(regex("a", "gi"));`,
		),
		suggested(
			`${importRegex}use(new RegExp(/a/gi, "u"));`,
			`${importRegex}use(regex("a", "u"));`,
		),
		suggested(
			`${importRegex}use(new RegExp(/a/gi, ""));`,
			`${importRegex}use(regex("a"));`,
		),
		suggested(
			`${importRegex}use(/"\\/\\x2e\\n/);`,
			`${importRegex}use(regex("\\"/\\\\.\\n"));`,
		),
		suggested(
			`${importRegex}function get() { return/a/; }`,
			`${importRegex}function get() { return regex("a"); }`,
		),
		reported(`${importRegex}use(RegExp("a" + "b"));`),
		reported(`${importRegex}const source = "a"; use(RegExp(source));`),
		reported(`${importRegex}use(RegExp(/* comment */ "a"));`),
		reported(`${importRegex}use(RegExp("("));`),

		// Likely mistakes that shouldn't be hidden
		reported(`${importRegex}use(RegExp("\\ba\\b"));`),
		reported(`${importRegex}use(/\\p{L}/);`),
		suggested(
			`${importRegex}use(RegExp("[\\b]"));`,
			`${importRegex}use(regex("[\\b]"));`,
		),

		// Patterns that arkregex's types reject
		unsupported(`${importRegex}use(/a^b/);`, "^ in the middle of a pattern"),
		unsupported(`${importRegex}use(/a$b/);`, "$ in the middle of a pattern"),
		unsupported(`${importRegex}use(/[]/);`, "empty character classes"),
		unsupported(`${importRegex}use(/(?=a)*/);`, "quantified lookaheads"),
		unsupported(`${importRegex}use(/\\1(a)/);`, "references to later groups"),
		unsupported(
			`${importRegex}use(/(a\\1)/);`,
			"references to the group they're in",
		),
		unsupported(
			`${importRegex}use(/[0-9]/v);`,
			"classes of only digit ranges with the v flag",
		),
		suggested(
			`${importRegex}use(/a$\\n^b/m);`,
			`${importRegex}use(regex("a$\\n^b", "m"));`,
		),

		// Existing imports
		suggested(
			`import { regex as re } from "arkregex"; use(/a/);`,
			`import { regex as re } from "arkregex"; use(re("a"));`,
		),
		suggested(
			`import { regex } from "arktype"; use(/a/);`,
			`import { regex } from "arktype"; use(regex("a"));`,
		),
		suggested(
			`import * as ark from "arkregex"; use(/a/);`,
			`import * as ark from "arkregex"; use(ark.regex("a"));`,
		),
		suggested(
			`import { type Regex } from "arkregex"; use(/a/);`,
			`import { regex, type Regex } from "arkregex"; use(regex("a"));`,
		),
		suggested(
			`import type { Regex } from "arkregex"; use(/a/);`,
			`import { regex } from "arkregex";\nimport type { Regex } from "arkregex"; use(regex("a"));`,
		),
		suggested(
			`import ark from "arkregex"; use(/a/);`,
			`import { regex } from "arkregex";\nimport ark from "arkregex"; use(regex("a"));`,
		),
		{
			...suggested(
				`import { type } from "arktype"; use(/a/);`,
				`import { regex, type } from "arktype"; use(regex("a"));`,
			),
			options: [{ importSource: "arktype" }],
		},
		{
			...suggested(
				`export const matcher = /a/;`,
				`import { regex } from "arktype";\nexport const matcher = regex("a");`,
			),
			options: [{ importSource: "arktype" }],
		},

		// New imports
		suggested(
			`#!/usr/bin/env node
// License
"use strict";

// Comment
export const matcher = /a/;`,
			`#!/usr/bin/env node
// License
"use strict";

// Comment
import { regex } from "arkregex";
export const matcher = regex("a");`,
		),
		suggested(
			`/** Description */
export const matcher = /a/;`,
			`import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
		),
		suggested(
			`/** @file */

export const matcher = /a/;`,
			`/** @file */

import { regex } from "arkregex";
export const matcher = regex("a");`,
		),

		// Names that are already used
		reported(`const regex = 0; export const matcher = /a/;`),
		reported(`export const matcher = (regex) => /a/;`),
		reported(`export const matcher = () => /a/; regex();`),
		reported(`${importRegex}use((regex) => /a/);`),
		reported(
			`import * as ark from "arkregex"; export const matcher = (ark) => /a/;`,
		),

		// Files that might not be modules
		reported(`use(/a/);`),
		reported(`module.exports = /a/;`),

		// Dynamic patterns
		{
			...reported(`use(new RegExp(source));`, "dynamic"),
			options: [{ checkDynamic: true }],
		},
		{
			...reported(`use(RegExp("a", flags));`, "dynamic"),
			options: [{ checkDynamic: true }],
		},
		{
			...reported(`use(RegExp(...values));`, "dynamic"),
			options: [{ checkDynamic: true }],
		},
	],
	valid: [
		`${importRegex}regex("a");`,
		`${importRegex}regex.as("a");`,
		`new RegExp(source);`,
		`new RegExp("a", flags);`,
		`new RegExp();`,
		`RegExp;`,
		`other("a");`,
		`"a";`,
		`import { RegExp } from "./regexp"; new RegExp("a");`,
		{
			code: `RegExp();`,
			options: [{ checkDynamic: true }],
		},
	],
});
