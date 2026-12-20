import {
	ASTUtils,
	ParserServicesWithTypeInformation,
	TSESTree,
} from "@typescript-eslint/utils";

import { resolveRegexCall, unwrapTypes } from "../arkregex/calls.ts";
import { isRegexType } from "../arkregex/types.ts";
import { getDestructuredValue, isGlobal } from "../nodes.ts";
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

		function getName(node: TSESTree.MemberExpression | TSESTree.Property) {
			return ASTUtils.getPropertyName(node, sourceCode.getScope(node));
		}

		function checkStatic(
			node: TSESTree.MemberExpression | TSESTree.Property,
			object: TSESTree.Node,
		) {
			const name = getName(node);

			if (
				name !== null &&
				staticProperties.has(name) &&
				isGlobal(object, "RegExp", sourceCode)
			) {
				context.report({ data: { name }, messageId: "static", node });
			}
		}

		return {
			MemberExpression(node) {
				if (getName(node) === "compile" && isRegex(node.object)) {
					context.report({ messageId: "compile", node: node.property });
					return;
				}

				checkStatic(node, unwrapTypes(node.object));
			},
			// const { $1 } = RegExp, and other destructuring
			"ObjectPattern > Property"(node: TSESTree.Property) {
				const value = getDestructuredValue(node);

				if (!value) {
					return;
				}

				if (
					getName(node) === "compile" &&
					isRegex(value as TSESTree.Expression)
				) {
					context.report({ messageId: "compile", node: node.key });
					return;
				}

				checkStatic(node, unwrapTypes(value));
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
