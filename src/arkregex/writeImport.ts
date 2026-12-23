import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

import { getImportedName, isArkregexSource } from "./imports.ts";

export interface RegexReference {
	/** Adds the import, if there isn't already one. */
	fix: (fixer: TSESLint.RuleFixer) => TSESLint.RuleFix[];
	/** How to refer to `regex` in code. */
	name: string;
}

/** Finds how to refer to `regex` at a node, importing it if necessary and possible. */
export function getRegexReference(
	node: TSESTree.Node,
	source: string,
	sourceCode: TSESLint.SourceCode,
): RegexReference | undefined {
	const imports = sourceCode.ast.body
		.filter((statement) => statement.type === AST_NODE_TYPES.ImportDeclaration)
		.filter((declaration) => declaration.importKind !== "type");

	for (const declaration of imports.filter(isArkregexSource)) {
		for (const specifier of declaration.specifiers) {
			const name = getRegexName(specifier);

			if (name) {
				return getVariable(node, specifier.local.name, sourceCode)?.defs[0]
					?.node === specifier
					? { fix: () => [], name }
					: undefined;
			}
		}
	}

	if (!isModule(sourceCode) || isNameUsed(node, "regex", sourceCode)) {
		return undefined;
	}

	const specifier = imports
		.filter((declaration) => declaration.source.value === source)
		.flatMap((declaration) => declaration.specifiers)
		.find((specifier) => specifier.type === AST_NODE_TYPES.ImportSpecifier);

	return {
		fix: (fixer) => [
			specifier
				? fixer.insertTextBefore(specifier, "regex, ")
				: insertImport(
						`import { regex } from ${JSON.stringify(source)};`,
						fixer,
						sourceCode,
					),
		],
		name: "regex",
	};
}

function getRegexName(specifier: TSESTree.ImportClause) {
	switch (specifier.type) {
		case AST_NODE_TYPES.ImportDefaultSpecifier:
			return undefined;

		case AST_NODE_TYPES.ImportNamespaceSpecifier:
			return `${specifier.local.name}.regex`;

		case AST_NODE_TYPES.ImportSpecifier:
			return specifier.importKind !== "type" &&
				getImportedName(specifier) === "regex"
				? specifier.local.name
				: undefined;
	}
}

function getVariable(
	node: TSESTree.Node,
	name: string,
	sourceCode: TSESLint.SourceCode,
) {
	return ASTUtils.findVariable(sourceCode.getScope(node), name);
}

/** Finds the first of the comments above a statement that describe it, rather than its file. */
function getAttachedComment(
	statement: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	const adjacent: TSESTree.Comment[] = [];
	let nextLine = statement.loc.start.line;

	for (const comment of sourceCode.getCommentsBefore(statement).reverse()) {
		if (
			comment.loc.end.line < nextLine - 1 ||
			// Such as after a directive, on the same line
			sourceCode.getTokenBefore(comment)?.loc.end.line ===
				comment.loc.start.line ||
			(comment.loc.start.line === 1 && sourceCode.text.startsWith("#!")) ||
			// These only work at the start of a file
			/^\/|@(?:jest|jsx|ts-check|ts-nocheck|vitest)/.test(comment.value)
		) {
			break;
		}

		adjacent.unshift(comment);
		nextLine = comment.loc.start.line;
	}

	const license = adjacent.findLastIndex(({ value }) =>
		/^[\s!*]*(?:@license|copyright|licensed|spdx)|^\s*\*\s*@(?:copyright|license)/im.test(
			value,
		),
	);

	// A license can continue for multiple comments, until one that's for the statement
	return license === -1
		? adjacent.at(0)
		: adjacent
				.slice(license + 1)
				.find(({ value }) => /^\*|^\s*(?:@ts-|eslint-)/.test(value));
}

function insertImport(
	text: string,
	fixer: TSESLint.RuleFixer,
	sourceCode: TSESLint.SourceCode,
) {
	const { body } = sourceCode.ast;
	const lastImport = body.findLast(
		(node) => node.type === AST_NODE_TYPES.ImportDeclaration,
	);

	if (lastImport) {
		const trailing = sourceCode
			.getCommentsAfter(lastImport)
			.findLast(
				(comment) => comment.loc.start.line === lastImport.loc.end.line,
			);

		return fixer.insertTextAfter(trailing ?? lastImport, `\n${text}`);
	}

	const statement =
		body[body.findIndex((node) => !("directive" in node && node.directive))];

	return fixer.insertTextBefore(
		getAttachedComment(statement, sourceCode) ?? statement,
		`${text}\n`,
	);
}

/** Checks for imports and exports, as ESLint parses CommonJS .js files as modules by default. */
function isModule({ ast }: TSESLint.SourceCode) {
	return ast.body.some(
		(node) =>
			node.type === AST_NODE_TYPES.ImportDeclaration ||
			node.type === AST_NODE_TYPES.ExportAllDeclaration ||
			node.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
			node.type === AST_NODE_TYPES.ExportNamedDeclaration,
	);
}

function isNameUsed(
	node: TSESTree.Node,
	name: string,
	sourceCode: TSESLint.SourceCode,
) {
	return (
		!!getVariable(node, name, sourceCode) ||
		// A global that isn't declared in ESLint's configuration
		sourceCode.scopeManager?.globalScope?.through.some(
			(reference) => reference.identifier.name === name,
		)
	);
}
