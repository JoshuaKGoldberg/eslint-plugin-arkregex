import { Linter } from "eslint";
import regexpDefault, * as regexp from "eslint-plugin-regexp";
import { parser } from "typescript-eslint";
import { describe, expect, it } from "vitest";

import { withArkregex } from "./withArkregex.ts";

const adapted = withArkregex(regexp);

const backtracking = "regexp/no-super-linear-backtracking";

function fix(code: string, rule: string) {
	return new Linter().verifyAndFix(
		code,
		getConfig({ [rule]: "error" }),
		"file.ts",
	).output;
}

function getConfig(rules: Linter.RulesRecord, plugin = adapted) {
	return [
		{
			files: ["**/*.ts"],
			languageOptions: { parser: parser as Linter.Parser },
			plugins: { regexp: plugin },
			rules,
		},
	];
}

function lint(code: string, rules: Linter.RulesRecord, plugin = adapted) {
	return new Linter()
		.verify(code, getConfig(rules, plugin), "file.ts")
		.map(({ column, line, message, ruleId }) => ({
			column,
			line,
			message,
			ruleId,
		}));
}

function lintRule(code: string, rule: string, plugin = adapted) {
	return lint(code, { [rule]: "error" }, plugin).map(({ column, line }) =>
		[line, column].join(":"),
	);
}

describe(withArkregex, () => {
	it("is needed for patterns given to regex() to be reported", () => {
		const code = `import { regex } from "arkregex";\nregex("^(a+)+$");`;

		expect(lintRule(code, backtracking, regexp)).toEqual([]);
		expect(lintRule(code, backtracking)).toEqual(["2:10"]);
	});

	it.each([
		[`import { regex } from "arkregex";`, `regex("(a+)+$")`],
		[`import { regex } from "arkregex";`, `regex.as("(a+)+$")`],
		[`import { regex } from "arkregex";`, `regex.as<"a">("(a+)+$")`],
		[`import { regex } from "arktype";`, `regex("(a+)+$")`],
		[`import { regex as re } from "arkregex";`, `re("(a+)+$")`],
		[`import * as ark from "arkregex";`, `ark.regex("(a+)+$")`],
		[`import * as ark from "arkregex";`, `ark.regex.as("(a+)+$")`],
		[`import { regex } from "arkregex";`, `() => { regex("(a+)+$") }`],
		[`import { regex } from "arkregex"; const RegExp = 0;`, `regex("(a+)+$")`],
	])("reports with %s %s", (imports, code) => {
		expect(lintRule(`${imports}\n${code};`, backtracking)).toEqual([
			["2", code.indexOf("a+)") + 1].join(":"),
		]);
	});

	it.each([
		[`import { regex } from "other";`, `regex("(a+)+$")`],
		[`import { type } from "arktype";`, `type("(a+)+$")`],
		[`import { regex } from "arkregex";`, `regex.other("(a+)+$")`],
		[`import { regex } from "arkregex";`, `other(regex, "(a+)+$")`],
		[`import { regex } from "arkregex";`, `regex(value)`],
		[`import { regex } from "arkregex";`, `regex()`],
		[`import { regex } from "arkregex";`, `(regex) => regex("(a+)+$")`],
		[`import { regex } from "arkregex";`, `type Type = typeof regex`],
		[
			`import { regex } from "arkregex"; const RegExp = other;`,
			`regex("a"); RegExp("(a+)+$")`,
		],
	])("doesn't report with %s %s", (imports, code) => {
		expect(lintRule(`${imports}\n${code};`, backtracking)).toEqual([]);
	});

	it("still reports native regular expressions", () => {
		const native = `/(a+)+$/;\nRegExp("(a+)+$");\nnew RegExp("(a+)+$");`;
		const expected = ["1:3", "2:10", "3:14"];

		expect(lintRule(native, backtracking)).toEqual(expected);
		expect(
			lintRule(
				`${native}\nimport { regex } from "arkregex"; regex("(a+)+$");`,
				backtracking,
			),
		).toEqual([...expected, "4:43"]);
	});

	it("looks at how patterns are used", () => {
		const code = (use: string) =>
			`import { regex } from "arkregex";\nconst pattern = regex("(a)b");\n${use};`;
		const rule = "regexp/no-unused-capturing-group";

		expect(lintRule(code("pattern.test(value)"), rule)).toEqual(["2:24"]);
		expect(lintRule(code("pattern.exec(value)?.[1]"), rule)).toEqual([]);
	});

	describe("reports", () => {
		const rules = Object.fromEntries(
			Object.keys(regexp.rules)
				.filter(
					(rule) =>
						rule !== "no-invalid-regexp" && rule !== "no-missing-g-flag",
				)
				.map((rule) => [`regexp/${rule}`, "error" as const]),
		);

		it.each([
			`"(a+)+$"`,
			`"[0-9]+\\\\d*x", "g"`,
			`"(?:a|ab|a)[aa-z]{1,}", "mg"`,
			`"\\\\/(?<name>b)\\\\1(?:)", "u"`,
			`"a]{0}(?=$)", "i"`,
			`\`[^\\\\s\\\\S]\\\\x0a\``,
			`"a" + "|" + "[A-Za-z]"`,
		])("the same for regex(%s) as RegExp()", (args) => {
			const getReports = (callee: string) =>
				lint(
					`import { regex } from "arkregex";\n${callee}\n(${args});`,
					rules,
				).map((report) =>
					report.line === 2 ? { ...report, line: 0 } : report,
				);

			const reports = getReports("regex");

			expect(reports).not.toEqual([]);
			expect(reports).toEqual(getReports("RegExp"));
		});
	});

	describe("fixes", () => {
		it.each([
			[`regex("[0-9]")`, `regex("\\\\d")`],
			[`regex.as<"1">("[0-9]")`, `regex.as<"1">("\\\\d")`],
			[
				`regex.as<"1", { flags: "g" }>("[0-9]", "g")`,
				`regex.as<"1", { flags: "g" }>("[0-9]", "g")`,
			],
		])("changes %s to %s", (before, after) => {
			const imports = `import { regex } from "arkregex";\n`;

			expect(fix(imports + before, "regexp/prefer-d")).toBe(imports + after);
		});

		it("still fixes other patterns in files where types have groups or flags", () => {
			const code = (pattern: string) =>
				`import { regex } from "arkregex";\nregex.as<"1", { flags: "g" }>("[0-9]", "g");\nregex("${pattern}");`;

			expect(fix(code("[0-9]"), "regexp/prefer-d")).toBe(code("\\\\d"));
		});
	});

	describe("rules with equivalents in this plugin", () => {
		it.each([
			["no-invalid-regexp", `regex("(")`, `RegExp("(")`],
			[
				"no-missing-g-flag",
				`"".matchAll(regex("a"))`,
				`"".matchAll(RegExp("a"))`,
			],
		])("only checks native patterns with %s", (rule, call, native) => {
			const imports = `import { regex } from "arkregex";\n`;

			expect(lintRule(imports + call, `regexp/${rule}`)).toEqual([]);
			expect(lintRule(imports + native, `regexp/${rule}`)).toHaveLength(1);
		});
	});

	describe("plugin", () => {
		it("gives the same plugin for the same rules", () => {
			expect(withArkregex(regexp)).toBe(adapted);
			expect(withArkregex(regexpDefault)).toBe(adapted);
		});

		it("doesn't change the original plugin", () => {
			expect(adapted.rules).not.toBe(regexp.rules);
			expect(regexp.configs["flat/recommended"].plugins.regexp.rules).toBe(
				regexp.rules,
			);
		});

		it("uses itself in its configs", () => {
			const config = adapted.configs["flat/recommended"];

			expect(config.plugins.regexp).toBe(adapted);
			expect(config.rules).toBe(regexp.configs["flat/recommended"].rules);
		});

		it("doesn't change legacy configs", () => {
			const legacy = { plugins: ["regexp"] };
			const plugin = withArkregex({ configs: { legacy }, rules: {} });

			expect(plugin.configs.legacy).toBe(legacy);
		});

		it("keeps other plugins in configs", () => {
			const other = { rules: {} };
			const plugin = withArkregex({
				configs: { config: { plugins: { other } } },
				rules: {},
			});

			expect(plugin.configs.config.plugins.other).toBe(other);
		});

		it("accepts plugins without rules or configs", () => {
			expect(withArkregex({})).toEqual({ configs: {}, rules: {} });
		});
	});
});
