import type { Concatenation, Element, Expression, Node, NoParent } from "refa";

import { RegExpParser } from "@eslint-community/regexpp";
import {
	CombinedTransformer,
	JS,
	NFA,
	transform,
	Transformers,
	visitAst,
	Words,
} from "refa";
import { toCache } from "regexp-ast-analysis";

import { parsePattern } from "../patterns/parse.ts";
import { hasStaleCaseFolding } from "./staleCaseFolding.ts";
import { hasStaleProperty } from "./staleProperties.ts";

const flagsParser = new RegExpParser();
const maxNodes = 10_000;
const simplify = new CombinedTransformer([
	Transformers.inline(),
	Transformers.applyAssertions(),
	Transformers.removeUnnecessaryAssertions(),
]);

/**
 * Creates a function that finds whether a pattern's .test() matches a string, in
 * time linear in the string, unlike the engine, which can backtrack exponentially.
 * Returns undefined for patterns it can't model, such as ones with backreferences,
 * or whose Unicode data refa has out of date.
 */
export function getLinearMatcher(pattern: string, flags: string) {
	// .test() finds a match anywhere, which this matches the whole string against
	const ast = parsePattern(`[\\s\\S]*(?:${pattern})[\\s\\S]*`, flags);

	if (!ast || hasStaleProperty(ast)) {
		return undefined;
	}

	try {
		const parsedFlags = getFlags(flags);

		if (hasStaleCaseFolding(ast, toCache(parsedFlags))) {
			return undefined;
		}

		const { expression, maxCharacter } = JS.Parser.fromAst({
			flags: parsedFlags,
			pattern: ast,
		}).parse({ assertions: "parse", backreferences: "throw", simplify: true });
		const simplified = resolveEdges(transform(simplify, expression));

		if (hasAssertions(simplified)) {
			return undefined;
		}

		const nfa = NFA.fromRegex(
			simplified,
			{ maxCharacter },
			{ assertions: "throw" },
			new NFA.LimitedNodeFactory(maxNodes),
		);
		const toWord =
			parsedFlags.unicode || parsedFlags.unicodeSets
				? Words.fromStringToUnicode
				: Words.fromStringToUTF16;

		return (value: string) => nfa.test(toWord(value));
	} catch {
		return undefined;
	}
}

function getFlags(flags: string) {
	return flagsParser.parseFlags(flags);
}

function hasAssertions(expression: NoParent<Node>) {
	let found = false;

	visitAst(expression, {
		onAssertionEnter() {
			found = true;
		},
	});

	return found;
}

/**
 * Whether an assertion only checks for characters, so with none beyond the edges of
 * the string, it's only true if it's negated.
 */
function isCharacterCheck(assertion: NoParent<Element>) {
	return (
		assertion.type === "Assertion" &&
		assertion.alternatives.every(
			({ elements }) =>
				elements.length > 0 &&
				elements.every((element) => element.type === "CharacterClass"),
		)
	);
}

/**
 * Resolves assertions that look beyond the start or end of the whole string, as in
 * ^ or (?&lt;!\w) at the start, which refa leaves in the expression.
 * @returns The concatenation, or undefined if it can't match.
 */
function resolveConcatenation(
	{ elements }: NoParent<Concatenation>,
	atStart: boolean,
	atEnd: boolean,
): NoParent<Concatenation> | undefined {
	const resolved = [...elements];

	for (let edge = 0; edge < 2; edge++) {
		const start = edge === 0;

		if (start ? !atStart : !atEnd) {
			continue;
		}

		while (resolved.length) {
			const index = start ? 0 : resolved.length - 1;
			const element = resolved[index];

			if (
				element.type === "Assertion" &&
				element.kind === (start ? "behind" : "ahead") &&
				isCharacterCheck(element)
			) {
				if (!element.negate) {
					return undefined;
				}

				resolved.splice(index, 1);
				continue;
			}

			if (element.type === "Alternation") {
				const alternatives = element.alternatives
					.map((alternative) =>
						resolveConcatenation(
							alternative,
							start,
							!start || (atEnd && resolved.length === 1),
						),
					)
					.filter((alternative) => alternative !== undefined);

				if (!alternatives.length) {
					return undefined;
				}

				resolved[index] = { alternatives, type: "Alternation" };
			}

			break;
		}
	}

	return { elements: resolved, type: "Concatenation" };
}

function resolveEdges(expression: NoParent<Expression>): NoParent<Expression> {
	return {
		alternatives: expression.alternatives
			.map((alternative) => resolveConcatenation(alternative, true, true))
			.filter((alternative) => alternative !== undefined),
		type: "Expression",
	};
}
