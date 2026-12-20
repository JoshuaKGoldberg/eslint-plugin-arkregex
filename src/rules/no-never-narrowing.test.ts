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
		// Lookarounds and modifiers are run in the engine on short strings
		...[
			['"ab"', "\\\\b(?=\\\\w{3})(?=a)", ""],
			['"a"', "(?=ab)(?=a)", ""],
			['"\\n"', "^(?-s:.)$", "s"],
			['"b"', "^(?!b)[ab]$", "v"],
		].map(([value, pattern, flags]) =>
			invalid(
				`declare const a: ${value}; if (!regex("${pattern}", "${flags}").test(a)) { a; }`,
				`declare const a: ${value}; if (regex("${pattern}", "${flags}").exec(a) === null) { a; }`,
			),
		),
		// The engine could take exponential time on these, so they're matched in linear time
		invalid(
			'declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!"; if (!regex("^(?:a|a)*$").test(a)) { a; }',
			'declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!"; if (regex("^(?:a|a)*$").exec(a) === null) { a; }',
		),
		invalid(
			'declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!"; if (!regex("^(?:a+)+$").test(a)) { a; }',
			'declare const a: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!"; if (regex("^(?:a+)+$").exec(a) === null) { a; }',
		),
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

		// Other control flow, patterns and receivers
		invalid(
			'function f(x: string) { if (x === "") { return; } else if (word.test(x)) { return; } x.length; }',
			'function f(x: string) { if (x === "") { return; } else if (word.exec(x) !== null) { return; } x.length; }',
		),
		invalid(
			'function f(x: string) { if (x !== "") { if (word.test(x)) { return; } } else { return; } x.length; }',
			'function f(x: string) { if (x !== "") { if (word.exec(x) !== null) { return; } } else { return; } x.length; }',
		),
		invalid(
			"function f(x: string) { while (word.test(x)) { x = x.slice(1); } x.length; }",
			"function f(x: string) { while (word.exec(x) !== null) { x = x.slice(1); } x.length; }",
		),
		invalid(
			"function f(x: string) { do { x = x.slice(1); } while (word.test(x)); x.length; }",
			"function f(x: string) { do { x = x.slice(1); } while (word.exec(x) !== null); x.length; }",
		),
		invalid(
			"for (; !word.test(value); ) { value.length; }",
			"for (; word.exec(value) === null; ) { value.length; }",
		),
		invalid(
			"for (; word.test(value); ) {} value.length;",
			"for (; word.exec(value) !== null; ) {} value.length;",
		),
		invalid(
			"{ if (word.test(value)) { throw new Error(); } } value.length;",
			"{ if (word.exec(value) !== null) { throw new Error(); } } value.length;",
		),
		invalid(
			"label: if (word.test(value)) { throw new Error(); } value.length;",
			"label: if (word.exec(value) !== null) { throw new Error(); } value.length;",
		),
		invalid(
			"function fail(): never { throw new Error(); } if (word.test(value)) fail(); value.length;",
			"function fail(): never { throw new Error(); } if (word.exec(value) !== null) fail(); value.length;",
		),
		invalid(
			"function f(x: string) { if (word.test(x)) { return; function a() {} } x.length; }",
			"function f(x: string) { if (word.exec(x) !== null) { return; function a() {} } x.length; }",
		),
		invalid(
			"class A { static { if (word.test(value)) { throw new Error(); } value.length; } }",
			"class A { static { if (word.exec(value) !== null) { throw new Error(); } value.length; } }",
		),
		invalid(
			"namespace A { if (word.test(value)) { throw new Error(); } value.length; }",
			"namespace A { if (word.exec(value) !== null) { throw new Error(); } value.length; }",
		),
		invalid(
			"if (word.test(value) || value.length > 3) {}",
			"if (word.exec(value) !== null || value.length > 3) {}",
		),
		invalid(
			"use((word.test(value) || value.length > 3) ? 1 : 0);",
			"use((word.exec(value) !== null || value.length > 3) ? 1 : 0);",
		),
		invalid(
			'const all = { a: regex("\\\\w"), b: regex("\\\\d", "i") }; declare const key: "a" | "b"; if (!all[key].test(value)) { value.length; }',
			'const all = { a: regex("\\\\w"), b: regex("\\\\d", "i") }; declare const key: "a" | "b"; if (all[key].exec(value) === null) { value.length; }',
		),
		invalid(
			"function f<T extends typeof word>(a: T) { if (!a.test(value)) { value.length; } }",
			"function f<T extends typeof word>(a: T) { if (a.exec(value) === null) { value.length; } }",
		),
		invalid(
			'declare const a: "a"; const matcher = regex("^a$", "y"); if (!matcher.test(a)) { a; }',
			'declare const a: "a"; const matcher = regex("^a$", "y"); if (matcher.exec(a) === null) { a; }',
		),
		invalid(
			'class A { b = regex("^a$", "g"); c(a: "a") { if (!this.b.test(a)) { a; } } }',
			'class A { b = regex("^a$", "g"); c(a: "a") { if (this.b.exec(a) === null) { a; } } }',
		),
		invalid(
			'declare const a: "a"; if (!regex("^(?!a)a$").test(a)) { a; }',
			'declare const a: "a"; if (regex("^(?!a)a$").exec(a) === null) { a; }',
		),
		invalid(
			'if (!(other ? word : regex("a")).test(value)) { value.length; }',
			'if ((other ? word : regex("a")).exec(value) === null) { value.length; }',
		),
		invalid(
			"async function f() { if (!(await Promise.resolve(word)).test(value)) { value.length; } }",
			"async function f() { if ((await Promise.resolve(word)).exec(value) === null) { value.length; } }",
		),

		invalid(
			"values.filter((line) => { return !word.test(line); });",
			"values.filter((line) => { return word.exec(line) === null; });",
			"neverPredicate",
		),
		invalid(
			"values.filter((line) => { return!word.test(line); });",
			"values.filter((line) => { return word.exec(line) === null; });",
			"neverPredicate",
		),
		invalid(
			`values.filter((line) => { return ! // comment
word.test(line); });`,
			`values.filter((line) => { return ( // comment
word.exec(line) === null); });`,
			"neverPredicate",
		),
		invalid(
			`values.find((line) => !word.test(line));`,
			`values.find((line) => word.exec(line) === null);`,
			"neverPredicate",
		),
		invalid(
			`class A { b(line: string) { return !word.test(line); } }`,
			`class A { b(line: string) { return word.exec(line) === null; } }`,
			"neverPredicate",
		),
		invalid(
			`declare function memo<T extends (...values: any[]) => any>(a: T): T; memo((line: string) => !word.test(line));`,
			`declare function memo<T extends (...values: any[]) => any>(a: T): T; memo((line: string) => word.exec(line) === null);`,
			"neverPredicate",
		),
		invalid(
			`const a = { b(line: string) { return !word.test(line); } };`,
			`const a = { b(line: string) { return word.exec(line) === null; } };`,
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

			// Patterns that would be unsafe to run, which are left to the types
			`declare const a: "a"; if (!regex("(?<!b)(?<=a)").test(a)) { a; }`,
			`declare const a: "YES"; if (!regex("^(?i:yes|no)$").test(a)) { a; }`,
			`declare const a: "x\\ny"; if (!regex("^x(?s:.)y$").test(a)) { a; }`,
			`declare const a: "hello world"; if (!regex("^(?:\\\\w+\\\\s?)+$").test(a)) { a; }`,
			'declare const a: "a"; const r = regex.as<"a">("^a$", "x" as any); if (!r.test(a)) { a; }',

			// Other causes of never, and correct ones
			'function f(x: string, k: "a") { if (!word.test(x)) { if (k !== "a") { k; } } }',
			"declare const o: { value: never }; if (!word.test(value)) { o.value; }",
			'function f(d: "l" | "r") { if (word.test(d)) { other; } if (d === "l") return; if (d === "r") return; d; }',
			'function f(x: string) { if (!regex("^a").test(x)) { if (typeof x !== "string") { x; } } }',
			"values.filter((line): line is never => !word.test(line));",
			'function f(d: string) { if (other) { if (word.test(d)) return; } if (typeof d === "string") return; d; }',
			'values.filter((line) => !word.test(value) && typeof line !== "string");',
			'function f(x: "left" | "right") { if (!word.test(x)) { x; } }',
			'class A { b = regex("^a$"); c(a: "a") { if (!this.b.test(a)) { a; } } }',
			"switch (true) { case word.test(value): break; default: value.length; }",

			// Functions whose type predicates aren't used
			`values.some((line) => !word.test(line));`,
			`values.findIndex((line) => !word.test(line));`,
			`const isBlank: (line: string) => boolean = (line) => !word.test(line);`,
			`function a(b?: (line: string) => boolean) {} a((line) => !word.test(line));`,
			`const a: { b?: (line: string) => boolean } = { b: (line) => !word.test(line) };`,
			`const a: { b(line: string): boolean } = { b(line) { return !word.test(line); } };`,
			`const a: { b?: (line: string) => boolean } = { b(line) { return !word.test(line); } };`,
			`const a: Record<string, (line: string) => boolean> = { b(line) { return !word.test(line); } };`,
			`const a: string | { b?(line: string): boolean } = { b(line) { return !word.test(line); } };`,
			`const a: { b?(line: string): boolean; c: 0 } | { c: 1 } = { b(line) { return !word.test(line); }, c: 0 };`,
			`Promise.resolve("a").then((line) => !word.test(line));`,
			`const a: { b: (line: string) => boolean } = { b: (line) => !word.test(line) };`,

			// Other functions named test
			`declare const guard: { test(a: string): a is string }; if (!guard.test(value)) { value.length; }`,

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
