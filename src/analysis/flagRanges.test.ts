import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";
import { getFlagLocation, getFlagsLocation } from "./flagRanges.ts";

const cases = [
	// The flags are a string
	['regex("a", "gi");', '"gi"', "Literal", "i", "gi"],
	['regex("a", "g");', '"g"', "Literal", '"g"', "g"],
	['regex("a", "");', '""', "Literal", '""', '""'],

	// They're something else
	['regex("a", flags);', "flags", "Identifier", "flags", "flags"],
	['regex("a", `gi`);', "`gi`", "TemplateLiteral", "`gi`", "`gi`"],
] as const;

describe(getFlagLocation, () => {
	it.each(cases)("%s", (code, flags, type, expected) => {
		const text = analyzeCode(code, ({ sourceCode }, find) => {
			const call = find(code.slice(0, -1), "CallExpression");
			const { end, start } = getFlagLocation(
				sourceCode,
				call,
				find(flags, type),
				"i",
			);

			return code.slice(start.column, end.column);
		});

		expect(text).toBe(expected);
	});

	it("finds the call if it has no flags", () => {
		const isCall = analyzeCode('regex("a");', ({ sourceCode }, find) => {
			const call = find('regex("a")', "CallExpression");

			return getFlagLocation(sourceCode, call, undefined, "i") === call.loc;
		});

		expect(isCall).toBe(true);
	});
});

describe(getFlagsLocation, () => {
	it.each(cases)("%s", (code, flags, type, _, expected) => {
		const text = analyzeCode(code, ({ sourceCode }, find) => {
			const call = find(code.slice(0, -1), "CallExpression");
			const { end, start } = getFlagsLocation(
				sourceCode,
				call,
				find(flags, type),
			);

			return code.slice(start.column, end.column);
		});

		expect(text).toBe(expected);
	});

	it("finds the call if it has no flags", () => {
		const isCall = analyzeCode('regex("a");', ({ sourceCode }, find) => {
			const call = find('regex("a")', "CallExpression");

			return getFlagsLocation(sourceCode, call, undefined) === call.loc;
		});

		expect(isCall).toBe(true);
	});
});
