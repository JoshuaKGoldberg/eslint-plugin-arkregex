import type { ReadonlyFlags, ToUnicodeSetElement } from "regexp-ast-analysis";

import { RegExpParser } from "@eslint-community/regexpp";
import { toUnicodeSet } from "regexp-ast-analysis";

import type {
	CharacterClass,
	CharacterClassElement,
	CharacterUnicodePropertyCharacterSet,
	ClassIntersection,
	ClassSetOperand,
	ClassSubtraction,
	EscapeCharacterSet,
	ExpressionCharacterClass,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule } from "../../utils.ts";

type NegatableCharacterClassElement =
	| CharacterClass
	| CharacterUnicodePropertyCharacterSet
	| EscapeCharacterSet
	| ExpressionCharacterClass;
type NegateCharacterClassElement = NegatableCharacterClassElement & {
	negate: true;
};

/** Checks whether the given character class is negatable. */
function isNegatableCharacterClassElement<
	N extends CharacterClass | CharacterClassElement | ClassIntersection,
>(node: N): node is N & NegatableCharacterClassElement {
	return (
		node.type === "CharacterClass" ||
		node.type === "ExpressionCharacterClass" ||
		(node.type === "CharacterSet" &&
			(node.kind !== "property" || !node.strings))
	);
}

/** Checks whether the given character class is negate. */
function isNegate<
	N extends CharacterClass | CharacterClassElement | ClassIntersection,
>(node: N): node is N & NegateCharacterClassElement {
	return isNegatableCharacterClassElement(node) && node.negate;
}

/**
 * Gets the text of a character class that negates the given character class.
 */
function getRawTextToNot(negateNode: NegateCharacterClassElement) {
	const raw = negateNode.raw;
	if (
		negateNode.type === "CharacterClass" ||
		negateNode.type === "ExpressionCharacterClass"
	) {
		return `${raw[0]}${raw.slice(2)}`;
	}

	// else if (node.type === "CharacterSet") {
	const escapeChar = negateNode.raw[1].toLowerCase();
	return `${raw[0]}${escapeChar}${raw.slice(2)}`;
}

/** Collect the operands from the given intersection expression */
function collectIntersectionOperands(
	expression: ClassIntersection,
): ClassSetOperand[] {
	const operands: ClassSetOperand[] = [];
	let operand: ClassIntersection | ClassSetOperand = expression;
	while (operand.type === "ClassIntersection") {
		operands.unshift(operand.right);
		operand = operand.left;
	}

	operands.unshift(operand);
	return operands;
}

/** Gets the parsed result element. */
function getParsedElement(
	pattern: string,
	flags: ReadonlyFlags,
): null | ToUnicodeSetElement {
	try {
		const ast = new RegExpParser().parsePattern(pattern, undefined, undefined, {
			unicode: flags.unicode,
			unicodeSets: flags.unicodeSets,
		});
		if (ast.alternatives.length === 1) {
			if (ast.alternatives[0].elements.length === 1) {
				const element = ast.alternatives[0].elements[0];
				if (
					element.type !== "Assertion" &&
					element.type !== "Quantifier" &&
					element.type !== "CapturingGroup" &&
					element.type !== "Group" &&
					element.type !== "Backreference"
				) {
					return element;
				}
			}
		}
	} catch {
		// ignore
	}

	return null;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node } =
				patternContext;

			if (!flags.unicodeSets) {
				// set operations are exclusive to the v flag.
				return {};
			}

			return {
				onCharacterClassEnter(ccNode) {
					toNegationOfConjunction(ccNode);
				},
				onExpressionCharacterClassEnter(eccNode) {
					if (toNegationOfDisjunction(eccNode)) {
						return;
					}

					if (toSubtraction(eccNode)) {
						return;
					}

					verifyExpressions(eccNode);
				},
			};

			/**
			 * Reports if the fixed pattern is compatible with the original pattern.
			 * Returns true if reported.
			 */
			function reportWhenFixedIsCompatible({
				data,
				fix,
				messageId,
				reportNode,
				targetNode,
			}: {
				data?: Record<string, string>;
				fix: () => string;
				messageId:
					| "toIntersection"
					| "toNegationOfConjunction"
					| "toNegationOfDisjunction"
					| "toSubtraction";
				reportNode:
					| CharacterClass
					| ClassIntersection
					| ClassSubtraction
					| ExpressionCharacterClass;
				targetNode: CharacterClass | ExpressionCharacterClass;
			}) {
				const us = toUnicodeSet(targetNode, flags);
				const fixedText = fix();
				const convertedElement = getParsedElement(fixedText, flags);
				if (!convertedElement) {
					return false;
				}

				const convertedUs = toUnicodeSet(convertedElement, flags);
				if (!us.equals(convertedUs)) {
					return false;
				}

				context.report({
					data: data ?? {},
					fix: fixReplaceNode(targetNode, fixedText),
					loc: getPatternLocation(reportNode),
					messageId,
					node,
				});
				return true;
			}

			/** Verify for intersections and subtractions */
			function verifyExpressions(eccNode: ExpressionCharacterClass) {
				let operand: ClassIntersection | ClassSetOperand | ClassSubtraction =
					eccNode.expression;
				let right:
					ClassIntersection | ClassSetOperand | ClassSubtraction | null = null;
				while (
					operand.type === "ClassIntersection" ||
					operand.type === "ClassSubtraction"
				) {
					toIntersection(operand, right, eccNode);
					right = operand.right;
					operand = operand.left;
				}
			}

			/**
			 * Checks the given character class and reports if it can be converted to the negation of a disjunction
			 * using De Morgan's laws.
			 * Returns true if reported.
			 *
			 * e.g.
			 * - `[[^a]&amp;&amp;[^b]]` -> `[^ab]`
			 * - `[^[^a]&amp;&amp;[^b]]` -> `[ab]`
			 * - `[[^a]&amp;&amp;[^b]&amp;&amp;c]` -> `[[^ab]&amp;&amp;c]`
			 */
			function toNegationOfDisjunction(eccNode: ExpressionCharacterClass) {
				const expression = eccNode.expression;
				if (expression.type !== "ClassIntersection") {
					return false;
				}

				const operands = collectIntersectionOperands(expression);
				const negateOperands: (ClassSetOperand &
					NegateCharacterClassElement)[] = [];
				const others: ClassSetOperand[] = [];
				for (const e of operands) {
					if (isNegate(e)) {
						negateOperands.push(e);
					} else {
						others.push(e);
					}
				}

				const fixedOperands = negateOperands
					.map((negateOperand) => getRawTextToNot(negateOperand))
					.join("");
				if (negateOperands.length === operands.length) {
					return reportWhenFixedIsCompatible({
						data: {
							target: "character class",
						},
						fix: () => `[${eccNode.negate ? "" : "^"}${fixedOperands}]`,
						messageId: "toNegationOfDisjunction",
						reportNode: eccNode,
						targetNode: eccNode,
					});
				}

				if (negateOperands.length < 2) {
					return null;
				}

				return reportWhenFixedIsCompatible({
					data: {
						target: "expression",
					},
					fix: () => {
						const operandTestList = [
							`[^${fixedOperands}]`,
							...others.map((e) => e.raw),
						];
						return `[${
							eccNode.negate ? "^" : ""
						}${operandTestList.join("&&")}]`;
					},
					messageId: "toNegationOfDisjunction",
					reportNode: negateOperands[negateOperands.length - 1]
						.parent as ClassIntersection,
					targetNode: eccNode,
				});
			}

			/**
			 * Checks the given character class and reports if it can be converted to the negation of a conjunction
			 * using De Morgan's laws.
			 * Returns true if reported.
			 *
			 * e.g.
			 * - `[[^a][^b]]` -> `[^a&amp;&amp;b]`
			 */
			function toNegationOfConjunction(ccNode: CharacterClass) {
				if (ccNode.elements.length <= 1) {
					return false;
				}

				const elements: CharacterClassElement[] = ccNode.elements;
				const negateElements = elements.filter(isNegate);
				if (negateElements.length !== elements.length) {
					return false;
				}

				return reportWhenFixedIsCompatible({
					fix: () => {
						const fixedElements = negateElements.map((negateElement) =>
							getRawTextToNot(negateElement),
						);
						return `[${ccNode.negate ? "" : "^"}${fixedElements.join("&&")}]`;
					},
					messageId: "toNegationOfConjunction",
					reportNode: ccNode,
					targetNode: ccNode,
				});
			}

			/**
			 * Checks the given expression and reports whether it can be converted to subtraction by reducing its complement.
			 * Returns true if reported.
			 *
			 * e.g.
			 * - `[a&amp;&amp;[^b]]` -> `[a--b]`
			 * - `[[^a]&amp;&amp;b]` -> `[b--a]`
			 * - `[a&amp;&amp;[^b]&amp;&amp;c]` -> `[[a&amp;&amp;c]--b]`
			 */
			function toSubtraction(eccNode: ExpressionCharacterClass) {
				const expression = eccNode.expression;
				if (expression.type !== "ClassIntersection") {
					return false;
				}

				const operands = collectIntersectionOperands(expression);
				const negateOperand = operands.find(isNegate);
				if (!negateOperand) {
					return false;
				}

				return reportWhenFixedIsCompatible({
					fix() {
						const others = operands.filter((e) => e !== negateOperand);
						let fixedLeftText = others.map((e) => e.raw).join("&&");
						if (others.length >= 2) {
							// Wrap with brackets
							fixedLeftText = `[${fixedLeftText}]`;
						}

						const fixedRightText = getRawTextToNot(negateOperand);
						return `[${
							eccNode.negate ? "^" : ""
						}${fixedLeftText}--${fixedRightText}]`;
					},
					messageId: "toSubtraction",
					reportNode: expression,
					targetNode: eccNode,
				});
			}

			/**
			 * Checks the given expression and reports whether it can be converted to intersection by reducing its complement.
			 * Returns true if reported.
			 *
			 * e.g.
			 * - `[a--[^b]]` -> `[a&amp;&amp;b]`
			 */
			function toIntersection(
				expression: ClassIntersection | ClassSubtraction,
				expressionRight:
					ClassIntersection | ClassSetOperand | ClassSubtraction | null,
				eccNode: ExpressionCharacterClass,
			) {
				if (expression.type !== "ClassSubtraction") {
					return false;
				}

				const { left, right } = expression;
				if (!isNegate(right)) {
					return false;
				}

				return reportWhenFixedIsCompatible({
					fix() {
						let fixedLeftText = left.raw;
						if (left.type === "ClassSubtraction") {
							// Wrap with brackets
							fixedLeftText = `[${fixedLeftText}]`;
						}

						const fixedRightText = getRawTextToNot(right);
						let fixedText = `${fixedLeftText}&&${fixedRightText}`;

						if (expressionRight) {
							// Wrap with brackets
							fixedText = `[${fixedText}]`;
						}

						const targetRaw = eccNode.raw;
						return `${targetRaw.slice(
							0,
							expression.start - eccNode.start,
						)}${fixedText}${targetRaw.slice(expression.end - eccNode.start)}`;
					},
					messageId: "toIntersection",
					reportNode: expression,
					targetNode: eccNode,
				});
			}
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		docs: {
			description:
				"Enforce that character class set operations are written in the simplest way.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			toIntersection: "This expression can be converted to the intersection.",
			toNegationOfConjunction:
				"This character class can be converted to the negation of a conjunction using De Morgan's laws.",
			toNegationOfDisjunction:
				"This {{target}} can be converted to the negation of a disjunction using De Morgan's laws.",
			toSubtraction: "This expression can be converted to the subtraction.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "simplify-set-operations",
});
