import type { Rule } from "eslint";

import { visitRegExpAST } from "@eslint-community/regexpp";
import { CharSet, JS } from "refa";
import { Chars, toUnicodeSet } from "regexp-ast-analysis";

import type {
	CharacterClass,
	CharacterClassElement,
	Node,
	Pattern,
	StringAlternative,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type {
	PatternRange,
	PatternSource,
} from "../../analysis/patternSource.ts";

import {
	exceedsTypedCaseVariants,
	getIgnoreCaseFlags,
	hasTypeCaseMismatch,
	isCaseVariant,
} from "../../analysis/caseVariation.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { hasStaleCaseFolding } from "../../analysis/staleCaseFolding.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { cachedFn } from "../../analysis/util.ts";
import { parsePattern } from "../../patterns/parse.ts";
import { createPatternRule } from "../../utils.ts";

type FlatClassElement = CharacterClassElement | StringAlternative;

const ELEMENT_ORDER: Record<FlatClassElement["type"], number> = {
	Character: 1,
	CharacterClass: 4,
	CharacterClassRange: 2,
	CharacterSet: 3,
	ClassStringDisjunction: 6,
	ExpressionCharacterClass: 5,
	StringAlternative: 7,
};

/**
 * Finds all character class elements that do not contribute to the whole.
 */
function findUseless(
	elements: readonly FlatClassElement[],
	getChars: (e: FlatClassElement) => JS.UnicodeSet,
	other: JS.UnicodeSet,
): Set<FlatClassElement> {
	const get = cachedFn(getChars);

	// When searching for useless elements, we want to first
	// search for useless characters, then useless ranges, and
	// finally useless sets.

	const sortedElements = [...elements]
		.reverse()
		.sort((a, b) => ELEMENT_ORDER[a.type] - ELEMENT_ORDER[b.type]);

	const useless = new Set<FlatClassElement>();

	for (const e of sortedElements) {
		const cs = get(e);
		if (cs.isSubsetOf(other)) {
			useless.add(e);
			continue;
		}

		// the total of all other elements
		const otherElements = elements.filter((o) => o !== e && !useless.has(o));
		if (otherElements.some((o) => !get(o).accept.isEmpty)) {
			// sets with different strings can't always be combined
			continue;
		}

		const total = other.union(...otherElements.map(get));
		if (cs.isSubsetOf(total)) {
			useless.add(e);
			continue;
		}
	}

	return useless;
}

/** Returns all elements not in the given set */
function without<T>(iter: Iterable<T>, set: ReadonlySet<T>): T[] {
	const result: T[] = [];
	for (const item of iter) {
		if (!set.has(item)) {
			result.push(item);
		}
	}

	return result;
}

/** Describes a pattern's character classes, apart from some of their elements. */
function describeClasses(ast: Pattern, removed: readonly Node[] = []) {
	const classes: unknown[] = [];

	visitRegExpAST(ast, {
		onCharacterClassEnter({ elements, end, negate, start }) {
			if (removed.some((node) => node.start <= start && end <= node.end)) {
				return;
			}

			classes.push([
				negate,
				...elements
					.flatMap((element): FlatClassElement[] =>
						element.type === "ClassStringDisjunction"
							? element.alternatives
							: [element],
					)
					.filter((element) => !removed.includes(element))
					// Classes in classes are described on their own
					.map(({ raw, type }) =>
						type === "CharacterClass" || type === "ExpressionCharacterClass"
							? type
							: raw,
					),
			]);
		},
	});

	return JSON.stringify(classes);
}

/**
 * Removes all the given nodes from the given pattern.
 */
function removeAll(
	fixer: Rule.RuleFixer,
	patternAst: Pattern,
	patternSource: PatternSource,
	nodes: readonly Node[],
	flags: string,
) {
	// we abuse CharSet to merge adjacent and overlapping ranges
	const charSet = CharSet.empty(Number.MAX_SAFE_INTEGER).union(
		nodes.map((n) => {
			let min = n.start;
			let max = n.end - 1;

			if (n.type === "StringAlternative") {
				const parent = n.parent;
				if (
					parent.alternatives.length === 1 ||
					parent.alternatives.every((a) => nodes.includes(a))
				) {
					// we have to remove the whole disjunction
					min = parent.start;
					max = parent.end - 1;
				} else {
					const isFirst = parent.alternatives.at(0) === n;
					if (isFirst) {
						max++;
					} else {
						min--;
					}
				}
			}

			return { max, min };
		}),
	);
	const sorted = charSet.ranges.map(({ max, min }): PatternRange => ({
		end: max + 1,
		start: min,
	}));

	let pattern = patternSource.value;
	let removed = 0;
	for (const { end, start } of sorted) {
		pattern = pattern.slice(0, start - removed) + pattern.slice(end - removed);
		removed += end - start;
	}

	// What's left can mean something else, as in [A-C1a-c-9] becoming [A-C1-9]
	const changedAst = parsePattern(pattern, flags);
	if (
		!changedAst ||
		describeClasses(changedAst) !== describeClasses(patternAst, nodes)
	) {
		return null;
	}

	// The pattern and flags are each checked on their own, so this checks them together,
	// as i makes arkregex's types take a step for each character
	if (patternSource.deepens(pattern, flags)) {
		return null;
	}

	const range = patternSource.getReplaceRange({
		end: patternSource.value.length,
		start: 0,
	});
	if (range) {
		return range.replace(fixer, pattern);
	}

	return null;
}

/**
 * Adds the `i` flag to the given flags string.
 */
function getIgnoreCaseFlagsString(flags: string): string {
	if (flags.includes("i")) {
		return flags;
	}

	// keep flags sorted
	for (let i = 0; i < flags.length; i++) {
		if (flags[i] > "i") {
			return `${flags.slice(0, i)}i${flags.slice(i)}`;
		}
	}

	return `${flags}i`;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const {
				fixReplaceFlags,
				flags,
				flagsString,
				getFlagsLocation,
				getUsageOfPattern,
				node,
				ownsFlags,
				patternAst,
				patternSource,
			} = patternContext;

			if (!ownsFlags) {
				// It's not (statically) fixable
				return {};
			}

			if (flags.ignoreCase) {
				// We can't suggest the i flag if it's already used
				return {};
			}

			if (getUsageOfPattern() === UsageOfPattern.partial) {
				// Adding flags to partial patterns isn't a good idea
				return {};
			}

			if (
				isCaseVariant(patternAst, flags) ||
				// as in /[aA]ƛ/, which would match U+A7DC with i
				hasStaleCaseFolding(patternAst, flags) ||
				// as in /[σς]/ or /ß/, whose types for i would differ
				hasTypeCaseMismatch(patternAst, flags) ||
				// as in /[aA][bB][cC][dD][eE][fF][gG]/, whose types for i would be string
				exceedsTypedCaseVariants(patternAst)
			) {
				// We can't add the i flag
				return {};
			}

			const uselessElements: FlatClassElement[] = [];
			const ccs: CharacterClass[] = [];

			return {
				onCharacterClassEnter(ccNode) {
					const elements = ccNode.elements.flatMap(
						(e: CharacterClassElement): FlatClassElement[] => {
							if (e.type === "ClassStringDisjunction") {
								return e.alternatives;
							}

							return [e];
						},
					);
					const invariantElement = elements.filter(
						(e) => !isCaseVariant(e, flags),
					);
					if (invariantElement.length === elements.length) {
						// all elements are case invariant
						return;
					}

					const empty = JS.UnicodeSet.empty(Chars.maxChar(flags));
					const invariant = empty.union(
						...invariantElement.map((e) => toUnicodeSet(e, flags)),
					);

					let variantElements = without(elements, new Set(invariantElement));

					// find all elements that are useless even without
					// the i flag
					const alwaysUseless = findUseless(
						variantElements,
						(e) => toUnicodeSet(e, flags),
						invariant,
					);

					// remove useless elements
					variantElements = without(variantElements, alwaysUseless);

					// find useless elements
					const iFlags = getIgnoreCaseFlags(flags);
					const useless = findUseless(
						variantElements,
						(e) => toUnicodeSet(e, iFlags),
						invariant,
					);

					uselessElements.push(...useless);
					ccs.push(ccNode);
				},

				onPatternLeave() {
					if (uselessElements.length === 0) {
						return;
					}

					context.report({
						data: {
							classes: ccs.map((cc) => mention(cc)).join(", "),
						},
						fix(fixer) {
							const patternFix = removeAll(
								fixer,
								patternAst,
								patternSource,
								uselessElements,
								getIgnoreCaseFlagsString(flagsString),
							);
							if (!patternFix) {
								return null;
							}

							const flagsFix = fixReplaceFlags(
								getIgnoreCaseFlagsString(flagsString),
								false,
							)(fixer);
							if (!flagsFix) {
								return null;
							}

							const fix = [...patternFix];
							if (Array.isArray(flagsFix)) {
								fix.push(...flagsFix);
							} else {
								fix.push(flagsFix);
							}

							return fix;
						},
						loc: getFlagsLocation(),
						messageId: "unexpected",
						node,
					});
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description: "Prefer the `i` flag over listing both cases of letters.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected:
				"The character class(es) {{ classes }} can be simplified using the `i` flag.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "use-ignore-case",
});
