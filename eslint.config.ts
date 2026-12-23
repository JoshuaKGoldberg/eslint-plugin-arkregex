import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import eslint from "@eslint/js";
import markdown from "@eslint/markdown";
import vitest from "@vitest/eslint-plugin";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import jsdoc from "eslint-plugin-jsdoc";
import jsonc from "eslint-plugin-jsonc";
import markdownLinks from "eslint-plugin-markdown-links";
import n from "eslint-plugin-n";
import packageJson from "eslint-plugin-package-json";
import perfectionist from "eslint-plugin-perfectionist";
import * as regexp from "eslint-plugin-regexp";
import yml from "eslint-plugin-yml";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
	globalIgnores(
		[
			"**/*.snap",
			".eslint-doc-generatorrc.js",
			"coverage",
			"dist",
			"node_modules",
			"pnpm-lock.yaml",
		],
		"Global Ignores",
	),
	{ linterOptions: { reportUnusedDisableDirectives: "error" } },
	{
		extends: [
			comments.recommended,
			eslint.configs.recommended,
			eslintPlugin.configs.recommended,
			jsdoc.configs["flat/contents-typescript-error"],
			jsdoc.configs["flat/logical-typescript-error"],
			jsdoc.configs["flat/stylistic-typescript-error"],
			n.configs["flat/recommended"],
			perfectionist.configs["recommended-natural"],
			regexp.configs["flat/recommended"],
			tseslint.configs.strictTypeChecked,
			tseslint.configs.stylisticTypeChecked,
		],
		files: ["**/*.{js,ts}"],
		languageOptions: {
			parserOptions: {
				projectService: { allowDefaultProject: ["*.config.*s"] },
			},
		},
		rules: {
			"@typescript-eslint/switch-exhaustiveness-check": [
				"error",
				{ considerDefaultExhaustiveForUnions: true },
			],

			// Stylistic concerns that don't interfere with Prettier
			"logical-assignment-operators": [
				"error",
				"always",
				{ enforceForIfStatements: true },
			],
			"no-useless-rename": "error",
			"object-shorthand": "error",
			"operator-assignment": "error",
		},
		settings: {
			"eslint-plugin": {
				ruleTesterConstructors: [
					"RuleTester",
					"createRuleTester",
					"createTypedRuleTester",
				],
			},
			perfectionist: { partitionByComment: true, type: "natural" },
		},
	},
	{
		extends: [jsonc.configs["flat/recommended-with-json"]],
		files: ["**/*.json"],
	},
	{
		extends: [markdown.configs.recommended, markdownLinks.configs.recommended],
		files: ["**/*.md"],
		rules: {
			// https://github.com/eslint/markdown/issues/294
			"markdown/no-missing-label-refs": "off",
		},
	},
	{
		// These are adapted from eslint-plugin-regexp
		files: ["src/analysis/**/*.ts", "src/rules/patterns/**/*.ts"],
		rules: {
			// Most of these are for array elements, whose types don't include undefined
			"@typescript-eslint/no-non-null-assertion": "off",
			"@typescript-eslint/no-unnecessary-condition": "off",

			"jsdoc/match-description": "off",

			// These only contain types
			"n/no-missing-import": ["error", { allowModules: ["estree"] }],
		},
	},
	{
		extends: [vitest.configs.recommended],
		files: ["**/*.test.*"],
		rules: {
			"@typescript-eslint/no-unsafe-assignment": "off",
			"vitest/prefer-describe-function-title": "error",
		},
		settings: { vitest: { typecheck: true } },
	},
	{
		// Test cases are written out in full, so they can be read, searched for and linted
		files: ["src/**/*.test.ts"],
		rules: {
			"no-restricted-syntax": [
				"error",
				...[
					"TemplateLiteral[expressions.length>0]",
					"BinaryExpression",
					"CallExpression",
					"ConditionalExpression",
					"SpreadElement",
					"ArrayExpression > Identifier",
					"Property[key.name=/^(code|errors|invalid|output|suggestions|valid)$/] > Identifier.value",
				].map((selector) => ({
					message: "Write test cases out in full, without dynamic syntax.",
					selector: `CallExpression[callee.property.name="run"] > ObjectExpression :matches(${selector})`,
				})),
			],
		},
	},
	{
		files: ["**/*.test.*", "eslint.config.*"],
		rules: { "n/no-unsupported-features/node-builtins": "off" },
	},
	{
		extends: [yml.configs["flat/standard"], yml.configs["flat/prettier"]],
		files: ["**/*.{yml,yaml}"],
		rules: {
			"yml/file-extension": "error",
			"yml/sort-keys": "error",
			"yml/sort-sequence-values": [
				"error",
				{ order: { type: "asc" }, pathPattern: "^.*$" },
			],
		},
	},
	{
		extends: [packageJson.configs.recommended, packageJson.configs.stylistic],
		files: ["package.json"],
		rules: {
			// @typescript-eslint/parser is provided transitively by typescript-eslint
			"package-json/specify-peers-locally": "off",
		},
	},
);
