import type { ReadonlyFlags } from "regexp-ast-analysis";

import { visitRegExpAST } from "@eslint-community/regexpp";
import {
	hasSomeDescendant,
	isPotentiallyZeroLength,
	isStrictBackreference,
} from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	Element,
	Node,
	Pattern,
	RegExpLiteral,
} from "./ast.ts";

interface CapturingGroups {
	count: number;
	groups: CapturingGroup[];
	names: Set<string>;
}

/**
 * Whether an element may match without consuming any characters.
 *
 * Optional groups skip such matches, so (?:(?=a)|a)? always tries its a.
 * Unlike isPotentiallyZeroLength, this also checks groups that backreferences are to
 * if they're outside of the element.
 */
export function canConsumeNothing(
	node: Alternative | Element,
	flags: ReadonlyFlags,
): boolean {
	switch (node.type) {
		case "Alternative":
			return node.elements.every((element) =>
				canConsumeNothing(element, flags),
			);

		case "Backreference":
			return (
				!isStrictBackreference(node) ||
				[node.resolved].flat().some((group) => canConsumeNothing(group, flags))
			);

		case "CapturingGroup":
		case "Group":
			return node.alternatives.some((alternative) =>
				canConsumeNothing(alternative, flags),
			);

		case "Quantifier":
			return node.min === 0 || canConsumeNothing(node.element, flags);

		default:
			return isPotentiallyZeroLength(node, flags);
	}
}

/**
 * Extract capturing group data
 */
export function extractCaptures(
	pattern: Pattern | RegExpLiteral,
): CapturingGroups {
	const groups: CapturingGroup[] = [];
	visitRegExpAST(pattern, {
		onCapturingGroupEnter(group) {
			groups.push(group);
		},
	});

	// visitRegExpAST given no guarantees in which order nodes are visited.
	// Sort the list to guarantee order.
	groups.sort((a, b) => a.start - b.start);

	const names = new Set<string>();
	for (const group of groups) {
		if (group.name !== null) {
			names.add(group.name);
		}
	}

	return { count: groups.length, groups, names };
}

/**
 * Returns whether the given node is or contains a capturing group.
 */
export function hasCapturingGroup(node: Node): boolean {
	return hasSomeDescendant(node, (d) => d.type === "CapturingGroup");
}
