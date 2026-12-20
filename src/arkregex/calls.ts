import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getConstInitializer, getStaticString } from "../patterns/strings.ts";
import {
	getArkregexImport,
	getImportedName,
	isArkregexSource,
} from "./imports.ts";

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

/** Finds all calls in a file to `regex()` or `regex.as()`. */
export function getRegexCalls(sourceCode: TSESLint.SourceCode) {
	return sourceCode.ast.body
		.filter((node) => node.type === AST_NODE_TYPES.ImportDeclaration)
		.filter(isArkregexSource)
		.flatMap((node) => node.specifiers)
		.flatMap((node) => sourceCode.getDeclaredVariables(node))
		.flatMap((variable) => variable.references)
		.map(({ identifier }) => {
			let callee: TSESTree.Expression | TSESTree.JSXIdentifier = identifier;

			// as in ark.regex, ark!.regex or (regex as typeof regex)
			while (
				(callee.parent.type === AST_NODE_TYPES.MemberExpression &&
					callee.parent.object === callee) ||
				(isTypeWrapper(callee.parent) && callee.parent.expression === callee)
			) {
				callee = callee.parent;
			}

			const call = getRegexCall(callee.parent, sourceCode);

			return call?.node.callee === callee ? call : undefined;
		})
		.filter((call) => call !== undefined);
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

	return getStaticFlagsArgument(node.arguments.at(1), sourceCode);
}

export function getStaticFlagsArgument(
	node: TSESTree.Node | undefined,
	sourceCode: TSESLint.SourceCode,
) {
	return isMissing(node) ? "" : getStaticString(node, sourceCode);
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

/** Whether an optional argument isn't given, including if it's explicitly undefined. */
export function isMissing(
	node: TSESTree.Node | undefined,
): node is TSESTree.Identifier | undefined {
	return (
		!node ||
		(node.type === AST_NODE_TYPES.Identifier && node.name === "undefined")
	);
}

/** Finds the call that created a value: the node itself, or the initializer of a `const`. */
export function resolveRegexCall(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
): RegexCall | undefined {
	const value = unwrapTypes(node);

	if (value.type !== AST_NODE_TYPES.Identifier) {
		return getRegexCall(value, sourceCode);
	}

	const init = getConstInitializer(value, sourceCode);

	return init ? getRegexCall(unwrapTypes(init), sourceCode) : undefined;
}

/** Whether a node refers to arkregex's `regex` function. */
export function isRegexFunction(
	wrapped: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	// as in regex!.as or (regex as typeof regex).as
	const node = unwrapTypes(wrapped);

	if (node.type === AST_NODE_TYPES.Identifier) {
		const specifier = getArkregexImport(node, sourceCode);

		return (
			specifier?.type === AST_NODE_TYPES.ImportSpecifier &&
			getImportedName(specifier) === "regex"
		);
	}

	if (!isMemberNamed(node, "regex")) {
		return false;
	}

	// as in ark.regex or ark!.regex
	const object = unwrapTypes(node.object);

	return (
		object.type === AST_NODE_TYPES.Identifier &&
		getArkregexImport(object, sourceCode)?.type ===
			AST_NODE_TYPES.ImportNamespaceSpecifier
	);
}

/** Finds the expression inside TypeScript wrappers such as `value!` and `value as T`. */
export function unwrapTypes(node: TSESTree.Node): TSESTree.Node {
	return isTypeWrapper(node) ? unwrapTypes(node.expression) : node;
}

function isTypeWrapper(
	node: TSESTree.Node,
): node is
	| TSESTree.TSAsExpression
	| TSESTree.TSNonNullExpression
	| TSESTree.TSSatisfiesExpression
	| TSESTree.TSTypeAssertion {
	return (
		node.type === AST_NODE_TYPES.TSAsExpression ||
		node.type === AST_NODE_TYPES.TSNonNullExpression ||
		node.type === AST_NODE_TYPES.TSSatisfiesExpression ||
		node.type === AST_NODE_TYPES.TSTypeAssertion
	);
}
