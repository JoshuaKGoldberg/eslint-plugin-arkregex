import type { TSESLint } from "@typescript-eslint/utils";
import type { Rule } from "eslint";
import type { CallExpression, Expression, Literal } from "estree";

import type { Pattern } from "../../analysis/ast.ts";
import type { ReferenceElement } from "../../analysis/nodes.ts";

import { extractCaptures } from "../../analysis/common.ts";
import { getPatternContexts } from "../../analysis/context.ts";
import { isKnownMethodCall, parseReplacements } from "../../analysis/nodes.ts";
import { isString } from "../../analysis/typeTracker.ts";
import { resolveRegexCall } from "../../arkregex/calls.ts";
import { createPatternRule } from "../../utils.ts";

function extractDollarReplacements(context: Rule.RuleContext, node: Literal) {
	return parseReplacements(context, node).filter(
		(e): e is ReferenceElement => e.type === "ReferenceElement",
	);
}

export const rule = createPatternRule({
	create(context) {
		const sourceCode = context.sourceCode;

		function getPattern(node: Expression) {
			const call = resolveRegexCall(
				node as never,
				sourceCode as unknown as TSESLint.SourceCode,
			);

			return (
				call &&
				getPatternContexts(context).find(
					({ regexNode }) => (regexNode as unknown) === call.node,
				)?.patternAst
			);
		}

		function verify(patternNode: Pattern, replacement: Literal) {
			const captures = extractCaptures(patternNode);
			for (const dollarReplacement of extractDollarReplacements(
				context,
				replacement,
			)) {
				if (typeof dollarReplacement.ref === "number") {
					if (captures.count < dollarReplacement.ref) {
						context.report({
							data: {
								num: String(dollarReplacement.ref),
								refText: dollarReplacement.refText,
							},
							loc: {
								end: sourceCode.getLocFromIndex(dollarReplacement.range[1]),
								start: sourceCode.getLocFromIndex(dollarReplacement.range[0]),
							},
							messageId:
								captures.count > 0 ? "numberRef" : "numberRefCapturingNotFound",
							node: replacement,
						});
					}
				} else {
					if (!captures.names.has(dollarReplacement.ref)) {
						context.report({
							data: {
								refText: dollarReplacement.refText,
							},
							loc: {
								end: sourceCode.getLocFromIndex(dollarReplacement.range[1]),
								start: sourceCode.getLocFromIndex(dollarReplacement.range[0]),
							},
							messageId:
								captures.names.size > 0
									? "namedRef"
									: "namedRefNamedCapturingNotFound",
							node: replacement,
						});
					}
				}
			}
		}

		return {
			CallExpression(node: CallExpression) {
				if (!isKnownMethodCall(node, { replace: 2, replaceAll: 2 })) {
					return;
				}

				const mem = node.callee;
				const replacementTextNode = node.arguments[1];
				if (
					replacementTextNode.type !== "Literal" ||
					typeof replacementTextNode.value !== "string"
				) {
					return;
				}

				const patternNode = getPattern(node.arguments[0]);
				if (!patternNode) {
					return;
				}

				if (!isString(context, mem.object)) {
					return;
				}

				verify(patternNode, replacementTextNode);
			},
		};
	},
	meta: {
		docs: {
			description: "Disallow `$` replacements that refer to missing groups.",
		},
		messages: {
			namedRef:
				"'$<{{ refText }}>' replacement will be ignored because the named capturing group is not found. Use '$$' if you want to escape '$'.",
			namedRefNamedCapturingNotFound:
				"'$<{{ refText }}>' replacement will insert '$<{{ refText }}>' because named capturing group is not found. Use '$$' if you want to escape '$'.",
			numberRef:
				"'${{ refText }}' replacement will insert '${{ refText }}' because there are less than {{ num }} capturing groups. Use '$$' if you want to escape '$'.",
			numberRefCapturingNotFound:
				"'${{ refText }}' replacement will insert '${{ refText }}' because capturing group is not found. Use '$$' if you want to escape '$'.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-dollar-replacements",
});
