import type {
	ClassStringDisjunction,
	StringAlternative,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { RESERVED_DOUBLE_PUNCTUATOR_CHARS } from "../../analysis/syntax.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, getPatternLocation, node, pattern } =
				patternContext;
			return {
				onStringAlternativeEnter(saNode) {
					const csdNode = saNode.parent;

					if (
						saNode.elements.length === 1 &&
						// \q{a|} also matches the empty string, so \q{} is needed anyway
						csdNode.alternatives.every((alt) => alt.elements.length)
					) {
						context.report({
							fix: fixReplaceNode(csdNode, () => {
								// as in [\uD83D\q{\uDE00}], which would become one character
								if (!canUnwrapped(csdNode, saNode.raw)) {
									return null;
								}

								const alternativesText = csdNode.alternatives
									.filter((alt) => alt !== saNode)
									.map((alt) => alt.raw)
									.join("|");
								if (!alternativesText.length) {
									const escape =
										isNeedEscapeForAdjacentPreviousCharacter(csdNode, saNode) ||
										isNeedEscapeForAdjacentNextCharacter(csdNode, saNode)
											? "\\"
											: "";
									return `${escape}${saNode.raw}`;
								}

								if (
									csdNode.parent.type === "ClassIntersection" ||
									csdNode.parent.type === "ClassSubtraction"
								) {
									const escape = saNode.raw === "^" ? "\\" : "";
									return String.raw`[${escape}${saNode.raw}\q{${alternativesText}}]`;
								}

								const escape = isNeedEscapeForAdjacentPreviousCharacter(
									csdNode,
									saNode,
								)
									? "\\"
									: "";
								return String.raw`${escape}${saNode.raw}\q{${alternativesText}}`;
							}),
							loc: getPatternLocation(saNode),
							messageId: "unexpected",
							node,
						});
					}
				},
			};

			/**
			 * Checks whether the given character requires escaping
			 * when adjacent to the previous character.
			 */
			function isNeedEscapeForAdjacentPreviousCharacter(
				disjunction: ClassStringDisjunction,
				character: StringAlternative,
			) {
				const char = character.raw;
				// Avoid [A&&\q{&}] => [A&&&]
				if (
					RESERVED_DOUBLE_PUNCTUATOR_CHARS.has(char) &&
					// The previous character is the same
					pattern[disjunction.start - 1] === char
				) {
					return true;
				}

				// Avoid [\q{^|ab}] => [^\q{ab}]
				return (
					char === "^" &&
					disjunction.parent.type === "CharacterClass" &&
					disjunction.parent.start === disjunction.start - 1
				);
			}

			/**
			 * Checks whether the given character requires escaping
			 * when adjacent to the next character.
			 */
			function isNeedEscapeForAdjacentNextCharacter(
				disjunction: ClassStringDisjunction,
				character: StringAlternative,
			) {
				const char = character.raw;
				// Avoid [\q{&}&&A] => [&&&A]
				return (
					RESERVED_DOUBLE_PUNCTUATOR_CHARS.has(char) &&
					// The next character is the same
					pattern[disjunction.end] === char
				);
			}
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description: "Disallow single characters in `\\q{}`.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected string disjunction of single character.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-string-literal",
});
