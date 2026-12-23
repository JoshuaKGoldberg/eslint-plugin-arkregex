import { describe, expect, it } from "vitest";

import { getTemplateElementRange } from "./strings.ts";

describe(getTemplateElementRange, () => {
	// The parts of `a${b}c` that are text
	const sourceCode = { text: "`a${b}c`" };

	it.each([
		["with", [0, 4], [5, 8]],
		["without", [1, 2], [6, 7]],
	] as const)(
		"finds text from parsers whose ranges are %s the characters around it",
		(_, first, last) => {
			const ranges = [
				{ range: first, tail: false, value: { raw: "a" } },
				{ range: last, tail: true, value: { raw: "c" } },
			].map((element) =>
				getTemplateElementRange(element as never, sourceCode as never),
			);

			expect(ranges).toEqual([
				[1, 2],
				[6, 7],
			]);
		},
	);
});
