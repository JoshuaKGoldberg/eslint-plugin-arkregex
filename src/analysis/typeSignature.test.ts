import { describe, expect, it } from "vitest";

import { getTypeChange } from "./typeSignature.ts";

describe(getTypeChange, () => {
	it.each([
		["a", "a", ""],

		// Escapes and lazy quantifiers
		["a/", String.raw`\a\/`, ""],
		["a+", "a+?", ""],

		// Groups that don't capture
		["ab", "(?:a)b", ""],
		["(?:(?:a|b))", "(?:a|b)", ""],

		// Classes with the same types
		["[0-9]", String.raw`\d`, ""],
		["[a-zA-Z0-9_]", String.raw`\w`, ""],
		["[ab]", "[ba]", ""],
		["[a]", "a", ""],

		// Assertions, backreferences and sets
		["^(?:a)$", "^a$", ""],
		[String.raw`(?=a)(?<!b)\b\B(?:a)`, String.raw`(?=a)(?<!b)\b\Ba`, ""],
		[String.raw`(a)\1(?:.)`, String.raw`(a)\1.`, ""],
		["(?i:a+)", "(?i:a+?)", ""],
		[String.raw`[\w--\d](?:a)`, String.raw`[\w--\d]a`, "v"],
		[String.raw`[^\d[a]](?:a)`, String.raw`[^[a]\d]a`, "v"],

		// Properties
		[String.raw`\p{L}(?:a)`, String.raw`\p{L}a`, "u"],
		[String.raw`\P{L}(?:a)`, String.raw`\P{L}a`, "u"],
		[String.raw`\p{Script=Greek}(?:a)`, String.raw`\p{Script=Greek}a`, "u"],
		[String.raw`\p{RGI_Emoji}(?:a)`, String.raw`\p{RGI_Emoji}a`, "v"],
	])("%s to %s with flags: %s changes nothing", (before, after, flags) => {
		expect(getTypeChange(before, after, flags)).toBeUndefined();
	});

	it.each([
		["(a)", "a", ""],
		["(a)(b)", "(a)b", ""],
	])(
		"%s to %s with flags: %s changes what's captured",
		(before, after, flags) => {
			expect(getTypeChange(before, after, flags)).toBe("captures");
		},
	);

	it.each([
		["a", "b", ""],
		["a?", "a", ""],
		["[a]", "[^a]", ""],
		["(?=a)b", "(?!a)b", ""],
		[String.raw`\ba`, String.raw`\Ba`, ""],
		["(a)?b", "(?:(a)|)b", ""],
		[String.raw`\d`, String.raw`\D`, ""],
		[String.raw`\w`, String.raw`\W`, ""],
		[String.raw`\s`, String.raw`\S`, ""],
		[String.raw`\p{L}`, String.raw`\P{L}`, "u"],
		[String.raw`\p{L}`, String.raw`\p{Lu}`, "u"],

		// Groups matter to how many cases arkregex lists with i
		["(?:a)b", "ab", "i"],
		["(?i:a)(?:b)", "(?i:a)b", ""],

		// Patterns that aren't valid could have any types
		["(", "a", ""],
		["a", "(", ""],
	])(
		"%s to %s with flags: %s changes what's matched",
		(before, after, flags) => {
			expect(getTypeChange(before, after, flags)).toBe("matches");
		},
	);
});
