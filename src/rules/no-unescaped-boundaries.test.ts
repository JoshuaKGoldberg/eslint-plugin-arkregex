import { rule } from "./no-unescaped-boundaries.ts";
import { createRuleTester } from "./ruleTester.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-unescaped-boundaries", rule, {
	invalid: [
		// Assertions can't be quantified, so \\b+ would be a syntax error
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\b+", "u");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("x\b{2}");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\b" + "*");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
const source = "\\ba";
regex.as(\`x\${source}\`);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `
import { regex } from "arkregex";
const source = "\\\\ba";
regex.as(\`x\${source}\`);
`,
						},
					],
				},
			],
		},
		// Owned variables
		{
			code: String.raw`
import { regex } from "arkregex";
const source = "\ba";
regex(source);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
const source = "\\ba";
regex(source);
`,
						},
					],
				},
			],
		},
		// Assertions take arkregex's types more steps, past TypeScript's limit here
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"\bselect\b|\bfrom\b|\bwhere\b|\bjoin\b|\binner\b|\bouter\b|\bleft\b|\bright\b|\bgroup\b|\border\b|\bby\b|\bhaving\b|\blimit\b|\boffset\b|\bunion\b|\binsert\b|\bupdate\b|\bdelete\b|\binto\b|\bvalues\b",
);
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		// Type arguments would need the same change
		{
			code: String.raw`
import { regex } from "arkregex";
regex<"\ba">("\ba");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as<"x">("\ba");
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex.as<"x">("\\ba");
`,
						},
					],
				},
			],
		},
		// An edit would make this a type error
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\ba' satisfies '\ba');
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("\\bfoo\\b");
`,
			errors: [
				{
					column: 7,
					endColumn: 16,
					endLine: 3,
					line: 3,
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `
import { regex } from "arkregex";
regex("\\\\bfoo\\\\b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<string>(\`\\b\`);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `
import { regex } from "arkregex";
regex.as<string>(\`\\\\b\`);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\b' + 'a');
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('\\b' + 'a');
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a\r
\${a}\\b\r
\`);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `
import { regex } from "arkregex";
regex(\`a\r
\${a}\\\\b\r
\`);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('[a]\b');
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('[a]\\b');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\\[\b');
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('\\[\\b');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('a' + '\b');
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('a' + '\\b');
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`\${a}\\b\`);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `
import { regex } from "arkregex";
regex(\`\${a}\\\\b\`);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\ba' as const);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('\\ba' as const);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\ba'!);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('\\ba'!);
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex(<string>'\ba');
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex(<string>'\\ba');
`,
						},
					],
				},
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('\ba' satisfies string);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex('\\ba' satisfies string);
`,
						},
					],
				},
			],
		},
		// Flags that aren't known
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\ba", flags);
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex("\\ba", flags);
`,
						},
					],
				},
			],
		},
		// Patterns that aren't valid
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\b(");
`,
			errors: [{ messageId: "unescaped" }],
		},
	],
	valid: [
		// Variables used elsewhere aren't only patterns
		String.raw`
import { regex } from "arkregex";
const text = "\ba";
regex(text);
console.log(text);
`,
		`regex("\\b");`,
		`
import { regex } from "arkregex";
regex();
`,
		`
import { regex } from "arkregex";
regex(0);
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\b]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[" + "\b" + "]");
`,
		String.raw`
import { regex } from "arkregex";
regex("\x08");
`,
		`
import { regex } from "arkregex";
regex(String.raw\`\\b\`);
`,
		`
import { regex } from "arkregex";
regex(source);
`,
	],
});
