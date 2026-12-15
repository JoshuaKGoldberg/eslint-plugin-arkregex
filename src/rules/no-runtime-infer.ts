import { ESLintUtils } from "@typescript-eslint/utils";

import { isMemberNamed } from "../arkregex/calls.ts";
import { isRegexType } from "../arkregex/types.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "runtimeInfer">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();

		return {
			MemberExpression(node) {
				if (
					isMemberNamed(
						node,
						"infer",
						"inferCaptures",
						"inferExecArray",
						"inferNamedCaptures",
					) &&
					isRegexType(services.getTypeAtLocation(node.object), checker)
				) {
					context.report({
						data: { name: node.property.name },
						messageId: "runtimeInfer",
						node: node.property,
					});
				}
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
