import { describe, expect, it } from "vitest";

import { parseReplacementsForString } from "./replacements.ts";

describe(parseReplacementsForString, () => {
	it.each([
		["a", ["a"]],
		[
			"$$ $& $` $'",
			["dollar $", " ", "dollar &", " ", "dollar `", " ", "dollar '"],
		],
		["$1$02", ["group 1", "group 2"]],
		["$<name>", ["group name"]],

		// These aren't replaced
		["$", ["$"]],
		["$a", ["$", "a"]],
		["$0", ["$", "0"]],
		["$00", ["$", "0", "0"]],
		["$<a", ["$", "<", "a"]],
	])("%s", (text, expected) => {
		const elements = parseReplacementsForString(text).map((element) => {
			switch (element.type) {
				case "CharacterElement":
					return element.value;
				case "DollarElement":
					return `dollar ${element.kind}`;
				case "ReferenceElement":
					return `group ${String(element.ref)}`;
			}
		});

		expect(elements).toEqual(expected);
	});
});
