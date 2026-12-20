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

/**
 * Whether a type is `RegExp`, or arkregex's `Regex` or `regex` without type
 * arguments, as in `ark.Regex`, so it has no types for a pattern.
 */
export function isWideRegexType(
	node: TSESTree.TypeNode,
	sourceCode: TSESLint.SourceCode,
) {
	if (node.type !== AST_NODE_TYPES.TSTypeReference || node.typeArguments) {
		return false;
	}

	const { typeName } = node;

	if (typeName.type === AST_NODE_TYPES.Identifier) {
		if (typeName.name === "RegExp") {
			return true;
		}

		const specifier = getArkregexImport(typeName, sourceCode);

		return (
			specifier?.type === AST_NODE_TYPES.ImportSpecifier &&
			wideNames.has(getImportedName(specifier))
		);
	}

	return (
		typeName.type === AST_NODE_TYPES.TSQualifiedName &&
		typeName.left.type === AST_NODE_TYPES.Identifier &&
		wideNames.has(typeName.right.name) &&
		getArkregexImport(typeName.left, sourceCode)?.type ===
			AST_NODE_TYPES.ImportNamespaceSpecifier
	);
}

const wideNames = new Set(["Regex", "regex"]);
