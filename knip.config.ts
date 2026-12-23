import type { KnipConfig } from "knip";

export default {
	entry: ["src/**/*.test.*"],
	// Only imported by the code in tests
	ignoreDependencies: ["arkregex"],
	ignoreExportsUsedInFile: { interface: true, type: true },
	project: [
		"!src/analysis/analyzeCode.ts!",
		"!src/rules/ruleTester.ts!",
		"!src/rules/typedRuleTester.ts!",
		"src/**/*.ts!",
	],
	treatConfigHintsAsErrors: true,
} satisfies KnipConfig;
