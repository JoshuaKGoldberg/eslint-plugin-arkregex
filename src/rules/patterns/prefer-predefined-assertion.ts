import {
	Chars,
	getFirstCharAfter,
	getMatchingDirectionFromAssertionKind,
	invertMatchingDirection,
	toUnicodeSet,
} from "regexp-ast-analysis";

import type {
	CharacterClass,
	CharacterSet,
	ExpressionCharacterClass,
	LookaroundAssertion,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

/**
 * If the lookaround only consists of a single character, character set, or
 * character class, then this single character will be returned.
 */
function getCharacters(
	lookaround: LookaroundAssertion,
): CharacterClass | CharacterSet | ExpressionCharacterClass | null {
	if (lookaround.alternatives.length === 1) {
		const alt = lookaround.alternatives[0];
		if (alt.elements.length === 1) {
			const first = alt.elements[0];
			if (
				first.type === "CharacterSet" ||
				first.type === "CharacterClass" ||
				first.type === "ExpressionCharacterClass"
			) {
				return first;
			}
		}
	}

	return null;
}

/** Whether the element next to a node, in a direction, is or may be an assertion. */
function nextToAssertion(node: LookaroundAssertion, direction: "ltr" | "rtl") {
	const alternative = node.parent;
	if (alternative.type !== "Alternative") {
		return true;
	}

	const next =
		alternative.elements[
			alternative.elements.indexOf(node) + (direction === "ltr" ? 1 : -1)
		];
	if (!next) {
		return alternative.parent.type !== "Pattern";
	}

	const consuming = (n: typeof next): boolean =>
		n.type === "Character" ||
		n.type === "CharacterSet" ||
		n.type === "CharacterClass" ||
		n.type === "ExpressionCharacterClass" ||
		(n.type === "Quantifier" && n.min >= 1 && consuming(n.element));
	return !consuming(next);
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, patternSource } =
				patternContext;

			const word = Chars.word(flags);
			const nonWord = Chars.word(flags).negate();

			// /\b/ == /(?<!\w)(?=\w)|(?<=\w)(?!\w)/
			// /\B/ == /(?<=\w)(?=\w)|(?<!\w)(?!\w)/

			/**
			 * Tries to replace the given assertion with a word boundary
			 * assertion
			 */
			function replaceWordAssertion(
				aNode: LookaroundAssertion,
				wordNegated: boolean,
			): void {
				const direction = getMatchingDirectionFromAssertionKind(aNode.kind);

				/**
				 * Whether the lookaround is equivalent to (?!\w) / (?&lt;!\w) or (?=\w) / (?&lt;=\w)
				 */
				let lookaroundNegated = aNode.negate;
				if (wordNegated) {
					// if the lookaround only contains a \W, then we have to negate the lookaround, so it only
					// contains a \w. This is only possible iff we know that the pattern requires at least one
					// character after the lookaround (in the direction of the lookaround).
					//
					// Examples:
					// (?=\W) == (?!\w|$)   ; Here we need to eliminate the $ which can be done by proving that the
					//                        pattern matches another character after the lookahead. Example:
					// (?=\W).+ == (?!\w).+ ; Since we know that the lookahead is always followed by a dot, we
					//                        eliminate the $ alternative because it will always reject.
					// (?!\W).+ == (?=\w|$).+ == (?=\w).+

					const after = getFirstCharAfter(aNode, direction, flags);

					const hasNextCharacter = !after.edge;
					if (hasNextCharacter) {
						// we can successfully negate the lookaround
						lookaroundNegated = !lookaroundNegated;
					} else {
						// we couldn't negate the \W, so it's not possible to convert the lookaround into a
						// predefined assertion
						return;
					}
				}

				if (
					nextToAssertion(aNode, invertMatchingDirection(direction)) ||
					(wordNegated && nextToAssertion(aNode, direction))
				) {
					return;
				}

				const before = getFirstCharAfter(
					aNode,
					invertMatchingDirection(direction),
					flags,
				);
				if (before.edge) {
					// to do the branch elimination necessary, we need to know the previous/next character
					return;
				}

				let otherNegated;
				if (before.char.isSubsetOf(word)) {
					// we can think of the previous/next character as \w
					otherNegated = false;
				} else if (before.char.isSubsetOf(nonWord)) {
					// we can think of the previous/next character as \W
					otherNegated = true;
				} else {
					// the previous/next character is a subset of neither \w nor \W, so we can't do anything here
					return;
				}

				let kind;
				let replacement;
				if (lookaroundNegated === otherNegated) {
					// \B
					kind = "a negated word boundary assertion";
					replacement = "\\B";
				} else {
					// \b
					kind = "a word boundary assertion";
					replacement = "\\b";
				}

				if (kind && replacement) {
					context.report({
						data: { expr: replacement, kind },
						fix: fixReplaceNode(aNode, replacement),
						loc: getPatternLocation(aNode),
						messageId: "replace",
						node,
					});
				}
			}

			/**
			 * Tries to replace the given assertion with a edge assertion
			 */
			function replaceEdgeAssertion(
				aNode: LookaroundAssertion,
				lineAssertion: boolean,
			): void {
				if (!aNode.negate) {
					return;
				}

				if (flags.multiline === lineAssertion) {
					const replacement = aNode.kind === "lookahead" ? "$" : "^";

					// $ isn't accepted in the middle of a pattern, but (?![^]) is
					if (!patternSource.acceptsReplacement(aNode, replacement)) {
						return;
					}

					context.report({
						data: { expr: replacement, kind: "an edge assertion" },
						fix: fixReplaceNode(aNode, replacement),
						loc: getPatternLocation(aNode),
						messageId: "replace",
						node,
					});
				}
			}

			return {
				onAssertionEnter(aNode) {
					if (aNode.kind !== "lookahead" && aNode.kind !== "lookbehind") {
						// this rule doesn't affect predefined assertions
						return;
					}

					const chars = getCharacters(aNode);
					if (chars === null) {
						return;
					}

					if (chars.type === "CharacterSet") {
						if (chars.kind === "word") {
							replaceWordAssertion(aNode, chars.negate);
							return;
						}

						if (chars.kind === "any") {
							replaceEdgeAssertion(aNode, !flags.dotAll);
							return;
						}
					}

					const set = toUnicodeSet(chars, flags);
					if (!set.accept.isEmpty) {
						// the set contains strings, so it can't be replaced with a predefined assertion
						return;
					}

					const charSet = set.chars;
					if (charSet.isAll) {
						replaceEdgeAssertion(aNode, false);
					} else if (charSet.equals(word)) {
						replaceWordAssertion(aNode, false);
					} else if (charSet.equals(nonWord)) {
						replaceWordAssertion(aNode, true);
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description:
				"Prefer `\\b`, `\\B`, `^` and `$` over equivalent lookarounds.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			replace:
				"This lookaround assertion can be replaced with {{kind}} ('{{expr}}').",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-predefined-assertion",
});
