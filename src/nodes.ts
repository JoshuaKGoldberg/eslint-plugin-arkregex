import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

/** Whether a node is right after a keyword or name that it could become part of, as in `return/a/`. */
export function followsWord(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	return /[$\w]/.test(sourceCode.text.charAt(node.range[0] - 1));
}

export function getSurroundingFunction(node: TSESTree.Node) {
	let ancestor = node.parent;

	while (ancestor) {
		if (
			ancestor.type === AST_NODE_TYPES.ArrowFunctionExpression ||
			ancestor.type === AST_NODE_TYPES.FunctionDeclaration ||
			ancestor.type === AST_NODE_TYPES.FunctionExpression
		) {
			return ancestor;
		}

		ancestor = ancestor.parent;
	}

	return undefined;
}

/** Whether a node is a global variable, including through `globalThis`. */
export function isGlobal(
	node: TSESTree.Node,
	name: string,
	sourceCode: TSESLint.SourceCode,
): boolean {
	if (
		node.type === AST_NODE_TYPES.MemberExpression &&
		!node.computed &&
		node.property.type === AST_NODE_TYPES.Identifier
	) {
		return (
			node.property.name === name &&
			isGlobal(node.object, "globalThis", sourceCode)
		);
	}

	return (
		node.type === AST_NODE_TYPES.Identifier &&
		node.name === name &&
		!ASTUtils.findVariable(sourceCode.getScope(node), name)?.defs.length
	);
}

/**
 * Finds the value an object pattern's property is destructured from,
 * as in `const { a } = value`, `({ a } = value)` or `function f({ a } = value) {}`.
 */
export function getDestructuredValue(
	property: TSESTree.Property,
): TSESTree.Node | undefined {
	const pattern = property.parent;

	if (pattern.type !== AST_NODE_TYPES.ObjectPattern) {
		return undefined;
	}

	const { parent } = pattern;

	switch (parent.type) {
		case AST_NODE_TYPES.AssignmentExpression:
		case AST_NODE_TYPES.AssignmentPattern:
			return parent.left === pattern ? parent.right : undefined;

		case AST_NODE_TYPES.VariableDeclarator:
			return parent.init ?? undefined;

		default:
			return undefined;
	}
}
