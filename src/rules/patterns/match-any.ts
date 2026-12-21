import type { Rule } from "eslint";

import { hasStrings } from "regexp-ast-analysis";

import type {
	CharacterClass,
	ExpressionCharacterClass,
	Node,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { matchesAll } from "../../analysis/characterSets.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

const OPTION_SS1 = "[\\s\\S]";
const OPTION_SS2 = "[\\S\\s]";
const OPTION_CARET = "[^]";
const OPTION_DOTALL = "dotAll";
type Allowed =
	| typeof OPTION_CARET
	| typeof OPTION_DOTALL
	| typeof OPTION_SS1
	| typeof OPTION_SS2;

export const rule = createPatternRule({
	create(context) {
		const allowList: Allowed[] = getOptions(context).allows ?? [
			OPTION_SS1,
			OPTION_DOTALL,
		];
		const allows = new Set<string>(allowList);

		const preference: Allowed | null = allowList[0] || null;

		/**
		 * Fix source code
		 * @param fixer
		 */
		function fix(
			fixer: Rule.RuleFixer,
			{ patternSource }: PatternContext,
			regexNode: Node,
		): null | Rule.Fix[] {
			if (!preference) {
				return null;
			}

			// Other fixes could change the s flag that this would rely on
			if (preference === OPTION_DOTALL) {
				return null;
			}

			if (
				regexNode.type === "CharacterClass" &&
				preference.startsWith("[") &&
				preference.endsWith("]")
			) {
				// We know that the first and last character are the same,
				// so we only change the contents of the character class.
				// This will avoid unnecessary conflicts between fixes.
				const range = patternSource.getReplaceRange({
					end: regexNode.end - 1,
					start: regexNode.start + 1,
				});
				return range?.replace(fixer, preference.slice(1, -1)) ?? null;
			}

			const range = patternSource.getReplaceRange(regexNode);
			return range?.replace(fixer, preference) ?? null;
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, getPatternLocation, node, patternSource } = patternContext;

			function onClass(ccNode: CharacterClass | ExpressionCharacterClass) {
				if (
					// Without strictNullChecks, [^] is the only such class arkregex accepts
					!patternSource.rejectsClasses() &&
					matchesAll(ccNode, flags) &&
					!hasStrings(ccNode, flags) &&
					!allows.has(ccNode.raw)
				) {
					context.report({
						data: {
							expr: mention(ccNode),
						},
						fix(fixer) {
							return fix(fixer, patternContext, ccNode);
						},
						loc: getPatternLocation(ccNode),
						messageId: "unexpected",
						node,
					});
				}
			}

			return {
				onCharacterClassEnter: onClass,
				onCharacterSetEnter(csNode) {
					if (
						csNode.kind === "any" &&
						flags.dotAll &&
						!allows.has(OPTION_DOTALL)
					) {
						context.report({
							data: {
								expr: mention(csNode),
							},
							fix(fixer) {
								return fix(fixer, patternContext, csNode);
							},
							loc: getPatternLocation(csNode),
							messageId: "unexpected",
							node,
						});
					}
				},
				onExpressionCharacterClassEnter: onClass,
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		defaultOptions: [{ allows: [OPTION_SS1, OPTION_DOTALL] }],
		docs: {
			description:
				"Enforce one way of writing a class that matches any character.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unexpected: "Unexpected using {{expr}} to match any character.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					allows: {
						description:
							"Which ways of writing the class are allowed. Fixes use the first one, unless it's dotAll.",
						items: {
							enum: [OPTION_SS1, OPTION_SS2, OPTION_CARET, OPTION_DOTALL],
							type: "string",
						},
						minItems: 1,
						type: "array",
						uniqueItems: true,
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "match-any",
});
