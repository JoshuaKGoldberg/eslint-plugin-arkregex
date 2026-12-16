import type { Rule } from "eslint";

import { Chars, toUnicodeSet } from "regexp-ast-analysis";

import type {
	CharacterClass,
	CharacterClassElement,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import {
	CP_CAPITAL_A,
	CP_CAPITAL_Z,
	CP_DIGIT_NINE,
	CP_DIGIT_ZERO,
	CP_LOW_LINE,
	CP_SMALL_A,
	CP_SMALL_Z,
} from "../../analysis/unicode.ts";
import { createPatternRule } from "../../utils.ts";

function isCapitalLetterRange(node: CharacterClassElement) {
	return (
		node.type === "CharacterClassRange" &&
		node.min.value === CP_CAPITAL_A &&
		node.max.value === CP_CAPITAL_Z
	);
}

function isDigitRangeOrSet(node: CharacterClassElement) {
	return (
		(node.type === "CharacterClassRange" &&
			node.min.value === CP_DIGIT_ZERO &&
			node.max.value === CP_DIGIT_NINE) ||
		(node.type === "CharacterSet" && node.kind === "digit" && !node.negate)
	);
}

function isSmallLetterRange(node: CharacterClassElement) {
	return (
		node.type === "CharacterClassRange" &&
		node.min.value === CP_SMALL_A &&
		node.max.value === CP_SMALL_Z
	);
}

function isUnderscoreCharacter(node: CharacterClassElement) {
	return node.type === "Character" && node.value === CP_LOW_LINE;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			fixReplaceNode,
			flags,
			getPatternLocation,
			node,
			patternSource,
		}: PatternContext): PatternVisitor {
			return {
				onCharacterClassEnter(ccNode: CharacterClass) {
					const charSet = toUnicodeSet(ccNode, flags);

					let predefined: string | undefined = undefined;
					const word = Chars.word(flags);
					if (charSet.equals(word)) {
						predefined = "\\w";
					} else if (charSet.equals(word.negate())) {
						predefined = "\\W";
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

					const lowerAToZ: CharacterClassElement[] = [];
					const capitalAToZ: CharacterClassElement[] = [];
					const digit: CharacterClassElement[] = [];
					const underscore: CharacterClassElement[] = [];
					for (const element of ccNode.elements) {
						if (isSmallLetterRange(element)) {
							lowerAToZ.push(element);
							if (flags.ignoreCase) {
								capitalAToZ.push(element);
							}
						} else if (isCapitalLetterRange(element)) {
							capitalAToZ.push(element);
							if (flags.ignoreCase) {
								lowerAToZ.push(element);
							}
						} else if (isDigitRangeOrSet(element)) {
							digit.push(element);
						} else if (isUnderscoreCharacter(element)) {
							underscore.push(element);
						}
					}

					if (
						lowerAToZ.length &&
						capitalAToZ.length &&
						digit.length &&
						underscore.length
					) {
						const unexpectedElements = [
							...new Set([
								...lowerAToZ,
								...capitalAToZ,
								...digit,
								...underscore,
							]),
						].sort((a, b) => a.start - b.start);

						context.report({
							data: {
								expr: `'[${unexpectedElements.map((e) => e.raw).join("")}]'`,
								instead: "\\w",
								type: "character class ranges",
							},
							fix(fixer: Rule.RuleFixer) {
								const ranges = unexpectedElements.map((element) =>
									patternSource.getReplaceRange(element),
								);

								return ranges.every((range) => range !== undefined)
									? patternSource.replaceAll(
											fixer,
											ranges.map((range, index) => ({
												range,
												text: index === 0 ? "\\w" : "",
											})),
										)
									: null;
							},
							loc: getPatternLocation(ccNode),
							messageId: "unexpected",
							node,
						});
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
			description: "Prefer `\\w` over equivalent character classes.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected {{type}} {{expr}}. Use '{{instead}}' instead.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-w",
});
