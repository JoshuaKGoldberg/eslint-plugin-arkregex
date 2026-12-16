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
				for (const { 0: character, index } of sourceCode
					.getText(node)
					.matchAll(/[^ ]/gu)) {
					const codePoint = character.codePointAt(0)!;

					if (isInvisible(codePoint)) {
						const start = nodeStart + index;
						const range: AST.Range = [start, start + character.length];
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
