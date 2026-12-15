import type { ESLint, Rule, Scope, SourceCode } from "eslint";

import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getRegexCall, type RegexCall } from "./arkregex/calls.ts";
import { isArkregexSource } from "./arkregex/imports.ts";

interface AdaptedFile {
	calls: RegexCall[];
	sourceCode: SourceCode;
}

type Plugin = Pick<ESLint.Plugin, "configs" | "rules">;

/** Rules that this plugin has its own equivalents of, which would report twice. */
const equivalentRules = new Set(["no-invalid-regexp", "no-missing-g-flag"]);

const adaptedFiles = new WeakMap<SourceCode, AdaptedFile | undefined>();
const adaptedPlugins = new WeakMap<object, Plugin>();

/**
 * Makes the rules of eslint-plugin-regexp also check patterns given to `regex()` and `regex.as()`.
 * @param plugin The imported eslint-plugin-regexp.
 * @returns A copy of the plugin, including its configs, to use in place of the original.
 */
export function withArkregex<RegexpPlugin extends Plugin>(
	plugin: RegexpPlugin,
): RegexpPlugin {
	// ESLint throws an error if configs have different plugins with the same name,
	// so the same plugin always needs to give the same result.
	// Its rules identify it, as `import * as` and default imports are different objects.
	const key = plugin.rules ?? plugin;
	const existing = adaptedPlugins.get(key);
	if (existing) {
		return existing as RegexpPlugin;
	}

	const adapted: RegexpPlugin = {
		...plugin,
		rules: Object.fromEntries(
			Object.entries(plugin.rules ?? {}).map(([name, rule]) => [
				name,
				equivalentRules.has(name) ? rule : adaptRule(rule),
			]),
		),
	};

	adapted.configs = Object.fromEntries(
		Object.entries(plugin.configs ?? {}).map(([name, config]) => [
			name,
			adaptConfig(config, plugin, adapted),
		]),
	);

	adaptedPlugins.set(key, adapted);

	return adapted;
}

function adaptConfig<Config extends object>(
	config: Config,
	plugin: Plugin,
	adapted: Plugin,
): Config {
	// Legacy configs have an array of plugin names instead
	if (
		!("plugins" in config) ||
		!config.plugins ||
		Array.isArray(config.plugins)
	) {
		return config;
	}

	return {
		...config,
		plugins: Object.fromEntries(
			Object.entries(config.plugins as Record<string, Plugin>).map(
				([name, value]) => [
					name,
					value.rules === plugin.rules ? adapted : value,
				],
			),
		),
	};
}

/**
 * Finds a file's arkregex calls, and makes them visible to eslint-plugin-regexp.
 * It finds calls by looking up references to the global `RegExp`.
 * This gives it a global scope where arkregex calls are references to it too.
 */
function adaptFile(original: SourceCode): AdaptedFile | undefined {
	const calls = getRegexCalls(original as unknown as TSESLint.SourceCode);
	if (!calls.length) {
		return undefined;
	}

	const references = calls.map(({ node }) => ({
		identifier: node.callee,
		isRead: () => true,
		isWrite: () => false,
	}));

	function getScope(node: Parameters<SourceCode["getScope"]>[0]) {
		const scope = original.getScope(node);
		if (scope.type !== "global") {
			return scope;
		}

		const variable = scope.set.get("RegExp");
		const isNative =
			variable &&
			!variable.defs.length &&
			!variable.references.some((reference) => reference.isWrite());

		return extend(scope, {
			set: new Map(scope.set).set(
				"RegExp",
				extend(variable ?? ({} as Scope.Variable), {
					defs: [],
					references: [
						...(isNative ? variable.references : []),
						...(references as unknown as Scope.Reference[]),
					],
				}),
			),
		});
	}

	return {
		calls,
		sourceCode: extend(original, {
			// Rules share what they find by this object,
			// so it has to be different from what rules that aren't adapted see
			ast: extend(original.ast, {}),
			getScope,
		}),
	};
}

function adaptRule(rule: Rule.RuleModule): Rule.RuleModule {
	return {
		...rule,
		create(context) {
			const file = getAdaptedFile(context.sourceCode);
			if (!file) {
				return rule.create(context);
			}

			return rule.create(
				extend(context, {
					report(descriptor) {
						context.report(
							"node" in descriptor &&
								file.calls.some((call) => hasContextFor(call, descriptor.node))
								? { ...descriptor, fix: null }
								: descriptor,
						);
					},
					sourceCode: file.sourceCode,
				}),
			);
		},
	};
}

/** Overrides properties of an object without changing it, as ESLint's are frozen. */
function extend<Base extends object>(
	base: Base,
	properties: Partial<Base>,
): Base {
	return Object.create(
		base,
		Object.getOwnPropertyDescriptors(properties),
	) as Base;
}

function getAdaptedFile(sourceCode: SourceCode) {
	if (!adaptedFiles.has(sourceCode)) {
		adaptedFiles.set(sourceCode, adaptFile(sourceCode));
	}

	return adaptedFiles.get(sourceCode);
}

function getRegexCalls(sourceCode: TSESLint.SourceCode) {
	return sourceCode.ast.body
		.filter((node) => node.type === AST_NODE_TYPES.ImportDeclaration)
		.filter(isArkregexSource)
		.flatMap((node) => node.specifiers)
		.flatMap((node) => sourceCode.getDeclaredVariables(node))
		.flatMap((variable) => variable.references)
		.map(({ identifier }) => {
			let callee: TSESTree.Expression | TSESTree.JSXIdentifier = identifier;

			while (
				callee.parent.type === AST_NODE_TYPES.MemberExpression &&
				callee.parent.object === callee
			) {
				callee = callee.parent;
			}

			const call = getRegexCall(callee.parent, sourceCode);

			return call?.node.callee === callee ? call : undefined;
		})
		.filter((call) => call !== undefined);
}

/**
 * Whether a node is in a `regex.as()` call whose types include groups or flags.
 * Fixes can change those in the pattern, but not in its types.
 */
function hasContextFor({ node }: RegexCall, reported: unknown) {
	const { range } = reported as TSESTree.Node;

	return (
		node.typeArguments !== undefined &&
		node.typeArguments.params.length > 1 &&
		range[0] >= node.range[0] &&
		range[1] <= node.range[1]
	);
}
