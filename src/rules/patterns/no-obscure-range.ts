import type { Character, PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import {
	getAllowedCharRanges,
	getAllowedCharValueSchema,
	inRange,
} from "../../analysis/charRanges.ts";
import { definePatternVisitor } from "../../analysis/context.ts";
import { mentionChar } from "../../analysis/mention.ts";
import {
	isControlEscape,
	isEscapeSequence,
	isHexLikeEscape,
	isOctalEscape,
} from "../../analysis/syntax.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

export const rule = createPatternRule({
	create(context) {
		const allowedRanges = getAllowedCharRanges(getOptions(context).allowed);

		function createVisitor({
			getPatternLocation,
			node,
			patternSource,
		}: PatternContext): PatternVisitor {
			// Characters written as string escapes, as in "[\u0300-\u036f]", are as
			// clear as pattern escapes
			function getWritten(character: Character) {
				const text = patternSource.getSourceText(character);

				return text?.startsWith("\\") && !text.startsWith("\\\\")
					? text
					: character.raw;
			}

			return {
				onCharacterClassRangeEnter(rNode) {
					const max = { ...rNode.max, raw: getWritten(rNode.max) };
					const min = { ...rNode.min, raw: getWritten(rNode.min) };

					if (min.value === max.value) {
						// we don't deal with that
						return;
					}

					if (isControlEscape(min.raw) && isControlEscape(max.raw)) {
						// both min and max are control escapes
						return;
					}

					if (isOctalEscape(min.raw) && isOctalEscape(max.raw)) {
						// both min and max are either octal
						return;
					}

					if (
						(isHexLikeEscape(min.raw) || min.value === 0) &&
						isHexLikeEscape(max.raw)
					) {
						// both min and max are hexadecimal (with a small exception for \0)
						return;
					}

					if (
						!isEscapeSequence(min.raw) &&
						!isEscapeSequence(max.raw) &&
						inRange(allowedRanges, min.value, max.value)
					) {
						return;
					}

					context.report({
						data: {
							range: mentionChar({
								...rNode,
								raw: `${min.raw}-${max.raw}`,
							}),
						},
						loc: getPatternLocation(rNode),
						messageId: "unexpected",
						node,
					});
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ allowed: "alphanumeric" }],
		docs: {
			description: "Disallow character ranges that aren't obvious.",
		},
		messages: {
			unexpected:
				"Unexpected obscure character range. The characters of {{range}} are not obvious.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					allowed: getAllowedCharValueSchema(),
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-obscure-range",
});
