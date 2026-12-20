import type { AST } from "eslint";

import { definePatternVisitor } from "../../analysis/context.ts";
import { toCharSetSource } from "../../analysis/refa.ts";
import { isInvisible } from "../../analysis/unicode.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		const { sourceCode } = context;

		return definePatternVisitor(context, {
			createVisitor({ flags, node }) {
				if (node.type !== "Literal") {
					return {};
				}

				const [nodeStart] = node.range as AST.Range;

				// Escapes such as "\u200b" are visible, so this checks source code
				const text = sourceCode.getText(node);

				for (const { 0: character, index } of text.matchAll(/[^ ]/gu)) {
					const codePoint = character.codePointAt(0)!;

					if (isInvisible(codePoint)) {
						// A backslash before it, as in "a\<NBSP>b", is part of the same escape
						const escaped = isEscaped(
							text,
							character === "\n" && text[index - 1] === "\r"
								? index - 1
								: index,
						);

						if (escaped && /[\n\r\u2028\u2029]/.test(character)) {
							// a line continuation, which isn't part of the string
							continue;
						}

						const start = nodeStart + index - (escaped ? 1 : 0);
						const range: AST.Range = [
							start,
							nodeStart + index + character.length,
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
