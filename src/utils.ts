import { ESLintUtils } from "@typescript-eslint/utils";

export interface RuleDocs {
	requiresTypeChecking?: boolean;
}

export const createRule = ESLintUtils.RuleCreator<RuleDocs>(
	(name) =>
		`https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/blob/main/docs/rules/${name}.md`,
);
