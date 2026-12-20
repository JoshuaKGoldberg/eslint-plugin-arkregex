import type { AST, Rule } from "eslint";
import type { Expression } from "estree";

import { definePatternVisitor } from "../../analysis/context.ts";
import { dereferenceOwnedVariable } from "../../analysis/nodes.ts";
import { toCharSetSource } from "../../analysis/refa.ts";
import { isInvisible } from "../../analysis/unicode.ts";
import { unwrapTypes } from "../../arkregex/calls.ts";
import { getTemplateElementRange } from "../../patterns/strings.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		const { sourceCode } = context;

		return definePatternVisitor(context, {
			createVisitor({ flags, node, patternSource }) {
				for (const [start, end, template] of getTextRanges(
					context,
					patternSource.node,
				)) {
					// Escapes such as "\u200b" are visible, so this checks source code
					checkText(sourceCode.text.slice(start, end), start, template);
				}

				function checkText(text: string, textStart: number, template: boolean) {
					for (const { 0: character, index } of text.matchAll(/[^ ]/gu)) {
						const codePoint = character.codePointAt(0)!;

						if (!isInvisible(codePoint)) {
							continue;
						}

						const lineBreak = /[\n\r\u2028\u2029]/.test(character);

						// Templates can have line breaks, and \r\n in one is just \n
						if (template && /[\n\r]/.test(character)) {
							continue;
						}

						// A backslash before it, as in "a\<NBSP>b", is part of the same escape
						const escaped = isEscaped(
							text,
							character === "\n" && text[index - 1] === "\r"
								? index - 1
								: index,
						);

						if (escaped && lineBreak) {
							// a line continuation, which isn't part of the string
							continue;
						}

						const range: AST.Range = [
							textStart + index - (escaped ? 1 : 0),
							textStart + index + character.length,
						];
						const instead = toCharSetSource(codePoint, flags);

						context.report({
							data: { instead },
							fix: (fixer) => fixer.replaceTextRange(range, instead),
							loc: {
								end: sourceCode.getLocFromIndex(range[1]),
								start: sourceCode.getLocFromIndex(range[0]),
							},
							messageId: "unexpected",
							node,
						});
					}
				}

				return {};
			},
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description: "Disallow invisible characters that aren't escaped.",
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected invisible character. Use '{{instead}}' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-invisible-character",
});

/** Whether the character at an index follows an odd number of backslashes. */
function isEscaped(text: string, index: number) {
	let backslashes = 0;

	while (text[index - 1 - backslashes] === "\\") {
		backslashes++;
	}

	return backslashes % 2 === 1;
}

/**
 * Finds where the text of strings and templates in a pattern is, between their quotes,
 * including ones joined with +, in ${} and in variables only the pattern uses.
 * String.raw templates are left out, as escapes would change them.
 */
function getTextRanges(
	context: Rule.RuleContext,
	wrapped: Expression,
): [number, number, boolean][] {
	// as in "a" as const
	// and in const a = "a" as const
	const node = unwrapTypes(
		dereferenceOwnedVariable(
			context,
			unwrapTypes(wrapped as never) as unknown as Expression,
		) as never,
	) as unknown as Expression;
	const [start, end] = node.range!;

	switch (node.type) {
		case "BinaryExpression":
			return node.operator === "+" && node.left.type !== "PrivateIdentifier"
				? [
						...getTextRanges(context, node.left),
						...getTextRanges(context, node.right),
					]
				: [];

		case "Literal":
			return typeof node.value === "string"
				? [[start + 1, end - 1, false]]
				: [];

		case "TemplateLiteral":
			return [
				...node.quasis.map((quasi): [number, number, boolean] => [
					...getTemplateElementRange(
						quasi as never,
						context.sourceCode as never,
					),
					true,
				]),
				...node.expressions.flatMap((expression) =>
					getTextRanges(context, expression),
				),
			];

		default:
			return [];
	}
}
