import type { Position, SourceLocation } from "estree";

import { analyse } from "scslre";

import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { getJSRegexppAst } from "../../analysis/refa.ts";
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
				flags,
				getPatternLocation,
				getUsageOfPattern,
				hasModifiers,
				node,
				patternAst,
			} = patternContext;

			const result = analyse(getJSRegexppAst(patternContext), {
				assumeRejectingSuffix:
					reportUncertain && getUsageOfPattern() !== UsageOfPattern.whole,
				reportTypes: { Move: false },
			});

			for (const report of result.reports) {
				const exp = report.exponential
					? " This is going to cause exponential backtracking resulting in exponential worst-case runtime behavior."
					: getUsageOfPattern() !== UsageOfPattern.whole
						? " This might cause exponential backtracking."
						: "";

				const attack = `/${report.character.literal.source}+/${
					flags.ignoreCase ? "i" : ""
				}`;

				const fix = fixReplaceNode(
					patternAst,
					() => report.fix()?.source ?? null,
				);

				if (report.type === "Self") {
					context.report({
						data: {
							attack,
							exp,
							parent: mention(report.parentQuant),
						},
						loc: getPatternLocation(report.quant),
						messageId: "self",
						node,
						suggest: hasModifiers() ? [] : [{ fix, messageId: "replace" }],
					});
				} else if (report.type === "Trade") {
					context.report({
						data: {
							attack,
							end: mention(report.endQuant),
							exp,
							start: mention(report.startQuant),
						},
						loc: unionLocations(
							getPatternLocation(report.startQuant),
							getPatternLocation(report.endQuant),
						),
						messageId: "trade",
						node,
						suggest: hasModifiers() ? [] : [{ fix, messageId: "replace" }],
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
