import { describe, expect, it } from "vitest";

import { lacksStrictNullChecksIn } from "./strictNullChecks.ts";

describe(lacksStrictNullChecksIn, () => {
	it("returns false without types", () => {
		expect(lacksStrictNullChecksIn({ parserServices: {} })).toBe(false);
	});

	it.each([
		[{ strict: false }, true],
		[{ strict: true }, false],
		[{ strict: false, strictNullChecks: true }, false],
		[{ strict: true, strictNullChecks: false }, true],
		[{}, true],
	])(
		"reads options before TypeScript 5.4, whose checker can't compare types: %j",
		(options, expected) => {
			const program = {
				getCompilerOptions: () => options,
				getTypeChecker: () => ({}),
			};

			expect(lacksStrictNullChecksIn({ parserServices: { program } })).toBe(
				expected,
			);
		},
	);
});
