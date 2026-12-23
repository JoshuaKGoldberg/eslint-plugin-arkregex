import type { AST } from "@eslint-community/regexpp";

import { RegExpParser } from "@eslint-community/regexpp";
import { JS } from "refa";
import { describe, expect, it } from "vitest";

import type { NestedAlternative } from "./partialParser.ts";

import { PartialParser } from "./partialParser.ts";
import { parseFlags } from "./syntax.ts";

function* iterateNodes(node: AST.Node): Iterable<AST.Node> {
	yield node;

	for (const [key, value] of Object.entries(node)) {
		if (key !== "parent" && key !== "resolved" && key !== "references") {
			for (const child of [value].flat() as unknown[]) {
				if (child && typeof child === "object" && "raw" in child) {
					yield* iterateNodes(child as AST.Node);
				}
			}
		}
	}
}

/** Parses only the parts of a pattern that go through the last node with some text. */
function parsePartially(
	source: string,
	raw: string,
	type: NestedAlternative["type"],
	flags: string,
) {
	const literal = new RegExpParser().parseLiteral(`/${source}/${flags}`);
	const [alternative] = literal.pattern.alternatives;
	const nested = [...iterateNodes(alternative)].findLast(
		(node): node is NestedAlternative => node.type === type && node.raw === raw,
	);

	if (!nested) {
		throw new Error(`Couldn't find any ${type} for: ${raw}`);
	}

	const parser = new PartialParser(JS.Parser.fromAst(literal));
	const expression = parser.parse(alternative, nested);

	return JS.toLiteral(expression, { flags: parseFlags(flags) as JS.Flags })
		.source;
}

describe(PartialParser, () => {
	it.each([
		// Alternatives
		["ab", "ab", "Alternative", "", "ab"],
		["a(?:b|c)d", "b", "Alternative", "", "a(?:b)d"],
		["a(b|c)d", "c", "Alternative", "", "a(?:c)d"],
		["a(?:b|c(?:d|e))f", "e", "Alternative", "", "a(?:c(?:e))f"],
		["(?:a|b)(?:c|d)", "c", "Alternative", "", "(?:a|b)(?:c)"],
		[String.raw`(?:a|\b)[^b]`, "a", "Alternative", "", "(?:a)[^b]"],

		// Quantifiers
		["(?:a|b)+c", "a", "Alternative", "", "a+c"],
		["(a|b){1,2}?c", "a", "Alternative", "", "a{1,2}?c"],

		// Assertions are kept as they are
		["(?=a|b)c", "a", "Alternative", "", "(?=a|b)c"],

		// Character classes
		["[ab]c", "b", "Character", "", "bc"],
		["[ab]+c", "b", "Character", "", "b+c"],
		["(?:[ab]|c)+", "b", "Character", "", "b+"],
		["[^ab]c", "b", "Character", "", "[^ab]c"],
		["[ab]c", "[ab]", "CharacterClass", "", "[ab]c"],
		[String.raw`[a\d]b`, String.raw`\d`, "CharacterSet", "", String.raw`\db`],
		["[a-c]d", "a-c", "CharacterClassRange", "", "[abc]d"],
		["[a-c]d", "a", "Character", "", "ad"],
		["[a-c]d", "c", "Character", "", "cd"],

		// Sets
		["[a[bc]]d", "c", "Character", "v", "cd"],
		[
			String.raw`[\q{ab}]c`,
			String.raw`[\q{ab}]`,
			"CharacterClass",
			"v",
			"(?:ab)c",
		],
		["[a[b&&c]]d", "[b&&c]", "ExpressionCharacterClass", "v", "(?:[])d"],
		[
			String.raw`[a\q{bc|de}]f`,
			String.raw`\q{bc|de}`,
			"ClassStringDisjunction",
			"v",
			"(?:bc|de)f",
		],
		[String.raw`[a\q{bc|de}]f`, "de", "StringAlternative", "v", "(?:de)f"],
	] as const)(
		"%s through %s (%s) with flags: %s",
		(source, raw, type, flags, expected) => {
			expect(parsePartially(source, raw, type, flags)).toBe(expected);
		},
	);
});
