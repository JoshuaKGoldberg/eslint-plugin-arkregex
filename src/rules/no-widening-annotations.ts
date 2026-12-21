import { AST_NODE_TYPES, TSESLint, TSESTree } from "@typescript-eslint/utils";

import { getRegexCall } from "../arkregex/calls.ts";
import { isWideRegexType } from "../arkregex/imports.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "removeAnnotation" | "widening">({
	create(context) {
		const { sourceCode } = context;

		// Without strictNullChecks, arkregex's types reject character classes
		if (lacksStrictNullChecksIn(sourceCode)) {
			return {};
		}

		return {
			'VariableDeclaration[kind="const"] > VariableDeclarator'(
				node: TSESTree.VariableDeclarator,
			) {
				const annotation = node.id.typeAnnotation;

				if (
					!node.init ||
					!annotation ||
					!isWideRegexType(annotation.typeAnnotation, sourceCode) ||
					isExported(node, sourceCode)
				) {
					return;
				}

				const call = getRegexCall(node.init, sourceCode);

				// Untyped regex.as() calls don't have any types to lose
				if (!call || (call.as && !call.node.typeArguments)) {
					return;
				}

				context.report({
					data: { type: sourceCode.getText(annotation.typeAnnotation) },
					messageId: "widening",
					node: annotation.typeAnnotation,
					suggest: [
						{
							fix: (fixer) => fixer.remove(annotation),
							messageId: "removeAnnotation",
						},
					],
				});
			},
		};
	},
	meta: {
		docs: {
			description:
				"Disallow type annotations that discard the types arkregex infers.",
		},
		hasSuggestions: true,
		messages: {
			removeAnnotation: "Remove the type annotation.",
			widening:
				"This {{ type }} annotation discards the types that arkregex infers for the pattern.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-widening-annotations",
});

/** Whether a variable's annotation may be there for its module's public types. */
function isExported(
	node: TSESTree.VariableDeclarator,
	sourceCode: TSESLint.SourceCode,
) {
	return (
		node.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
		sourceCode
			.getDeclaredVariables(node)
			.flatMap((variable) => variable.references)
			.some((reference) =>
				[
					AST_NODE_TYPES.ExportDefaultDeclaration,
					AST_NODE_TYPES.ExportSpecifier,
					AST_NODE_TYPES.TSExportAssignment,
				].includes(reference.identifier.parent.type),
			)
	);
}
