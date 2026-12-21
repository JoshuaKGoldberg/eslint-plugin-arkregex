import { rule } from "./prefer-exec.ts";
import { typedRuleTester } from "./typedRuleTester.ts";

const declarations = `import { regex } from "arkregex"; declare const value: string; `;

typedRuleTester.run("prefer-exec", rule, {
	invalid: [
		// The result goes somewhere typed as RegExpMatchArray, which exec's may not fit
		...[
			`const named = regex("^(?<x>a)?b$"); export function f(): RegExpMatchArray | null { const m = value.match(named); return m; }`,
		].map((code) => ({
			code: `${declarations}${code}`,
			errors: [{ messageId: "preferExec" as const, suggestions: [] }],
		})),
		...[
			`let match = value.match(regex("^v(\\d+)$"));`,
			`export const all = [value].map((line) => line.match(regex("^v(\\d+)$")));`,
			`declare function use(match: RegExpMatchArray | null): void; use(value.match(regex("^(a)?b$")));`,
			// Places that can be changed later, which are checked against its type
			`const named = regex("^(?<major>\\d+)$"); export function part(name: string) { return value.match(named)?.groups?.[name]; }`,
			`export function describe() { let k = value.match(regex("^(foo|bar)$"))?.[1]; if (!k) k = "unknown"; return k; }`,
			`export class Parser { last = value.match(regex("^(foo|bar)$")); feed(l: string) { this.last = l.match(/x/); } }`,
			`let m = value.match(regex("a")) ?? undefined;`,
			`let m = value ? value.match(regex("a")) : null;`,
			`const list = [value.match(regex("a"))];`,
			`const state = { m: value.match(regex("a")) };`,
			// Generic functions infer their types from it
			`declare function useState<S>(initial: S | (() => S)): [S, (value: S) => void]; export const [tab, setTab] = useState(value.match(regex("^#(code|preview)$"))?.[1]);`,
			// Functions without return types take them from it
			`function kindOf(line: string) { return line.match(regex("^(foo|bar)"))?.[1]; } export let kind = kindOf(value);`,
			// Methods and groups take the types of its elements
			`export const has = value.match(regex("^(a)$"))?.includes("b");`,
			`export const g = value.match(regex("^(?<a>x)$"))?.groups?.b;`,
			// Optional groups read into places that take strings
			`export function parseEnv(lines: string[]) { const env = new Map<string, string>(); for (const line of lines) { const m = line.match(regex("^(\\w+)(?:=(.*))?$")); if (m) env.set(m[1], m[2]); } return env; }`,
			`declare function use(s: string): void; use(value.match(regex("^(a)?b$"))![1]);`,
			`export function f(): number { const m = value.match(regex("^(a)?b$")); return m ? m[1].length : 0; }`,
			// Consts whose uses break
			`function kindOf(line: string) { const kind = line.match(regex("^(foo|bar)"))?.[1]; return kind; } export let k = kindOf(value);`,
			`function b() { const m = value.match(regex("^(foo|bar)$")); return m; } export let bm = b();`,
			`const m = value.match(regex("^(foo|bar)$")); export const all = [m];`,
			`const m = value.match(regex("^(a)b$")); declare function use(s?: string): void; if (m) use(m.groups?.x);`,
			`export const versionMatch = value.match(regex("^(\\d+)\\.(\\d+)(?:\\.(\\d+))?$"));`,
			// Generic classes infer types from it
			`class Box<T> { constructor(public v: T | undefined) {} } export const b = new Box(value.match(regex("^(foo|bar)$"))?.[1]);`,
			// Lets through commas and satisfies
			`let m = (0, value.match(regex("^(a)$"))); m = "x".match(/y/);`,
			`let n = value.match(regex("^(a)$")) satisfies unknown; n = "x".match(/y/);`,
			// Places that take its type, or must overlap with it
			`const m = value.match(regex("^(a)$")); export let other: typeof m = null;`,
			`export function* gen() { yield value.match(regex("^(a)$")); }`,
			`export async function f() { return await value.match(regex("^(a)$")); }`,
			`for (let part of value.match(regex("^(a)(b)$"))!) { part = part.trim(); }`,
			`export const m2 = value.match(regex("^(a)?b$")) satisfies RegExpMatchArray | null;`,
			`const m3 = value.match(regex("^(a)$"))!; delete m3[1];`,
			`const m4 = value.match(regex("^(get|set)$")); if (m4 && m4[1] === "put") {}`,
			`switch (value.match(regex("^(get|set)$"))![1]) { case "put": break; }`,
			`if (value.match(regex("^(a)(b)$"))!.length === 4) {}`,
			// Places where its types join others', or are kept as literals
			`declare function use(s: string): void; export function h(fallback?: string) { const m = value.match(regex("^(\\\\d+)(px|em)?$")); if (!m) return; const unit = m[2] ?? fallback; use(unit); }`,
			`declare function use(s: string): void; const m5 = value.match(regex("^(a)?b$")); if (m5) { const v = m5[1] ?? null; use(v); }`,
			`declare function use(s: string): void; const m6 = value.match(regex("^(a)?b$")); if (m6) { const g: string = m6[1]; use(g); }`,
			`declare function use(s: string): void; const m7 = value.match(regex("^(a)?\\\\.(b)?$")); if (m7) use(m7[1] + m7[2]);`,
			`declare function use(s: string): void; const m8 = value.match(regex("^(get|set)(put|del)$")); if (m8 && m8[1] === m8[2]) use("");`,
			`declare function use(s: string): void; const m9 = value.match(regex("^(get|set)$")); if (m9) { const t = \`\${m9[1]}\` as const; if (t === "x") use(t); }`,
			`declare function use(s: string): void; declare function idT<T extends string>(x: T): T; const m10 = value.match(regex("^(get|set)$")); if (m10) { const u = idT(\`\${m10[1]}\`); if (u === "x") use(u); }`,
			`declare function use(s: string): void; const m11 = value.match(regex("^(get|set)$")); if (m11 && (m11[1] ?? "x") === "x") use("");`,
			`declare function tag<T>(s: TemplateStringsArray, v: T): T[]; tag\`\${value.match(regex("^(a)$"))}\`;`,
		].map((code) => ({
			code: `${declarations}${code}`,
			errors: [{ messageId: "preferExec" as const, suggestions: [] }],
		})),
		// Bodies such as if (…) … can't continue what's before
		{
			code: `
import { regex } from "arkregex"
declare const value: string
declare const ok: boolean
if (ok) value.match(regex("^a$") satisfies RegExp)
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex } from "arkregex"
declare const value: string
declare const ok: boolean
if (ok) (regex("^a$") satisfies RegExp).exec(value)
`,
						},
					],
				},
			],
		},
		// Statements starting with ( would continue the one before
		{
			code: `
import { regex, type Regex } from "arkregex"
declare const value: string
declare function log(): (x: unknown) => void
log()
value.match(regex("^a$") as Regex<"a">)
`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `
import { regex, type Regex } from "arkregex"
declare const value: string
declare function log(): (x: unknown) => void
log()
;(regex("^a$") as Regex<"a">).exec(value)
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
		...[
			[
				`const a = regex("a"); value.match(a)?.[0];`,
				`const a = regex("a"); a.exec(value)?.[0];`,
			],
			[`"a".match(regex("a", "i"));`, `regex("a", "i").exec("a");`],
			// Required groups read into places that take strings
			[
				`declare function use(s: string): void; const m = value.match(regex("^(a)b$")); if (m) use(m[1]);`,
				`declare function use(s: string): void; const m = regex("^(a)b$").exec(value); if (m) use(m[1]);`,
			],
			// Places that take anything, or take out what may be undefined
			...[
				`if (m) use(m[1] ?? "");`,
				`if (m) use(m[1] || "");`,
				`if (m) use(\`\${m[1]}\`);`,
				`if (m) use("x" + m[1]);`,
				`if (m && m[1] === "a") use("a");`,
				`if (m) switch (m[1]) { case "a": break; }`,
				`if (m) use(m[1] as string);`,
			].map((code) => [
				`declare function use(s: string): void; const m = value.match(regex("^(a)?b$")); ${code}`,
				`declare function use(s: string): void; const m = regex("^(a)?b$").exec(value); ${code}`,
			]),
			// Arithmetic and concatenation of parts of the same match
			[
				`export function f() { const m = value.match(regex("^(a)b$")); if (m) return m.index! + m[0].length; return 0; }`,
				`export function f() { const m = regex("^(a)b$").exec(value); if (m) return m.index! + m[0].length; return 0; }`,
			],
			[
				`declare function use(s: string): void; const m = value.match(regex("^(a)(b)$")); if (m) use(m[1]! + m[2]!);`,
				`declare function use(s: string): void; const m = regex("^(a)(b)$").exec(value); if (m) use(m[1]! + m[2]!);`,
			],
			[
				`declare function use(s: string): void; const m = value.match(regex("^(?<k>a)=(?<v>b)$")); if (m) use(m.groups!.k);`,
				`declare function use(s: string): void; const m = regex("^(?<k>a)=(?<v>b)$").exec(value); if (m) use(m.groups!.k);`,
			],
			// Places that only test it, or callbacks whose results are only tested
			[
				`[value].filter((l) => l.match(regex("^(a)?b$")));`,
				`[value].filter((l) => regex("^(a)?b$").exec(l));`,
			],
			[
				`export const has = value.match(regex("^(a)?b$")) !== null;`,
				`export const has = regex("^(a)?b$").exec(value) !== null;`,
			],
			[
				`if (value.match(regex("^(a)?b$")) && value.length) {}`,
				`if (regex("^(a)?b$").exec(value) && value.length) {}`,
			],
			[
				`export const has = Boolean(value.match(regex("^(a)?b$")));`,
				`export const has = Boolean(regex("^(a)?b$").exec(value));`,
			],
			// exec's type fits where .match()'s went
			[
				`console.log(value.match(regex("a")));`,
				`console.log(regex("a").exec(value));`,
			],
			[
				`(value as "a" | "b").match(regex("a"));`,
				`regex("a").exec(value as "a" | "b");`,
			],
			[
				`const a = regex("a"); value.match(a as typeof a);`,
				`const a = regex("a"); (a as typeof a).exec(value);`,
			],
			[
				`function a(): RegExpMatchArray | null { return"a".match(regex("a")); }`,
				`function a(): RegExpMatchArray | null { return regex("a").exec("a"); }`,
			],
			// Consts whose every use is safe
			[
				`export function f() { const m = value.match(regex("^(a)?b$")); if (!m) return; console.log(m[1]); }`,
				`export function f() { const m = regex("^(a)?b$").exec(value); if (!m) return; console.log(m[1]); }`,
			],
			[
				`export function f() { const m = value.match(regex("^(?<a>x)?y$")); return m?.groups?.a !== undefined; }`,
				`export function f() { const m = regex("^(?<a>x)?y$").exec(value); return m?.groups?.a !== undefined; }`,
			],
			[`(0, value).match(regex("a"));`, `regex("a").exec((0, value));`],
			[`value.match(regex.as<"a">("a"));`, `regex.as<"a">("a").exec(value);`],
		].map(([code, output]) => ({
			code: declarations + code,
			errors: [
				{
					messageId: "preferExec" as const,
					suggestions: [
						{
							messageId: "useExec" as const,
							output: declarations + output,
						},
					],
				},
			],
		})),
		{
			code: `${declarations}value /* why */ .match(regex("a"));`,
			errors: [{ messageId: "preferExec", suggestions: null }],
		},
		{
			code: `${declarations}value.match(regex(/* why */ "a"));`,
			errors: [
				{
					messageId: "preferExec",
					suggestions: [
						{
							messageId: "useExec",
							output: `${declarations}regex(/* why */ "a").exec(value);`,
						},
					],
				},
			],
		},
	],
	valid: [
		`value.match(regex("a"));`,
		...[
			`value.match("a");`,
			`value?.match(regex("a"));`,
			`let a = regex("a"); value.match(a);`,
			`declare const a: string[]; a[0]?.trim().match(regex("a"));`,
			`declare const a: { b(): string } | undefined; a?.b()!.match(regex("a"));`,
			`value.match(/a/);`,
			`value.match();`,
			`value.match(regex("a"), 0);`,
			`value.search(regex("a"));`,
			`value.match(regex("a", "g"));`,
			`value.match(regex.as("a", "g"));`,
			`declare const flags: "g"; value.match(regex("a", flags));`,
			`const a = regex("a") as RegExp; value.match(a);`,
			`declare const a: any; a.match(regex("a"));`,
			`declare const a: never; a.match(regex("a"));`,
			`declare const a: string | undefined; a?.match(regex("a"));`,
			`declare const a: { match(b: unknown): void }; a.match(regex("a"));`,
		].map((code) => declarations + code),
	],
});
