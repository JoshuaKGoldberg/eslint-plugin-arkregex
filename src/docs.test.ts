import * as parser from "@typescript-eslint/parser";
import { TSESLint } from "@typescript-eslint/utils";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { rules } from "./rules/index.ts";

const linter = new TSESLint.Linter();
const root = fileURLToPath(new URL("..", import.meta.url));

/** Gets each example under a heading, with the imports they share. */
function getExamples(name: string, heading: string) {
	const path = fileURLToPath(
		new URL(`../docs/rules/${name}.md`, import.meta.url),
	);
	const section = readFileSync(path, "utf8")
		.split(/^## /m)
		.find((text) => text.startsWith(heading));

	return Array.from(
		(section ?? "").matchAll(/```ts\n([\s\S]*?)```/g),
		([, code]) => code,
	).flatMap((code) => {
		const [imports, ...statements] = code.trimEnd().split(/\n\n|\n(?=regex\()/);

		return statements.length &&
			statements.every((text) => text.startsWith("regex("))
			? statements.map((statement) => `${imports}\n${statement}`)
			: [code];
	});
}

function getReports(name: string, code: string) {
	const typed =
		rules[name as keyof typeof rules].meta.docs?.requiresTypeChecking;

	return linter
		.verify(
			code,
			{
				files: ["**/*.ts"],
				languageOptions: {
					parser: parser as TSESLint.Parser.LooseParserModule,
					parserOptions: typed
						? {
								projectService: { allowDefaultProject: ["*.ts"] },
								tsconfigRootDir: root,
							}
						: {},
				},
				plugins: {
					arkregex: { rules } as unknown as TSESLint.FlatConfig.Plugin,
				},
				rules: { [`arkregex/${name}`]: "error" },
			},
			`${root}file.ts`,
		)
		.map(({ message, ruleId }) => ruleId ?? message);
}

describe("documentation examples", () => {
	describe.each(Object.keys(rules))("%s", (name) => {
		it.each(getExamples(name, "Invalid Code"))("reports %s", (code) => {
			expect(new Set(getReports(name, code))).toEqual(
				new Set([`arkregex/${name}`]),
			);
		});

		it.each(getExamples(name, "Valid Code"))("doesn't report %s", (code) => {
			expect(getReports(name, code)).toEqual([]);
		});
	});
});
