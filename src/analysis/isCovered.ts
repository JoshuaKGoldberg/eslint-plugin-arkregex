import type { CharSet } from "refa";
import type { ReadonlyFlags, ToUnicodeSetElement } from "regexp-ast-analysis";

import { toUnicodeSet } from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	Element,
	Group,
	LookaroundAssertion,
	Quantifier,
} from "./ast.ts";

import { isEqualNodes } from "./isEquals.ts";

/** Nodes that are normalized: alternatives, and what's inside of them. */
type NormalizedNode =
	| NormalizedAlternative
	| NormalizedCharacter
	| NormalizedDisjunctions
	| NormalizedLookaroundAssertion
	| NormalizedOptional
	| NormalizedOther;

interface NormalizedNodeBase {
	readonly type: string;
}
interface Options {
	canOmitRight: boolean;
	flags: ReadonlyFlags;
}

type SourceNode = Alternative | Element;
class NormalizedOther implements NormalizedNodeBase {
	public readonly node: SourceNode;

	public readonly type = "NormalizedOther";

	private constructor(node: SourceNode) {
		this.node = node;
	}

	public static fromNode(node: SourceNode) {
		return new NormalizedOther(node);
	}
}

/**
 * Code point range list
 * Character, CharacterClass and CharacterSet are converted to this.
 */
class NormalizedCharacter implements NormalizedNodeBase {
	public readonly charSet: CharSet;

	public readonly type = "NormalizedCharacter";

	private constructor(charSet: CharSet) {
		this.charSet = charSet;
	}

	public static fromChars(charSet: CharSet) {
		return new NormalizedCharacter(charSet);
	}
}

/**
 * Normalized alternative
 * Alternative and Quantifier are converted to this.
 * If there is only one element of alternative, it will be skipped. e.g. /a/
 */
class NormalizedAlternative implements NormalizedNodeBase {
	public readonly elements: readonly NormalizedNode[];

	public readonly raw: string;

	public readonly type = "NormalizedAlternative";

	private constructor(
		elements: NormalizedNode[],
		node: Alternative | Quantifier | ToUnicodeSetElement,
	) {
		this.raw = node.raw;
		this.elements = elements;
	}

	public static fromAlternative(node: Alternative, options: Options) {
		const normalizeElements = [
			...NormalizedAlternative.normalizedElements(function* () {
				for (const element of node.elements) {
					const normal = normalizeNode(element, options);
					if (normal.type === "NormalizedAlternative") {
						yield* normal.elements;
					} else {
						yield normal;
					}
				}
			}),
		];
		if (normalizeElements.length === 1) {
			return normalizeElements[0];
		}

		return new NormalizedAlternative(normalizeElements, node);
	}

	public static fromElements(
		elements: NormalizedNode[],
		node: Alternative | Quantifier | ToUnicodeSetElement,
	) {
		const normalizeElements = [
			...NormalizedAlternative.normalizedElements(function* () {
				yield* elements;
			}),
		];
		return new NormalizedAlternative(normalizeElements, node);
	}

	public static fromQuantifier(node: Quantifier, options: Options) {
		const normalizeElements = [
			...NormalizedAlternative.normalizedElements(function* () {
				const normalizeElement = normalizeNode(node.element, options);
				for (let index = 0; index < node.min; index++) {
					yield normalizeElement;
				}
			}),
		];
		if (normalizeElements.length === 1) {
			return normalizeElements[0];
		}

		return new NormalizedAlternative(normalizeElements, node);
	}

	private static *normalizedElements(
		generate: () => Generator<NormalizedNode>,
	): IterableIterator<NormalizedNode> {
		for (const node of generate()) {
			if (node.type === "NormalizedAlternative") {
				yield* node.elements;
			} else {
				yield node;
			}
		}
	}
}

/**
 * Normalized disjunctions
 * CapturingGroup and Group are converted to this.
 * If there is only one element of disjunctions, it will be skipped. e.g. /(abc)/
 */
class NormalizedDisjunctions implements NormalizedNodeBase {
	public readonly raw: string;

	public readonly type = "NormalizedDisjunctions";

	public get alternatives(): readonly NormalizedAlternative[] {
		this.normalizedAlternatives ??= this.getAlternatives();

		return this.normalizedAlternatives;
	}

	private readonly getAlternatives: () => readonly NormalizedAlternative[];

	private normalizedAlternatives?: readonly NormalizedAlternative[];

	private constructor(
		node: CapturingGroup | Group | ToUnicodeSetElement,
		getAlternatives: () => readonly NormalizedAlternative[],
	) {
		this.raw = node.raw;
		this.getAlternatives = getAlternatives;
	}

	public static fromAlternatives(
		alternatives: readonly NormalizedAlternative[],
		node: CapturingGroup | Group | ToUnicodeSetElement,
	) {
		return new NormalizedDisjunctions(node, () => alternatives);
	}

	public static fromNode(node: CapturingGroup | Group, options: Options) {
		if (node.alternatives.length === 1) {
			return NormalizedAlternative.fromAlternative(
				node.alternatives[0],
				options,
			);
		}

		return new NormalizedDisjunctions(node, () => {
			return node.alternatives.map((alt) => {
				const n = normalizeNode(alt, options);
				if (n.type === "NormalizedAlternative") {
					return n;
				}

				return NormalizedAlternative.fromElements([n], alt);
			});
		});
	}
}

/**
 * Normalized lookaround assertion
 * LookaheadAssertion and LookbehindAssertion are converted to this.
 */
class NormalizedLookaroundAssertion implements NormalizedNodeBase {
	public readonly node: LookaroundAssertion;

	public readonly raw: string;

	public readonly type = "NormalizedLookaroundAssertion";

	public get alternatives(): readonly NormalizedAlternative[] {
		if (this.normalizedAlternatives) {
			return this.normalizedAlternatives;
		}

		this.normalizedAlternatives = [];
		for (const alt of this.node.alternatives) {
			const node = normalizeNode(alt, this.options);
			if (node.type === "NormalizedAlternative") {
				this.normalizedAlternatives.push(node);
			} else {
				this.normalizedAlternatives.push(
					NormalizedAlternative.fromElements([node], alt),
				);
			}
		}

		return this.normalizedAlternatives;
	}

	public get kind() {
		return this.node.kind;
	}

	public get negate() {
		return this.node.negate;
	}

	private normalizedAlternatives?: NormalizedAlternative[];

	private readonly options: Options;

	private constructor(node: LookaroundAssertion, options: Options) {
		this.raw = node.raw;
		this.node = node;
		this.options = options;
	}

	public static fromNode(node: LookaroundAssertion, options: Options) {
		return new NormalizedLookaroundAssertion(node, options);
	}
}

/**
 * Normalized optional node
 * Quantifier is converted to this.
 * The exactly quantifier of the number will be converted to NormalizedAlternative.
 */
class NormalizedOptional implements NormalizedNodeBase {
	public readonly max: number;

	public readonly node: Quantifier;

	public readonly raw: string;

	public readonly type = "NormalizedOptional";

	public get element() {
		return (this.normalizedElement ??= normalizeNode(
			this.node.element,
			this.options,
		));
	}

	private normalizedElement?: NormalizedNode;

	private readonly options: Options;

	private constructor(node: Quantifier, options: Options, max: number) {
		this.raw = node.raw;
		this.max = max;
		this.node = node;
		this.options = options;
	}

	public static fromQuantifier(node: Quantifier, options: Options) {
		let alt: NormalizedNode | null = null;
		if (node.min > 0) {
			alt = NormalizedAlternative.fromQuantifier(node, options);
		}

		const max = node.max - node.min;
		if (max > 0) {
			const optional = new NormalizedOptional(node, options, max);
			if (alt) {
				if (alt.type === "NormalizedAlternative") {
					return NormalizedAlternative.fromElements(
						[...alt.elements, optional],
						node,
					);
				}

				return NormalizedAlternative.fromElements([alt, optional], node);
			}

			return optional;
		}

		if (alt) {
			return alt;
		}

		return NormalizedOther.fromNode(node);
	}

	public decrementMax(dec = 1): NormalizedOptional | null {
		if (this.max <= dec) {
			return null;
		}

		if (this.max === Infinity) {
			return this;
		}

		const opt = new NormalizedOptional(this.node, this.options, this.max - dec);
		opt.normalizedElement = this.normalizedElement;
		return opt;
	}
}

/** Checks whether the right node is covered by the left node. */
export function isCoveredNode(
	left: SourceNode,
	right: SourceNode,
	options: Options,
): boolean {
	const leftNode = normalizeNode(left, options);
	const rightNode = normalizeNode(right, options);
	return isCoveredForNormalizedNode(leftNode, rightNode, options);
}

/** Checks whether the right node is covered by the left node. */
function isCoveredForNormalizedNode(
	left: NormalizedNode,
	right: NormalizedNode,
	options: Options,
): boolean {
	// Disjunctions
	if (right.type === "NormalizedDisjunctions") {
		// If any is covered, the disjunctions on the right is covered.
		return right.alternatives.every((r) =>
			isCoveredForNormalizedNode(left, r, options),
		);
	}

	if (left.type === "NormalizedDisjunctions") {
		return isCoveredAnyNode(left.alternatives, right, options);
	}

	// Alternative
	if (left.type === "NormalizedAlternative") {
		if (right.type === "NormalizedAlternative") {
			return isCoveredAltNodes(left.elements, right.elements, options);
		}

		return isCoveredAltNodes(left.elements, [right], options);
	} else if (right.type === "NormalizedAlternative") {
		return isCoveredAltNodes([left], right.elements, options);
	}

	// Optional
	if (
		left.type === "NormalizedOptional" ||
		right.type === "NormalizedOptional"
	) {
		return isCoveredAltNodes([left], [right], options);
	}

	// Other
	if (left.type === "NormalizedOther" || right.type === "NormalizedOther") {
		if (left.type === "NormalizedOther" && right.type === "NormalizedOther") {
			return isEqualNodes(left.node, right.node, options.flags);
		}

		return false;
	}

	// NormalizedLookaroundAssertion
	if (
		left.type === "NormalizedLookaroundAssertion" ||
		right.type === "NormalizedLookaroundAssertion"
	) {
		if (
			left.type === "NormalizedLookaroundAssertion" &&
			right.type === "NormalizedLookaroundAssertion"
		) {
			if (left.kind === right.kind && !left.negate && !right.negate) {
				// check for /(?=a|b|c)/ : /(?=a|b)/
				// Nothing has to match after a lookahead's alternatives, but a
				// lookbehind's have to end right before it
				const alternativeOptions = {
					...options,
					canOmitRight: left.kind === "lookahead",
				};

				return right.alternatives.every((r) =>
					isCoveredAnyNode(left.alternatives, r, alternativeOptions),
				);
			}

			return isEqualNodes(left.node, right.node, options.flags);
		}

		return false;
	}

	// NormalizedCharacter
	return right.charSet.isSubsetOf(left.charSet);
}

const cacheNormalizeNode = new WeakMap<SourceNode, NormalizedNode>();

function normalizeNode(node: SourceNode, options: Options): NormalizedNode {
	let n = cacheNormalizeNode.get(node);
	if (n) {
		return n;
	}

	n = normalizeNodeWithoutCache(node, options);
	cacheNormalizeNode.set(node, n);
	return n;
}

function normalizeNodeWithoutCache(
	node: SourceNode,
	options: Options,
): NormalizedNode {
	switch (node.type) {
		case "Alternative":
			return NormalizedAlternative.fromAlternative(node, options);
		case "Assertion":
			if (node.kind === "lookahead" || node.kind === "lookbehind") {
				return NormalizedLookaroundAssertion.fromNode(node, options);
			}

			return NormalizedOther.fromNode(node);
		case "Backreference":
			return NormalizedOther.fromNode(node);
		case "CapturingGroup":
		case "Group":
			return NormalizedDisjunctions.fromNode(node, options);

		case "Character":
		case "CharacterClass":
		case "CharacterSet":
		case "ExpressionCharacterClass": {
			const set = toUnicodeSet(node, options.flags);
			if (set.accept.isEmpty) {
				return NormalizedCharacter.fromChars(set.chars);
			}

			const alternatives = set.wordSets.map((wordSet) => {
				return NormalizedAlternative.fromElements(
					wordSet.map((chars) => NormalizedCharacter.fromChars(chars)),
					node,
				);
			});
			return NormalizedDisjunctions.fromAlternatives(alternatives, node);
		}
		case "Quantifier":
			return NormalizedOptional.fromQuantifier(node, options);
	}
}

/** Check whether the right node is covered by the left nodes. */
function isCoveredAnyNode(
	left: readonly NormalizedNode[],
	right: NormalizedNode,
	options: Options,
) {
	for (const e of left) {
		if (isCoveredForNormalizedNode(e, right, options)) {
			return true;
		}
	}

	return false;
}

/** Check whether the right nodes is covered by the left nodes. */
function isCoveredAltNodes(
	leftNodes: readonly NormalizedNode[],
	rightNodes: readonly NormalizedNode[],
	options: Options,
): boolean {
	const left = options.canOmitRight ? omitEnds(leftNodes) : [...leftNodes];
	const right = options.canOmitRight ? omitEnds(rightNodes) : [...rightNodes];
	while (left.length && right.length) {
		const le = left.shift()!;
		const re = right.shift()!;

		// Only the last node on the left can match less than what's on the right,
		// as any others are followed by nodes that have to match right after them
		const elementOptions = left.length
			? { ...options, canOmitRight: false }
			: options;

		if (re.type === "NormalizedOptional") {
			if (le.type === "NormalizedOptional") {
				// Check for elements
				if (
					!isCoveredForNormalizedNode(le.element, re.element, elementOptions)
				) {
					return false;
				}

				// Check for next
				const decrementLe = le.decrementMax(re.max);
				if (decrementLe) {
					return isCoveredAltNodes([decrementLe, ...left], right, options);
				}

				const decrementRe = re.decrementMax(le.max);
				if (decrementRe) {
					return isCoveredAltNodes(left, [decrementRe, ...right], options);
				}
			} else {
				// Check for elements
				if (!isCoveredForNormalizedNode(le, re.element, elementOptions)) {
					return false;
				}

				// Checks if skipped.
				if (!isCoveredAltNodes([le, ...left], right, options)) {
					return false;
				}

				const decrementRe = re.decrementMax();
				if (decrementRe) {
					// Check for multiple iterations.
					return isCoveredAltNodes(left, [decrementRe, ...right], options);
				}
			}
		} else if (le.type === "NormalizedOptional") {
			// Checks if skipped.
			if (isCoveredAltNodes(left, [re, ...right], options)) {
				return true;
			}

			if (!isCoveredForNormalizedNode(le.element, re, elementOptions)) {
				// I know it won't match if I skip it.
				return false;
			}

			const decrementLe = le.decrementMax();
			if (decrementLe) {
				// Check for multiple iterations.
				if (isCoveredAltNodes([decrementLe, ...left], right, options)) {
					return true;
				}
			}
		} else if (!isCoveredForNormalizedNode(le, re, elementOptions)) {
			return false;
		}
	}

	if (!options.canOmitRight) {
		if (right.length) {
			return false;
		}
	}

	return !left.length;
}

/**
 * Exclude the end optionals.
 */
function omitEnds(nodes: readonly NormalizedNode[]): NormalizedNode[] {
	for (let index = nodes.length - 1; index >= 0; index--) {
		const node = nodes[index];
		if (node.type !== "NormalizedOptional") {
			return nodes.slice(0, index + 1);
		}
	}

	return [];
}
