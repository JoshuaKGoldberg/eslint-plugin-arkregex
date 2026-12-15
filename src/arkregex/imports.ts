import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

const sources = new Set(["arkregex", "arktype"]);

/** Finds which export of arkregex an identifier was imported as, if any. */
export function getArkregexImport(
	node: TSESTree.Identifier,
	sourceCode: TSESLint.SourceCode,
): TSESTree.ImportNamespaceSpecifier | TSESTree.ImportSpecifier | undefined {
	const definition = ASTUtils.findVariable(sourceCode.getScope(node), node.name)
		?.defs[0];

	return definition?.node.parent.type === AST_NODE_TYPES.ImportDeclaration &&
		(definition.node.type === AST_NODE_TYPES.ImportSpecifier ||
			definition.node.type === AST_NODE_TYPES.ImportNamespaceSpecifier) &&
		isArkregexSource(definition.node.parent)
		? definition.node
		: undefined;
}

export function getImportedName(specifier: TSESTree.ImportSpecifier) {
	return specifier.imported.type === AST_NODE_TYPES.Identifier
		? specifier.imported.name
		: specifier.imported.value;
}

export function isArkregexSource(node: TSESTree.ImportDeclaration) {
	return sources.has(node.source.value);
}
