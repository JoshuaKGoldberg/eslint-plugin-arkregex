import { hasStrings } from "regexp-ast-analysis";

import type {
	Alternative,
	Character,
	CharacterClass,
	CharacterSet,
	ExpressionCharacterClass,
	LookaroundAssertion,
	Node,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

type CharElement =
	Character | CharacterClass | CharacterSet | ExpressionCharacterClass;

type CharLookaround = LookaroundAssertion & {
	alternatives: [Alternative & { elements: [CharElement] }];
};

function escapeRaw(raw: string): string {
	if (/^[&\-^]$/u.test(raw)) {
		return `\\${raw}`;
	}

	return raw;
}

function isCharElement(node: Node): node is CharElement {
	return (
		node.type === "Character" ||
		// The . in /./ is a literal dot in a character class
		(node.type === "CharacterSet" && node.kind !== "any") ||
		node.type === "CharacterClass" ||
		node.type === "ExpressionCharacterClass"
	);
}

function isCharLookaround(node: Node): node is CharLookaround {
	return (
		node.type === "Assertion" &&
		(node.kind === "lookahead" || node.kind === "lookbehind") &&
		node.alternatives.length === 1 &&
		node.alternatives[0].elements.length === 1 &&
		isCharElement(node.alternatives[0].elements[0])
	);
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, patternSource } =
				patternContext;

			// Set operations are exclusive to the v flag, and arkregex rejects them
			// without strictNullChecks
			if (!flags.unicodeSets || patternSource.rejectsClasses()) {
				return {};
			}

			function tryApply(
				element: CharElement,
				assertion: CharLookaround,
				parent: Alternative,
			): void {
				const assertElement = assertion.alternatives[0].elements[0];
				if (hasStrings(assertElement, flags) || hasStrings(element, flags)) {
					return;
				}

				context.report({
					data: {
						char: element.raw,
					},
					loc: getPatternLocation(assertion),
					messageId: "unexpected",
					node,
					suggest: [
						{
							fix: fixReplaceNode(parent, () => {
								const op = assertion.negate ? "--" : "&&";
								const left = escapeRaw(element.raw);
								const right = escapeRaw(assertElement.raw);
								const replacement = `[${left}${op}${right}]`;

								return parent.elements
									.map((e) => {
										if (e === assertion) {
											return "";
										} else if (e === element) {
											return replacement;
										}

										return e.raw;
									})
									.join("");
							}),
							messageId: "widen",
						},
					],
				});
			}

			return {
				onAlternativeEnter(alternative) {
					const { elements } = alternative;
					for (let i = 1; i < elements.length; i++) {
						const a = elements[i - 1];
						const b = elements[i];

						if (
							isCharElement(a) &&
							isCharLookaround(b) &&
							b.kind === "lookbehind"
						) {
							tryApply(a, b, alternative);
						}

						if (
							isCharLookaround(a) &&
							a.kind === "lookahead" &&
							isCharElement(b)
						) {
							tryApply(b, a, alternative);
						}
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description: "Prefer character class set operations over lookarounds.",
			stylistic: true,
		},
		hasSuggestions: true,
		messages: {
			unexpected:
				"This lookaround can be combined with '{{char}}' using a set operation.",
			widen:
				"Make this change. It can widen the type arkregex infers, as when (?!0)\\d becomes [\\d--0].",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-set-operation",
});
