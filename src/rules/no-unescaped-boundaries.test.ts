import { rule } from "./no-unescaped-boundaries.ts";
import { ruleTester } from "./ruleTester.ts";

const importRegex = `import { regex } from "arkregex"; `;

ruleTester.run("no-unescaped-boundaries", rule, {
	invalid: [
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
