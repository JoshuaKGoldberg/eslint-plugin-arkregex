import {
	AST_NODE_TYPES,
	ParserServicesWithTypeInformation,
	TSESTree,
} from "@typescript-eslint/utils";

import { isMemberNamed, resolveRegexCall } from "../arkregex/calls.ts";
import { isRegexType } from "../arkregex/types.ts";
import { isGlobal } from "../nodes.ts";
import { createRule } from "../utils.ts";

const staticProperties = new Set([
	"$&",
	"$'",
	"$+",
	"$_",
	"$`",
	"input",
	"lastMatch",
	"lastParen",
	"leftContext",
	"rightContext",
	...Array.from({ length: 9 }, (_, index) => `$${String(index + 1)}`),
]);

export const rule = createRule<[], "compile" | "static">({
	create(context) {
		const { sourceCode } = context;
		const services =
			sourceCode.parserServices as Partial<ParserServicesWithTypeInformation>;

		function isRegex(node: TSESTree.Expression) {
			return (
				!!resolveRegexCall(node, sourceCode) ||
				(!!services.program &&
					!!services.getTypeAtLocation &&
					isRegexType(
						services.getTypeAtLocation(node),
						services.program.getTypeChecker(),
					))
			);
		}

		return {
			MemberExpression(node) {
				if (isMemberNamed(node, "compile") && isRegex(node.object)) {
					context.report({ messageId: "compile", node: node.property });
					return;
				}

				const name = getPropertyName(node);

				if (
					name !== undefined &&
					staticProperties.has(name) &&
					isGlobal(node.object, "RegExp", sourceCode)
				) {
					context.report({ data: { name }, messageId: "static", node });
				}
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow `.compile()` and static `RegExp` properties such as `RegExp.$1`.",
		},
		messages: {
			compile:
				"compile() changes what this matches, but not its types. Create another pattern with regex() instead.",
			static:
				"RegExp.{{name}} is from whichever pattern last matched anywhere, and isn't typed by arkregex. Use the result of .exec() instead.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-legacy-features",
});

function getPropertyName(node: TSESTree.MemberExpression) {
	if (!node.computed) {
		return node.property.type === AST_NODE_TYPES.Identifier
			? node.property.name
			: undefined;
	}

	return node.property.type === AST_NODE_TYPES.Literal &&
		typeof node.property.value === "string"
		? node.property.value
		: undefined;
}
