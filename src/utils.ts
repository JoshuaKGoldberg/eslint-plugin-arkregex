import type { Rule } from "eslint";

import { ESLintUtils } from "@typescript-eslint/utils";

export interface RuleDocs {
	requiresTypeChecking?: boolean;
	/** Whether the rule reports code that's often fine, so it's only in the strict config. */
	strict?: boolean;
	/** Whether the rule is about how patterns are written, rather than what they do. */
	stylistic?: boolean;
}

export const createRule = ESLintUtils.RuleCreator<RuleDocs>(
	(name) =>
		`https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/blob/main/docs/rules/${name}.md`,
);

/** Creates a rule that uses ESLint's types, which the code in analysis/ is written with. */
export function createPatternRule({
	create,
	meta,
	name,
}: {
	create: (context: Rule.RuleContext) => Rule.RuleListener;
	meta: Omit<Rule.RuleMetaData, "docs"> & {
		docs: RuleDocs & { description: string };
	};
	name: string;
}) {
	return createRule<unknown[], string>({
		create: create as never,
		meta: meta as never,
		name,
	});
}

/** Gets a rule's options, for rules with meta.defaultOptions, which ESLint fills in. */
export function getOptions(context: Rule.RuleContext) {
	return context.options[0] as Record<string, never>;
}
