import { Chars } from "regexp-ast-analysis";

export const CP_BACKSPACE = 8;
export const CP_DOLLAR = "$".codePointAt(0)!;
export const CP_OPENING_PAREN = "(".codePointAt(0)!;
export const CP_CLOSING_PAREN = ")".codePointAt(0)!;
export const CP_STAR = "*".codePointAt(0)!;
export const CP_PLUS = "+".codePointAt(0)!;
export const CP_MINUS = "-".codePointAt(0)!;
export const CP_DOT = ".".codePointAt(0)!;
export const CP_SLASH = "/".codePointAt(0)!;
export const CP_QUESTION = "?".codePointAt(0)!;
export const CP_OPENING_BRACKET = "[".codePointAt(0)!;
export const CP_BACK_SLASH = "\\".codePointAt(0)!;
export const CP_CLOSING_BRACKET = "]".codePointAt(0)!;
export const CP_CARET = "^".codePointAt(0)!;
export const CP_OPENING_BRACE = "{".codePointAt(0)!;
export const CP_PIPE = "|".codePointAt(0)!;
export const CP_CLOSING_BRACE = "}".codePointAt(0)!;
export const CP_DIGIT_ZERO = "0".codePointAt(0)!;
export const CP_DIGIT_NINE = "9".codePointAt(0)!;
export const CP_SMALL_A = "a".codePointAt(0)!;
export const CP_SMALL_Z = "z".codePointAt(0)!;
export const CP_CAPITAL_A = "A".codePointAt(0)!;
export const CP_CAPITAL_Z = "Z".codePointAt(0)!;
export const CP_LOW_LINE = "_".codePointAt(0)!;

/** Characters that can't be seen, other than whitespace. */
const invisible = new Set([
	"\u0085".codePointAt(0)!, // nel
	"\u180e".codePointAt(0)!, // mongolian vowel separator
	"\u200b".codePointAt(0)!, // zwsp
	"\u200c".codePointAt(0)!, // zwnj
	"\u200d".codePointAt(0)!, // zwj
	"\u200e".codePointAt(0)!, // lrm
	"\u200f".codePointAt(0)!, // rlm
	"\u2800".codePointAt(0)!, // braille pattern blank
]);

export function isInvisible(codePoint: number) {
	return Chars.space({}).has(codePoint) || invisible.has(codePoint);
}
