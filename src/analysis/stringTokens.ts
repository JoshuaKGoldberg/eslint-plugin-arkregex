export interface BaseToken {
	range: [number, number];
	type: string;
	value: string;
}
export interface CharacterToken extends BaseToken {
	type: "CharacterToken";
}
export interface EscapeToken extends BaseToken {
	kind: "char" | "eol" | "hex" | "octal" | "special" | "unicode";
	type: "EscapeToken";
}
export type Token = CharacterToken | EscapeToken;
