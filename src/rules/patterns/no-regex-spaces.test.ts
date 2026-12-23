import { createRuleTester } from "../ruleTester.ts";
import { rule } from "./no-regex-spaces.ts";

const ruleTester = createRuleTester();

ruleTester.run("no-regex-spaces", rule, {
	invalid: [
		{
			code: `import { regex } from "arkregex"; regex("a  b");`,
			errors: [{ column: 43, endColumn: 45, messageId: "spaces" }],
			output: `import { regex } from "arkregex"; regex("a {2}b");`,
		},
		{
			code: `import { regex } from "arkregex"; regex("a   ");`,
			errors: [{ messageId: "spaces" }],
			output: `import { regex } from "arkregex"; regex("a {3}");`,
		},
		{
			code: `import { regex } from "arkregex"; regex("a   +");`,
			errors: [{ messageId: "spaces" }],
			output: `import { regex } from "arkregex"; regex("a {2} +");`,
		},
		{
			code: `import { regex } from "arkregex"; regex("  a|b  ");`,
			errors: [{ messageId: "spaces" }, { messageId: "spaces" }],
			// Each fix adds a step for arkregex's types, so they take a pass each
			output: [
				`import { regex } from "arkregex"; regex(" {2}a|b  ");`,
				`import { regex } from "arkregex"; regex(" {2}a|b {2}");`,
			],
		},
		{
			code: `import { regex } from "arkregex"; regex("(  )");`,
			errors: [{ messageId: "spaces" }],
			output: `import { regex } from "arkregex"; regex("( {2})");`,
		},
		{
			code: 'import { regex } from "arkregex"; regex(`a  b`);',
			errors: [{ messageId: "spaces" }],
			output: null,
		},
	],
	valid: [
		`import { regex } from "arkregex"; regex("a b");`,
		`import { regex } from "arkregex"; regex("a {3}b");`,
		`import { regex } from "arkregex"; regex("[  ]");`,
		`import { regex } from "arkregex"; regex("a \\x20b");`,
		`import { regex } from "arkregex"; regex("a\\x20\\x20b");`,
		`import { regex } from "arkregex"; regex("a " + " b");`,
		`regex("a  b");`,
	],
});
