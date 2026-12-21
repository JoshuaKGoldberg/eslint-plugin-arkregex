import type { ReadonlyFlags } from "regexp-ast-analysis";

import { RegExpValidator } from "@eslint-community/regexpp";

import type { CharacterClassElement, Element } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { canUnwrapped, definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { isEscapeSequence, isOctalEscape } from "../../analysis/syntax.ts";
import { createPatternRule } from "../../utils.ts";

const validator = new RegExpValidator({ ecmaVersion: 2025, strict: true });

/**
 * Check syntax error in a given pattern.
 * @returns The syntax error.
 */
function validateRegExpPattern(
	pattern: string,
	flags: ReadonlyFlags,
): null | string {
	try {
		validator.validatePattern(pattern, undefined, undefined, flags);
		return null;
	} catch (err) {
		return err instanceof Error ? err.message : null;
	}
}

const CHARACTER_CLASS_SYNTAX_CHARACTERS = new Set(
	"\\/()[]{}^$.|-+*?".split(""),
);
const SYNTAX_CHARACTERS = new Set("\\/()[]{}^$.|+*?".split(""));

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, pattern } =
				patternContext;

			if (flags.unicode || flags.unicodeSets) {
				// the Unicode flag enables strict parsing mode automatically
				return {};
			}

			let reported = false;
			let hasNamedBackreference = false;

			// Where \p{...} and \P{...} are, which need u or v
			const propertyEscapes = Array.from(
				pattern.matchAll(/(?<!\\)(?:\\{2})*\\P\{[^}]*\}?/gi),
				(match) => [match.index, match.index + match[0].length] as const,
			);

			function isInPropertyEscape(index: number) {
				return propertyEscapes.some(
					([start, end]) => start <= index && index < end,
				);
			}

			function report(
				messageId: string,
				element: Element,
				fix?: null | string | { fix: string; messageId: string },
			): void {
				reported = true;

				if (fix && typeof fix === "object") {
					context.report({
						data: {
							expr: mention(element),
						},
						loc: getPatternLocation(element),
						messageId,
						node,
						suggest: [
							{
								fix: fixReplaceNode(element, fix.fix),
								messageId: fix.messageId,
							},
						],
					});
				} else {
					context.report({
						data: {
							expr: mention(element),
						},
						fix: fix ? fixReplaceNode(element, fix) : null,
						loc: getPatternLocation(element),
						messageId,
						node,
					});
				}
			}

			return {
				onBackreferenceEnter(bNode) {
					if (typeof bNode.ref === "string") {
						hasNamedBackreference = true;
					}
				},
				onCharacterClassEnter(ccNode) {
					for (let i = 0; i < ccNode.elements.length; i++) {
						const current = ccNode.elements[i];

						if (current.type === "CharacterSet") {
							const next: CharacterClassElement | undefined =
								ccNode.elements[i + 1];
							const nextNext: CharacterClassElement | undefined =
								ccNode.elements[i + 2];

							if (next?.raw === "-" && nextNext) {
								// e.g. [\w-a]
								report("invalidRange", current);
								return;
							}

							const prev: CharacterClassElement | undefined =
								ccNode.elements[i - 1];
							const prevPrev: CharacterClassElement | undefined =
								ccNode.elements[i - 2];
							if (
								prev?.raw === "-" &&
								prevPrev &&
								prevPrev.type !== "CharacterClassRange"
							) {
								// e.g. [a-\w]
								report("invalidRange", current);
								return;
							}
						}
					}
				},
				onCharacterEnter(cNode) {
					if (cNode.raw === "\\") {
						// e.g. \c5 or \c
						report("invalidControlEscape", cNode);
						return;
					}

					if (cNode.raw === "\\u" || cNode.raw === "\\x") {
						// e.g. \u000;
						report("incompleteEscapeSequence", cNode);
						return;
					}

					if (cNode.raw === "\\p" || cNode.raw === "\\P") {
						// e.g. \p{H} or \p
						report("invalidPropertyEscape", cNode);
						return;
					}

					if (cNode.value !== 0 && isOctalEscape(cNode.raw)) {
						// e.g. \023, \34

						// this could be confused with a backreference
						// use a suggestion instead of a fix
						// arkregex's types reject \\x escapes outside classes, and widen
						// classes with them, but take characters written as string escapes
						const replacement = toOctalReplacement(
							cNode.value,
							cNode.parent.type === "CharacterClass" ||
								cNode.parent.type === "CharacterClassRange",
						);

						// The character mustn't join with what's around it, as 0 in \\1\\060 would
						report(
							"octalEscape",
							cNode,
							canUnwrapped(cNode, replacement)
								? { fix: replacement, messageId: "hexEscapeSuggestion" }
								: undefined,
						);
						return;
					}

					const insideCharClass =
						cNode.parent.type === "CharacterClass" ||
						cNode.parent.type === "CharacterClassRange";

					if (!insideCharClass) {
						if (cNode.raw === "\\k") {
							// e.g. \k<foo or \k
							report("incompleteBackreference", cNode);
							return;
						}

						if (cNode.raw === "{" || cNode.raw === "}" || cNode.raw === "]") {
							// Escaping the braces of \\p{L} without u or v would hide that
							// it needs them, which arkregex's types say
							report(
								"unescapedSourceCharacter",
								cNode,
								isInPropertyEscape(cNode.start) ? null : `\\${cNode.raw}`,
							);
							return;
						}
					}

					if (isEscapeSequence(cNode.raw)) {
						// all remaining escape sequences are valid
						return;
					}

					if (cNode.raw.startsWith("\\")) {
						const identity = cNode.raw.slice(1);
						const syntaxChars = insideCharClass
							? CHARACTER_CLASS_SYNTAX_CHARACTERS
							: SYNTAX_CHARACTERS;

						if (
							cNode.value === identity.charCodeAt(0) &&
							!syntaxChars.has(identity)
						) {
							// e.g. \g or \;, but not the \a of \c\a, which would make \ca
							report(
								"uselessEscape",
								cNode,
								canUnwrapped(cNode, identity) ? identity : null,
							);
						}
					}
				},

				onPatternLeave() {
					if (hasNamedBackreference) {
						// There is a bug in regexpp that causes it throw a
						// syntax error for all non-Unicode regexes with named
						// backreferences.
						return;
					}

					if (!reported) {
						// our own logic couldn't find any problems,
						// so let's use a real parser to do the job.

						const message = validateRegExpPattern(pattern, flags);

						if (message) {
							context.report({
								data: {
									message,
								},
								messageId: "regexMessage",
								node,
							});
						}
					}
				},
				onQuantifierEnter(qNode) {
					if (qNode.element.type === "Assertion") {
						// e.g. \b+
						report(
							"quantifiedAssertion",
							qNode,
							`(?:${qNode.element.raw})${qNode.raw.slice(
								qNode.element.end - qNode.start,
							)}`,
						);
					}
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
				"Disallow syntax that's only allowed for backwards compatibility.",
			strict: true,
		},
		fixable: "code",
		hasSuggestions: true,
		messages: {
			// character escape
			incompleteBackreference:
				"Incomplete backreference {{expr}}. Either use a valid backreference or remove the useless escaping.",
			incompleteEscapeSequence:
				"Incomplete escape sequence {{expr}}. Either use a valid escape sequence or remove the useless escaping.",
			invalidControlEscape:
				"Invalid or incomplete control escape sequence. Either use a valid control escape sequence or escape the standalone backslash.",
			invalidPropertyEscape:
				"Invalid property escape sequence {{expr}}. Either use a valid property escape sequence or remove the useless escaping.",
			octalEscape:
				"Invalid legacy octal escape sequence {{expr}}. Write the character, or a string escape for it, instead.",
			unescapedSourceCharacter: "Unescaped source character {{expr}}.",
			uselessEscape:
				"Useless identity escapes with non-syntax characters are forbidden.",

			// character class
			invalidRange:
				"Invalid character class range. A character set cannot be the minimum or maximum of a character class range. Either escape the `-` or fix the character class range.",

			// assertion
			quantifiedAssertion:
				"Assertions aren't allowed to be quantified directly.",

			// validator
			regexMessage: "{{message}}.",

			// suggestions
			hexEscapeSuggestion:
				"Replace the octal escape with the character, or a string escape for it.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "strict",
});

// arkregex rejects escapes of other characters, such as \/
const syntaxCharacters = new Set("$()*+.?[\\]^{|}");

/** Writes an octal escape's character as itself, or as a string escape if unprintable. */
function toOctalReplacement(value: number, inClass: boolean) {
	const character = String.fromCodePoint(value);

	return syntaxCharacters.has(character) || (inClass && character === "-")
		? `\\${character}`
		: character;
}
