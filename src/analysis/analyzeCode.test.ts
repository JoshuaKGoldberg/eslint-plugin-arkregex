import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";

describe(analyzeCode, () => {
	it("throws for code that can't be parsed", () => {
		expect(() => {
			analyzeCode("const;", () => undefined);
		}).toThrow("Parsing error");
	});

	it("throws for a node that isn't in the code", () => {
		expect(() =>
			analyzeCode("a;", (_, find) => find("b", "Identifier")),
		).toThrow("Couldn't find any Identifier for: b");
	});
});
