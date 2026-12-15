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

		return {
			CallExpression(node) {
				const { callee } = node;

				if (
					!isMemberNamed(callee, "match") ||
					callee.optional ||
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
					suggest: [
						{
							fix: (fixer) =>
								fixer.replaceText(
									node,
									`${sourceCode.getText(pattern)}.exec(${getArgumentText(callee.object)})`,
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
