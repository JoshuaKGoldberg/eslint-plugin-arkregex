import type { AST } from "@eslint-community/regexpp";

import { visitRegExpAST } from "@eslint-community/regexpp";

import { parsePattern } from "./parse.ts";

const stringEscapes = new Map([
	["\0", "\\x00"],
	// "\b" would also be correct, but looks like a mistaken word boundary
	["\\", "\\\\"],
	["\b", "\\x08"],
	["\f", "\\f"],
	["\n", "\\n"],
	["\r", "\\r"],
	["\t", "\\t"],
	["\v", "\\v"],
	['"', '\\"'],
]);

/**
 * Rewrites a pattern to one that means the same and that arkregex's `regex()` accepts.
 * @returns The pattern, or undefined if it has escapes that look like mistakes.
 */
export function convertPattern(pattern: string, flags: string) {
	const ast = parsePattern(pattern, flags);

	if (!ast) {
		return undefined;
	}

	let converted = "";
	let position = 0;

	for (const character of getEscapes(ast)) {
		const replacement = getReplacement(character, flags);

		if (replacement === undefined) {
			return undefined;
		}

		converted += pattern.slice(position, character.start) + replacement;
		position = character.end;
	}

	converted += pattern.slice(position);

	// Removing an escape can change what's around it, such as in /a{1\,2}/
	const convertedAst = parsePattern(converted, flags);

	return convertedAst && getMeaning(convertedAst) === getMeaning(ast)
		? converted
		: undefined;
}

/** Writes a string as source code. */
export function toStringLiteral(value: string) {
	return `"${toStringContents(value, '"')}"`;
}

/** Writes a string as the source code between the quotes of a string literal. */
export function toStringContents(value: string, quote: string) {
	let result = "";
	let previous = "";
	let previousEscaped = false;

	for (const character of value) {
		// The variation selector that makes an emoji such as ❤️ colored stays as it is
		const colorsEmoji: boolean =
			/^\p{Variation_Selector}$/u.test(character) &&
			/^\p{Extended_Pictographic}$/u.test(previous) &&
			!previousEscaped;
		const escaped: boolean =
			!colorsEmoji &&
			// Anything that would be invisible or invalid
			(/^(?:[\p{C}\p{DI}\p{Zl}\p{Zp}\u2800]|(?! )\p{Zs})$/u.test(character) ||
				// marks that would combine with something other than a letter, such as an escape
				(/^\p{M}$/u.test(character) &&
					(previousEscaped || !/^[\p{L}\p{M}]$/u.test(previous))));

		result += escaped
			? (stringEscapes.get(character) ?? toUnicodeEscape(character))
			: character === quote || character === "\\"
				? `\\${character}`
				: character;
		previous = character;
		previousEscaped = escaped;
	}

	return result;
}

/** Finds escaped characters outside of classes, as arkregex accepts all escapes inside them. */
function getEscapes(pattern: AST.Pattern) {
	const escapes: AST.Character[] = [];

	visitRegExpAST(pattern, {
		onCharacterEnter(node) {
			if (node.raw.startsWith("\\") && !isInClass(node)) {
				escapes.push(node);
			}
		},
	});

	return escapes;
}

/** Describes what a pattern matches, regardless of how its characters are written. */
function getMeaning(pattern: AST.Pattern) {
	return JSON.stringify(pattern, (key, value: unknown) =>
		["end", "parent", "raw", "references", "resolved", "start"].includes(key)
			? undefined
			: value,
	);
}

function getReplacement(node: AST.Character, flags: string) {
	const character = String.fromCodePoint(node.value);

	// Syntax characters have to stay escaped, as does `-`, which arkregex accepts
	if (/^\\[$()*+\-.?[\\\]^{|}]$/.test(node.raw)) {
		return node.raw;
	}

	// Punctuation that doesn't need to be escaped
	if (/^\\[^\da-z]$/iu.test(node.raw)) {
		return character;
	}

	if (
		/^\\(?:[0fnrtv]|c[a-z]|x[\da-f]{2}|u[\da-f]{4}|u\{[\da-f]+\}|u[\da-f]{4}\\u[\da-f]{4})$/i.test(
			node.raw,
		)
	) {
		// Characters next to each other could combine into a single one
		if (/[uv]/.test(flags) && /^\p{Cs}$/u.test(character)) {
			return undefined;
		}

		return /^[$()*+.?[\\\]^{|}]$/.test(character)
			? `\\${character}`
			: character;
	}

	// Escaped letters and octal escapes are more likely to be mistakes than intended
	return undefined;
}

function isInClass(node: AST.Node | null): boolean {
	return (
		node?.type === "CharacterClass" ||
		node?.type === "ExpressionCharacterClass" ||
		(!!node && isInClass(node.parent))
	);
}

function toUnicodeEscape(character: string) {
	// eslint-disable-next-line @typescript-eslint/no-non-null-assertion -- It's always one character
	const codePoint = character.codePointAt(0)!.toString(16);

	return codePoint.length > 4
		? `\\u{${codePoint}}`
		: `\\u${codePoint.padStart(4, "0")}`;
}
