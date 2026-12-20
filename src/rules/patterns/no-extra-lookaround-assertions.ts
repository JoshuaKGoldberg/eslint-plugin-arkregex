import type { LookaroundAssertion } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			return {
				onAssertionEnter(aNode) {
					if (aNode.kind === "lookahead" || aNode.kind === "lookbehind") {
						verify(patternContext, aNode);
					}
				},
			};
		}

		function verify(
			patternContext: PatternContext,
			assertion: LookaroundAssertion,
		) {
			for (const alternative of assertion.alternatives) {
				const nested = alternative.elements.at(
					assertion.kind === "lookahead"
						? // The last positive lookahead assertion within
							// a lookahead assertion is the same without the assertion.
							-1
						: // The first positive lookbehind assertion within
							// a lookbehind assertion is the same without the assertion.
							0,
				);
				if (
					nested?.type === "Assertion" &&
					nested.kind === assertion.kind &&
					!nested.negate
				) {
					reportLookaroundAssertion(patternContext, nested);
				}
			}
		}

		function reportLookaroundAssertion(
			{ fixReplaceNode, getPatternLocation, node }: PatternContext,
			assertion: LookaroundAssertion,
		) {
			let messageId, replaceText;
			if (assertion.alternatives.length === 1) {
				messageId = "canBeInlined";
				// unwrap `(?=` and `)`, `(?<=` and `)`
				replaceText = assertion.alternatives[0].raw;
			} else {
				messageId = "canBeConvertedIntoGroup";
				// replace `?=` with `?:`, or `?<=` with `?:`
				replaceText = `(?:${assertion.alternatives
					.map((alt) => alt.raw)
					.join("|")})`;
			}

			context.report({
				data: {
					kind: assertion.kind,
				},
				fix: fixReplaceNode(assertion, replaceText),
				loc: getPatternLocation(assertion),
				messageId,
				node,
			});
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description: "Disallow lookarounds that are unnecessarily nested.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			canBeConvertedIntoGroup:
				"This {{kind}} assertion is useless and can be converted into a group.",
			canBeInlined: "This {{kind}} assertion is useless and can be inlined.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-extra-lookaround-assertions",
});
