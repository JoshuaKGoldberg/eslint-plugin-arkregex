import { TSESLint } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";

import plugin from "./index.ts";

const linter = new TSESLint.Linter();

// ESLint's default parser, for JavaScript files, has none of TypeScript's properties
describe("JavaScript files", () => {
	it.each(["recommended", "strict", "stylistic"] as const)(
		"lints classes with the %s config",
		(name) => {
			const code = [
				`import { regex } from "arkregex";`,
				`export class Parser {`,
				`	pattern = regex("^\\\\w+$");`,
				`	digits() { return regex("\\\\d+", "i"); }`,
				`}`,
			].join("\n");

			const messages = linter.verify(
				code,
				[
					{
						files: ["**/*.js"],
						plugins: { arkregex: plugin },
						rules: plugin.configs[name].rules,
					},
				],
				"file.js",
			);

			expect(messages.filter((message) => message.fatal)).toEqual([]);
		},
	);
});
