import { rule } from "./prefer-exec.ts";
import { createTypedRuleTester } from "./typedRuleTester.ts";

const typedRuleTester = createTypedRuleTester();

typedRuleTester.run("prefer-exec", rule, {
	invalid: [
		// The result goes somewhere typed as RegExpMatchArray, which exec's may not fit
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const named = regex("^(?<x>a)?b$");
export function f(): RegExpMatchArray | null {
	const m = value.match(named);
	return m;
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
let match = value.match(regex("^v(\d+)$"));
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
export const all = [value].map((line) => line.match(regex("^v(\d+)$")));
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(match: RegExpMatchArray | null): void;
use(value.match(regex("^(a)?b$")));
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Places that can be changed later, which are checked against its type
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
const named = regex("^(?<major>\d+)$");
export function part(name: string) {
	return value.match(named)?.groups?.[name];
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function describe() {
	let k = value.match(regex("^(foo|bar)$"))?.[1];
	if (!k) k = "unknown";
	return k;
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export class Parser {
	last = value.match(regex("^(foo|bar)$"));
	feed(l: string) {
		this.last = l.match(/x/);
	}
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
let m = value.match(regex("a")) ?? undefined;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
let m = value ? value.match(regex("a")) : null;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const list = [value.match(regex("a"))];
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const state = { m: value.match(regex("a")) };
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Generic functions infer their types from it
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function useState<S>(initial: S | (() => S)): [S, (value: S) => void];
export const [tab, setTab] = useState(
	value.match(regex("^#(code|preview)$"))?.[1],
);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Functions without return types take them from it
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
function kindOf(line: string) {
	return line.match(regex("^(foo|bar)"))?.[1];
}
export let kind = kindOf(value);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Methods and groups take the types of its elements
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const has = value.match(regex("^(a)$"))?.includes("b");
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const g = value.match(regex("^(?<a>x)$"))?.groups?.b;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Optional groups read into places that take strings
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
export function parseEnv(lines: string[]) {
	const env = new Map<string, string>();
	for (const line of lines) {
		const m = line.match(regex("^(\w+)(?:=(.*))?$"));
		if (m) env.set(m[1], m[2]);
	}
	return env;
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
use(value.match(regex("^(a)?b$"))![1]);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function f(): number {
	const m = value.match(regex("^(a)?b$"));
	return m ? m[1].length : 0;
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Consts whose uses break
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
function kindOf(line: string) {
	const kind = line.match(regex("^(foo|bar)"))?.[1];
	return kind;
}
export let k = kindOf(value);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
function b() {
	const m = value.match(regex("^(foo|bar)$"));
	return m;
}
export let bm = b();
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const m = value.match(regex("^(foo|bar)$"));
export const all = [m];
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const m = value.match(regex("^(a)b$"));
declare function use(s?: string): void;
if (m) use(m.groups?.x);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
export const versionMatch = value.match(regex("^(\d+)\.(\d+)(?:\.(\d+))?$"));
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Generic classes infer types from it
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
class Box<T> {
	constructor(public v: T | undefined) {}
}
export const b = new Box(value.match(regex("^(foo|bar)$"))?.[1]);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Lets through commas and satisfies
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
let m = (0, value.match(regex("^(a)$")));
m = "x".match(/y/);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
let n = value.match(regex("^(a)$")) satisfies unknown;
n = "x".match(/y/);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Places that take its type, or must overlap with it
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const m = value.match(regex("^(a)$"));
export let other: typeof m = null;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function* gen() {
	yield value.match(regex("^(a)$"));
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export async function f() {
	return await value.match(regex("^(a)$"));
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
for (let part of value.match(regex("^(a)(b)$"))!) {
	part = part.trim();
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const m2 = value.match(
	regex("^(a)?b$"),
) satisfies RegExpMatchArray | null;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const m3 = value.match(regex("^(a)$"))!;
delete m3[1];
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const m4 = value.match(regex("^(get|set)$"));
if (m4 && m4[1] === "put") {
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
switch (value.match(regex("^(get|set)$"))![1]) {
	case "put":
		break;
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (value.match(regex("^(a)(b)$"))!.length === 4) {
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Places where its types join others', or are kept as literals
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
export function h(fallback?: string) {
	const m = value.match(regex("^(\\d+)(px|em)?$"));
	if (!m) return;
	const unit = m[2] ?? fallback;
	use(unit);
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m5 = value.match(regex("^(a)?b$"));
if (m5) {
	const v = m5[1] ?? null;
	use(v);
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m6 = value.match(regex("^(a)?b$"));
if (m6) {
	const g: string = m6[1];
	use(g);
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m7 = value.match(regex("^(a)?\\.(b)?$"));
if (m7) use(m7[1] + m7[2]);
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m8 = value.match(regex("^(get|set)(put|del)$"));
if (m8 && m8[1] === m8[2]) use("");
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m9 = value.match(regex("^(get|set)$"));
if (m9) {
	const t = \`\${m9[1]}\` as const;
	if (t === "x") use(t);
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
declare function idT<T extends string>(x: T): T;
const m10 = value.match(regex("^(get|set)$"));
if (m10) {
	const u = idT(\`\${m10[1]}\`);
	if (u === "x") use(u);
}
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m11 = value.match(regex("^(get|set)$"));
if (m11 && (m11[1] ?? "x") === "x") use("");
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function tag<T>(s: TemplateStringsArray, v: T): T[];
tag\`\${value.match(regex("^(a)$"))}\`;
`,
			errors: [{ messageId: "preferExec", suggestions: [] }],
		},
		// Bodies such as if (…) … can't continue what's before
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare const ok: boolean;
if (ok) value.match(regex("^a$") satisfies RegExp);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare const ok: boolean;
if (ok) (regex("^a$") satisfies RegExp).exec(value);
`,
						},
					],
				},
			],
		},
		// Statements starting with ( would continue the one before
		// Without a semicolon before it, the fix would continue the previous statement
		{
			code: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(): (x: unknown) => void;
log()
value.match(regex("^a$") as Regex<"a">);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(): (x: unknown) => void;
log()
;(regex("^a$") as Regex<"a">).exec(value);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
value.match(regex("a"));
`,
			errors: [
				{
					column: 7,
					endColumn: 12,
					endLine: 4,
					line: 4,
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex("a").exec(value);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const a = regex("a");
value.match(a)?.[0];
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
const a = regex("a");
a.exec(value)?.[0];
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
"a".match(regex("a", "i"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex("a", "i").exec("a");
`,
						},
					],
				},
			],
		},
		// Required groups read into places that take strings
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)b$"));
if (m) use(m[1]);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)b$").exec(value);
if (m) use(m[1]);
`,
						},
					],
				},
			],
		},
		// Places that take anything, or take out what may be undefined
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m) use(m[1] ?? "");
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m) use(m[1] ?? "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m) use(m[1] || "");
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m) use(m[1] || "");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m) use(\`\${m[1]}\`);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m) use(\`\${m[1]}\`);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m) use("x" + m[1]);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m) use("x" + m[1]);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m && m[1] === "a") use("a");
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m && m[1] === "a") use("a");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m)
	switch (m[1]) {
		case "a":
			break;
	}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m)
	switch (m[1]) {
		case "a":
			break;
	}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)?b$"));
if (m) use(m[1] as string);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)?b$").exec(value);
if (m) use(m[1] as string);
`,
						},
					],
				},
			],
		},
		// Arithmetic and concatenation of parts of the same match
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = value.match(regex("^(a)b$"));
	if (m) return m.index! + m[0].length;
	return 0;
}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = regex("^(a)b$").exec(value);
	if (m) return m.index! + m[0].length;
	return 0;
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(a)(b)$"));
if (m) use(m[1]! + m[2]!);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(a)(b)$").exec(value);
if (m) use(m[1]! + m[2]!);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = value.match(regex("^(?<k>a)=(?<v>b)$"));
if (m) use(m.groups!.k);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(s: string): void;
const m = regex("^(?<k>a)=(?<v>b)$").exec(value);
if (m) use(m.groups!.k);
`,
						},
					],
				},
			],
		},
		// Places that only test it, or callbacks whose results are only tested
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
[value].filter((l) => l.match(regex("^(a)?b$")));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
[value].filter((l) => regex("^(a)?b$").exec(l));
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const has = value.match(regex("^(a)?b$")) !== null;
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export const has = regex("^(a)?b$").exec(value) !== null;
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (value.match(regex("^(a)?b$")) && value.length) {
}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
if (regex("^(a)?b$").exec(value) && value.length) {
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const has = Boolean(value.match(regex("^(a)?b$")));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export const has = Boolean(regex("^(a)?b$").exec(value));
`,
						},
					],
				},
			],
		},
		// exec's type fits where .match()'s went
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
console.log(value.match(regex("a")));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
console.log(regex("a").exec(value));
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
(value as "a" | "b").match(regex("a"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex("a").exec(value as "a" | "b");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const a = regex("a");
value.match(a as typeof a);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
const a = regex("a");
(a as typeof a).exec(value);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
function a(): RegExpMatchArray | null {
	return"a".match(regex("a"));
}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
function a(): RegExpMatchArray | null {
	return regex("a").exec("a");
}
`,
						},
					],
				},
			],
		},
		// Consts whose every use is safe
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = value.match(regex("^(a)?b$"));
	if (!m) return;
	console.log(m[1]);
}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = regex("^(a)?b$").exec(value);
	if (!m) return;
	console.log(m[1]);
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = value.match(regex("^(?<a>x)?y$"));
	return m?.groups?.a !== undefined;
}
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export function f() {
	const m = regex("^(?<a>x)?y$").exec(value);
	return m?.groups?.a !== undefined;
}
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
(0, value).match(regex("a"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex("a").exec((0, value));
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
value.match(regex.as<"a">("a"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex.as<"a">("a").exec(value);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
value /* why */
	.match(regex("a"));
`,
			errors: [{ messageId: "preferExec", suggestions: null }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
value.match(regex(/* why */ "a"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
regex(/* why */ "a").exec(value);
`,
						},
					],
				},
			],
		},
		// Accessors can be changed later too
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export class A {
	accessor match = value.match(regex("a"));
}
`,
			errors: [{ messageId: "preferExec" }],
		},
		// Operators that change it, or take any type
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const match = value.match(regex("^(a)b$"));
if (match) delete match[1];
`,
			errors: [{ messageId: "preferExec" }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(typeof value.match(regex("a")));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(typeof regex("a").exec(value));
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(+value.match(regex("a"))![0]);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(+regex("a").exec(value)![0]);
`,
						},
					],
				},
			],
		},
		// Templates given to places that take several types
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(text?: string): void;
use(\`\${value.match(regex("a"))}\`);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(text?: string): void;
use(\`\${regex("a").exec(value)}\`);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(text: \`a\${string}\` | undefined): void;
use(\`a\${value.match(regex("a"))}\`);
`,
			errors: [{ messageId: "preferExec" }],
		},
		// Members that arkregex's types don't have
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
if (value.match(regex("^(a)b$"))?.[5]) {
}
`,
			errors: [{ messageId: "preferExec" }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
class A {
	#a = 0;
	read() {
		return value.match(regex("a")).#a;
	}
}
`,
			errors: [{ messageId: "preferExec" }],
		},
		// Members read with strings
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(index: number | undefined): void;
use(value.match(regex("a"))?.["index"]);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(index: number | undefined): void;
use(regex("a").exec(value)?.["index"]);
`,
						},
					],
				},
			],
		},
		// Functions that aren't callbacks
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const read = () => value.match(regex("a"));
`,
			errors: [{ messageId: "preferExec" }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const read = (): string | undefined => value.match(regex("a"))?.[0];
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export const read = (): string | undefined => regex("a").exec(value)?.[0];
`,
						},
					],
				},
			],
		},
		// Callbacks that aren't arrow functions
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
export const all = [value].filter(function (line) {
	return line.match(regex("a"));
});
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
export const all = [value].filter(function (line) {
	return regex("a").exec(line);
});
`,
						},
					],
				},
			],
		},
		// Comparisons with other parts of it
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
const match = value.match(regex("^([ab])([ab])$"));
if (match?.[1] === match?.[2]) {
}
`,
			errors: [{ messageId: "preferExec" }],
		},
		// Joined to other strings
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare const unit: "px" | "em";
export const size = value.match(regex("^([ab])$"))![1] + unit;
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare const unit: "px" | "em";
export const size = regex("^([ab])$").exec(value)![1] + unit;
`,
						},
					],
				},
			],
		},
		// Fallbacks that could be falsy themselves
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(value.match(regex("a"))?.index || 0 || 1);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(regex("a").exec(value)?.index || 0 || 1);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(value.match(regex("a")) || 1 || null);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(regex("a").exec(value) || 1 || null);
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(value.match(regex("a")) || false || null);
`,
			errors: [{ messageId: "preferExec" }],
		},
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(value.match(regex("a")) || true || null);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
declare function use(value: unknown): void;
use(regex("a").exec(value) || true || null);
`,
						},
					],
				},
			],
		},
		// Longer statements that it starts, without semicolons before them
		{
			code: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(): void;
log()
value.match(regex("a") as Regex<"a">)?.index;
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(): void;
log()
;(regex("a") as Regex<"a">).exec(value)?.index;
`,
						},
					],
				},
			],
		},
		// Patterns that could be nullish, which have no methods to compare
		{
			code: `
import { regex, type Regex } from "arkregex";
declare const value: string;
value.match(regex("a") as Regex<"a"> | undefined);
`,
			errors: [{ messageId: "preferExec" }],
		},
		// The ( isn't what the statement starts with, so it can't continue the one before
		{
			code: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(value: boolean): void;
log(value.match(regex("a") as Regex<"a">) !== null);
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex, type Regex } from "arkregex";
declare const value: string;
declare function log(value: boolean): void;
log((regex("a") as Regex<"a">).exec(value) !== null);
`,
						},
					],
				},
			],
		},
		// TypeScript reports returns outside of functions, but they still parse
		{
			code: `
import { regex } from "arkregex";
declare const value: string;
return value.match(regex("a"));
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex";
declare const value: string;
return regex("a").exec(value);
`,
						},
					],
				},
			],
		},
	],
	valid: [
		`value.match(regex("a"));`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match("a");
`,
		`
import { regex } from "arkregex";
declare const value: string;
value?.match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
let a = regex("a");
value.match(a);
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: string[];
a[0]?.trim().match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: { b(): string } | undefined;
a?.b()!.match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match(/a/);
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match();
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match(regex("a"), 0);
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.search(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match(regex("a", "g"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
value.match(regex.as("a", "g"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const flags: "g";
value.match(regex("a", flags));
`,
		`
import { regex } from "arkregex";
declare const value: string;
const a = regex("a") as RegExp;
value.match(a);
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: any;
a.match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: never;
a.match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: string | undefined;
a?.match(regex("a"));
`,
		`
import { regex } from "arkregex";
declare const value: string;
declare const a: { match(b: unknown): void };
a.match(regex("a"));
`,
	],
});
