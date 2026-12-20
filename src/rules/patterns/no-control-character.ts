import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention, mentionChar } from "../../analysis/mention.ts";
import { createPatternRule } from "../../utils.ts";

/** Control characters that have their own escapes, in both strings and patterns. */
const escapes = new Map([
	[0x00, "\\0"],
	[0x09, "\\t"],
	[0x0a, "\\n"],
	[0x0b, "\\v"],
	[0x0c, "\\f"],
	[0x0d, "\\r"],
]);

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			getPatternLocation,
			node,
			patternSource,
		}: PatternContext): PatternVisitor {
			return {
				onCharacterEnter(character) {
					if (character.value > 0x1f) {
						return;
					}

					// Only found for control characters, as finding it is slow in long patterns
					const written =
						patternSource.getSourceText(character) ?? character.raw;
					const escape = escapes.get(character.value);

					if (
						(escape && [`\\${escape}`, escape].includes(written)) ||
						// [\b] is a backspace in a character class, which no-escape-backspace reports,
						// and backspaces and NULs are often intended when written as escapes,
						// as in \x08 or \x00, which is how prefer-regex writes NULs
						(character.value === 0x08 && character.raw === "\\b") ||
						// no-unescaped-boundaries reports "\b" string escapes outside classes
						(character.value === 0x08 &&
							written === "\\b" &&
							character.parent.type !== "CharacterClass") ||
						((character.value === 0x00 || character.value === 0x08) &&
							/^\\{1,2}(?:x0[08]|u000[08]|u\{0*[08]\})$/iu.test(written))
					) {
						return;
					}

					context.report({
						data: { char: mentionChar(character) },
						loc: getPatternLocation(character),
						messageId: "unexpected",
						node,
						suggest:
							escape && character.value
								? [
										{
											data: { escape: mention(escape) },
											fix: fixReplaceNode(
												character,
												String.fromCodePoint(character.value),
											),
											messageId: "escape",
										},
									]
								: [],
					});
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description:
				"Disallow control characters that don't have their own escape.",
		},
		hasSuggestions: true,
		messages: {
			escape: "Use {{escape}} instead.",
			unexpected: "Unexpected control character {{char}}.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-control-character",
});
