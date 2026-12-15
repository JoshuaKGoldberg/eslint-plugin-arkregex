import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

/** Gets the value of any expression that's known to be a specific string. */
export function getStaticString(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	const value = ASTUtils.getStaticValue(node, sourceCode.getScope(node))?.value;

	return typeof value === "string" ? value : undefined;
}

/** Finds `"\b"` escapes, which are backspaces, where the pattern would treat them as characters to match. */
export function getBackspaceEscapes(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	const ranges: TSESTree.Range[] = [];
	let inClass = false;
	let inEscape = false;

	function visit(node: TSESTree.Node) {
		switch (node.type) {
			case AST_NODE_TYPES.BinaryExpression:
				visit(node.left);
				visit(node.right);
				break;

			case AST_NODE_TYPES.Literal:
				if (typeof node.value === "string") {
					visitText(node.range[0] + 1, node.range[1] - 1);
				}

				break;

			case AST_NODE_TYPES.TemplateLiteral:
				for (const quasi of node.quasis) {
					// Parsers disagree on whether an element's range includes its delimiters
					const start = sourceCode.text.indexOf(
						quasi.value.raw,
						quasi.range[0],
					);
					visitText(start, start + quasi.value.raw.length);
				}

				break;
		}
	}

	function visitText(start: number, end: number) {
		for (const match of sourceCode.text
			.slice(start, end)
			.matchAll(/\\[\s\S]|[^\\]/g)) {
			const [text] = match;

			if (inEscape) {
				inEscape = false;
			} else if (text === "\\\\") {
				inEscape = true;
			} else if (text === "[") {
				inClass = true;
			} else if (text === "]") {
				inClass = false;
			} else if (text === "\\b" && !inClass) {
				ranges.push([start + match.index, start + match.index + 2]);
			}
		}
	}

	visit(node);

	return ranges;
}

/** Gets the value of a string that's written out in one piece, so it can be rewritten. */
export function getWrittenString(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
) {
	switch (node.type) {
		case AST_NODE_TYPES.Literal:
			return typeof node.value === "string" ? node.value : undefined;

		case AST_NODE_TYPES.TaggedTemplateExpression:
			return node.quasi.expressions.length === 0
				? getStaticString(node, sourceCode)
				: undefined;

		case AST_NODE_TYPES.TemplateLiteral:
			return node.expressions.length === 0
				? node.quasis[0].value.cooked
				: undefined;

		default:
			return undefined;
	}
}
