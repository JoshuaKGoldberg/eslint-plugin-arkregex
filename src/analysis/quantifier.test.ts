import { describe, expect, it } from "vitest";

import { quantToString } from "./quantifier.ts";

describe(quantToString, () => {
	it.each([
		[{ max: 1, min: 0 }, "?"],
		[{ max: Infinity, min: 0 }, "*"],
		[{ max: Infinity, min: 1 }, "+"],
		[{ max: 2, min: 2 }, "{2}"],
		[{ max: Infinity, min: 2 }, "{2,}"],
		[{ max: 3, min: 2 }, "{2,3}"],
		[{ greedy: true, max: 3, min: 2 }, "{2,3}"],
		[{ greedy: false, max: 3, min: 2 }, "{2,3}?"],
	])("%j", (quant, expected) => {
		expect(quantToString(quant)).toBe(expected);
	});

	it.each([
		{ max: 1, min: 2 },
		{ max: 1, min: -1 },
		{ max: 1, min: 0.5 },
		{ max: 1.5, min: 1 },
	])("throws for %j", (quant) => {
		expect(() => quantToString(quant)).toThrow(
			`Invalid quantifier { min: ${String(quant.min)}, max: ${String(quant.max)} }`,
		);
	});
});
