import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";

import { rule as noAs } from "./no-as.ts";
import "./ruleTester.ts";
import { rule as noWideningAnnotations } from "./no-widening-annotations.ts";
import { rule as preferExec } from "./prefer-exec.ts";

// Without strictNullChecks, arkregex's types reject character classes, so these rules would push
// code onto wrong types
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

looseRuleTester.run("no-as without strictNullChecks", noAs, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex.as("^[a-z]+$", "u");
`,
	],
});

looseRuleTester.run(
	"no-widening-annotations without strictNullChecks",
	noWideningAnnotations,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
const identifier: RegExp = regex("^\\w+$", "u");
`,
		],
	},
);

looseRuleTester.run("prefer-exec without strictNullChecks", preferExec, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
declare const value: string;
value.match(regex("^v(\\d+)$", "u"));
`,
	],
});
