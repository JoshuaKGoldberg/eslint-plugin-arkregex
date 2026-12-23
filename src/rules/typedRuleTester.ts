import { RuleTester } from "@typescript-eslint/rule-tester";
import { fileURLToPath } from "node:url";
import * as vitest from "vitest";

RuleTester.afterAll = vitest.afterAll;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.describe = vitest.describe;

export function createTypedRuleTester() {
	return new RuleTester({
		languageOptions: {
			parserOptions: {
				projectService: { allowDefaultProject: ["*.ts"] },
				tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
			},
		},
	});
}
