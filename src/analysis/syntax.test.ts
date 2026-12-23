import { describe, expect, it } from "vitest";

import { isEscapeSequence, isHexLikeEscape } from "./syntax.ts";

const hexLike = [
	String.raw`\x41`,
	String.raw`\u0041`,
	String.raw`\u{41}`,
	String.raw`\u{1f600}`,
];
const others = [String.raw`\0`, String.raw`\101`, String.raw`\cA`];
const none = ["a", "0", String.raw`\n`, String.raw`\-`, String.raw`\x`];

describe(isEscapeSequence, () => {
	it.each([...hexLike, ...others])("%s", (raw) => {
		expect(isEscapeSequence(raw)).toBe(true);
	});

	it.each(none)("not %s", (raw) => {
		expect(isEscapeSequence(raw)).toBe(false);
	});
});

describe(isHexLikeEscape, () => {
	it.each(hexLike)("%s", (raw) => {
		expect(isHexLikeEscape(raw)).toBe(true);
	});

	it.each([...others, ...none])("not %s", (raw) => {
		expect(isHexLikeEscape(raw)).toBe(false);
	});
});
