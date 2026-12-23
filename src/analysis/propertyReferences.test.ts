import { describe, expect, it } from "vitest";

import type { PropertyReference } from "./propertyReferences.ts";

import { analyzeCode } from "./analyzeCode.ts";
import { extractPropertyReferences } from "./propertyReferences.ts";

/** Describes references, with the references of what each of them gives after >. */
function describeReferences(references: Iterable<PropertyReference>): string[] {
	return Array.from(references, (reference) => {
		const name = "name" in reference ? ` ${reference.name}` : "";
		const nested = describeReferences(
			reference.extractPropertyReferences?.() ?? [],
		);

		return `${reference.type}${name}${nested.length ? ` > (${nested.join(", ")})` : ""}`;
	});
}

describe(extractPropertyReferences, () => {
	it.each([
		["get();", ["unknown"]],
		["use(get());", ["unknown"]],
		["use(...get());", ["unknown"]],
		["values.a = get();", ["unknown"]],

		// Members
		["get().a;", ["member a > (unknown)"]],
		["get().a.b;", ["member a > (member b > (unknown))"]],
		["get()[1];", ["member 1 > (unknown)"]],
		['get()["a"];', ["member a > (unknown)"]],
		['get()["a" + "b"];', ["member ab > (unknown)"]],
		["get()[true];", ["member true > (unknown)"]],
		["get()[key];", ["unknown > (unknown)"]],
		["get()[key].a;", ["unknown > (member a > (unknown))"]],
		["class A { #a; b() { get().#a; } }", ["unknown > (unknown)"]],

		// Object patterns
		["const { a } = get();", ["destructuring a > (unknown)"]],
		[
			"const { a: { b } } = get(); b.c;",
			["destructuring a > (destructuring b > (member c > (unknown)))"],
		],
		['const { "a": b } = get();', ["destructuring a > (unknown)"]],
		["const { 1: b } = get();", ["destructuring 1 > (unknown)"]],
		["const { 1n: b } = get();", ["unknown > (unknown)"]],
		['const { ["a"]: b } = get();', ["destructuring a > (unknown)"]],
		["const { [key]: b } = get();", ["unknown > (unknown)"]],
		["const { [`a`]: b } = get();", ["destructuring a > (unknown)"]],
		[
			"const { a, ...rest } = get(); rest.b;",
			["destructuring a > (unknown)", "member b > (unknown)"],
		],

		// Array patterns
		[
			"const [a, , b = 1] = get();",
			["destructuring 0 > (unknown)", "destructuring 2 > (unknown)"],
		],
		["[values.a] = get();", ["destructuring 0 > (unknown)"]],
		[
			"const [a, ...rest] = get(); rest[1]; rest.b;",
			[
				"destructuring 0 > (unknown)",
				"member 2 > (unknown)",
				"member b > (unknown)",
			],
		],
		[
			"const [a, ...[b]] = get();",
			["destructuring 0 > (unknown)", "destructuring 1 > (unknown)"],
		],
		[
			"const [a, ...rest] = get(); use(rest);",
			["destructuring 0 > (unknown)", "unknown"],
		],

		// Loops
		[
			"for (const { a } of get()) {}",
			["iteration > (destructuring a > (unknown))"],
		],
		["let a; for (a of get()) a.b;", ["iteration > (member b > (unknown))"]],

		// Copies
		["[...get()][1];", ["member 1 > (unknown)"]],
		["[value, , ...get()][3];", ["member 1 > (unknown)"]],
		["[...values, ...get()][3];", ["unknown > (unknown)"]],
		["({ ...get() }).a;", ["member a > (unknown)"]],
		[
			"const a = get(); [...a][1]; a[2];",
			["member 1 > (unknown)", "member 2 > (unknown)"],
		],
	])("%s", (code, expected) => {
		const references = analyzeCode(code, (context, find) =>
			describeReferences(
				extractPropertyReferences(find("get()", "CallExpression"), context),
			),
		);

		expect(references).toEqual(expected);
	});
});
