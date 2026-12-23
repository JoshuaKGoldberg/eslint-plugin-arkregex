import { RegExpParser } from "@eslint-community/regexpp";
import { CharSet, DFA, JS, NFA } from "refa";
import { describe, expect, it } from "vitest";

import {
	assertValidFlags,
	createParser,
	isEqualDfa,
	toCharSetSource,
} from "./refa.ts";

function createDfa(source: string) {
	const parser = JS.Parser.fromAst(
		new RegExpParser().parseLiteral(`/${source}/`),
	);
	const { expression, maxCharacter } = parser.parse();
	const dfa = DFA.fromFA(NFA.fromRegex(expression, { maxCharacter }));

	dfa.minimize();

	return dfa;
}

describe(assertValidFlags, () => {
	it.each([{}, { unicode: true }, { unicodeSets: true }])("%j", (flags) => {
		expect(() => {
			assertValidFlags(flags);
		}).not.toThrow();
	});

	it("throws for flags that can't be used together", () => {
		expect(() => {
			assertValidFlags({ unicode: true, unicodeSets: true });
		}).toThrow('Invalid flags: {"unicode":true,"unicodeSets":true}');
	});
});

describe(createParser, () => {
	it.each([
		["", 0xffff],
		["i", 0xffff],
		["u", 0x10ffff],
		["v", 0x10ffff],
	])("with the %j flags, characters go up to %i", (flags, maximum) => {
		const parser = createParser(new RegExpParser().parseLiteral(`/a/${flags}`));

		expect(parser.maxCharacter).toBe(maximum);
		expect(parser.parse().maxCharacter).toBe(maximum);
	});
});

describe(isEqualDfa, () => {
	it.each([
		["a", "a"],
		["a|b", "[ab]"],
		["a+", "aa*"],
		["(?:ab)+", "ab(?:ab)*"],
		["(?:a|b)*", "(?:a*b*)*"],
	])("%s equals %s", (left, right) => {
		expect(isEqualDfa(createDfa(left), createDfa(right))).toBe(true);
		expect(isEqualDfa(createDfa(right), createDfa(left))).toBe(true);
	});

	it.each([
		["a", "b"],
		["a", "a?"],
		["a", "ab"],
		["a", "[ab]"],
		["a", "[a-c]"],
		["(?:aa)+", "aa+"],
		["(?:aa)*", "a*"],
	])("%s doesn't equal %s", (left, right) => {
		expect(isEqualDfa(createDfa(left), createDfa(right))).toBe(false);
		expect(isEqualDfa(createDfa(right), createDfa(left))).toBe(false);
	});
});

describe(toCharSetSource, () => {
	it("prints characters", () => {
		expect(toCharSetSource(0x61, {})).toBe("a");
	});

	it("prints sets of characters", () => {
		const characters = CharSet.empty(0xffff).union([{ max: 0x63, min: 0x61 }]);

		expect(toCharSetSource(characters, {})).toBe("[abc]");
	});
});
