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
import { isRegexType, isStringType } from "../arkregex/types.ts";
import { followsWord } from "../nodes.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "preferExec" | "useExec">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();
		const { sourceCode } = context;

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
					suggest: hasOtherComments(node, callee.object, pattern)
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
