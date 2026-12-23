import { describe, expect, it } from "vitest";

import { analyzeCode } from "./analyzeCode.ts";
import {
	extractExpressionReferences,
	extractExpressionReferencesForVariable,
} from "./expressionReferences.ts";

function getReferences(code: string) {
	return analyzeCode(code, (context, find) =>
		Array.from(
			extractExpressionReferences(find("/a/", "Literal"), context),
			({ node, type }) => `${type}: ${context.sourceCode.getText(node)}`,
		),
	);
}

describe(extractExpressionReferences, () => {
	it.each([
		["/a/;", ["unused: /a/"]],
		["(/a/ as RegExp)!;", ["unused: (/a/ as RegExp)!"]],
		["(/a/ satisfies RegExp).source;", ["member: /a/ satisfies RegExp"]],

		// Members
		["/a/.source;", ["member: /a/"]],
		["values[/a/];", ["unknown: /a/"]],

		// Assignments
		["let r; r = /a/; r.source;", ["member: r"]],
		["let r; r += /a/;", ["unknown: /a/"]],
		["r = /a/;", ["unknown: r"]],
		["values.r = /a/;", ["unknown: /a/"]],
		["let r = /a/; r = r;", []],

		// Variables
		["const r = /a/;", ["unused: r"]],
		["const r = /a/; r.source; r();", ["member: r", "call: r"]],
		["const { source } = /a/;", ["destructuring: /a/"]],
		["const [first] = /a/;", ["destructuring: /a/"]],
		["const { r = /a/ } = values;", ["unknown: /a/"]],

		// Exports
		["export const r = /a/;", ["exported: /a/", "unused: r"]],
		["const r = /a/; export { r };", ["exported: r"]],
		["export default /a/;", ["exported: /a/"]],

		// Calls
		["/a/();", ["call: /a/"]],
		["use(/a/);", ["argument: /a/"]],
		["value.match(/a/);", ["argument: /a/"]],
		["new Use(/a/);", ["unknown: /a/"]],

		// Calls of known functions
		["function use(r) { r.source; } use(/a/);", ["member: r"]],
		["function use(r = /b/) { r.source; } use(/a/);", ["member: r"]],
		["function use({ source }) {} use(/a/);", ["destructuring: /a/"]],
		["function use(value, r) { r(); } use(value, /a/);", ["call: r"]],
		["function use() {} use(/a/);", ["unknown: /a/"]],
		["function use(...all) {} use(/a/);", ["unknown: /a/"]],
		["function use(r) { use(r); } use(/a/);", []],

		// Loops
		["for (const value of /a/) {}", ["iteration: /a/"]],

		// Conditions, which don't use the value other than for its truthiness
		["if (/a/) {}", []],
		["/a/ ? 1 : 2;", []],
		["/a/ && value;", []],
		["!/a/;", []],
		["value ? /a/ : 1;", ["unknown: /a/"]],
		["value && /a/;", ["unknown: /a/"]],
		["/a/ || value;", ["unknown: /a/"]],
		["typeof /a/;", ["unknown: /a/"]],

		["const R = /a/; <R />;", []],
	])("%s", (code, expected) => {
		expect(getReferences(code)).toEqual(expected);
	});

	it("treats variables that are marked as used as exported", () => {
		const types = analyzeCode("const r = /a/;", (context, find) => {
			context.sourceCode.markVariableAsUsed("r", find("r", "Identifier"));

			return Array.from(
				extractExpressionReferences(find("/a/", "Literal"), context),
				({ type }) => type,
			);
		});

		expect(types).toEqual(["exported", "unused"]);
	});
});

describe(extractExpressionReferencesForVariable, () => {
	it("gives every use of the variable", () => {
		const types = analyzeCode(
			"function f(r) { r.source; use(r); }",
			(context, find) =>
				Array.from(
					extractExpressionReferencesForVariable(
						find("r", "Identifier"),
						context,
					),
					({ type }) => type,
				),
		);

		expect(types).toEqual(["member", "argument"]);
	});
});
