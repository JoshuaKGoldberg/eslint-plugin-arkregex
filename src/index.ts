import type { ESLint } from "eslint";

import Module from "node:module";

import { rules } from "./rules/index.ts";
import { withArkregex } from "./withArkregex.ts";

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
	},
	meta: { name, version },
	// typescript-eslint's rule types aren't assignable to ESLint's
	rules: rules as unknown as NonNullable<ESLint.Plugin["rules"]>,
};

const recommended = createConfig(false);

const recommendedTypeChecked = createConfig(true);

export const { configs } = plugin;

export { rules, withArkregex };

export default plugin;

function createConfig(typeChecked: boolean) {
	return {
		plugins: {
			arkregex: plugin as ESLint.Plugin,
		},
		rules: Object.fromEntries(
			Object.entries(rules)
				.filter(
					([, rule]) => typeChecked || !rule.meta.docs?.requiresTypeChecking,
				)
				.map(([rule]) => [`arkregex/${rule}`, "error" as const]),
		),
	};
}
