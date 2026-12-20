import type {
	Character,
	CharacterClass,
	ExpressionCharacterClass,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { RESERVED_DOUBLE_PUNCTUATOR_CP } from "../../analysis/syntax.ts";
import {
	CP_BACK_SLASH,
	CP_CARET,
	CP_CLOSING_BRACE,
	CP_CLOSING_BRACKET,
	CP_CLOSING_PAREN,
	CP_DOLLAR,
	CP_DOT,
	CP_MINUS,
	CP_OPENING_BRACE,
	CP_OPENING_BRACKET,
	CP_OPENING_PAREN,
	CP_PIPE,
	CP_PLUS,
	CP_QUESTION,
	CP_SLASH,
	CP_STAR,
} from "../../analysis/unicode.ts";
import { createPatternRule } from "../../utils.ts";

const REGEX_CHAR_CLASS_ESCAPES = new Set([
	CP_BACK_SLASH, // \\
	CP_CLOSING_BRACKET, // ]
	CP_MINUS, // -
]);
const REGEX_CLASS_SET_CHAR_CLASS_ESCAPE = new Set([
	CP_BACK_SLASH, // \\
	CP_CLOSING_BRACE, // }
	CP_CLOSING_BRACKET, // ]
	CP_CLOSING_PAREN, // )
	CP_MINUS, // -,
	CP_OPENING_BRACE, // {
	CP_OPENING_BRACKET, // [
	CP_OPENING_PAREN, // (
	CP_PIPE, // |
	CP_SLASH, // /
]);
const REGEX_ESCAPES = new Set([
	CP_BACK_SLASH, // \\
	CP_CARET, // ^
	CP_CLOSING_BRACE, // }
	CP_CLOSING_BRACKET, // ]
	CP_CLOSING_PAREN, // )
	CP_DOLLAR, // $
	CP_DOT, // .
	CP_OPENING_BRACE, // {
	CP_OPENING_BRACKET, // [
	CP_OPENING_PAREN, // (
	CP_PIPE, // |
	CP_PLUS, // +
	CP_QUESTION, // ?
	CP_SLASH, // /
	CP_STAR, // *
]);

const POTENTIAL_ESCAPE_SEQUENCE = new Set("uxkpP");
const POTENTIAL_ESCAPE_SEQUENCE_FOR_CHAR_CLASS = new Set([
	...POTENTIAL_ESCAPE_SEQUENCE,
	"q",
]);

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
			pattern,
		}: PatternContext): PatternVisitor {
			function report(
				cNode: Character,
				offset: number,
				character: string,
				fix: boolean,
			) {
				context.report({
					data: {
						character,
					},
					fix: fix ? fixReplaceNode(cNode, character) : null,
					loc: getPatternLocation(cNode, [offset, offset + 1]),
					messageId: "unnecessary",
					node,
				});
			}

			const characterClassStack: (CharacterClass | ExpressionCharacterClass)[] =
				[];
			return {
				onCharacterClassEnter: (characterClassNode) =>
					characterClassStack.unshift(characterClassNode),
				onCharacterClassLeave: () => characterClassStack.shift(),
				onCharacterEnter(cNode) {
					if (cNode.raw.startsWith("\\")) {
						// escapes
						const char = cNode.raw.slice(1);
						const escapedChar = String.fromCodePoint(cNode.value);
						if (char === escapedChar) {
							let allowedEscapes: Set<number>;
							if (characterClassStack.length) {
								allowedEscapes = flags.unicodeSets
									? REGEX_CLASS_SET_CHAR_CLASS_ESCAPE
									: REGEX_CHAR_CLASS_ESCAPES;
							} else {
								allowedEscapes = REGEX_ESCAPES;
							}

							if (allowedEscapes.has(cNode.value)) {
								return;
							}

							if (characterClassStack.length) {
								const characterClassNode = characterClassStack[0];
								if (cNode.value === CP_CARET) {
									if (characterClassNode.start + 1 === cNode.start) {
										// e.g. /[\^]/
										return;
									}
								}

								if (flags.unicodeSets) {
									if (RESERVED_DOUBLE_PUNCTUATOR_CP.has(cNode.value)) {
										if (pattern[cNode.end] === escapedChar) {
											// Escaping is valid if it is a ClassSetReservedDoublePunctuator.
											return;
										}

										const prevIndex = cNode.start - 1;
										if (pattern[prevIndex] === escapedChar) {
											if (escapedChar !== "^") {
												// e.g. [&\&]
												//        ^ // If it's the second character, it's a valid escape.
												return;
											}

											const elementStartIndex =
												characterClassNode.start +
												1 + // opening bracket(`[`)
												(characterClassNode.negate
													? 1 // `negate` caret(`^`)
													: 0);
											if (elementStartIndex <= prevIndex) {
												// [^^\^], [_^\^]
												//    ^       ^ // If it's the second caret(`^`) character, it's a valid escape.
												// But [^\^] is unnecessary escape.
												return;
											}
										}
									}
								}
							}

							if (!canUnwrapped(cNode, char)) {
								return;
							}

							report(
								cNode,
								0,
								char,
								!(
									characterClassStack.length
										? POTENTIAL_ESCAPE_SEQUENCE_FOR_CHAR_CLASS
										: POTENTIAL_ESCAPE_SEQUENCE
								).has(char),
							);
						}
					}
				},
				onExpressionCharacterClassEnter: (characterClassNode) =>
					characterClassStack.unshift(characterClassNode),
				onExpressionCharacterClassLeave: () => characterClassStack.shift(),
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description: "Disallow escapes that have no effect.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unnecessary: "Unnecessary escape character: \\{{character}}.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-escape",
});
