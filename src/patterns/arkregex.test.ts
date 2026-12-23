import { fileURLToPath } from "node:url";
import ts from "typescript";
import { assert, describe, expect, it } from "vitest";

import { convertPattern, toStringLiteral } from "./convert.ts";
import { parsePattern } from "./parse.ts";
import { getUnsupportedSyntax } from "./unsupported.ts";

// These check this plugin's understanding of patterns against arkregex's real types

const zeroWidthSpace = "\u200b";

const supported: [pattern: string, flags?: string][] = [
	["(?:^a)+"],
	["^(\\w+)(?:\\s|$)(.*)$"],
	["\\w(?:\\s+|b$)\\w"],
	["\\w(?:(?:\\W)|$)\\w"],
	["\\w(?:[\\s,]|$)\\w"],
	["\\w(?:[^b]|$)\\w"],
	["\\w(?:\\b\\s|$)\\w"],
	["\\w(?:\\s|^)\\w"],
	["(?:a|^)+b"],
	["(?:a$|b)(?=c)"],
	["(?=a)^(?=b)a"],
	["(a$)?"],
	["(a(b)\\2)"],
	["(a)|b\\1"],
	["[^]"],
	["[\\b\\x41\\u0042\\/\\cA]"],
	["[0-9]"],
	["[0-9a-f]", "v"],
	["[0-9\\w]", "v"],
	["[[0-9]--[4-7]]", "v"],
	["[[0-9]]", "v"],
	["[^0-9]", "v"],
	["\\0"],
	["\\^\\$\\.\\*\\+\\?\\(\\)\\[\\]\\{\\}\\|\\\\\\-"],
	["\\/\\'\\\"\\@\\ "],
	["\\b^a$\\b"],
	["\\cJ\\x41\\x2e\\x08\\u0041\\u002a"],
	["\\n\\r\\t\\v\\f"],
	["\\p{L}+", "u"],
	["\\u{1f600}\\ud83d\\ude00", "u"],
	["^a{0}$"],
	["^a$\n^b$", "m"],
	["a(?!$)b"],
	["a(?<=^a)b"],
	["a(?m:^)b"],
	["a(?i:^)b", "m"],
	["a(?-i:^)b", "im"],
	["é\\é😀"],
	[`a${zeroWidthSpace}b`],
	[`(?:a${zeroWidthSpace})`],
	[`[^${zeroWidthSpace}a]`],
	[`[^${zeroWidthSpace}\\s]`],
	[`[^${zeroWidthSpace}\\]]`, "u"],
	[`[\\q{${zeroWidthSpace}}]`, "v"],
];

const unsupported: [pattern: string, flags?: string][] = [
	["^add(?:\\s|$)(.*)$"],
	["^(add|remove)(?:\\s|$)(.*)$"],
	["^ {0,3}(#{1,6})(?:\\s|$)(.*)$"],
	["(\\w+)(?:^|\\s)a"],
	["(a)(?:\\1|$)b"],
	["a(?:,|$)b"],
	["a(?:,\\s|$)b"],
	["a(?:\\d|$)b"],
	["a(?:\\s|$)(?:b|$)c"],
	["a(?:\\s{0}|$)b"],
	["(?-m:a^b)", "m"],
	["(?:,|$)+"],
	["a(?:,|$)*"],
	["(?:^a){1,2}"],
	["(?:^a){2}"],
	["(?:^a){2,}"],
	["(?:a$)?b"],
	["(?:a|$)(?:b|$)"],
	["(?=a)*"],
	["((a)\\1)"],
	["(a$){2}"],
	["(a)\\2(b)"],
	["[.0-9]", "v"],
	["[0-9]", "v"],
	["[0-9]+", "v"],
	["[\\d0-9]", "v"],
	["[]"],
	["\\k<a>(?<a>x)"],
	["^^a"],
	["a$$"],
	["a$b"],
	["a^b"],
	["x(?:a|^)b"],
	[`a${zeroWidthSpace}`],
	[`a|b${zeroWidthSpace}`],
	["a\\u200b"],
	[`[${zeroWidthSpace}]`],
	[`[a\\${zeroWidthSpace}]`],
	[`[a${zeroWidthSpace}]`, "v"],
	[`[^${zeroWidthSpace}\\s]`, "u"],
	[`[^${zeroWidthSpace}a-b]`],
	[`[^${zeroWidthSpace}]`, "v"],
];

const samples = [
	"",
	"a",
	"ab",
	"aab",
	"a b",
	"a\nb",
	"\0",
	"\b",
	"\n\r\t\v\f",
	"\nA.\bA*",
	"/'\"@ ",
	"^$.*+?()[]{}|\\-",
	"0",
	"é",
	"éé😀",
	"😀😀",
];

const rejectedLines = getRejectedLines([...supported, ...unsupported]);

describe("arkregex", () => {
	for (const [index, [pattern, flags = ""]] of supported.entries()) {
		it(`accepts ${pattern} with flags "${flags}"`, () => {
			expect(getSyntax(pattern, flags)).toBeUndefined();
			expect(rejectedLines).not.toContain(index + 1);
		});

		it(`matches the same strings for ${pattern} with flags "${flags}"`, () => {
			const native = new RegExp(pattern, flags);
			const converted = new RegExp(convertPattern(pattern, flags) ?? "", flags);

			for (const sample of samples) {
				expect(converted.exec(sample)).toEqual(native.exec(sample));
			}
		});
	}

	for (const [index, [pattern, flags = ""]] of unsupported.entries()) {
		it(`rejects ${pattern} with flags "${flags}"`, () => {
			expect(getSyntax(pattern, flags)).toBeTypeOf("string");
			expect(rejectedLines).toContain(supported.length + index + 1);
		});
	}
});

/** Type checks calls to the real regex() and their results, each on its own line after the import. */
function getRejectedLines(patterns: [pattern: string, flags?: string][]) {
	const fileName = fileURLToPath(new URL("virtual.ts", import.meta.url));
	const text = [
		'import { regex } from "arkregex";',
		...patterns.map(([pattern, flags = ""]) => {
			const converted = convertPattern(pattern, flags);

			assert.isDefined(converted, pattern);

			// Some rejected patterns give an error message type instead of a regex
			return `regex(${toStringLiteral(converted)}, "${flags}").test("");`;
		}),
	].join("\n");
	const options: ts.CompilerOptions = {
		module: ts.ModuleKind.NodeNext,
		noEmit: true,
		skipLibCheck: true,
		strict: true,
		target: ts.ScriptTarget.ES2024,
		types: [],
	};
	const host = ts.createCompilerHost(options);
	const getSourceFile = host.getSourceFile.bind(host);

	host.getSourceFile = (name, ...rest) =>
		name === fileName
			? ts.createSourceFile(name, text, ts.ScriptTarget.ES2024)
			: getSourceFile(name, ...rest);

	const program = ts.createProgram([fileName], options, host);
	const sourceFile = program.getSourceFile(fileName);
	const diagnostics = ts.getPreEmitDiagnostics(program);

	assert.isDefined(sourceFile);

	return diagnostics.map(({ file, messageText, start }) => {
		assert(
			file === sourceFile && start !== undefined,
			ts.flattenDiagnosticMessageText(messageText, "\n"),
		);

		return sourceFile.getLineAndCharacterOfPosition(start).line;
	});
}

function getSyntax(pattern: string, flags: string) {
	const ast = parsePattern(pattern, flags);

	assert.isDefined(ast);

	return getUnsupportedSyntax(ast, flags);
}
