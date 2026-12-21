import type {
	CharacterClass,
	CharacterClassElement,
	ExpressionCharacterClass,
	UnicodeSetsCharacterClass,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import {
	exceedsTypedCaseVariants,
	hasTypeCaseMismatch,
	isCased,
} from "../../analysis/caseVariation.ts";
import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { getLocalFlags } from "../../analysis/modifiers.ts";
import { RESERVED_DOUBLE_PUNCTUATOR_CHARS } from "../../analysis/syntax.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

const ESCAPES_OUTSIDE_CHARACTER_CLASS = new Set("$()*+./?[{|");
const ESCAPES_OUTSIDE_CHARACTER_CLASS_WITH_U = new Set([
	...ESCAPES_OUTSIDE_CHARACTER_CLASS,
	"}",
]);

export const rule = createPatternRule({
	create(context) {
		const ignores: string[] = getOptions(context).ignores ?? ["="];

		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
			pattern,
			patternAst,
			patternSource,
		}: PatternContext): PatternVisitor {
			const characterClassStack: (CharacterClass | ExpressionCharacterClass)[] =
				[];
			return {
				onCharacterClassEnter(ccNode) {
					characterClassStack.push(ccNode);
				},
				onCharacterClassLeave(ccNode) {
					characterClassStack.pop();
					if (ccNode.negate) {
						return;
					}

					let messageData: { additional?: string; type: string },
						messageId: string;
					const unwrapped: string[] = ccNode.elements.map((_e, index) => {
						const element = ccNode.elements[index];
						return (
							(index === 0 ? getEscapedFirstRawIfNeeded(element) : null) ??
							(index === ccNode.elements.length - 1
								? getEscapedLastRawIfNeeded(element)
								: null) ??
							element.raw
						);
					});
					if (
						ccNode.elements.length !== 1 &&
						ccNode.parent.type === "CharacterClass"
					) {
						messageId = "unexpectedUnnecessaryNestingCharacterClass";
						messageData = {
							type: "unnecessary nesting character class",
						};
						if (!ccNode.elements.length) {
							// empty character class
							const nextElement =
								ccNode.parent.elements[
									ccNode.parent.elements.indexOf(
										ccNode as UnicodeSetsCharacterClass,
									) + 1
								];
							if (nextElement && isNeedEscapedForFirstElement(nextElement)) {
								unwrapped.push("\\"); // Add a backslash to escape the next character.
							}
						}
					} else {
						if (ccNode.elements.length !== 1) {
							return;
						}

						const element = ccNode.elements[0];
						if (ignores.length > 0 && ignores.includes(element.raw)) {
							return;
						}

						if (element.type === "Character") {
							if (changesOutsideClass(element.raw)) {
								return;
							}

							if (
								ignores.length > 0 &&
								ignores.includes(String.fromCodePoint(element.value))
							) {
								return;
							}

							if (!canUnwrapped(ccNode, element.raw)) {
								return;
							}

							messageData = { type: "character" };
						} else if (element.type === "CharacterClassRange") {
							// arkregex's types list case variants for i for the first six
							// characters, but not for ranges
							if (
								element.min.value !== element.max.value ||
								changesOutsideClass(element.min.raw) ||
								(getLocalFlags(element, flags).ignoreCase &&
									isCased(element.min.value) &&
									// or for characters whose cases they don't list, as ς for σ
									(exceedsTypedCaseVariants(patternAst) ||
										hasTypeCaseMismatch(element, flags)))
							) {
								return;
							}

							messageData = {
								additional: " and range",
								type: "character class range",
							};
							unwrapped[0] =
								getEscapedFirstRawIfNeeded(element.min) ??
								getEscapedLastRawIfNeeded(element.min) ??
								element.min.raw;
						} else if (element.type === "ClassStringDisjunction") {
							if (!characterClassStack.length) {
								// Only nesting character class
								return;
							}

							messageData = { type: "string literal" };
						} else if (element.type === "CharacterSet") {
							messageData = { type: "character class escape" };
						} else if (
							element.type === "CharacterClass" ||
							element.type === "ExpressionCharacterClass"
						) {
							messageData = { type: "character class" };
						} else {
							return;
						}

						messageId = "unexpectedCharacterClassWith";
					}

					const replacement = unwrapped.join("");

					// as in \uD83D[\uDE00-\uDE00], which would become one character with u
					if (!canUnwrapped(ccNode, replacement)) {
						return;
					}

					// For example, regex("[\\n]") is accepted, but regex("\\n") isn't
					if (!patternSource.acceptsReplacement(ccNode, replacement)) {
						return;
					}

					context.report({
						data: {
							additional: messageData.additional ?? "",
							type: messageData.type,
						},
						fix: fixReplaceNode(ccNode, replacement),
						loc: getPatternLocation(ccNode),
						messageId,
						node,
					});

					/**
					 * Checks whether an escape is required if the given element is placed first
					 * after character class replacement.
					 */
					function isNeedEscapedForFirstElement(
						element: CharacterClassElement,
					) {
						const char =
							element.type === "Character"
								? element.raw
								: element.type === "CharacterClassRange"
									? element.min.raw
									: null;
						if (char == null) {
							return false;
						}

						if (characterClassStack.length) {
							// Nesting character class

							// Avoid [A&&[&]] => [A&&&]
							if (
								RESERVED_DOUBLE_PUNCTUATOR_CHARS.has(char) &&
								// The previous character is the same
								pattern[ccNode.start - 1] === char
							) {
								return true;
							}

							// Avoid [[]^] => [^]
							return (
								char === "^" &&
								ccNode.parent.type === "CharacterClass" &&
								ccNode.parent.elements[0] === ccNode
							);
						}

						// Flat character class
						return (
							flags.unicode
								? ESCAPES_OUTSIDE_CHARACTER_CLASS_WITH_U
								: ESCAPES_OUTSIDE_CHARACTER_CLASS
						).has(char);
					}

					/**
					 * Checks whether an escape is required if the given element is placed last
					 * after character class replacement.
					 */
					function needEscapedForLastElement(element: CharacterClassElement) {
						const char =
							element.type === "Character"
								? element.raw
								: element.type === "CharacterClassRange"
									? element.max.raw
									: null;
						if (char == null) {
							return false;
						}

						if (characterClassStack.length) {
							// Nesting character class

							// Avoid [A[&]&B] => [A&&B]
							return (
								RESERVED_DOUBLE_PUNCTUATOR_CHARS.has(char) &&
								// The next character is the same
								pattern[ccNode.end] === char
							);
						}

						return false;
					}

					/**
					 * Returns the escaped raw text, if the given first element requires escaping.
					 * Otherwise, returns null.
					 */
					function getEscapedFirstRawIfNeeded(
						firstElement: CharacterClassElement,
					) {
						if (isNeedEscapedForFirstElement(firstElement)) {
							return `\\${firstElement.raw}`;
						}

						return null;
					}

					/**
					 * Returns the escaped raw text, if the given last element requires escaping.
					 * Otherwise, returns null.
					 */
					function getEscapedLastRawIfNeeded(
						lastElement: CharacterClassElement,
					) {
						if (needEscapedForLastElement(lastElement)) {
							const lastRaw =
								lastElement.type === "Character"
									? lastElement.raw
									: lastElement.type === "CharacterClassRange"
										? lastElement.max.raw
										: ""; // never
							const prefix = lastElement.raw.slice(0, -lastRaw.length);
							return `${prefix}\\${lastRaw}`;
						}

						return null;
					}
				},
				onExpressionCharacterClassEnter(eccNode) {
					characterClassStack.push(eccNode);
				},
				onExpressionCharacterClassLeave() {
					characterClassStack.pop();
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ ignores: ["="] }],
		docs: {
			description: "Disallow character classes with only one character.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpectedCharacterClassWith:
				"Unexpected character class with one {{type}}. Can remove brackets{{additional}}.",
			unexpectedUnnecessaryNestingCharacterClass:
				"Unexpected unnecessary nesting character class. Can remove brackets.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					ignores: {
						description:
							"Characters that are allowed to be the only one in a class.",
						items: {
							minLength: 1,
							type: "string",
						},
						type: "array",
						uniqueItems: true,
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-useless-character-class",
});

/**
 * Whether a character's escape means something else outside a class, as \b, \B,
 * \1 and \c0 do.
 */
function changesOutsideClass(raw: string) {
	return (
		// Backspace, and B without u or v, are word boundary assertions outside
		raw === "\\b" ||
		raw === "\\B" ||
		// Octal escapes without u or v are backreferences outside
		(/^\\\d+$/u.test(raw) && !raw.startsWith("\\0")) ||
		// \c0 and \c_ are control characters only in classes
		/^\\c[\d_]$/u.test(raw)
	);
}
