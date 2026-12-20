import type { Token } from "./stringTokens.ts";

import { Tokenizer } from "./stringTokenizer.ts";

export type EcmaVersion =
	| 3
	| 5
	| 6
	| 7
	| 8
	| 9
	| 10
	| 11
	| 12
	| 2015
	| 2016
	| 2017
	| 2018
	| 2019
	| 2020
	| 2021;
export interface StringLiteral {
	range: [number, number];
	tokens: Token[];
	value: string;
}

export function parseStringLiteral(
	source: string,
	option?: {
		ecmaVersion?: EcmaVersion;
		end?: number;
		start?: number;
	},
): StringLiteral {
	const startIndex = option?.start ?? 0;
	const cp = source.codePointAt(startIndex);
	const ecmaVersion = option?.ecmaVersion ?? Infinity;
	const tokenizer = new Tokenizer(source, {
		ecmaVersion:
			ecmaVersion >= 6 && ecmaVersion < 2015 ? ecmaVersion + 2009 : ecmaVersion,
		end: option?.end,
		start: startIndex + 1,
	});
	const tokens = [...tokenizer.parseTokens(cp)];
	return {
		range: [startIndex, tokenizer.pos],
		tokens,
		get value() {
			return tokens.map((t) => t.value).join("");
		},
	};
}

export function* parseStringTokens(
	source: string,
	option?: {
		ecmaVersion?: EcmaVersion;
		end?: number;
		start?: number;
		/** Whether the source is from a template, which can have raw line breaks. */
		template?: boolean;
	},
): Generator<Token> {
	const startIndex = option?.start ?? 0;
	const ecmaVersion = option?.ecmaVersion ?? Infinity;
	const tokenizer = new Tokenizer(source, {
		ecmaVersion:
			ecmaVersion >= 6 && ecmaVersion < 2015 ? ecmaVersion + 2009 : ecmaVersion,
		end: option?.end,
		start: startIndex,
	});
	yield* tokenizer.parseTokens(option?.template ? 0x60 : undefined);
}
