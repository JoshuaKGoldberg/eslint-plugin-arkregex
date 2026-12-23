import type { Rule, SourceCode } from "eslint";
import type { Node } from "estree";

import * as parser from "@typescript-eslint/parser";
import { Linter } from "eslint";

/**
 * Runs a function with the context of a rule that's linting some code.
 *
 * Only for tests, of code that needs scopes and nodes' parents.
 */
export function analyzeCode<Result>(
	code: string,
	analyze: (
		context: Rule.RuleContext,
		find: <Type extends Node["type"]>(
			text: string,
			type: Type,
		) => Extract<Node, { type: Type }>,
	) => Result,
): Result {
	let results: Result[] = [];

	const rule: Rule.RuleModule = {
		create: (context) => ({
			"Program:exit"() {
				results = [
					analyze(context, (text, type) =>
						findNode(context.sourceCode, text, type),
					),
				];
			},
		}),
	};

	const messages = new Linter().verify(
		code,
		{
			files: ["**/*.tsx"],
			languageOptions: {
				parser,
				parserOptions: { ecmaFeatures: { jsx: true } },
			},
			plugins: {
				test: {
					rules: {
						analyze: rule,
					},
				},
			},
			rules: { "test/analyze": "error" },
		},
		"file.tsx",
	);

	if (messages.length) {
		throw new Error(messages[0].message);
	}

	return results[0];
}

/** Finds the last node with some text, as uses of variables are after them. */
function findNode<Type extends Node["type"]>(
	sourceCode: SourceCode,
	text: string,
	type: Type,
) {
	const found = [...iterateNodes(sourceCode, sourceCode.ast)].findLast(
		(node): node is Extract<Node, { type: Type }> =>
			node.type === type && sourceCode.getText(node) === text,
	);

	if (!found) {
		throw new Error(`Couldn't find any ${type} for: ${text}`);
	}

	return found;
}

function* iterateNodes(sourceCode: SourceCode, node: Node): Iterable<Node> {
	yield node;

	for (const key of sourceCode.visitorKeys[node.type]) {
		const children = [(node as never)[key]].flat() as (Node | null)[];

		for (const child of children) {
			if (child) {
				yield* iterateNodes(sourceCode, child);
			}
		}
	}
}
