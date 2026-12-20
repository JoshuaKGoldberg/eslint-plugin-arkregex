import {
	AST_NODE_TYPES,
	ASTUtils,
	ESLintUtils,
	TSESTree,
} from "@typescript-eslint/utils";

import { isRegexType } from "../arkregex/types.ts";
import { createRule } from "../utils.ts";

const names = new Set([
	"infer",
	"inferCaptures",
	"inferExecArray",
	"inferNamedCaptures",
]);

export const rule = createRule<[], "runtimeInfer">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();
		const { sourceCode } = context;

		/** Reports a property read from a pattern, as in .infer, ["infer"] or { infer }. */
		function check(
			key: TSESTree.Node,
			name: null | string,
			object: TSESTree.Node,
		) {
			if (
				name !== null &&
				names.has(name) &&
				isRegexType(services.getTypeAtLocation(object), checker)
			) {
				context.report({
					data: { name },
					messageId: "runtimeInfer",
					node: key,
				});
			}
		}

		return {
			MemberExpression(node) {
				check(
					node.property,
					ASTUtils.getPropertyName(node, sourceCode.getScope(node)),
					node.object,
				);
			},
			"ObjectPattern > Property"(node: TSESTree.Property) {
				const pattern = node.parent;

				check(
					node.key,
					ASTUtils.getPropertyName(node, sourceCode.getScope(node)),
					// TypeScript doesn't give types to patterns in assignments, as in
					// ({ infer } = pattern), so the value's type is used
					pattern.parent.type === AST_NODE_TYPES.AssignmentExpression &&
						pattern.parent.left === pattern
						? pattern.parent.right
						: pattern,
				);
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow using the type-only `infer` properties of patterns as values.",
			requiresTypeChecking: true,
		},
		messages: {
			runtimeInfer:
				".{{ name }} only exists in types, and is undefined at runtime. Use it in a type with typeof.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-runtime-infer",
});
