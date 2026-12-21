import { Chars, toUnicodeSet } from "regexp-ast-analysis";

import type {
	CharacterClass,
	CharacterClassElement,
	CharacterClassRange,
	EscapeCharacterSet,
	ExpressionCharacterClass,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { getLocalFlags } from "../../analysis/modifiers.ts";
import { CP_DIGIT_NINE, CP_DIGIT_ZERO } from "../../analysis/unicode.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Returns whether the given character class element is equivalent to `\d`.
 */
function isDigits(
	element: CharacterClassElement,
): element is CharacterClassRange | EscapeCharacterSet {
	return (
		(element.type === "CharacterSet" &&
			element.kind === "digit" &&
			!element.negate) ||
		(element.type === "CharacterClassRange" &&
			element.min.value === CP_DIGIT_ZERO &&
			element.max.value === CP_DIGIT_NINE)
	);
}

export const rule = createPatternRule({
	create(context) {
		const insideCharacterClass: "d" | "ignore" | "range" =
			getOptions(context).insideCharacterClass ?? "ignore";

		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			function verifyCharacterClass(
				ccNode: CharacterClass | ExpressionCharacterClass,
			) {
				// Modifier groups such as (?-i:) change what classes match
				const localFlags = getLocalFlags(ccNode, flags);
				const charSet = toUnicodeSet(ccNode, localFlags);
				const digit = Chars.digit(localFlags);

				let predefined: string | undefined = undefined;
				if (charSet.equals(digit)) {
					predefined = "\\d";
				} else if (charSet.equals(digit.negate())) {
					predefined = "\\D";
				}

				if (predefined) {
					context.report({
						data: {
							expr: mention(ccNode),
							instead: predefined,
							type: "character class",
						},
						fix: fixReplaceNode(ccNode, predefined),
						loc: getPatternLocation(ccNode),
						messageId: "unexpected",
						node,
					});
					return;
				}

				if (
					insideCharacterClass === "ignore" ||
					ccNode.type !== "CharacterClass"
				) {
					return;
				}

				const expected = insideCharacterClass === "d" ? "\\d" : "0-9";

				// check the elements in this character class
				for (const e of ccNode.elements) {
					if (isDigits(e) && e.raw !== expected) {
						context.report({
							data: {
								expr: mention(e),
								instead: expected,
								type:
									e.type === "CharacterSet"
										? "character set"
										: "character class range",
							},
							fix:
								expected === "0-9" && joinsNeighbors(ccNode, e)
									? () => null
									: fixReplaceNode(e, expected),
							loc: getPatternLocation(e),
							messageId: "unexpected",
							node,
						});
					}
				}
			}

			return {
				onCharacterClassEnter: verifyCharacterClass,
				onExpressionCharacterClassEnter: verifyCharacterClass,
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ insideCharacterClass: "ignore" }],
		docs: { description: "Prefer `\\d` over `[0-9]`.", stylistic: true },
		fixable: "code",
		messages: {
			unexpected: "Unexpected {{type}} {{expr}}. Use '{{instead}}' instead.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					insideCharacterClass: {
						description:
							"Which way to write digits in classes with other elements.",
						enum: ["ignore", "range", "d"],
						type: "string",
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "prefer-d",
});

// Escapes that a digit after would extend, as in \1, \c, \x3 and \u03, which without u
// can parse as separate characters, as \x3 does
const takesDigits =
	/(?<!\\)(?:\\\\)*\\(?:[0-7]{1,2}|c|x[\da-f]?|u[\da-f]{0,3})$/i;

/**
 * Whether 0-9 in place of an element would join what's next to it: a -, as in
 * [%-\d] becoming [%-0-9], or an escape that can take the 0, as in [\1\d]
 * becoming [\10-9].
 */
function joinsNeighbors(
	ccNode: CharacterClass,
	element: CharacterClassElement,
) {
	const before = ccNode.raw.slice(0, element.start - ccNode.start);

	return (
		before.endsWith("-") ||
		ccNode.raw[element.end - ccNode.start] === "-" ||
		takesDigits.test(before)
	);
}
