import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import "../ruleTester.ts";
import { rule as preferCharacterClass } from "./prefer-character-class.ts";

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
				code: `import { regex } from "arkregex"; regex("^(?:a|b|c)$", "u");`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
			{
				code: `import { regex } from "arkregex"; regex.as("^(?:a|b|c)$", "u");`,
				errors: [{ messageId: "unexpected" }],
				output: `import { regex } from "arkregex"; regex.as("^(?:[abc])$", "u");`,
			},
		],
		valid: [],
	},
);
