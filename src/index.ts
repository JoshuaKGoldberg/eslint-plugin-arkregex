import type { ESLint } from "eslint";

import Module from "node:module";

import type { RuleDocs } from "./utils.ts";

import { rules } from "./rules/index.ts";

const require = Module.createRequire(import.meta.url);

const { name, version } =
	// `import`ing here would bypass the TSConfig's `"rootDir": "src"`
	require("../package.json") as typeof import("../package.json");

const plugin = {
	configs: {
		get recommended() {
			return recommended;
		},
		get recommendedTypeChecked() {
			return recommendedTypeChecked;
		},
		get strict() {
			return strict;
		},
		get stylistic() {
			return stylistic;
		},
	},
	meta: { name, version },
	// typescript-eslint's rule types aren't assignable to ESLint's
	rules: rules as unknown as NonNullable<ESLint.Plugin["rules"]>,
};

const recommended = createConfig(
	"recommended",
	(docs) => !docs.requiresTypeChecking && !docs.strict && !docs.stylistic,
);

const recommendedTypeChecked = createConfig(
	"recommendedTypeChecked",
	(docs) => !docs.strict && !docs.stylistic,
);

const strict = createConfig("strict", (docs) => !!docs.strict);

const stylistic = createConfig("stylistic", (docs) => !!docs.stylistic);

export const { configs } = plugin;

export { rules };

export default plugin;

function createConfig(
	configName: string,
	includes: (docs: RuleDocs) => boolean,
) {
	return {
		name: `arkregex/${configName}`,
		plugins: {
			arkregex: plugin as ESLint.Plugin,
		},
		rules: Object.fromEntries(
			Object.entries(rules)
				.filter(([, rule]) => includes(rule.meta.docs ?? {}))
				.map(([name]) => [`arkregex/${name}`, "error" as const]),
		),
	};
}
