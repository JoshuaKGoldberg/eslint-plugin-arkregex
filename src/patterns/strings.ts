import {
	AST_NODE_TYPES,
	ASTUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

/**
 * Gets the value of an expression that's known to be a specific string.
 *
 * This is stricter than ASTUtils.getStaticValue, which evaluates objects and arrays.
 * Those can be changed in ways that it doesn't know about.
 */
export function getStaticString(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
	seen: TSESTree.Node[] = [],
): string | undefined {
	switch (node.type) {
		case AST_NODE_TYPES.BinaryExpression: {
			const left = getStaticString(node.left, sourceCode, seen);
			const right = getStaticString(node.right, sourceCode, seen);

			return node.operator === "+" && left !== undefined && right !== undefined
				? left + right
				: undefined;
		}

		case AST_NODE_TYPES.Identifier: {
			const init = getConstInitializer(node, sourceCode);

			return init && !seen.includes(init)
				? getStaticString(init, sourceCode, [...seen, init])
				: undefined;
		}

		case AST_NODE_TYPES.Literal:
			return typeof node.value === "string" ? node.value : undefined;

		case AST_NODE_TYPES.TaggedTemplateExpression:
			return isStringRaw(node.tag, sourceCode)
				? getTemplateString(node.quasi, "raw", sourceCode, seen)
				: undefined;

		case AST_NODE_TYPES.TemplateLiteral:
			return getTemplateString(node, "cooked", sourceCode, seen);

		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
			return getStaticString(node.expression, sourceCode, seen);

		default:
			return undefined;
	}
}

/** Finds `"\b"` escapes, which are backspaces, where the pattern would treat them as characters to match. */
export function getBackspaceEscapes(
	node: TSESTree.Node,
	sourceCode: TSESLint.SourceCode,
	/** Finds what a variable is, if it should be checked. */
	dereference?: (node: TSESTree.Identifier) => TSESTree.Node,
) {
	const ranges: TSESTree.Range[] = [];
	let fixable = true;
	let inClass = false;
	let inEscape = false;
	// \\b+ would be a quantified assertion, which is a syntax error
	let afterBackspace = false;

	function visit(node: TSESTree.Node) {
		switch (node.type) {
			case AST_NODE_TYPES.BinaryExpression:
				visit(node.left);
				visit(node.right);
				break;

			case AST_NODE_TYPES.Identifier: {
				const value = dereference?.(node);

				if (value && value !== node) {
					visit(value);
				}

				break;
			}

			case AST_NODE_TYPES.Literal:
				if (typeof node.value === "string") {
					visitText(node.range[0] + 1, node.range[1] - 1);
				}

				break;

			case AST_NODE_TYPES.TemplateLiteral:
				node.quasis.forEach((quasi, index) => {
					visitText(...getTemplateElementRange(quasi, sourceCode));

					const expression = node.expressions.at(index);

					if (expression) {
						visit(expression);
					}
				});

				break;

			// as in "\\ba" as const
			case AST_NODE_TYPES.TSAsExpression:
			case AST_NODE_TYPES.TSNonNullExpression:
			case AST_NODE_TYPES.TSSatisfiesExpression:
			case AST_NODE_TYPES.TSTypeAssertion:
				// An edit to "\\ba" satisfies "\\ba" would be a type error
				if (unwrapLooseTypes(node) === node) {
					fixable = false;
				}

				visit(node.expression);
				break;

			default:
				break;
		}
	}

	function visitText(start: number, end: number) {
		for (const match of sourceCode.text
			.slice(start, end)
			.matchAll(/\\[\s\S]|[^\\]/g)) {
			const [text] = match;

			if (
				afterBackspace &&
				(/^[*+?]$/.test(text) ||
					(text === "{" &&
						/^\d/.test(sourceCode.text.slice(start + match.index + 1))))
			) {
				fixable = false;
			}

			afterBackspace = false;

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
				afterBackspace = true;
			}
		}
	}

	visit(node);

	return { fixable, ranges };
}

/** Finds the value that a `const` variable was created with. */
export function getConstInitializer(
	node: TSESTree.Identifier,
	sourceCode: TSESLint.SourceCode,
) {
	const variable = ASTUtils.findVariable(sourceCode.getScope(node), node.name);
	const definition = variable?.defs[0]?.node;

	return definition?.type === AST_NODE_TYPES.VariableDeclarator &&
		definition.id.type === AST_NODE_TYPES.Identifier &&
		definition.parent.kind === "const"
		? definition.init
		: undefined;
}

/** Whether a string is written out in one piece, so it can be rewritten. */
export function isWrittenString(node: TSESTree.Node) {
	switch (node.type) {
		case AST_NODE_TYPES.Literal:
			return typeof node.value === "string";

		case AST_NODE_TYPES.TaggedTemplateExpression:
			return node.quasi.expressions.length === 0;

		case AST_NODE_TYPES.TemplateLiteral:
			return node.expressions.length === 0;

		default:
			return false;
	}
}

function getTemplateString(
	{ expressions, quasis }: TSESTree.TemplateLiteral,
	kind: "cooked" | "raw",
	sourceCode: TSESLint.SourceCode,
	seen: TSESTree.Node[],
) {
	const values = expressions.map((expression) =>
		getStaticString(expression, sourceCode, seen),
	);

	// Tagged templates can have invalid escapes, which don't have a cooked value
	return values.includes(undefined)
		? undefined
		: String.raw(
				{
					// Some parsers keep \r\n in raw values, but they're \n at runtime
					raw: quasis.map(({ value }) =>
						kind === "raw"
							? value.raw.replaceAll(/\r\n?/g, "\n")
							: String(value.cooked),
					),
				},
				...values,
			);
}

function isStringRaw(
	node: TSESTree.Expression,
	sourceCode: TSESLint.SourceCode,
) {
	return (
		node.type === AST_NODE_TYPES.MemberExpression &&
		node.object.type === AST_NODE_TYPES.Identifier &&
		node.object.name === "String" &&
		node.property.type === AST_NODE_TYPES.Identifier &&
		node.property.name === "raw" &&
		!node.computed &&
		!ASTUtils.findVariable(sourceCode.getScope(node), "String")?.defs.length
	);
}

/** Finds where a template's text is, without the `, ${ and } around it. */
export function getTemplateElementRange(
	{ range, tail, value }: TSESTree.TemplateElement,
	sourceCode: TSESLint.SourceCode,
): TSESTree.Range {
	// Only some parsers include them in the range, and some keep \r\n in raw values
	const normalize = (text: string) => text.replaceAll(/\r\n?/g, "\n");
	const [before, after] =
		normalize(sourceCode.text.slice(...range)) === normalize(value.raw)
			? [0, 0]
			: [1, tail ? 1 : 2];

	return [range[0] + before, range[1] - after];
}

/**
 * Unwraps TypeScript wrappers that don't need a string to stay the same, as in "a" as const,
 * but not "a" satisfies "a", which an edit to the string would make a type error.
 */
export function unwrapLooseTypes(node: TSESTree.Node): TSESTree.Node {
	if (node.type === AST_NODE_TYPES.TSNonNullExpression) {
		return unwrapLooseTypes(node.expression);
	}

	if (
		node.type !== AST_NODE_TYPES.TSAsExpression &&
		node.type !== AST_NODE_TYPES.TSSatisfiesExpression &&
		node.type !== AST_NODE_TYPES.TSTypeAssertion
	) {
		return node;
	}

	const type = node.typeAnnotation;
	const loose =
		type.type === AST_NODE_TYPES.TSAnyKeyword ||
		type.type === AST_NODE_TYPES.TSStringKeyword ||
		type.type === AST_NODE_TYPES.TSUnknownKeyword ||
		(type.type === AST_NODE_TYPES.TSTypeReference &&
			type.typeName.type === AST_NODE_TYPES.Identifier &&
			type.typeName.name === "const");

	return loose ? unwrapLooseTypes(node.expression) : node;
}
