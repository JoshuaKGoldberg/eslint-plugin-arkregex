import { describe, expect, it } from "vitest";

import type { CapturingGroupReference } from "./groupReferences.ts";

import { analyzeCode } from "./analyzeCode.ts";
import { extractCapturingGroupReferences } from "./groupReferences.ts";
import { parseFlags } from "./syntax.ts";

/** Describes how a pattern with two groups is used. */
function describeReference(reference: CapturingGroupReference) {
	return [
		reference.type,
		"on" in reference && reference.on,
		"kind" in reference && reference.kind,
		"ref" in reference && String(reference.ref),
	]
		.filter(Boolean)
		.join(" ");
}

function getReferences(code: string, strictTypes = true) {
	return analyzeCode(code, (context, find) => {
		const raw = /\/\(a\)\(b\)\/g?/.exec(code)![0];
		const node = find(raw, "Literal");

		return [
			...extractCapturingGroupReferences(
				node,
				parseFlags(raw.slice(raw.lastIndexOf("/") + 1)),
				2,
				context,
				{ strictTypes },
			),
		].map(describeReference);
	});
}

describe(extractCapturingGroupReferences, () => {
	it.each([
		["use(/(a)(b)/);", []],
		["/(a)(b)/;", ["UnknownUsage"]],
		["/(a)(b)/.source;", []],
		["use[/(a)(b)/.exec];", []],
		["/(a)(b)/.exec(a, b);", []],
		["/(a)(b)/.test(a);", ["WithoutRef test"]],

		// RegExp.prototype.exec()
		["/(a)(b)/.exec(a);", ["UnknownRef array"]],
		["/(a)(b)/.exec(a).index;", ["WithoutRef exec"]],
		["/(a)(b)/.exec(a).input;", ["WithoutRef exec"]],
		["/(a)(b)/.exec(a)[1];", ["ArrayRef index 1"]],
		["/(a)(b)/.exec(a).other;", ["ArrayRef index null"]],
		["const [, b] = /(a)(b)/.exec(a);", ["ArrayRef index 1"]],
		["/(a)(b)/.exec(a).groups.b;", ["ArrayRef name b"]],
		["/(a)(b)/.exec(a).groups[b];", ["ArrayRef name null"]],
		["/(a)(b)/.exec(a).indices[1];", ["ArrayRef index 1"]],
		["/(a)(b)/.exec(a).indices.groups.b;", ["ArrayRef name b"]],
		["use(/(a)(b)/.exec(a).indices);", ["UnknownRef array"]],
		["use(/(a)(b)/.exec(a));", ["UnknownRef array"]],

		// String.prototype.match()
		['"a".match(/(a)(b)/).index;', ["WithoutRef match"]],
		['"a".match(/(a)(b)/)[1];', ["ArrayRef index 1"]],
		['"a".match(/(a)(b)/g)[1];', ["WithoutRef match"]],

		// String.prototype.search() and String.prototype.split()
		['"a".search(/(a)(b)/);', ["WithoutRef search"]],
		['"a".split(/(a)(b)/);', ["Split"]],
	])("%s", (code, expected) => {
		expect(getReferences(code)).toEqual(expected);
	});

	describe("String.prototype.replace()", () => {
		it.each([
			['"a".replace(b, /(a)(b)/);', []],

			// Strings
			['"a".replace(/(a)(b)/, "b");', ["WithoutRef replace"]],
			['"a".replaceAll(/(a)(b)/g, "b");', ["WithoutRef replaceAll"]],
			['"a".replace(/(a)(b)/, "$1");', ["ReplacementRef index 1"]],
			['"a".replace(/(a)(b)/, "$<b>");', ["ReplacementRef name b"]],

			// Expressions
			['"a".replace(/(a)(b)/, b);', ["UnknownUsage replace"]],
			['"a".replace(/(a)(b)/, 1 + 1);', ["UnknownUsage replace"]],
			['"a".replace(/(a)(b)/, "b" + "c");', ["WithoutRef replace"]],
			[
				'"a".replace(/(a)(b)/, "$1" + "$<b>");',
				["ReplacementRef index 1", "ReplacementRef name b"],
			],

			// Functions
			['"a".replace(/(a)(b)/, () => "b");', ["WithoutRef replace"]],
			['"a".replace(/(a)(b)/, (all) => all);', ["WithoutRef replace"]],
			[
				'"a".replace(/(a)(b)/, function (all, a, b, index, input) {});',
				["ReplacerFunctionRef index 1", "ReplacerFunctionRef index 2"],
			],
			[
				'"a".replace(/(a)(b)/, (...all) => all);',
				["UnknownRef replacerFunction"],
			],
			[
				'"a".replace(/(a)(b)/, (all, a, b, index, input, groups) => groups.b);',
				[
					"ReplacerFunctionRef index 1",
					"ReplacerFunctionRef index 2",
					"ReplacerFunctionRef name b",
				],
			],
			[
				'"a".replace(/(a)(b)/, (all, a, b, index, input, { b: c }) => c);',
				[
					"ReplacerFunctionRef index 1",
					"ReplacerFunctionRef index 2",
					"ReplacerFunctionRef name b",
				],
			],
			[
				'"a".replace(/(a)(b)/, (all, a, b, index, input, groups) => use(groups));',
				[
					"ReplacerFunctionRef index 1",
					"ReplacerFunctionRef index 2",
					"ReplacerFunctionRef name null",
				],
			],
			[
				'"a".replace(/(a)(b)/, (all, a, b, index, input, groups = {}) => groups);',
				[
					"ReplacerFunctionRef index 1",
					"ReplacerFunctionRef index 2",
					"ReplacerFunctionRef name null",
				],
			],
		])("%s", (code, expected) => {
			expect(getReferences(code)).toEqual(expected);
		});
	});

	describe("String.prototype.matchAll()", () => {
		it.each([
			['"a".matchAll(/(a)(b)/g);', ["UnknownUsage matchAll"]],
			['use("a".matchAll(/(a)(b)/g));', ["UnknownUsage matchAll"]],
			[
				'for (const match of "a".matchAll(/(a)(b)/g)) match[1];',
				["ArrayRef index 1"],
			],
			[
				'for (const match of "a".matchAll(/(a)(b)/g)) use(match);',
				["UnknownRef array"],
			],
			['[..."a".matchAll(/(a)(b)/g)][0][1];', ["ArrayRef index 1"]],
			['[..."a".matchAll(/(a)(b)/g)].length;', ["WithoutRef matchAll"]],

			// Methods
			['[..."a".matchAll(/(a)(b)/g)].map;', ["WithoutRef matchAll"]],
			[
				'[..."a".matchAll(/(a)(b)/g)].map((match) => match[1]);',
				["ArrayRef index 1"],
			],
			[
				'[..."a".matchAll(/(a)(b)/g)].map((match) => use(match));',
				["UnknownRef array"],
			],
			['[..."a".matchAll(/(a)(b)/g)].map(() => 1);', ["WithoutRef matchAll"]],
			['[..."a".matchAll(/(a)(b)/g)].at(0)[1];', ["ArrayRef index 1"]],
			['[..."a".matchAll(/(a)(b)/g)].slice(1)[0][1];', ["ArrayRef index 1"]],
		])("%s", (code, expected) => {
			expect(getReferences(code)).toEqual(expected);
		});
	});

	it.each([
		["value.search(/(a)(b)/);", ["UnknownUsage"], ["WithoutRef search"]],
		["[].search(/(a)(b)/);", ["UnknownUsage"], ["UnknownUsage"]],
	])("%s with and without strict types", (code, strict, loose) => {
		expect(getReferences(code, true)).toEqual(strict);
		expect(getReferences(code, false)).toEqual(loose);
	});
});
