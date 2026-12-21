import {
	AST_NODE_TYPES,
	ESLintUtils,
	TSESTree,
} from "@typescript-eslint/utils";

import {
	getStaticFlags,
	isMemberNamed,
	resolveRegexCall,
} from "../arkregex/calls.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import { isRegexType, isStringType } from "../arkregex/types.ts";
import { followsWord } from "../nodes.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "preferExec" | "useExec">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();
		const { sourceCode } = context;

		// Without strictNullChecks, arkregex's types infer never for classes
		if (lacksStrictNullChecksIn(sourceCode)) {
			return {};
		}

		function getArgumentText(node: TSESTree.Node) {
			const text = sourceCode.getText(node);

			return node.type === AST_NODE_TYPES.SequenceExpression
				? `(${text})`
				: text;
		}

		/** Whether a node has comments that would be lost by only keeping some of its descendants. */
		function hasOtherComments(node: TSESTree.Node, ...kept: TSESTree.Node[]) {
			const [count, ...keptCounts] = [node, ...kept].map(
				(commented) => sourceCode.getCommentsInside(commented).length,
			);

			return count > keptCounts.reduce((a, b) => a + b);
		}

		/**
		 * Whether the result goes somewhere typed as .match()'s RegExpMatchArray, which
		 * arkregex's narrower exec array may not fit: a let or var that could be given
		 * other matches, or a place with a type, such as an argument or a callback's
		 * return value.
		 */
		function keepsMatchType(node: TSESTree.CallExpression) {
			const { parent } = node;

			return (
				(parent.type === AST_NODE_TYPES.VariableDeclarator &&
					parent.init === node &&
					parent.parent.kind !== "const") ||
				checker.getContextualType(services.esTreeNodeToTSNodeMap.get(node)) !==
					undefined
			);
		}

		function getPatternText(node: TSESTree.Node) {
			const text = sourceCode.getText(node);

			switch (node.type) {
				case AST_NODE_TYPES.TSAsExpression:
				case AST_NODE_TYPES.TSSatisfiesExpression:
				case AST_NODE_TYPES.TSTypeAssertion:
					return `(${text})`;

				default:
					return text;
			}
		}

		return {
			CallExpression(node) {
				const { callee } = node;

				if (
					!isMemberNamed(callee, "match") ||
					isInOptionalChain(callee) ||
					node.arguments.length !== 1
				) {
					return;
				}

				const [pattern] = node.arguments;
				const call = resolveRegexCall(pattern, sourceCode);

				if (
					!call ||
					!isRegexType(services.getTypeAtLocation(pattern), checker) ||
					getStaticFlags(call, sourceCode)?.includes("g") !== false ||
					!isStringType(services.getTypeAtLocation(callee.object), checker)
				) {
					return;
				}

				context.report({
					messageId: "preferExec",
					node: callee.property,
					suggest:
						hasOtherComments(node, callee.object, pattern) ||
						keepsMatchType(node)
							? []
							: [
									{
										fix: (fixer) =>
											fixer.replaceText(
												node,
												`${followsWord(node, sourceCode) ? " " : ""}${getPatternText(pattern)}.exec(${getArgumentText(callee.object)})`,
											),
										messageId: "useExec",
									},
								],
				});
			},
		};
	},
	meta: {
		docs: {
			description:
				"Prefer `.exec()`, which arkregex types, over a string's `.match()`.",
			requiresTypeChecking: true,
		},
		hasSuggestions: true,
		messages: {
			preferExec:
				"Prefer the pattern's .exec(), which has inferred types, over .match().",
			useExec: "Use .exec().",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-exec",
});

/** Whether `?.` could skip evaluating a member, which can't be done for an argument. */
function isInOptionalChain(node: TSESTree.Node): boolean {
	switch (node.type) {
		case AST_NODE_TYPES.CallExpression:
			return node.optional || isInOptionalChain(node.callee);

		case AST_NODE_TYPES.MemberExpression:
			return node.optional || isInOptionalChain(node.object);

		case AST_NODE_TYPES.TSNonNullExpression:
			return isInOptionalChain(node.expression);

		default:
			return false;
	}
}
