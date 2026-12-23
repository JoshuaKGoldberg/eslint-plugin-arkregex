import type { AST } from "@eslint-community/regexpp";
import type { Position, SourceLocation } from "estree";
import type { CharSet } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";
import type { SelfReport, TradeReport } from "scslre";

import {
	getFirstCharAfter,
	getFirstConsumedChar,
	hasSomeDescendant,
	isPotentiallyZeroLength,
	toUnicodeSet,
} from "regexp-ast-analysis";
import { analyse } from "scslre";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import {
	getLocalFlags,
	getModifierFreePattern,
} from "../../analysis/modifiers.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Returns the combined source location of the two given locations.
 */
function unionLocations(a: SourceLocation, b: SourceLocation): SourceLocation {
	/** x < y */
	function less(x: Position, y: Position): boolean {
		if (x.line < y.line) {
			return true;
		} else if (x.line > y.line) {
			return false;
		}

		return x.column < y.column;
	}

	return {
		end: { ...(less(a.end, b.end) ? b.end : a.end) },
		start: { ...(less(a.start, b.start) ? a.start : b.start) },
	};
}

export const rule = createPatternRule({
	create(context) {
		const reportUncertain = getOptions(context).report === "potential";

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const {
				fixReplaceNode,
				getPatternLocation,
				getUsageOfPattern,
				hasModifiers,
				node,
				patternAst,
			} = patternContext;

			const modifierFree = getModifierFreePattern(patternContext);

			const { ast, getOriginal, isCopy } = modifierFree;
			const result = analyse(ast, {
				assumeRejectingSuffix:
					reportUncertain && getUsageOfPattern() !== UsageOfPattern.whole,
				reportTypes: { Move: false },
			});

			// The analysis's rewrites don't keep modifiers, or what lazy quantifiers match first
			const canSuggest =
				!hasModifiers() &&
				!hasSomeDescendant(
					patternAst,
					(descendant) =>
						descendant.type === "Quantifier" && !descendant.greedy,
				);

			// Copies of groups, written for backreferences, can repeat a report
			const reported = new Set<string>();
			const isRepeated = (type: string, ...quantifiers: AST.Quantifier[]) => {
				const ranges = quantifiers.map(
					({ end, start }) => `${String(start)}-${String(end)}`,
				);
				// A trade between two quantifiers is the same either way around
				const key = [
					type,
					...(type === "Trade" ? ranges.toSorted() : ranges),
				].join(" ");

				return reported.has(key) || !reported.add(key);
			};

			const reports = result.reports as (SelfReport | TradeReport)[];

			for (const report of reports) {
				const exp = report.exponential
					? " This is going to cause exponential backtracking resulting in exponential worst-case runtime behavior."
					: getUsageOfPattern() !== UsageOfPattern.whole
						? " This might cause exponential backtracking."
						: "";

				const attack = `/${report.character.literal.source}+/${
					ast.flags.ignoreCase ? "i" : ""
				}`;

				const fix = fixReplaceNode(
					patternAst,
					() => report.fix()?.source ?? null,
				);

				if (report.type === "Self") {
					// Copies of groups, written for backreferences, can put a group's
					// quantifier in a loop it isn't in, which only matters if something
					// else there can match a varying amount of the same characters
					if (
						// A loop in a copy matches fixed text, and its original is analyzed on its own
						isCopy(report.parentQuant) ||
						(isCopy(report.quant) &&
							!isInside(
								getOriginal(report.quant),
								getOriginal(report.parentQuant),
							) &&
							!canMatchOtherwise(
								getOriginal(report.parentQuant),
								report.character.set,
								patternContext.flags,
							)) ||
						isRepeated(
							report.type,
							getOriginal(report.quant),
							getOriginal(report.parentQuant),
						)
					) {
						continue;
					}

					context.report({
						data: {
							attack,
							exp,
							parent: mention(getOriginal(report.parentQuant)),
						},
						loc: getPatternLocation(getOriginal(report.quant)),
						messageId: "self",
						node,
						suggest: canSuggest ? [{ fix, messageId: "replace" }] : [],
					});
				} else {
					// A backreference matches fixed text, so what's in a copy doesn't trade
					if (
						isCopy(report.startQuant) ||
						isCopy(report.endQuant) ||
						isRepeated(
							report.type,
							getOriginal(report.startQuant),
							getOriginal(report.endQuant),
						)
					) {
						continue;
					}

					context.report({
						data: {
							attack,
							end: mention(getOriginal(report.endQuant)),
							exp,
							start: mention(getOriginal(report.startQuant)),
						},
						loc: unionLocations(
							getPatternLocation(getOriginal(report.startQuant)),
							getPatternLocation(getOriginal(report.endQuant)),
						),
						messageId: "trade",
						node,
						suggest: canSuggest ? [{ fix, messageId: "replace" }] : [],
					});
				}
			}

			return {};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ report: "certain" }],
		docs: {
			description:
				"Disallow quantifiers that can be exploited to cause exponential or polynomial backtracking.",
		},
		hasSuggestions: true,
		messages: {
			replace: "Replace the pattern with one that doesn't backtrack as much.",
			self:
				"This quantifier can reach itself via the loop {{parent}}." +
				" Using any string accepted by {{attack}}, this can be exploited to cause at least polynomial backtracking." +
				"{{exp}}",
			trade:
				"The quantifier {{start}} can exchange characters with {{end}}." +
				" Using any string accepted by {{attack}}, this can be exploited to cause at least polynomial backtracking." +
				"{{exp}}",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					report: {
						description:
							"Whether to also report quantifiers that only might backtrack, depending on how the pattern is used.",
						enum: ["certain", "potential"],
					},
				},
				type: "object",
			},
		],
		type: "problem",
	},
	name: "no-super-linear-backtracking",
});

function isInside(node: AST.Node, ancestor: AST.Node) {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent === ancestor) {
			return true;
		}
	}

	return false;
}

/**
 * Finds whether a loop has characters that overlap a set outside of copies, which can
 * match a varying amount of them, as in the . of (?:\1|.)* or the \w? of (?:\1\w?)*.
 */
function canMatchOtherwise(
	loop: AST.Quantifier,
	chars: CharSet,
	flags: ReadonlyFlags,
) {
	// A backreference that can be skipped or matched instead of something else moves
	// the fixed characters around it, as in (?:\1?\w)* or (?:\1\w|\1)*, unless what
	// comes first tells the ways apart, as in (?:,\1|;\1)* or (?:,\1(?:;\1)?)*
	// Modifiers can add i and s, which regexp-ast-analysis doesn't see
	const loose = { ...flags, dotAll: true, ignoreCase: true };
	const first = (node: AST.Alternative | AST.Element) =>
		getFirstConsumedChar(node, "ltr", loose);
	const startsLike = (a: AST.Alternative, b: AST.Alternative) => {
		const x = first(a);
		const y = first(b);
		return x.empty || y.empty || !x.char.isDisjointWith(y.char);
	};

	const movesOthers = hasSomeDescendant(
		loop.element,
		(node) =>
			node.type === "Backreference" &&
			hasSomeAncestor(
				node,
				(ancestor) =>
					(ancestor.type === "Quantifier" &&
						ancestor.min !== ancestor.max &&
						(first(ancestor.element).empty ||
							!first(ancestor.element).char.isDisjointWith(
								getFirstCharAfter(ancestor, "ltr", loose).char,
							))) ||
					(ancestor.type === "Alternative" &&
						ancestor.parent.alternatives.some(
							(other) =>
								other !== ancestor &&
								startsLike(other, ancestor) &&
								(isPotentiallyZeroLength(other, flags) ||
									hasSomeDescendant(
										other,
										(child) => child.type === "Backreference",
										(child) =>
											!isCharacters(child) && child.type !== "Assertion",
									)),
						)),
				loop,
			),
	);

	return hasSomeDescendant(
		loop.element,
		(node) =>
			(node.type === "Character" ||
				node.type === "CharacterClass" ||
				node.type === "CharacterSet" ||
				node.type === "ExpressionCharacterClass") &&
			overlaps(node, chars, flags) &&
			(movesOthers || isVariable(node, loop)),
		(node) =>
			node.type !== "Assertion" &&
			node.type !== "CharacterClass" &&
			node.type !== "ExpressionCharacterClass",
	);
}

function hasSomeAncestor(
	node: AST.Node,
	test: (ancestor: AST.Node) => boolean,
	stop: AST.Node,
) {
	for (
		let parent = node.parent;
		parent && parent !== stop;
		parent = parent.parent
	) {
		if (test(parent)) {
			return true;
		}
	}

	return false;
}

function isCharacters(
	node: AST.Node,
): node is
	| AST.Character
	| AST.CharacterClass
	| AST.CharacterSet
	| AST.ExpressionCharacterClass {
	return (
		node.type === "Character" ||
		node.type === "CharacterClass" ||
		node.type === "CharacterSet" ||
		node.type === "ExpressionCharacterClass"
	);
}

/** Whether a node is in a quantifier or an alternative without backreferences. */
function isVariable(node: AST.Node, loop: AST.Quantifier) {
	for (
		let parent = node.parent;
		parent && parent !== loop;
		parent = parent.parent
	) {
		if (
			(parent.type === "Quantifier" && parent.min !== parent.max) ||
			(parent.type === "Alternative" &&
				parent.parent.alternatives.length > 1 &&
				!hasSomeDescendant(parent, (child) => child.type === "Backreference"))
		) {
			return true;
		}
	}

	return false;
}

function overlaps(
	node:
		| AST.Character
		| AST.CharacterClass
		| AST.CharacterSet
		| AST.ExpressionCharacterClass,
	chars: CharSet,
	flags: ReadonlyFlags,
) {
	const set = toUnicodeSet(node, {
		...getLocalFlags(node, flags),
		ignoreCase: true,
	});

	return (
		!set.chars.isDisjointWith(chars) ||
		set.accept.wordSets.some(
			(word) => word.length > 0 && !word[0].isDisjointWith(chars),
		)
	);
}
