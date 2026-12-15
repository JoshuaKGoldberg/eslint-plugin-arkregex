import { AST_NODE_TYPES, TSESTree } from "@typescript-eslint/utils";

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
