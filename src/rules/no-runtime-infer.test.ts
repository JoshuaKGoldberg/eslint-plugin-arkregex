import { rule } from "./no-runtime-infer.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

typedRuleTester.run("no-runtime-infer", rule, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
console.log(regex("a").infer);
`,
			errors: [
				{
					column: 24,
					data: { name: "infer" },
					endColumn: 29,
					endLine: 3,
					line: 3,
					messageId: "runtimeInfer",
				},
			],
		},
		...["inferCaptures", "inferExecArray", "inferNamedCaptures"].map(
			(name) => ({
				code: `import { regex } from "arkregex"; const a = regex("a"); a.${name};`,
				errors: [{ data: { name }, messageId: "runtimeInfer" as const }],
			}),
		),
		{
			code: `import { regex } from "arkregex"; declare const a: ReturnType<typeof regex<"a">> | undefined; a?.infer;`,
			errors: [{ messageId: "runtimeInfer" }],
		},
	],
	valid: [
		`import { regex } from "arkregex"; const a = regex("a"); type A = typeof a.infer;`,
		`import { regex } from "arkregex"; regex("a").flags;`,
		`import { regex } from "arkregex"; regex.infer;`,
		`const a = { infer: "" }; a.infer;`,
		`const a = null; a.infer;`,
	],
});
