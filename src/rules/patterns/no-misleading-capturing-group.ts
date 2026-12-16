import type { MatchingDirection, ReadonlyFlags } from "regexp-ast-analysis";

/* eslint-disable @eslint-community/eslint-comments/disable-enable-pair -- x */
import { CharSet } from "refa";
import {
	Chars,
	followPaths,
	getMatchingDirection,
	hasSomeDescendant,
	invertMatchingDirection,
	isEmpty,
	isPotentiallyZeroLength,
	toUnicodeSet,
} from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	Element,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { hasCapturingGroup } from "../../analysis/common.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { fixSimplifyQuantifier } from "../../analysis/fixSimplifyQuantifier.ts";
import { joinEnglishList, mention } from "../../analysis/mention.ts";
import { getParser, toCharSetSource } from "../../analysis/refa.ts";
import { canSimplifyQuantifier } from "../../analysis/simplifyQuantifier.ts";
import { assertNever, cachedFn, reversed } from "../../analysis/util.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Returns all quantifiers that are always at the start of the given element.
 */
type CharCache = WeakMap<Alternative | Element, CharSet>;

function* getStartQuantifiers(
	root: Alternative | Alternative[] | Element,
	direction: MatchingDirection,
	flags: ReadonlyFlags,
): Iterable<Quantifier> {
	if (Array.isArray(root)) {
		for (const a of root) {
			yield* getStartQuantifiers(a, direction, flags);
		}

		return;
	}

	switch (root.type) {
		case "Alternative": {
			const elements =
				direction === "ltr" ? root.elements : reversed(root.elements);
			for (const e of elements) {
				if (isEmpty(e, flags)) {
					continue;
				}

				yield* getStartQuantifiers(e, direction, flags);
				break;
			}

			break;
		}
		case "Assertion":
			// for the purposes of checking the captured text of capturing
			// groups, we must not go into assertions
			break;
		case "Backreference":
		case "Character":
		case "CharacterClass":
		case "CharacterSet":
		case "ExpressionCharacterClass":
			// we can't go into terminals
			break;
		case "CapturingGroup":
			// there's no point in going into capturing groups for the purpose
			// of this rule
			break;
		case "Group":
			yield* getStartQuantifiers(root.alternatives, direction, flags);
			break;
		case "Quantifier":
			yield root;
			if (root.max === 1) {
				yield* getStartQuantifiers(root.element, direction, flags);
			}

			break;
		default:
			yield assertNever(root);
	}
}

const getCache = cachedFn<ReadonlyFlags, CharCache>(() => new WeakMap());

/**
 * Returns the largest character set such that `L(chars) ⊆ L(element)`.
 */
function getSingleRepeatedChar(
	element: Alternative | Element,
	flags: ReadonlyFlags,
	cache: CharCache = getCache(flags),
): CharSet {
	let value = cache.get(element);
	if (value === undefined) {
		value = uncachedGetSingleRepeatedChar(element, flags, cache);
		cache.set(element, value);
	}

	return value;
}

/**
 * Returns the largest character set such that `L(chars) ⊆ L(element)`.
 */
interface TradingQuantifier {
	intersection: CharSet;
	quant: Quantifier;
	quantRepeatedChar: CharSet;
}

function uncachedGetSingleRepeatedChar(
	element: Alternative | Element,
	flags: ReadonlyFlags,
	cache: CharCache,
): CharSet {
	switch (element.type) {
		case "Alternative": {
			let total: CharSet | undefined = undefined;
			for (const e of element.elements) {
				const c = getSingleRepeatedChar(e, flags, cache);
				if (total === undefined) {
					total = c;
				} else {
					total = total.intersect(c);
				}

				if (total.isEmpty) {
					return total;
				}
			}

			return total ?? Chars.empty(flags);
		}

		case "Assertion":
			return Chars.empty(flags);

		case "Backreference":
			// backreferences are too complex to be worth it to handle here
			return Chars.empty(flags);

		case "CapturingGroup":
		case "Group":
			return element.alternatives
				.map((a) => getSingleRepeatedChar(a, flags, cache))
				.reduce((a, b) => a.union(b));
		case "Character":
		case "CharacterClass":
		case "CharacterSet":
		case "ExpressionCharacterClass": {
			const set = toUnicodeSet(element, flags);
			if (set.accept.isEmpty) {
				return set.chars;
			}

			// this is pretty much the same as a list of alternatives, so we do the
			// same thing as for Groups and Alternatives.
			return set.wordSets
				.map((wordSet): CharSet => {
					let total: CharSet | undefined = undefined;
					for (const c of wordSet) {
						if (total === undefined) {
							total = c;
						} else {
							total = total.intersect(c);
						}

						if (total.isEmpty) {
							return total;
						}
					}

					return total ?? Chars.empty(flags);
				})
				.reduce((a, b) => a.union(b));
		}

		case "Quantifier":
			if (element.max === 0) {
				return Chars.empty(flags);
			}

			return getSingleRepeatedChar(element.element, flags, cache);

		default:
			return assertNever(element);
	}
}

/**
 * Yields all non-constant (min != max) quantifiers that trade characters with
 * the given start quantifiers.
 */
function getTradingQuantifiersAfter(
	start: Quantifier,
	startChar: CharSet,
	direction: MatchingDirection,
	flags: ReadonlyFlags,
): Iterable<TradingQuantifier> {
	const results: TradingQuantifier[] = [];

	followPaths<CharSet>(
		start,
		"next",
		startChar,
		{
			continueAfter(_, state) {
				return !state.isEmpty;
			},
			continueInto(element, state) {
				return element.type !== "Assertion" && !state.isEmpty;
			},
			enter(element, state) {
				if (element.type === "Quantifier" && element.min !== element.max) {
					const qChar = getSingleRepeatedChar(element, flags);
					const intersection = qChar.intersect(state);
					if (!intersection.isEmpty) {
						results.push({
							intersection,
							quant: element,
							quantRepeatedChar: qChar,
						});
					}
				}

				return state;
			},
			join(states) {
				return CharSet.empty(startChar.maximum).union(...states);
			},
			leave(element, state) {
				switch (element.type) {
					case "Assertion":
					case "Backreference":
					case "Character":
					case "CharacterClass":
					case "CharacterSet":
					case "ExpressionCharacterClass":
						return state.intersect(getSingleRepeatedChar(element, flags));

					case "CapturingGroup":
					case "Group":
					case "Quantifier":
						return state;

					default:
						return assertNever(element);
				}
			},
		},
		direction,
	);

	return results;
}

export const rule = createPatternRule({
	create(context) {
		const reportBacktrackingEnds =
			getOptions(context).reportBacktrackingEnds ?? true;

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, getPatternLocation, node } = patternContext;

			const parser = getParser(patternContext);

			/**
			 * Reports all quantifiers at the start of the given capturing
			 * groups that can be simplified.
			 */
			function reportStartQuantifiers(capturingGroup: CapturingGroup): void {
				const direction = getMatchingDirection(capturingGroup);
				const startQuantifiers = getStartQuantifiers(
					capturingGroup.alternatives,
					direction,
					flags,
				);

				for (const quantifier of startQuantifiers) {
					const result = canSimplifyQuantifier(quantifier, flags, parser);
					if (!result.canSimplify) {
						return;
					}

					const cause = joinEnglishList(
						result.dependencies.map((d) => mention(d)),
					);

					const [replacement, fix] = fixSimplifyQuantifier(
						quantifier,
						result,
						patternContext,
					);

					if (quantifier.min === 0) {
						const removesCapturingGroup = hasCapturingGroup(quantifier);

						context.report({
							data: {
								cause,
								quant: mention(quantifier),
							},
							loc: getPatternLocation(quantifier),
							messageId: "removeQuant",
							node,
							suggest: removesCapturingGroup
								? undefined
								: [
										{
											data: {
												quant: mention(quantifier),
											},
											fix,
											messageId: "suggestionRemove",
										},
									],
						});
					} else {
						context.report({
							data: {
								cause,
								fix: mention(replacement),
								quant: mention(quantifier),
							},
							loc: getPatternLocation(quantifier),
							messageId: "replaceQuant",
							node,
							suggest: [
								{
									data: {
										fix: mention(replacement),
										quant: mention(quantifier),
									},
									fix,
									messageId: "suggestionReplace",
								},
							],
						});
					}
				}
			}

			/**
			 * Quantifiers at the end of the a capturing groups that can
			 * exchange characters with another quantifier outside the capturing group.
			 */
			function reportTradingEndQuantifiers(
				capturingGroup: CapturingGroup,
			): void {
				const direction = getMatchingDirection(capturingGroup);
				const endQuantifiers = getStartQuantifiers(
					capturingGroup.alternatives,
					invertMatchingDirection(direction),
					flags,
				);

				for (const quantifier of endQuantifiers) {
					if (!quantifier.greedy) {
						// lazy quantifiers aren't misleading here
						continue;
					}

					if (quantifier.min === quantifier.max) {
						continue;
					}

					const qChar = getSingleRepeatedChar(quantifier, flags);
					if (qChar.isEmpty) {
						// we can only check for single-characters
						continue;
					}

					for (const trader of getTradingQuantifiersAfter(
						quantifier,
						qChar,
						direction,
						flags,
					)) {
						// we now found a quantifier that we can exchange characters with.
						if (hasSomeDescendant(capturingGroup, trader.quant)) {
							// the other quantifier must be outside the capturing group
							continue;
						}

						if (
							trader.quant.min >= 1 &&
							!isPotentiallyZeroLength(trader.quant.element, flags)
						) {
							context.report({
								data: {
									chars: toCharSetSource(trader.intersection, flags),
									other: mention(trader.quant),
									quant: mention(quantifier),
								},
								loc: getPatternLocation(quantifier),
								messageId: "trading",
								node,
							});
						}
					}
				}
			}

			return {
				onCapturingGroupLeave(capturingGroup) {
					reportStartQuantifiers(capturingGroup);
					if (reportBacktrackingEnds) {
						reportTradingEndQuantifiers(capturingGroup);
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		defaultOptions: [{ reportBacktrackingEnds: true }],
		docs: {
			description:
				"Disallow capturing groups that don't capture what they seem to.",
		},
		hasSuggestions: true,
		messages: {
			removeQuant:
				"{{quant}} can be removed because it is already included by {{cause}}." +
				" This makes the capturing group misleading, because it actually captures less text than its pattern suggests.",
			replaceQuant:
				"{{quant}} can be replaced with {{fix}} because of {{cause}}." +
				" This makes the capturing group misleading, because it actually captures less text than its pattern suggests.",
			suggestionRemove: "Remove {{quant}}.",
			suggestionReplace: "Replace {{quant}} with {{fix}}.",

			trading:
				"The quantifier {{quant}} can exchange characters ({{chars}}) with {{other}}. This makes the capturing group misleading, because the quantifier will capture fewer characters than its pattern suggests.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					reportBacktrackingEnds: {
						description:
							"Whether to report groups whose last quantifier gives up characters to what's after them.",
						type: "boolean",
					},
				},
				type: "object",
			},
		],
		type: "problem",
	},
	name: "no-misleading-capturing-group",
});
