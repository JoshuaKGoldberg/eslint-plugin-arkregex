import type { AST } from "@eslint-community/regexpp";

import { visitRegExpAST } from "@eslint-community/regexpp";
import { AST_NODE_TYPES, TSESTree } from "@typescript-eslint/utils";

import { getRegexCall, getStaticFlags } from "../arkregex/calls.ts";
import { sortFlags } from "../patterns/flags.ts";
import { parsePattern } from "../patterns/parse.ts";
import { getStaticString } from "../patterns/strings.ts";
import { createRule } from "../utils.ts";

type ContextMember = "captures" | "flags" | "names";

type MessageId = "captures" | "flags" | "missingNames" | "unknownNames";

export const rule = createRule<[], MessageId>({
	create(context) {
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const call = getRegexCall(node, sourceCode);
				const patternNode = node.arguments.at(0);

				if (!call?.as || !node.typeArguments || !patternNode) {
					return;
				}

				const contextNode = node.typeArguments.params.at(1);

				if (
					contextNode &&
					(contextNode.type !== AST_NODE_TYPES.TSTypeLiteral ||
						!contextNode.members.every(isPlainProperty))
				) {
					return;
				}

				const fallbackNode = contextNode ?? node.typeArguments;
				const members = new Map(
					contextNode?.members
						.filter(isPlainProperty)
						.map((member) => [getPropertyName(member), member.typeAnnotation]),
				);
				const getMember = (name: ContextMember) =>
					members.get(name)?.typeAnnotation;

				const flags = getStaticFlags(call, sourceCode);

				if (flags !== undefined) {
					checkFlags(getMember("flags"), flags, fallbackNode);
				}

				// Groups don't depend on flags, so any that parse the pattern will do
				const pattern = getStaticString(patternNode, sourceCode);
				const ast =
					pattern === undefined
						? undefined
						: [flags ?? "", "u", "v"]
								.map((tried) => parsePattern(pattern, tried))
								.find(Boolean);

				if (ast) {
					const { count, names } = getGroups(ast);
					checkCaptures(getMember("captures"), count, fallbackNode);
					checkNames(getMember("names"), names, fallbackNode);
				}
			},
		};

		function checkCaptures(
			node: TSESTree.TypeNode | undefined,
			expected: number,
			fallbackNode: TSESTree.Node,
		) {
			for (const member of getUnionMembers(node)) {
				const actual = member ? getTupleLength(member) : 0;

				if (actual !== undefined && actual !== expected) {
					context.report({
						data: { actual, expected },
						messageId: "captures",
						node: member ?? fallbackNode,
					});
				}
			}
		}

		function checkFlags(
			node: TSESTree.TypeNode | undefined,
			expected: string,
			fallbackNode: TSESTree.Node,
		) {
			const actual = node ? getStringLiteral(node) : "";

			if (actual !== undefined && sortFlags(actual) !== sortFlags(expected)) {
				context.report({
					data: { actual, expected },
					messageId: "flags",
					node: node ?? fallbackNode,
				});
			}
		}

		function checkNames(
			node: TSESTree.TypeNode | undefined,
			expected: string[],
			fallbackNode: TSESTree.Node,
		) {
			for (const member of getUnionMembers(node)) {
				const actual = member ? getKeys(member) : [];

				if (!actual) {
					continue;
				}

				const missing = expected.filter((name) => !actual.includes(name));
				const unknown = actual.filter((name) => !expected.includes(name));

				if (missing.length) {
					context.report({
						data: { names: missing.join(", ") },
						messageId: "missingNames",
						node: member ?? fallbackNode,
					});
				}

				if (unknown.length) {
					context.report({
						data: { names: unknown.join(", ") },
						messageId: "unknownNames",
						node: member ?? fallbackNode,
					});
				}
			}
		}
	},
	meta: {
		docs: {
			description:
				"Enforce that the type arguments of `regex.as()` match its pattern and flags.",
		},
		messages: {
			captures:
				"This pattern has {{ expected }} capturing group(s), but its type has {{ actual }}.",
			flags:
				'This pattern\'s flags are "{{ expected }}", but its type has "{{ actual }}".',
			missingNames:
				"This pattern has named groups its type doesn't: {{ names }}.",
			unknownNames:
				"This pattern doesn't have named groups its type does: {{ names }}.",
		},
		schema: [],
		type: "problem",
	},
	name: "valid-as-types",
});

function getGroups(pattern: AST.Pattern) {
	const names = new Set<string>();
	let count = 0;

	visitRegExpAST(pattern, {
		onCapturingGroupEnter(node) {
			count += 1;

			if (node.name) {
				names.add(node.name);
			}
		},
	});

	return { count, names: Array.from(names) };
}

/** Gets an object type's keys, if they're all known. */
function getKeys(node: TSESTree.TypeNode) {
	return node.type === AST_NODE_TYPES.TSTypeLiteral &&
		node.members.every(isPlainProperty)
		? node.members.map((member) => getPropertyName(member))
		: undefined;
}

function getPropertyName({ key }: TSESTree.TSPropertySignatureNonComputedName) {
	return key.type === AST_NODE_TYPES.Identifier ? key.name : String(key.value);
}

function getStringLiteral(node: TSESTree.TypeNode) {
	return node.type === AST_NODE_TYPES.TSLiteralType &&
		node.literal.type === AST_NODE_TYPES.Literal &&
		typeof node.literal.value === "string"
		? node.literal.value
		: undefined;
}

/** Gets how many elements a tuple type has, if that's known. */
function getTupleLength(node: TSESTree.TypeNode): number | undefined {
	if (
		node.type === AST_NODE_TYPES.TSTypeOperator &&
		node.operator === "readonly" &&
		node.typeAnnotation
	) {
		return getTupleLength(node.typeAnnotation);
	}

	return node.type === AST_NODE_TYPES.TSTupleType &&
		!node.elementTypes.some(
			(element) => element.type === AST_NODE_TYPES.TSRestType,
		)
		? node.elementTypes.length
		: undefined;
}

function getUnionMembers(node: TSESTree.TypeNode | undefined) {
	return node?.type === AST_NODE_TYPES.TSUnionType ? node.types : [node];
}

function isPlainProperty(
	node: TSESTree.TypeElement,
): node is TSESTree.TSPropertySignatureNonComputedName {
	return node.type === AST_NODE_TYPES.TSPropertySignature && !node.computed;
}
