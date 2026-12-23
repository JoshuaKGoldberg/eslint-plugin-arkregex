import type { Token } from "./stringTokens.ts";

import { Tokenizer } from "./stringTokenizer.ts";

/** Parses the tokens of a string literal, from its opening quote to its closing one. */
export function parseStringLiteral(
	source: string,
	{ end, start }: { end: number; start: number },
): Token[] {
	const tokenizer = new Tokenizer(source, { end, start: start + 1 });

	return [...tokenizer.parseTokens(source.codePointAt(start))];
}

/**
 * Parses the tokens of the text between a string's quotes.
 *
 * Text from a template can have raw line breaks.
 */
export function parseStringTokens(source: string, template: boolean): Token[] {
	const tokenizer = new Tokenizer(source, { start: 0 });

	return [...tokenizer.parseTokens(template ? 0x60 : undefined)];
}
