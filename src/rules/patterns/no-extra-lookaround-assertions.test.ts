import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-extra-lookaround-assertions.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-extra-lookaround-assertions", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("Java(?=Scrip(?=t))", "u"), 'Type'))
`,
			errors: [
				{ column: 53, endColumn: 58, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("Java(?=Script)", "u"), 'Type'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("(?<=(?<=J)ava)Script", "u"), ''))
`,
			errors: [
				{ column: 45, endColumn: 51, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("(?<=Java)Script", "u"), ''))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScript Java JavaRuntime'.replace(regex("Java(?!Scrip(?=t))", "gu"), 'Python'))
`,
			errors: [
				{ column: 70, endColumn: 75, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScript Java JavaRuntime'.replace(regex("Java(?!Script)", "gu"), 'Python'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScript TypeScript ActionScript'.replace(regex("(?<!(?<=J)ava)Script", "gu"), 'ScriptCompiler'))
`,
			errors: [
				{ column: 69, endColumn: 75, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScript TypeScript ActionScript'.replace(regex("(?<!Java)Script", "gu"), 'ScriptCompiler'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=Script(?=Checker|Linter))", "gu"), 'Type'))
`,
			errors: [
				{
					column: 78,
					endColumn: 96,
					line: 3,
					messageId: "canBeConvertedIntoGroup",
				},
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=Script(?:Checker|Linter))", "gu"), 'Type'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=Script(?=(?:Check|Lint)er))", "gu"), 'Type'))
`,
			errors: [
				{ column: 78, endColumn: 98, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=Script(?:Check|Lint)er)", "gu"), 'Type'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('ESLint JSLint TSLint'.replace(regex("(?<=(?<=J|T)S)Lint", "gu"), '-Runtime'))
`,
			errors: [
				{
					column: 55,
					endColumn: 63,
					line: 3,
					messageId: "canBeConvertedIntoGroup",
				},
			],
			output: `
import { regex } from "arkregex";
console.log('ESLint JSLint TSLint'.replace(regex("(?<=(?:J|T)S)Lint", "gu"), '-Runtime'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=Script(?=Checker)|Script(?=Linter))", "gu"), 'Type'))
`,
			errors: [
				{ column: 78, endColumn: 89, line: 3, messageId: "canBeInlined" },
				{ column: 96, endColumn: 106, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('JavaScriptChecker JavaScriptLinter'.replace(regex("Java(?=ScriptChecker|ScriptLinter)", "gu"), 'Type'))
`,
		},
		{
			code: `
import { regex } from "arkregex";
console.log('ESLint JSLint TSLint'.replace(regex("(?<=(?<=J)S|(?<=T)S)Lint", "gu"), '-Runtime'))
`,
			errors: [
				{ column: 55, endColumn: 61, line: 3, messageId: "canBeInlined" },
				{ column: 63, endColumn: 69, line: 3, messageId: "canBeInlined" },
			],
			output: `
import { regex } from "arkregex";
console.log('ESLint JSLint TSLint'.replace(regex("(?<=JS|TS)Lint", "gu"), '-Runtime'))
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("Java(?=Scrip(?=[\\q{t}]))", "v"), 'Type'))
`,
			errors: [
				{ column: 53, endColumn: 65, line: 3, messageId: "canBeInlined" },
			],
			output: String.raw`
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("Java(?=Scrip[\\q{t}])", "v"), 'Type'))
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("Java(?=Script)", "u"), 'Type'))
`,
		`
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("(?<=Java)Script", "u"), ''))
`,
		String.raw`
import { regex } from "arkregex";
console.log('JavaScript'.replace(regex("(?<=[\\q{Java}])Script", "v"), ''))
`,
	],
});
