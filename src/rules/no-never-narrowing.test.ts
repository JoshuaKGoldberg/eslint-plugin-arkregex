import { rule } from "./no-never-narrowing.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

const declarations = `
import { regex } from "arkregex";
declare const value: string;
declare const values: string[];
declare const other: boolean;
const word = regex("\\\\w");
`;

function invalid(
	code: string,
	output: string,
	messageId: "never" | "neverPredicate" = "never",
) {
	return {
		code: declarations + code,
		errors: [
			{
				messageId,
				suggestions: [
					{ messageId: "useExec" as const, output: declarations + output },
				],
			},
		],
	};
}

typedRuleTester.run("no-never-narrowing", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (!regex("\\\\w").test(value)) {
	console.log(value.length);
}
`,
			errors: [
				{
					column: 6,
					data: { value: "value" },
					endColumn: 30,
					endLine: 4,
					line: 4,
					messageId: "never",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
if (regex("\\\\w").exec(value) === null) {
	console.log(value.length);
}
`,
						},
					],
				},
			],
		},

		// Branches where the test failed
		invalid(
			`if (word.test(value)) {} else { value.length; }`,
			`if (word.exec(value) !== null) {} else { value.length; }`,
		),
		invalid(
			`word.test(value) ? 0 : value.length;`,
			`word.exec(value) !== null ? 0 : value.length;`,
		),
		invalid(
			`!word.test(value) ? value.length : 0;`,
			`word.exec(value) === null ? value.length : 0;`,
		),
		invalid(
			`!word.test(value) && value.length;`,
			`word.exec(value) === null && value.length;`,
		),
		invalid(
			`word.test(value) || value.length;`,
			`word.exec(value) !== null || value.length;`,
		),
		invalid(
			`while (!word.test(value)) { value.length; }`,
			`while (word.exec(value) === null) { value.length; }`,
		),
		invalid(
			`if (other && !word.test(value)) { value.length; }`,
			`if (other && word.exec(value) === null) { value.length; }`,
		),
		invalid(
			`if (word.test(value) || other) {} else { value.length; }`,
			`if (word.exec(value) !== null || other) {} else { value.length; }`,
		),
		invalid(
			`if (word.test(value) === false) { value.length; }`,
			`if ((word.exec(value) !== null) === false) { value.length; }`,
		),
		invalid(
			`if (true !== word.test(value)) { value.length; }`,
			`if (true !== (word.exec(value) !== null)) { value.length; }`,
		),
		invalid(
			`if (!!!word.test(value)) { value.length; }`,
			`if (!!(word.exec(value) === null)) { value.length; }`,
		),

		// Statements after the branch where the test passed
		...[
			`return;`,
			`{ return; }`,
			`throw new Error();`,
			`{ if (other) { return; } else { throw new Error(); } }`,
		].map((exit) =>
			invalid(
				`function check(value: string) { if (word.test(value)) ${exit} value.length; }`,
				`function check(value: string) { if (word.exec(value) !== null) ${exit} value.length; }`,
			),
		),
		invalid(
			`for (const value of values) { if (word.test(value)) { continue; } value.length; }`,
			`for (const value of values) { if (word.exec(value) !== null) { continue; } value.length; }`,
		),
		invalid(
			`switch (other) { case true: if (word.test(value)) break; value.length; }`,
			`switch (other) { case true: if (word.exec(value) !== null) break; value.length; }`,
		),
		invalid(
			`if (word.test(value)) { throw new Error(); } value.length;`,
			`if (word.exec(value) !== null) { throw new Error(); } value.length;`,
		),

		// Other values
		invalid(
			`const object = { value }; if (!word.test(object.value)) { object.value.length; }`,
			`const object = { value }; if (word.exec(object.value) === null) { object.value.length; }`,
		),
		invalid(
			`if (!word.test(value)) { console.log({ value }); }`,
			`if (word.exec(value) === null) { console.log({ value }); }`,
		),
		invalid(
			`declare const a: "a"; const matcher = regex("^a$", "g"); if (!matcher.test(a)) { a; }`,
			`declare const a: "a"; const matcher = regex("^a$", "g"); if (matcher.exec(a) === null) { a; }`,
		),

		// Functions whose inferred type predicates are never
		invalid(
			`values.filter((line) => !word.test(line));`,
			`values.filter((line) => word.exec(line) === null);`,
			"neverPredicate",
		),
		invalid(
			`values.filter((line) => line.length > 0 && !word.test(line));`,
			`values.filter((line) => line.length > 0 && word.exec(line) === null);`,
			"neverPredicate",
		),
		invalid(
			`values.filter((line) => word.test(line) === false);`,
			`values.filter((line) => (word.exec(line) !== null) === false);`,
			"neverPredicate",
		),
		invalid(
			`values.filter(function (line) { return !word.test(line); });`,
			`values.filter(function (line) { return word.exec(line) === null; });`,
			"neverPredicate",
		),
		invalid(
			`function isBlank(line: string) { return !word.test(line); }`,
			`function isBlank(line: string) { return word.exec(line) === null; }`,
			"neverPredicate",
		),
	],
	valid: [
		`declare const value: string; if (!/a/.test(value)) { value.length; }`,
		...[
			// The value isn't used
			`word.test(value);`,
			`word.test();`,
			`word.exec(value);`,
			`if (word.test(value)) { value.length; }`,
			`if (!word.test(value)) { throw new Error(); } value.length;`,
			`if (!word.test(value)) { ({ value: 0 }).value; }`,
			`if (word.test(value)) { other; } value.length;`,
			`if (word.test(value) && other) {} else { value.length; }`,
			`const result = word.test(value); if (!result) { other; }`,
			`if (word.test(value) == null) { other; }`,
			`for (; word.test(value); ) { value.length; }`,

			// The value isn't narrowed to never
			`if (!regex("^a").test(value)) { value.length; }`,
			`declare const a: string | undefined; if (!word.test(a!)) { a; }`,
			`const matcher: RegExp = word; if (!matcher.test(value)) { value.length; }`,
			`if (!word.test(value.trim())) { value.trim(); }`,

			// Something else already narrowed it
			`if (typeof value !== "string") { if (!word.test(value)) { value; } }`,

			// All possible strings match
			`declare const a: "a" | "b"; if (!regex("^(a|b)$").test(a)) { a; }`,

			// Functions that don't return never
			`values.filter((line) => word.test(line));`,
			`values.filter((line) => !!word.test(line));`,
			`values.filter((line): boolean => !word.test(line));`,
			`values.filter((line) => !word.test(line) || other);`,
			`values.filter((line) => { !word.test(line); return true; });`,
			`values.map((line) => [!word.test(line)]);`,
			`values.map((line) => -word.test(line));`,
			`values.map((line) => word.test(line) > other);`,
		].map((code) => declarations + code),
	],
});
