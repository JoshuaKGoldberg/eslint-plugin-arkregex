import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule } from "./prefer-regex.ts";
import "./ruleTester.ts";

// Testers in one file share a project service, so this one, whose tsconfig leaves
// strict unset, which TypeScript 6 turns on, is in its own file
const ruleTester = new RuleTester({
	languageOptions: {
		parserOptions: {
			projectService: {
				allowDefaultProject: ["*.ts"],
				defaultProject: fileURLToPath(
					new URL("fixtures/tsconfig.default.json", import.meta.url),
				),
			},
			tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
		},
	},
});

ruleTester.run("prefer-regex with TypeScript's default strict", rule, {
	invalid: [
		{
			code: `import { regex } from "arkregex";
export const value = "abc".replace(/abc/, "");`,
			errors: [{ messageId: "preferRegex" }],
			output: `import { regex } from "arkregex";
export const value = "abc".replace(regex("abc"), "");`,
		},
	],
	valid: [],
});
