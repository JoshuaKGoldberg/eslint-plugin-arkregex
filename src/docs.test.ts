import * as parser from "@typescript-eslint/parser";
import { TSESLint } from "@typescript-eslint/utils";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { rules } from "./rules/index.ts";

const linter = new TSESLint.Linter();

const untypedRules = Object.entries(rules).filter(
	([, rule]) => !rule.meta.docs?.requiresTypeChecking,
);

/** Gets each example under a heading, with the imports they share. */
function getExamples(name: string, heading: string) {
	const path = fileURLToPath(
		new URL(`../docs/rules/${name}.md`, import.meta.url),
	);
	const section = readFileSync(path, "utf8")
		.split(/^## /m)
		.find((text) => text.startsWith(heading));
	const code = /```ts\n([\s\S]*?)```/.exec(section ?? "")?.[1] ?? "";
	const [imports, ...statements] = code.trimEnd().split(/\n\n|\n(?=regex\()/);

	return statements.length &&
		statements.every((text) => text.startsWith("regex("))
		? statements.map((statement) => `${imports}\n${statement}`)
		: [code];
}

function getReports(name: string, code: string) {
	return linter
		.verify(code, {
			languageOptions: { parser: parser as TSESLint.Parser.LooseParserModule },
			plugins: { arkregex: { rules } as unknown as TSESLint.FlatConfig.Plugin },
			rules: { [`arkregex/${name}`]: "error" },
		})
		.map(({ message, ruleId }) => ruleId ?? message);
}

describe("documentation examples", () => {
	describe.each(untypedRules.map(([name]) => name))("%s", (name) => {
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
