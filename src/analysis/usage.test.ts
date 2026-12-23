import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";
import { getUsageOfPattern, UsageOfPattern } from "./usage.ts";

describe(getUsageOfPattern, () => {
	it.each([
		// Only the pattern's source is used, which could be part of another pattern
		["/a/.source;", "partial"],
		['/a/["source"];', "partial"],
		["const { source } = /a/;", "partial"],
		['const { "source": source } = /a/;', "partial"],
		['const { ["source"]: source } = /a/;', "partial"],

		["/a/.test(value);", "whole"],
		["const { lastIndex } = /a/;", "whole"],
		["value.match(/a/);", "whole"],
		["value.matchAll(/a/);", "whole"],
		["value.replace(/a/, other);", "whole"],
		["value.replaceAll(/a/, other);", "whole"],
		["value.search(/a/);", "whole"],
		["value.split(/a/);", "whole"],
		['value["match"](/a/);', "whole"],

		["const r = /a/; r.source; r.test(value);", "mixed"],

		["/a/;", "unknown"],
		["/a/.flags;", "unknown"],
		["use(/a/);", "unknown"],
		["new Use(/a/);", "unknown"],
		["export default /a/;", "unknown"],
		["value.use(/a/);", "unknown"],
		["value.match(other, /a/);", "unknown"],
		["const [first] = /a/;", "unknown"],
		["const { ...rest } = /a/;", "unknown"],
		["const r = /a/; r.source; use(r);", "unknown"],
	] as const)("%s", (code, expected) => {
		const usage = analyzeCode(code, (context, find) =>
			getUsageOfPattern(find("/a/", "Literal"), context),
		);

		expect(UsageOfPattern[usage]).toBe(expected);
	});
});
