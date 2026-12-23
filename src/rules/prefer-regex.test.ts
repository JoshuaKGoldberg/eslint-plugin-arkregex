import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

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
function suggested(
	code: string,
	output: string,
	messageId:
		| "useRegex"
		| "useRegexComplex"
		| "useRegexSplitAstral"
		| "useRegexUntypedCases" = "useRegex",
) {
	return {
		code,
		errors: [
			{
				messageId: "preferRegex" as const,
				suggestions: [{ messageId, output }],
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
const zeroWidthSpace = "\u200b";

ruleTester.run("prefer-regex", rule, {
	invalid: [
		// Characters that join the one before are kept as escapes before quantifiers and in
		// classes, where they'd look like the whole grapheme was quantified or matched
		...[
			[String.raw`/e\u0301?/`, String.raw`regex("e\u0301?")`],
			[String.raw`/\u2764\uFE0F?/`, String.raw`regex("❤\ufe0f?")`],
			[String.raw`/[e\u0301]/`, String.raw`regex("[e\\u0301]")`],
			// Conjuncts join a consonant to the one before, after a sign that removes its vowel
			[String.raw`/क्ष?/u`, String.raw`regex("क्\u0937?", "u")`],
		].map(([code, output]) => ({
			code: `${importRegex}${code}.exec("");`,
			errors: [{ messageId: "preferRegex" as const }],
			output: `${importRegex}${output}.exec("");`,
		})),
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
import { value } from "./value";
import { regex } from "arkregex";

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

		// What .test() and .exec() give is unused
		{
			code: `${importRegex}/a/.test(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}regex("a").test(value);`,
		},
		// Other uses, which could take its types, as where .test() narrows to never
		suggested(
			`${importRegex}if (/a/.test(value)) value;`,
			`${importRegex}if (regex("a").test(value)) value;`,
		),
		suggested(
			`${importRegex}const first = /(a)/.exec(value)?.[1];`,
			`${importRegex}const first = regex("(a)").exec(value)?.[1];`,
		),
		// .index takes no types from what it matches
		{
			code: `${importRegex}const at = /a/.exec(value)?.index;`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}const at = regex("a").exec(value)?.index;`,
		},
		// arkregex types .input as what it matches
		suggested(
			`${importRegex}const input = /a/.exec(value)?.input;`,
			`${importRegex}const input = regex("a").exec(value)?.input;`,
		),
		suggested(`${importRegex}/a/.exec;`, `${importRegex}regex("a").exec;`),
		suggested(`${importRegex}use(/a/);`, `${importRegex}use(regex("a"));`),
		// Without typed linting, which parameters take any RegExp isn't known
		suggested(
			`${importRegex}declare function check(pattern: string | RegExp): void; check(/a/);`,
			`${importRegex}declare function check(pattern: string | RegExp): void; check(regex("a"));`,
		),
		// arkregex's types split 😀 into halves under quantifiers and in classes it lists
		suggested(
			`${importRegex}/^😀?$/u.exec(value);`,
			`${importRegex}regex("^😀?$", "u").exec(value);`,
			"useRegexSplitAstral",
		),
		suggested(
			`${importRegex}/^[😀😁]$/v.exec(value);`,
			`${importRegex}regex("^[😀😁]$", "v").exec(value);`,
			"useRegexSplitAstral",
		),
		{
			code: `${importRegex}/^😀$/u.exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}regex("^😀$", "u").exec(value);`,
		},
		// arkregex's types list σ and Σ for σ with i, but not ς
		suggested(
			`${importRegex}/^σ$/i.exec(value);`,
			`${importRegex}regex("^σ$", "i").exec(value);`,
			"useRegexUntypedCases",
		),
		suggested(
			`${importRegex}/ǅ/i.exec(value);`,
			`${importRegex}regex("ǅ", "i").exec(value);`,
			"useRegexUntypedCases",
		),
		suggested(
			`${importRegex}value.replace("a", /a/);`,
			`${importRegex}value.replace("a", regex("a"));`,
		),
		{
			code: `${importRegex}const matcher = /a/; matcher.exec(value); matcher.test(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}const matcher = regex("a"); matcher.exec(value); matcher.test(value);`,
		},
		{
			code: `${importRegex}let matcher = /a/; matcher.exec(value);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}let matcher = regex("a"); matcher.exec(value);`,
		},
		suggested(
			`${importRegex}var matcher = /a/; matcher.exec(value);`,
			`${importRegex}var matcher = regex("a"); matcher.exec(value);`,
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

		// Patterns that TypeScript might not be able to infer
		{
			code: `${importRegex}value.match(/first|second|third|fourth|fifth|sixth|seventh/);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}value.match(regex("first|second|third|fourth|fifth|sixth|seventh"));`,
		},
		{
			code: `${importRegex}value.match(/first|second|third|fourth|fifth/i);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}value.match(regex("first|second|third|fourth|fifth", "i"));`,
		},
		// Shapes that are too deep for arkregex's types
		...[
			String.raw`/(ab)(\1\1)\2\2\2/i`,
			// Each escape and run of text takes arkregex's types another step
			// Under i, each character takes one, as do {, } and ] without u or v
			String.raw`/^v1-550e8400-e29b-41d4-a716-446655440000-\d+\.json$/i`,
			String.raw`/^{a}{b}{c}{d}{e}{f}{g}{h}{i}{j}{k}{l}{m}{n}{o}{p}$/`,
			// What capturing groups contain adds to the steps after them, and
			// alternatives add up
			String.raw`/(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)(a\.b\.c)/u`,
			String.raw`/^(\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.)\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.$/`,
			String.raw`/^(?:\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.|\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.\.)$/`,
			String.raw`/a\.b\.c\.d\.e\.f\.g\.h\.i\.j\.k\.l\.m\.n\.o\.p\.q\.r\.s\.t\.u\.v\.w\.x\.y/g`,
			// Chains like this took seconds to count, as each group counted the ones before it again
			String.raw`/(a)(\1\1\1\1\1)(\2\2\2\2\2)(\3\3\3\3\3)(\4\4\4\4\4)(\5\5\5\5\5)(\6\6\6\6\6)(\7\7\7\7\7)(\8\8\8\8\8)(\9\9\9\9\9)(\10\10\10\10\10)(\11\11\11\11\11)/i`,
			String.raw`/(1|2|3|4|abcd)\1\1\1x?/i`,
			String.raw`/(abcd)\1\1\1\1/i`,
			String.raw`/(ab)(?i:\1\1\1\1\1\1\1\1\1)/`,
			String.raw`/^(kk)-(ss)-(ks)(?:-(\w+))?$/iu`,
			String.raw`/^(sm:|md:|lg:|xl:)?(dark:)?(hover:)?(focus:)?(-)?(m|p)([b-t])?-(\d+)$/`,
			String.raw`/^(?i:(?:january|february|march|april|may|june|july|august|september|october|november|december)) (\d+)$/`,
			String.raw`/(\.js|\.jsx|\.ts|\.tsx|\.mjs|\.cjs|\.mts|\.cts|\.json|\.md|\.css|\.scss|\.less|\.html|\.vue|\.yml|\.yaml|\.toml|\.xml|\.svg|\.png|\.jpg)$/`,
			String.raw`/\s(?:\ba\b|\ban\b|\bthe\b|\bof\b|\bin\b|\bon\b|\bat\b|\bto\b|\bby\b|\bor\b|\band\b|\bis\b|\bit\b|\bas\b|\bbe\b|\bso\b|\bif\b|\bno\b)\s/`,
			String.raw`/^(ctrl-)?(alt-)?(shift-)?(meta-)?(cmd-)?(opt-)?(fn-)?(super-)?(hyper-)?(win-)?(\w)$/`,
			String.raw`/^(mon|tue|wed)?-(tue|wed|thu)?-(wed|thu|fri)?-(thu|fri|sat)?-(fri|sat|sun)?$/`,
			String.raw`/(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|(?:a|b))))))))))))/`,
			String.raw`/^(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)\s+(\d+)(px|em|rem|%|vh|vw)$/`,
			String.raw`/^(?!(?:break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try)$)[A-Za-z_$][\\w$]*$/`,
			// cspell:disable-next-line -- the ends of month names
			String.raw`/^(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)$/`,
			String.raw`/d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]d.]/`,
			String.raw`/\\b(?:x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29|x30)\\b/g`,
			String.raw`/a?b?c?d?e?f?g?h?i?j?k?l?m?n?o?p?q?/`,
			String.raw`/a{999}/`,
			String.raw`/(x0|x1|x2|x3|x4|x5|x6|x7|x8|x9|x10|x11|x12|x13|x14|x15|x16|x17|x18|x19|x20|x21|x22|x23|x24|x25|x26|x27|x28|x29)\\1/`,
			// Astral characters take two steps under i, and classes with v one for each two
			`/${"\u{1F600}".repeat(24)}/iu`,
			`/[一丁丂七丄丅丆万丈三上下丌不与丏丐丑丒专且丕世丗丘丙业丛东丝丞丟丠両丢丣两严並丧丨丩个丫丬中丮丯丰丱串丳临丵丶丷丸丹为主丼丽举丿乀乁乂乃乄久乆乇么义乊之乌乍乎乏乐乑乒乓乔乕乖乗乘乙乚乛乜九]/v`,
			// regexp-ast-analysis can't measure some groups with duplicate names
			String.raw`/(?:(?<a>x)|(?<a>yy))(?<b>\k<a>)\k<b>/i`,
		].map((native) => {
			const [, pattern, flags] = /^\/(.*)\/(\w*)$/.exec(native) ?? [];

			return suggested(
				`${importRegex}value.match(${native});`,
				`${importRegex}value.match(regex(${JSON.stringify(pattern)}${flags ? `, "${flags}"` : ""}));`,
				"useRegexComplex",
			);
		}),
		// arkregex's types list every string, as in 7 ** 6 days
		suggested(
			`${importRegex}value.match(/^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$/);`,
			`${importRegex}value.match(regex("^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$"));`,
			"useRegexComplex",
		),
		{
			code: `${importRegex}value.match(/^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$/);`,
			errors: [{ messageId: "preferRegex" }],
			output: `${importRegex}value.match(regex("^(?:mon|tue|wed|thu|fri|sat|sun)-(?:mon|tue|wed|thu|fri|sat|sun)$"));`,
		},
		suggested(
			`${importRegex}value.match(/first|second|third|fourth|fifth|sixth|seventh/i);`,
			`${importRegex}value.match(regex("first|second|third|fourth|fifth|sixth|seventh", "i"));`,
			"useRegexComplex",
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
		reported(`${importRegex}use(RegExp("a", "gg"));`),
		reported(`${importRegex}const b = "b"; use(RegExp(\`a\${b}\`));`),
		reported(`${importRegex}const b = "b"; use(RegExp(String.raw\`a\${b}\`));`),
		reported(`${importRegex}const flags = "g"; use(RegExp("a", flags));`),
		reported(`${importRegex}const flags = "g"; use(RegExp(/a/, flags));`),
		reported(`${importRegex}use(/<\\/script>/);`),
		suggested(
			`${importRegex}use(RegExp("a", undefined));`,
			`${importRegex}use(regex("a"));`,
		),
		suggested(
			`${importRegex}use(RegExp(/a/g, undefined));`,
			`${importRegex}use(regex("a", "g"));`,
		),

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
		unsupported(
			`${importRegex}use(new RegExp("[\\s${zeroWidthSpace}]+"));`,
			"zero-width spaces in classes",
		),
		unsupported(
			`${importRegex}use(/[${zeroWidthSpace}]/);`,
			"zero-width spaces in classes",
		),
		unsupported(
			`${importRegex}use(/x${zeroWidthSpace}/);`,
			"trailing zero-width spaces",
		),
		unsupported(`${importRegex}use(/x\\u200b/);`, "trailing zero-width spaces"),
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
			`import type { Regex } from "arkregex";\nimport { regex } from "arkregex"; use(regex("a"));`,
		),
		suggested(
			`import ark from "arkregex"; use(/a/);`,
			`import ark from "arkregex";\nimport { regex } from "arkregex"; use(regex("a"));`,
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

import { regex } from "arkregex";
// Comment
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

		suggested(
			`// @ts-expect-error
import a from "a"; // a
// @ts-expect-error
import b from "b"; /* b */ // c

/** Description */
export const matcher = /a/;`,
			`// @ts-expect-error
import a from "a"; // a
// @ts-expect-error
import b from "b"; /* b */ // c
import { regex } from "arkregex";

/** Description */
export const matcher = regex("a");`,
		),
		suggested(
			`/** Description */
// @ts-expect-error
export const matcher = /a/ satisfies string;`,
			`import { regex } from "arkregex";
/** Description */
// @ts-expect-error
export const matcher = regex("a") satisfies string;`,
		),
		suggested(
			`#!/usr/bin/env node
export const matcher = /a/;`,
			`#!/usr/bin/env node
import { regex } from "arkregex";
export const matcher = regex("a");`,
		),
		...["// Copyright", "// @ts-nocheck", "/// <reference types='node' />"].map(
			(comment) =>
				suggested(
					`${comment}
export const matcher = /a/;`,
					`${comment}
import { regex } from "arkregex";
export const matcher = regex("a");`,
				),
		),
		suggested(
			`// Copyright
// Licensed under the MIT License.
export const matcher = /a/;`,
			`// Copyright
// Licensed under the MIT License.
import { regex } from "arkregex";
export const matcher = regex("a");`,
		),
		suggested(
			`// Copyright 2026

/** Description */
export const matcher = /a/;`,
			`// Copyright 2026

import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
		),
		suggested(
			`// Copyright 2026

// @ts-expect-error
export const matcher = /a/;`,
			`// Copyright 2026

import { regex } from "arkregex";
// @ts-expect-error
export const matcher = regex("a");`,
		),
		suggested(
			`// Copyright 2026
/** Description */
export const matcher = /a/;`,
			`// Copyright 2026
import { regex } from "arkregex";
/** Description */
export const matcher = regex("a");`,
		),
		suggested(
			`// Copyright 2026
// All rights reserved.
// @ts-expect-error
export const matcher = /a/;`,
			`// Copyright 2026
// All rights reserved.
import { regex } from "arkregex";
// @ts-expect-error
export const matcher = regex("a");`,
		),
		suggested(
			`/**
 * @fileoverview Description
 * @license MIT
 */
export const matcher = /a/;`,
			`/**
 * @fileoverview Description
 * @license MIT
 */
import { regex } from "arkregex";
export const matcher = regex("a");`,
		),
		suggested(
			`"use client"; // why
export const matcher = /a/;`,
			`"use client"; // why
import { regex } from "arkregex";
export const matcher = regex("a");`,
		),
		suggested(
			`/** Gets the copyright. */
export const matcher = /a/;`,
			`import { regex } from "arkregex";
/** Gets the copyright. */
export const matcher = regex("a");`,
		),
		suggested(
			`export * from "./a"; use(/a/);`,
			`import { regex } from "arkregex";\nexport * from "./a"; use(regex("a"));`,
		),
		suggested(
			`export default /a/;`,
			`import { regex } from "arkregex";\nexport default regex("a");`,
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
		`const options = { flags: "" }; parse(options); RegExp("a", options.flags);`,
		`const parts = ["a"]; add(parts); RegExp(parts.join(""));`,
		`const { source } = value; RegExp(source);`,
		`let source = "a"; RegExp(source);`,
		`const source = source; RegExp(source);`,
		`RegExp("a" - "b");`,
		`RegExp(0);`,
		`export const a = (prefix) => new RegExp(\`^\${prefix}\`);`,
		`RegExp(other\`a\`);`,
		`RegExp(String.other\`a\`);`,
		`const String = other; RegExp(String.raw\`a\`);`,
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

// arkregex's types need strictNullChecks, without which they reject character classes
const looseRuleTester = new RuleTester({
	languageOptions: {
		parserOptions: {
			projectService: {
				allowDefaultProject: ["*.ts"],
				defaultProject: fileURLToPath(
					new URL("fixtures/tsconfig.loose.json", import.meta.url),
				),
			},
			tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
		},
	},
});

looseRuleTester.run("prefer-regex without strictNullChecks", rule, {
	invalid: [],
	valid: [`${importRegex}value.split(/[\\s,]+/);`],
});
