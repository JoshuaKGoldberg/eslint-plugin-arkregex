import type { ReadonlyFlags } from "regexp-ast-analysis";

import { hasSomeDescendant, toUnicodeSet } from "regexp-ast-analysis";

import type {
	CharacterClassElement,
	ClassSetOperand,
	ExpressionCharacterClass,
	Node,
	Pattern,
	StringAlternative,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { parsePattern } from "../../patterns/parse.ts";
import { createPatternRule } from "../../utils.ts";

type FlatElement = CharacterClassElement | StringAlternative;

function getFlatElements(
	node: ClassSetOperand | ExpressionCharacterClass["expression"],
): readonly FlatElement[] {
	if (node.type === "ClassStringDisjunction") {
		return node.alternatives;
	}

	if (node.type === "CharacterClass") {
		const nested: FlatElement[] = [];
		const addElement = (element: CharacterClassElement) => {
			if (element.type === "ClassStringDisjunction") {
				nested.push(...element.alternatives);
			} else if (element.type === "CharacterClass") {
				if (!element.negate) {
					nested.push(...element.elements);
				}

				nested.push(element);
			} else {
				nested.push(element);
			}
		};

		node.elements.forEach(addElement);
		return nested;
	}

	return [];
}

/** Whether the expression at the same place in a changed pattern matches the same text. */
function isSameExpression(
	changed: Pattern,
	expression: ExpressionCharacterClass["expression"],
	flags: ReadonlyFlags,
) {
	return hasSomeDescendant(
		changed,
		(node) =>
			node.type === expression.type &&
			node.start === expression.start &&
			toUnicodeSet(node, flags).equals(toUnicodeSet(expression, flags)),
	);
}

function removeDescendant(root: Node, e: FlatElement): string {
	let { end, start } = e;

	if (e.type === "StringAlternative") {
		if (e.parent.alternatives.length === 1) {
			// we have to remove the whole string disjunction
			e = e.parent;
			start = e.start;
			end = e.end;
		} else {
			// remove one adjacent | symbol
			if (e.parent.alternatives.at(-1) === e) {
				start--;
			} else {
				end++;
			}
		}
	}

	const before = root.raw.slice(0, start - root.start);
	const after = root.raw.slice(end - root.start);
	return before + after;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { fixReplaceNode, flags, getPatternLocation, node, pattern } =
				patternContext;

			if (!flags.unicodeSets) {
				// set operations are only available with the `v` flag
				return {};
			}

			function fixRemoveExpression(
				expr: ExpressionCharacterClass["expression"],
			) {
				if (expr.parent.type === "ExpressionCharacterClass") {
					const cc = expr.parent;
					return fixReplaceNode(cc, cc.negate ? "[^]" : "[]");
				}

				return fixReplaceNode(expr, "[]");
			}

			function fixRemoveDescendant(
				root: ExpressionCharacterClass["expression"],
				descendant: FlatElement,
			) {
				return fixReplaceNode(root, () => {
					const replacement = removeDescendant(root, descendant);
					const changed = parsePattern(
						pattern.slice(0, root.start) +
							replacement +
							pattern.slice(root.end),
						"v",
					);

					// What's around an element can change meaning without it, as when
					// [a^b] becomes [^b]
					return changed && isSameExpression(changed, root, flags)
						? replacement
						: null;
				});
			}

			return {
				onClassIntersectionEnter(iNode) {
					const leftSet = toUnicodeSet(iNode.left, flags);
					const rightSet = toUnicodeSet(iNode.right, flags);

					if (leftSet.isDisjointWith(rightSet)) {
						context.report({
							data: {
								left: iNode.left.raw,
								right: iNode.right.raw,
							},
							fix: fixRemoveExpression(iNode),
							loc: getPatternLocation(iNode),
							messageId: "intersectionDisjoint",
							node,
						});
						return;
					}

					if (leftSet.isSubsetOf(rightSet)) {
						context.report({
							data: {
								sub: iNode.left.raw,
								super: iNode.right.raw,
							},
							fix: fixReplaceNode(iNode, iNode.left.raw),
							loc: getPatternLocation(iNode),
							messageId: "intersectionSubset",
							node,
						});
						return;
					}

					if (rightSet.isSubsetOf(leftSet)) {
						context.report({
							data: {
								sub: iNode.right.raw,
								super: iNode.left.raw,
							},
							fix: fixReplaceNode(iNode, iNode.right.raw),
							loc: getPatternLocation(iNode),
							messageId: "intersectionSubset",
							node,
						});
						return;
					}

					const toRemoveRight = getFlatElements(iNode.right).filter((e) =>
						leftSet.isDisjointWith(toUnicodeSet(e, flags)),
					);
					const toRemoveLeft = getFlatElements(iNode.left).filter((e) =>
						rightSet.isDisjointWith(toUnicodeSet(e, flags)),
					);
					for (const e of [...toRemoveRight, ...toRemoveLeft]) {
						context.report({
							data: {
								expr: e.raw,
							},
							fix: fixRemoveDescendant(iNode, e),
							loc: getPatternLocation(e),
							messageId: "subtractionRemove",
							node,
						});
					}
				},
				onClassSubtractionEnter(sNode) {
					const leftSet = toUnicodeSet(sNode.left, flags);
					const rightSet = toUnicodeSet(sNode.right, flags);

					if (leftSet.isDisjointWith(rightSet)) {
						context.report({
							data: {
								left: sNode.left.raw,
								right: sNode.right.raw,
							},
							fix: fixReplaceNode(sNode, sNode.left.raw),
							loc: getPatternLocation(sNode),
							messageId: "subtractionDisjoint",
							node,
						});
						return;
					}

					if (leftSet.isSubsetOf(rightSet)) {
						context.report({
							data: {
								left: sNode.left.raw,
								right: sNode.right.raw,
							},
							fix: fixRemoveExpression(sNode),
							loc: getPatternLocation(sNode),
							messageId: "subtractionSubset",
							node,
						});
						return;
					}

					const toRemove = getFlatElements(sNode.right).filter((e) =>
						leftSet.isDisjointWith(toUnicodeSet(e, flags)),
					);
					for (const e of toRemove) {
						context.report({
							data: {
								expr: e.raw,
							},
							fix: fixRemoveDescendant(sNode, e),
							loc: getPatternLocation(e),
							messageId: "subtractionRemove",
							node,
						});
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
			description:
				"Disallow operands that have no effect in character class set operations.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			intersectionDisjoint:
				"'{{left}}' and '{{right}}' are disjoint, so the result of the intersection is always going to be the empty set.",
			intersectionSubset:
				"'{{sub}}' is a subset of '{{super}}', so the result of the intersection is always going to be '{{sub}}'.",
			subtractionDisjoint:
				"'{{left}}' and '{{right}}' are disjoint, so the subtraction doesn't do anything.",
			subtractionRemove:
				"'{{expr}}' can be removed without changing the result of the subtraction.",
			subtractionSubset:
				"'{{left}}' is a subset of '{{right}}', so the result of the subtraction is always going to be the empty set.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-set-operand",
});
