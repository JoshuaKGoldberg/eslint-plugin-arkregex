import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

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
