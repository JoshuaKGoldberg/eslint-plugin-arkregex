import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-lazy-ends.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-lazy-ends", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
/* exported a */
const a = regex("a??")
a.test(str)
`,
			errors: [
				{
					column: 18,
					endColumn: 21,
					line: 4,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output: `
import { regex } from "arkregex";
/* exported a */
const a = regex("(?:)")
a.test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
/* exported a */
const a = regex("a?")
a.test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a??").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output: `
import { regex } from "arkregex";
regex("(?:)").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a?").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a*?").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output: `
import { regex } from "arkregex";
regex("(?:)").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a*").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a+?").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 11,
					line: 3,
					messageId: "uselessQuantifier",
					suggestions: [
						{
							messageId: "suggestRemoveQuantifier",
							output: `
import { regex } from "arkregex";
regex("a").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a+").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{3,7}?").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 15,
					line: 3,
					messageId: "uselessRange",
					suggestions: [
						{
							messageId: "suggestRange",
							output: `
import { regex } from "arkregex";
regex("a{3}").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a{3,7}").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a{3,}?").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 14,
					line: 3,
					messageId: "uselessRange",
					suggestions: [
						{
							messageId: "suggestRange",
							output: `
import { regex } from "arkregex";
regex("a{3}").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a{3,}").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:a|b(c+?))").test(str)
`,
			errors: [
				{
					column: 15,
					endColumn: 18,
					line: 3,
					messageId: "uselessQuantifier",
					suggestions: [
						{
							messageId: "suggestRemoveQuantifier",
							output: `
import { regex } from "arkregex";
regex("(?:a|b(c))").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("(?:a|b(c+))").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a(?:c|ab+?)?").test(str)
`,
			errors: [
				{
					column: 15,
					endColumn: 18,
					line: 3,
					messageId: "uselessQuantifier",
					suggestions: [
						{
							messageId: "suggestRemoveQuantifier",
							output: `
import { regex } from "arkregex";
regex("a(?:c|ab)?").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
regex("a(?:c|ab+)?").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("[\\\\s\\\\S]*?")\nfoo.exec(str)\n',
			errors: [
				{
					column: 20,
					endColumn: 30,
					line: 8,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("(?:)")\nfoo.exec(str)\n',
						},
						{
							messageId: "suggestMakeGreedy",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("[\\\\s\\\\S]*")\nfoo.exec(str)\n',
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|}]??", "v").test(str)
`,
			errors: [
				{
					column: 8,
					endColumn: 20,
					line: 3,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output: `
import { regex } from "arkregex";
regex("(?:)", "v").test(str)
`,
						},
						{
							messageId: "suggestMakeGreedy",
							output: String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|}]?", "v").test(str)
`,
						},
					],
				},
			],
		},
		{
			code: '\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("[\\\\s\\\\S]*?")\nfoo.exec(str)\n',
			errors: [
				{
					column: 20,
					endColumn: 30,
					line: 8,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("(?:)")\nfoo.exec(str)\n',
						},
						{
							messageId: "suggestMakeGreedy",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2713 GOOD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\n/* \u2717 BAD */\nconst foo = regex("[\\\\s\\\\S]*")\nfoo.exec(str)\n',
						},
					],
				},
			],
			options: [{ ignorePartial: true }],
		},
		{
			code: '\nimport { regex } from "arkregex";\n/* \u2717 BAD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\nconst foo = regex("[\\\\s\\\\S]*?")\nfoo.exec(str)\n',
			errors: [
				{
					column: 20,
					endColumn: 30,
					line: 4,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2717 BAD */\nconst any = regex("(?:)").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\nconst foo = regex("[\\\\s\\\\S]*?")\nfoo.exec(str)\n',
						},
						{
							messageId: "suggestMakeGreedy",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2717 BAD */\nconst any = regex("[\\\\s\\\\S]*").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\nconst foo = regex("[\\\\s\\\\S]*?")\nfoo.exec(str)\n',
						},
					],
				},
				{
					column: 20,
					endColumn: 30,
					line: 7,
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestRemoveElement",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2717 BAD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\nconst foo = regex("(?:)")\nfoo.exec(str)\n',
						},
						{
							messageId: "suggestMakeGreedy",
							output:
								'\nimport { regex } from "arkregex";\n/* \u2717 BAD */\nconst any = regex("[\\\\s\\\\S]*?").source;\nconst pattern = regex(`<script(\\\\s${any})?>(${any})<\\/script>`, "g");\n\nconst foo = regex("[\\\\s\\\\S]*")\nfoo.exec(str)\n',
						},
					],
				},
			],
			options: [{ ignorePartial: false }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("a+?b*").test(str)
`,
		`
import { regex } from "arkregex";
regex("a??(?:ba+?|c)*").test(str)
`,
		`
import { regex } from "arkregex";
regex("ba*?$").test(str)
`,
		`
import { regex } from "arkregex";
regex("a??")
`,
		`
import { regex } from "arkregex";
regex("a{3}?").test(str)
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{ab}]?", "v").test(str)
`,
	],
});
