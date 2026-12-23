import { rule } from "./no-runtime-infer.ts";
import { createTypedRuleTester } from "./typedRuleTester.ts";

const typedRuleTester = createTypedRuleTester();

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
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
a.inferCaptures;
`,
			errors: [{ data: { name: "inferCaptures" }, messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
a.inferExecArray;
`,
			errors: [{ data: { name: "inferExecArray" }, messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
a.inferNamedCaptures;
`,
			errors: [
				{ data: { name: "inferNamedCaptures" }, messageId: "runtimeInfer" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const a: ReturnType<typeof regex<"a">> | undefined;
a?.infer;
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
		// Destructured and computed, which are also values
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
const { infer } = a;
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
const { inferCaptures: captures } = a;
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
a["inferExecArray"];
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
let y;
({ infer: y } = a);
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
		{
			code: `
import { regex } from "arkregex";
const a = regex("a");
function f({ inferNamedCaptures }: typeof a) {
	return inferNamedCaptures;
}
`,
			errors: [{ messageId: "runtimeInfer" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
const a = regex("a");
const { flags } = a;
`,
		`const { infer } = { infer: "" };`,
		`
let y;
({ infer: y } = { infer: "" });
`,
		`
import { regex } from "arkregex";
const a = regex("a");
type A = typeof a.infer;
`,
		`
import { regex } from "arkregex";
regex("a").flags;
`,
		`
import { regex } from "arkregex";
regex.infer;
`,
		`
const a = { infer: "" };
a.infer;
`,
		`
const a = null;
a.infer;
`,
	],
});
