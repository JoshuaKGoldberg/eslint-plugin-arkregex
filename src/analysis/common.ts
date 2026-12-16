import { visitRegExpAST } from "@eslint-community/regexpp";
import { hasSomeDescendant } from "regexp-ast-analysis";

import type { CapturingGroup, Node, Pattern, RegExpLiteral } from "./ast.ts";

export type ShortCircuit = (aNode: Node, bNode: Node) => boolean | null;

interface CapturingGroups {
	count: number;
	groups: CapturingGroup[];
	names: Set<string>;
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
