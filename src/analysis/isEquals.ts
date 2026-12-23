import type { ReadonlyFlags } from "regexp-ast-analysis";

import { toUnicodeSet } from "regexp-ast-analysis";

import type {
	Alternative,
	Character,
	CharacterClass,
	CharacterSet,
	ClassSetOperand,
	Element,
	ExpressionCharacterClass,
	StringAlternative,
} from "./ast.ts";

/** Nodes that can be compared: alternatives, and what's inside of them. */
type ComparableNode =
	| Alternative
	| ClassSetOperand
	| Element
	| ExpressionCharacterClass["expression"]
	| StringAlternative;

type OfType<T extends ComparableNode["type"]> = Extract<
	ComparableNode,
	{ type: T }
>;

type SingleCharacterNode = Character | CharacterClass | CharacterSet;

/**
 * Returns whether the two given character element as equal in the characters
 * that they accept.
 *
 * This is equivalent to `toUnicodeSet(a).equals(toUnicodeSet(b))` but implemented
 * more efficiently.
 */
function isEqualChar(
	a: SingleCharacterNode,
	b: SingleCharacterNode,
	flags: ReadonlyFlags,
): boolean {
	if (a.type === "Character") {
		if (b.type === "Character") {
			if (a.value === b.value) {
				return true;
			}
		} else if (b.type === "CharacterSet") {
			return false;
		}
	} else if (a.type === "CharacterSet") {
		if (b.type === "Character") {
			return false;
		} else if (b.type === "CharacterSet") {
			return a.raw === b.raw;
		}
	}

	if (a.raw === b.raw) {
		return true;
	}

	return toUnicodeSet(a, flags).equals(toUnicodeSet(b, flags));
}

const EQUALS_CHECKER: {
	[T in Exclude<ComparableNode, SingleCharacterNode>["type"]]: (
		a: OfType<T>,
		b: OfType<T>,
		flags: ReadonlyFlags,
	) => boolean;
} = {
	Alternative(a, b, flags) {
		return isEqualConcatenation(a.elements, b.elements, flags);
	},
	Assertion(a, b, flags) {
		if (a.kind === "word") {
			return b.kind === "word" && a.negate === b.negate;
		}

		if (a.kind === "lookahead" || a.kind === "lookbehind") {
			return (
				b.kind === a.kind &&
				a.negate === b.negate &&
				isEqualSet(a.alternatives, b.alternatives, flags)
			);
		}

		return a.kind === b.kind;
	},
	Backreference(a, b) {
		return a.ref === b.ref;
	},
	CapturingGroup(a, b, flags) {
		return (
			a.name === b.name && isEqualSet(a.alternatives, b.alternatives, flags)
		);
	},
	ClassIntersection(a, b, flags) {
		return isEqualSet([a.left, a.right], [b.left, b.right], flags);
	},
	ClassStringDisjunction(a, b, flags) {
		return isEqualSet(a.alternatives, b.alternatives, flags);
	},
	ClassSubtraction(a, b, flags) {
		return (
			isEqualNodes(a.left, b.left, flags) &&
			isEqualNodes(a.right, b.right, flags)
		);
	},
	ExpressionCharacterClass(a, b, flags) {
		return (
			a.negate === b.negate && isEqualNodes(a.expression, b.expression, flags)
		);
	},
	Group(a, b, flags) {
		return isEqualSet(a.alternatives, b.alternatives, flags);
	},
	Quantifier(a, b, flags) {
		return (
			a.min === b.min &&
			a.max === b.max &&
			a.greedy === b.greedy &&
			isEqualNodes(a.element, b.element, flags)
		);
	},
	StringAlternative(a, b, flags) {
		return isEqualConcatenation(a.elements, b.elements, flags);
	},
};

/**
 * Returns whether the given node is for a single character
 */
function isSingleCharacterNode(
	node: ComparableNode,
): node is SingleCharacterNode {
	return (
		node.type === "Character" ||
		node.type === "CharacterClass" ||
		node.type === "CharacterSet"
	);
}

/** Check whether given nodes is equals or not. */
export function isEqualNodes<N extends ComparableNode>(
	a: N,
	b: N,
	flags: ReadonlyFlags,
): boolean {
	if (isSingleCharacterNode(a) && isSingleCharacterNode(b)) {
		return isEqualChar(a, b, flags);
	}

	if (a.type !== b.type) {
		return false;
	}

	if (/[(*+?[\\{|]/u.test(a.raw) || /[(*+?[\\{|]/u.test(b.raw)) {
		return EQUALS_CHECKER[(a as Exclude<N, SingleCharacterNode>).type](
			a as never,
			b as never,
			flags,
		);
	}

	return a.raw === b.raw;
}

/** Check whether given elements are equals or not. */
function isEqualConcatenation<N extends ComparableNode>(
	a: readonly N[],
	b: readonly N[],
	flags: ReadonlyFlags,
) {
	if (a.length !== b.length) {
		return false;
	}

	for (let index = 0; index < a.length; index++) {
		const ae = a[index];
		const be = b[index];
		if (!isEqualNodes(ae, be, flags)) {
			return false;
		}
	}

	return true;
}

/** Check whether given alternatives are equals or not. */
function isEqualSet<N extends ComparableNode>(
	a: readonly N[],
	b: readonly N[],
	flags: ReadonlyFlags,
) {
	if (a.length !== b.length) {
		return false;
	}

	const beList = [...b];
	for (const ae of a) {
		const bIndex = beList.findIndex((be) => isEqualNodes(ae, be, flags));
		if (bIndex >= 0) {
			beList.splice(bIndex, 1);
		} else {
			return false;
		}
	}

	return true;
}
