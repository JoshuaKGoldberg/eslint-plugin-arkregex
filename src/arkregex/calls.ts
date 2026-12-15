import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

import { getStaticString } from "../patterns/strings.ts";
import { getArkregexImport, getImportedName } from "./imports.ts";

export interface RegexCall {
	/** Whether this is a `regex.as()` call, rather than a `regex()` call. */
	as: boolean;
	node: TSESTree.CallExpression;
	/** The part of the callee that refers to the `regex` function. */
	regex: TSESTree.Expression;
}

/** Describes a call if it's `regex()` or `regex.as()`. */
export function getRegexCall(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
): RegexCall | undefined {
	if (node.type !== AST_NODE_TYPES.CallExpression) {
		return undefined;
	}

	const { callee } = node;

	if (isRegexFunction(callee, sourceCode)) {
		return { as: false, node, regex: callee };
	}

	return isMemberNamed(callee, "as") &&
		isRegexFunction(callee.object, sourceCode)
		? { as: true, node, regex: callee.object }
		: undefined;
}

/**
 * Gets the flags a call passes, if they're known.
 * Types can't be used for this: they say "" for calls such as `regex.as("a", "g")`.
 */
export function getStaticFlags(
	{ node }: RegexCall,
	sourceCode: TSESLint.SourceCode,
) {
	if (
		node.arguments.some(
			(argument) => argument.type === AST_NODE_TYPES.SpreadElement,
		)
	) {
		return undefined;
	}

	const flags = node.arguments.at(1);

	return flags ? getStaticString(flags, sourceCode) : "";
}

export function isMemberNamed(
	node: TSESTree.Node,
	...names: string[]
): node is TSESTree.MemberExpressionNonComputedName {
	return (
		node.type === AST_NODE_TYPES.MemberExpression &&
		!node.computed &&
		node.property.type === AST_NODE_TYPES.Identifier &&
		names.includes(node.property.name)
	);
}

/** Finds the call that created a value: the node itself, or the initializer of a `const`. */
export function resolveRegexCall(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
): RegexCall | undefined {
	if (node.type !== AST_NODE_TYPES.Identifier) {
		return getRegexCall(node, sourceCode);
	}

	const variable = ASTUtils.findVariable(sourceCode.getScope(node), node.name);
	const definition = variable?.defs[0]?.node;

	return definition?.type === AST_NODE_TYPES.VariableDeclarator &&
		definition.id.type === AST_NODE_TYPES.Identifier &&
		definition.parent.kind === "const" &&
		definition.init
		? getRegexCall(unwrapTypes(definition.init), sourceCode)
		: undefined;
}

function isRegexFunction(
	node: TSESTree.Expression,
	sourceCode: TSESLint.SourceCode,
) {
	if (node.type === AST_NODE_TYPES.Identifier) {
		const specifier = getArkregexImport(node, sourceCode);

		return (
			specifier?.type === AST_NODE_TYPES.ImportSpecifier &&
			getImportedName(specifier) === "regex"
		);
	}

	return (
		isMemberNamed(node, "regex") &&
		node.object.type === AST_NODE_TYPES.Identifier &&
		getArkregexImport(node.object, sourceCode)?.type ===
			AST_NODE_TYPES.ImportNamespaceSpecifier
	);
}

function unwrapTypes(node: TSESTree.Expression): TSESTree.Expression {
	switch (node.type) {
		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
		case AST_NODE_TYPES.TSTypeAssertion:
			return unwrapTypes(node.expression);

		default:
			return node;
	}
}
