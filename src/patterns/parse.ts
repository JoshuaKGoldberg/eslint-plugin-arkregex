import type { AST } from "@eslint-community/regexpp";

import { RegExpParser, RegExpValidator } from "@eslint-community/regexpp";

const parser = new RegExpParser();
const validator = new RegExpValidator();

export function getFlagsError(flags: string) {
	return getErrorMessage(() => {
		validator.validateFlags(flags);
	});
}

export function getPatternError(pattern: string, flags: string) {
	return getErrorMessage(() => {
		parse(pattern, flags);
	});
}

export function parsePattern(
	pattern: string,
	flags: string,
): AST.Pattern | undefined {
	try {
		return parse(pattern, flags);
	} catch {
		return undefined;
	}
}

function getErrorMessage(action: () => void) {
	try {
		action();
		return undefined;
	} catch (error) {
		return (error as Error).message;
	}
}

function parse(pattern: string, flags: string) {
	return parser.parsePattern(pattern, 0, pattern.length, {
		unicode: flags.includes("u"),
		unicodeSets: flags.includes("v"),
	});
}
