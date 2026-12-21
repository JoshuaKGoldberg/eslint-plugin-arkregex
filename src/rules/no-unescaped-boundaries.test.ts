import { rule } from "./no-unescaped-boundaries.ts";
import { ruleTester } from "./ruleTester.ts";

const importRegex = `import { regex } from "arkregex"; `;

ruleTester.run("no-unescaped-boundaries", rule, {
	invalid: [
		// Assertions can't be quantified, so \\b+ would be a syntax error
		...['"\\b+", "u"', '"x\\b{2}"', '"\\b" + "*"'].map((args) => ({
			code: `${importRegex}regex(${args});`,
			errors: [{ messageId: "unescaped" as const, suggestions: [] }],
		})),
		{
			code: `${importRegex}const source = "\\ba"; regex.as(\`x\${source}\`);`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `${importRegex}const source = "\\\\ba"; regex.as(\`x\${source}\`);`,
						},
					],
				},
			],
		},
		// Owned variables
		{
			code: `${importRegex}const source = "\\ba"; regex(source);`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `${importRegex}const source = "\\\\ba"; regex(source);`,
						},
					],
				},
			],
		},
		// Assertions take arkregex's types more steps, past TypeScript's limit here
		{
			code: `${importRegex}regex("\\bselect\\b|\\bfrom\\b|\\bwhere\\b|\\bjoin\\b|\\binner\\b|\\bouter\\b|\\bleft\\b|\\bright\\b|\\bgroup\\b|\\border\\b|\\bby\\b|\\bhaving\\b|\\blimit\\b|\\boffset\\b|\\bunion\\b|\\binsert\\b|\\bupdate\\b|\\bdelete\\b|\\binto\\b|\\bvalues\\b");`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		// Type arguments would need the same change
		{
			code: `${importRegex}regex<"\\ba">("\\ba");`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: `${importRegex}regex.as<"x">("\\ba");`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: `${importRegex}regex.as<"x">("\\\\ba");`,
						},
					],
				},
			],
		},
		// An edit would make this a type error
		{
			code: `${importRegex}regex('\\ba' satisfies '\\ba');`,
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
		...[
			["regex.as<string>(`\\b`);", "regex.as<string>(`\\\\b`);"],
			["regex('\\b' + 'a');", "regex('\\\\b' + 'a');"],
			["regex(`a\r\n${a}\\b\r\n`);", "regex(`a\r\n${a}\\\\b\r\n`);"],
			["regex('[a]\\b');", "regex('[a]\\\\b');"],
			["regex('\\\\[\\b');", "regex('\\\\[\\\\b');"],
			["regex('a' + '\\b');", "regex('a' + '\\\\b');"],
			["regex(`${a}\\b`);", "regex(`${a}\\\\b`);"],
			["regex('\\ba' as const);", "regex('\\\\ba' as const);"],
			["regex('\\ba'!);", "regex('\\\\ba'!);"],
			["regex(<string>'\\ba');", "regex(<string>'\\\\ba');"],
			["regex('\\ba' satisfies string);", "regex('\\\\ba' satisfies string);"],
		].map(([code, output]) => ({
			code: importRegex + code,
			errors: [
				{
					messageId: "unescaped" as const,
					suggestions: [
						{
							messageId: "escapeBoundary" as const,
							output: importRegex + output,
						},
					],
				},
			],
		})),
	],
	valid: [
		// Variables used elsewhere aren't only patterns
		`${importRegex}const text = "\\ba"; regex(text); console.log(text);`,
		`regex("\\b");`,
		...[
			`regex();`,
			`regex(0);`,
			`regex("\\\\b");`,
			`regex("[\\b]");`,
			`regex("[" + "\\b" + "]");`,
			`regex("\\x08");`,
			`regex(String.raw\`\\b\`);`,
			`regex(source);`,
		].map((code) => importRegex + code),
	],
});
