import type { AST } from "@eslint-community/regexpp";
import type { Position, SourceLocation } from "estree";

import { hasSomeDescendant, toUnicodeSet } from "regexp-ast-analysis";
import { analyse } from "scslre";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { getModifierFreePattern } from "../../analysis/modifiers.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { createPatternRule } from "../../utils.ts";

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
		const reportUncertain =
			(context.options[0] as undefined | { report?: string })?.report ===
			"potential";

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

			const { ast, getOriginal } = modifierFree;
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

			for (const report of result.reports) {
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
					// quantifier in a loop it isn't in
					if (
						(!isInside(
							getOriginal(report.quant),
							getOriginal(report.parentQuant),
						) &&
							!hasSomeDescendant(
								getOriginal(report.parentQuant).element,
								(descendant) =>
									(descendant.type === "Character" ||
										descendant.type === "CharacterClass" ||
										descendant.type === "CharacterSet" ||
										descendant.type === "ExpressionCharacterClass") &&
									!toUnicodeSet(descendant, {
										...patternContext.flags,
										ignoreCase: true,
									}).chars.isDisjointWith(report.character.set),
								(descendant) =>
									descendant.type !== "CharacterClass" &&
									descendant.type !== "ExpressionCharacterClass" &&
									descendant.type !== "Assertion",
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
				} else if (report.type === "Trade") {
					// or trade with its own copy, though a backreference doesn't backtrack
					if (
						getOriginal(report.startQuant) === getOriginal(report.endQuant) ||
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
