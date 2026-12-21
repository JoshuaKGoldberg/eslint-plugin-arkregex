import type { Rule } from "eslint";
import type { Expression, FiniteAutomaton, NoParent, ReadonlyNFA } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import {
	DFA,
	isDisjointWith,
	JS,
	NFA,
	transform,
	Transformers,
	visitAst,
} from "refa";
import {
	canReorder,
	getEffectiveMaximumRepetition,
	getMatchingDirection,
	hasSomeAncestor,
	hasSomeDescendant,
} from "regexp-ast-analysis";

import type {
	Alternative,
	CapturingGroup,
	CharacterClassElement,
	Group,
	LookaroundAssertion,
	Node,
	Pattern,
	Quantifier,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { NestedAlternative } from "../../analysis/partialParser.ts";

import { getAllowedCharRanges, inRange } from "../../analysis/charRanges.ts";
import {
	definePatternVisitor,
	fixRemoveAlternative,
	fixRemoveCharacterClassElement,
	fixRemoveStringAlternative,
} from "../../analysis/context.ts";
import { isCoveredNode } from "../../analysis/isCovered.ts";
import { isEqualNodes } from "../../analysis/isEquals.ts";
import { mention, mentionChar } from "../../analysis/mention.ts";
import { PartialParser } from "../../analysis/partialParser.ts";
import { assertValidFlags, getParser } from "../../analysis/refa.ts";
import { UsageOfPattern } from "../../analysis/usage.ts";
import { assertNever } from "../../analysis/util.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

type ParentNode = CapturingGroup | Group | LookaroundAssertion | Pattern;

/**
 * Returns whether the node or the elements of the node are effectively
 * quantified with a star.
 */
function isStared(node: Node): boolean {
	let max = getEffectiveMaximumRepetition(node);
	if (node.type === "Quantifier") {
		max *= node.max;
	}

	return max > 10;
}

/**
 * Check has after pattern
 */
function hasNothingAfterNode(node: ParentNode): boolean {
	const md = getMatchingDirection(node);

	for (
		let p:
			| Alternative
			| CapturingGroup
			| Group
			| LookaroundAssertion
			| Pattern
			| Quantifier = node;
		;
		p = p.parent
	) {
		if (p.type === "Assertion" || p.type === "Pattern") {
			return true;
		}

		if (p.type !== "Alternative") {
			const parent: Alternative | Quantifier = p.parent;
			if (parent.type === "Quantifier") {
				if (parent.max > 1) {
					return false;
				}
			} else {
				const lastIndex: number = md === "ltr" ? parent.elements.length - 1 : 0;
				if (parent.elements[lastIndex] !== p) {
					return false;
				}
			}
		}
	}
}

/**
 * Returns whether the given RE AST contains assertions.
 */
function containsAssertions(expression: NoParent<Expression>): boolean {
	try {
		visitAst(expression, {
			onAssertionEnter() {
				throw new Error();
			},
		});
		return false;
	} catch {
		return true;
	}
}

/**
 * Returns whether the given RE AST contains assertions or unknowns.
 */
function containsAssertionsOrUnknowns(
	expression: NoParent<Expression>,
): boolean {
	try {
		visitAst(expression, {
			onAssertionEnter() {
				throw new Error();
			},
			onUnknownEnter() {
				throw new Error();
			},
		});
		return false;
	} catch {
		return true;
	}
}

/**
 * Returns whether the given nodes contains any features that cannot be
 * expressed by pure regular expression. This mainly includes assertions and
 * backreferences.
 */
function isNonRegular(node: Node): boolean {
	return hasSomeDescendant(
		node,
		(d) => d.type === "Assertion" || d.type === "Backreference",
	);
}

/**
 * Create an NFA from the given element.
 *
 * The `partial` value determines whether the NFA perfectly represents the given
 * element. Some elements might contain features that cannot be represented
 * using NFA in which case a partial NFA will be created (e.g. the NFA of
 * `a|\bfoo\b` is equivalent to the NFA of `a`).
 */
function toNFA(
	parser: JS.Parser,
	element: JS.ParsableElement,
): { nfa: NFA; partial: boolean } {
	try {
		const { expression, maxCharacter } = parser.parseElement(element, {
			assertions: "parse",
			backreferences: "unknown",
		});

		let e;
		if (containsAssertions(expression)) {
			e = transform(
				Transformers.simplify({
					ignoreAmbiguity: true,
					ignoreOrder: true,
				}),
				expression,
			);
		} else {
			e = expression;
		}

		return {
			nfa: NFA.fromRegex(
				e,
				{ maxCharacter },
				{ assertions: "disable", unknowns: "disable" },
			),
			partial: containsAssertionsOrUnknowns(e),
		};
	} catch {
		return {
			nfa: NFA.empty({
				maxCharacter: parser.maxCharacter,
			}),
			partial: true,
		};
	}
}

/**
 * Yields all nested alternatives in the given root alternative.
 *
 * This will yield actual alternative nodes as well as character class
 * elements. The elements of a non-negated character class (e.g. `[abc]`) can
 * be thought of as an alternative. That's why they are returned.
 *
 * Note: If a group contains only a single alternative, then this group won't
 * be yielded by this function. This is because the partial NFA of that single
 * alternative is that same as the partial NFA of the parent alternative of the
 * group. A similar condition applies for the elements of character classes.
 */
function* iterateNestedAlternatives(
	alternative: Alternative,
): Iterable<NestedAlternative> {
	for (const e of alternative.elements) {
		if (e.type === "Group" || e.type === "CapturingGroup") {
			for (const a of e.alternatives) {
				if (e.alternatives.length > 1) {
					yield a;
				}

				yield* iterateNestedAlternatives(a);
			}
		}

		if (e.type === "CharacterClass" && !e.negate) {
			const nested: NestedAlternative[] = [];

			const addToNested = (charElement: CharacterClassElement) => {
				switch (charElement.type) {
					case "Character":
					case "CharacterSet":
					case "ExpressionCharacterClass": {
						nested.push(charElement);
						break;
					}
					case "CharacterClass": {
						if (!charElement.negate) {
							charElement.elements.forEach(addToNested);
						} else {
							nested.push(charElement);
						}

						break;
					}
					case "CharacterClassRange": {
						const min = charElement.min;
						const max = charElement.max;
						if (min.value === max.value) {
							nested.push(charElement);
						} else if (min.value + 1 === max.value) {
							nested.push(min, max);
						} else {
							nested.push(charElement, min, max);
						}

						break;
					}
					case "ClassStringDisjunction": {
						nested.push(...charElement.alternatives);
						break;
					}
					default:
						assertNever(charElement);
				}
			};

			e.elements.forEach(addToNested);

			if (nested.length > 1) {
				yield* nested;
			}
		}
	}
}

/**
 * A nested alternative + the partial NFA of that nested alternatives.
 *
 * The partial NFA is generated by {@link PartialParser}.
 */
interface PartialAlternative {
	nested: NestedAlternative;
	nfa: NFA;
}

/**
 * This will return all partial alternatives.
 *
 * A partial alternative is the NFA of the given alternative but with one
 * nested alternative missing.
 */
function* iteratePartialAlternatives(
	alternative: Alternative,
	parser: JS.Parser,
): Iterable<PartialAlternative> {
	if (isNonRegular(alternative)) {
		return;
	}

	const maxCharacter = parser.maxCharacter;
	const partialParser = new PartialParser(parser, {
		assertions: "throw",
		backreferences: "throw",
	});

	for (const nested of iterateNestedAlternatives(alternative)) {
		try {
			const expression = partialParser.parse(alternative, nested);
			const nfa = NFA.fromRegex(expression, { maxCharacter });
			yield { nested, nfa };
		} catch {
			// ignore error and skip this
		}
	}
}

function unionAll(nfas: readonly ReadonlyNFA[]): ReadonlyNFA {
	if (nfas.length === 0) {
		throw new Error("Cannot union 0 NFAs.");
	} else if (nfas.length === 1) {
		return nfas[0];
	}

	const total = nfas[0].copy();
	for (let i = 1; i < nfas.length; i++) {
		total.union(nfas[i]);
	}

	return total;
}

const MAX_DFA_NODES = 100_000;

const enum SubsetRelation {
	none,
	leftEqualRight,
	leftSubsetOfRight,
	leftSupersetOfRight,
	unknown,
}

function getSubsetRelation(
	left: ReadonlyNFA,
	right: ReadonlyNFA,
): SubsetRelation {
	try {
		const inter = DFA.fromIntersection(
			left,
			right,
			new DFA.LimitedNodeFactory(MAX_DFA_NODES),
		);
		inter.minimize();

		const l = DFA.fromFA(left, new DFA.LimitedNodeFactory(MAX_DFA_NODES));
		l.minimize();

		const r = DFA.fromFA(right, new DFA.LimitedNodeFactory(MAX_DFA_NODES));
		r.minimize();

		const subset = l.structurallyEqual(inter);
		const superset = r.structurallyEqual(inter);

		if (subset && superset) {
			return SubsetRelation.leftEqualRight;
		} else if (subset) {
			return SubsetRelation.leftSubsetOfRight;
		} else if (superset) {
			return SubsetRelation.leftSupersetOfRight;
		}

		return SubsetRelation.none;
	} catch {
		return SubsetRelation.unknown;
	}
}

function isSubsetOf(
	superset: ReadonlyNFA,
	subset: ReadonlyNFA,
): boolean | null {
	try {
		const a = DFA.fromIntersection(
			superset,
			subset,
			new DFA.LimitedNodeFactory(MAX_DFA_NODES),
		);
		const b = DFA.fromFA(subset, new DFA.LimitedNodeFactory(MAX_DFA_NODES));
		a.minimize();
		b.minimize();
		return a.structurallyEqual(b);
	} catch {
		return null;
	}
}

/**
 * The `getSubsetRelation` function assumes that both NFAs perfectly represent
 * their language.
 *
 * This function adjusts their subset relation to account for partial NFAs.
 */
function getPartialSubsetRelation(
	left: ReadonlyNFA,
	leftIsPartial: boolean,
	right: ReadonlyNFA,
	rightIsPartial: boolean,
): SubsetRelation {
	const relation = getSubsetRelation(left, right);

	if (!leftIsPartial && !rightIsPartial) {
		return relation;
	}

	if (relation === SubsetRelation.none || relation === SubsetRelation.unknown) {
		return relation;
	}

	if (leftIsPartial && !rightIsPartial) {
		switch (relation) {
			case SubsetRelation.leftEqualRight:
				return SubsetRelation.leftSupersetOfRight;
			case SubsetRelation.leftSubsetOfRight:
				return SubsetRelation.none;
			case SubsetRelation.leftSupersetOfRight:
				return SubsetRelation.leftSupersetOfRight;

			default:
				return assertNever(relation);
		}
	}

	if (rightIsPartial && !leftIsPartial) {
		switch (relation) {
			case SubsetRelation.leftEqualRight:
				return SubsetRelation.leftSubsetOfRight;
			case SubsetRelation.leftSubsetOfRight:
				return SubsetRelation.leftSubsetOfRight;
			case SubsetRelation.leftSupersetOfRight:
				return SubsetRelation.none;

			default:
				return assertNever(relation);
		}
	}

	// both are partial

	return SubsetRelation.none;
}

/**
 * Returns the regex source of the given FA.
 */
interface DuplicateResult extends ResultBase {
	others: [Alternative];
	type: "Duplicate";
}

interface NestedSubsetResult extends ResultBase {
	nested: NestedAlternative;
	type: "NestedSubset";
}
interface Options {
	fastAst: boolean;
	hasNothingAfter: boolean;
	ignoreOverlap: boolean;
	noNfa: boolean;
	parser: JS.Parser;
}
interface OverlapResult extends ResultBase {
	overlap: NFA;
	type: "Overlap";
}
interface PrefixNestedSubsetResult extends ResultBase {
	nested: NestedAlternative;
	type: "PrefixNestedSubset";
}
interface PrefixSubsetResult extends ResultBase {
	type: "PrefixSubset";
}
type Result =
	| DuplicateResult
	| NestedSubsetResult
	| OverlapResult
	| PrefixNestedSubsetResult
	| PrefixSubsetResult
	| SubsetResult
	| SupersetResult;
interface ResultBase {
	alternative: Alternative;
	others: Alternative[];
}
interface SubsetResult extends ResultBase {
	type: "Subset";
}
interface SupersetResult extends ResultBase {
	type: "Superset";
}

function faToSource(fa: FiniteAutomaton, flags: ReadonlyFlags): string {
	try {
		assertValidFlags(flags);
		return JS.toLiteral(fa.toRegex(), { flags }).source;
	} catch {
		return "<ERROR>";
	}
}

/**
 * Tries to find duplication in the given alternatives
 */
function* findDuplicationAstFast(
	alternatives: Alternative[],
	flags: ReadonlyFlags,
): Iterable<Result> {
	const shortCircuit: Parameters<typeof isEqualNodes>[3] = (a) => {
		return a.type === "CapturingGroup" ? false : null;
	};

	for (let i = 0; i < alternatives.length; i++) {
		const alternative = alternatives[i];

		for (let j = 0; j < i; j++) {
			const other = alternatives[j];

			if (isEqualNodes(other, alternative, flags, shortCircuit)) {
				yield { alternative, others: [other], type: "Duplicate" };
			}
		}
	}
}

/**
 * Tries to find duplication in the given alternatives
 */
function* findDuplicationAst(
	alternatives: Alternative[],
	flags: ReadonlyFlags,
	hasNothingAfter: boolean,
): Iterable<Result> {
	const isCoveredOptions: Parameters<typeof isCoveredNode>[2] = {
		canOmitRight: hasNothingAfter,
		flags,
	};
	const isCoveredOptionsNoPrefix: Parameters<typeof isCoveredNode>[2] = {
		canOmitRight: false,
		flags,
	};

	for (let i = 0; i < alternatives.length; i++) {
		const alternative = alternatives[i];

		for (let j = 0; j < i; j++) {
			const other = alternatives[j];

			if (isCoveredNode(other, alternative, isCoveredOptions)) {
				if (isEqualNodes(other, alternative, flags)) {
					yield {
						alternative,
						others: [other],
						type: "Duplicate",
					};
				} else if (
					hasNothingAfter &&
					!isCoveredNode(other, alternative, isCoveredOptionsNoPrefix)
				) {
					yield {
						alternative,
						others: [other],
						type: "PrefixSubset",
					};
				} else {
					yield { alternative, others: [other], type: "Subset" };
				}
			}
		}
	}
}

/**
 * Tries to find duplication in the given alternatives.
 *
 * It will search for prefix duplications. I.e. the alternative `ab` in `a|ab`
 * is a duplicate of `a` because if `ab` accepts, `a` will have already accepted
 * the input string. This makes `ab` effectively useless.
 *
 * This operation will modify the given NFAs.
 */
function* findPrefixDuplicationNfa(
	alternatives: [NFA, boolean, Alternative][],
	parser: JS.Parser,
): Iterable<Result> {
	if (alternatives.length === 0) {
		return;
	}

	// For two alternatives `A|B`, `B` is useless if `B` is a subset of `A[^]*`

	const all = NFA.all({ maxCharacter: alternatives[0][0].maxCharacter });

	for (let i = 0; i < alternatives.length; i++) {
		const [nfa, partial, alternative] = alternatives[i];

		if (!partial) {
			const overlapping = alternatives
				.slice(0, i)
				.filter(([otherNfa]) => !isDisjointWith(nfa, otherNfa));

			if (overlapping.length >= 1) {
				const othersNfa = unionAll(overlapping.map(([n]) => n));
				const others = overlapping.map(([, , a]) => a);

				// Only checking for a subset relation is sufficient here.
				// Duplicates are VERY unlikely. (Who would use alternatives
				// like `a|a[^]*`?)

				if (isSubsetOf(othersNfa, nfa)) {
					yield { alternative, others, type: "PrefixSubset" };
				} else {
					const nested = tryFindNestedSubsetResult(
						overlapping.map((o) => [o[0], o[2]]),
						othersNfa,
						alternative,
						parser,
					);

					if (nested) {
						yield { ...nested, type: "PrefixNestedSubset" };
					}
				}
			}
		}

		nfa.append(all);
	}
}

/**
 * Tries to find duplication in the given alternatives.
 */
function* findDuplicationNfa(
	alternatives: Alternative[],
	flags: ReadonlyFlags,
	{ hasNothingAfter, ignoreOverlap, parser }: Options,
): Iterable<Result> {
	const previous: [NFA, boolean, Alternative][] = [];
	for (const alternative of alternatives) {
		const { nfa, partial } = toNFA(parser, alternative);

		const overlapping = previous.filter(
			([otherNfa]) => !isDisjointWith(nfa, otherNfa),
		);

		if (overlapping.length >= 1) {
			const othersNfa = unionAll(overlapping.map(([n]) => n));
			const othersPartial = overlapping.some(([, p]) => p);
			const others = overlapping.map(([, , a]) => a);

			const relation = getPartialSubsetRelation(
				nfa,
				partial,
				othersNfa,
				othersPartial,
			);

			switch (relation) {
				case SubsetRelation.leftEqualRight:
					if (others.length === 1) {
						// only return "duplicate" if there is only one other
						// alternative
						yield {
							alternative,
							others: [others[0]],
							type: "Duplicate",
						};
					} else {
						yield { alternative, others, type: "Subset" };
					}

					break;

				case SubsetRelation.leftSubsetOfRight:
					yield { alternative, others, type: "Subset" };
					break;

				case SubsetRelation.leftSupersetOfRight: {
					const reorder = canReorder([alternative, ...others], flags);

					if (reorder) {
						// We are allowed to freely reorder the alternatives.
						// This means that we can reverse the order of our
						// alternatives to convert the superset into a subset.
						for (const other of others) {
							yield {
								alternative: other,
								others: [alternative],
								type: "Subset",
							};
						}
					} else {
						yield { alternative, others, type: "Superset" };
					}

					break;
				}

				case SubsetRelation.none:
				case SubsetRelation.unknown: {
					const nested = tryFindNestedSubsetResult(
						overlapping.map((o) => [o[0], o[2]]),
						othersNfa,
						alternative,
						parser,
					);
					if (nested) {
						yield nested;
						break;
					}

					if (!ignoreOverlap) {
						yield {
							alternative,
							others,
							overlap: NFA.fromIntersection(nfa, othersNfa),
							type: "Overlap",
						};
					}

					break;
				}

				default:
					assertNever(relation);
			}
		}

		previous.push([nfa, partial, alternative]);
	}

	if (hasNothingAfter) {
		yield* findPrefixDuplicationNfa(previous, parser);
	}
}

/**
 * Given an alternative and list of overlapping other alternatives, this will
 * try to find a nested alternative within the given alternative such that the
 * nested alternative is a subset of the other alternatives.
 */
function tryFindNestedSubsetResult(
	others: [ReadonlyNFA, Alternative][],
	othersNfa: ReadonlyNFA,
	alternative: Alternative,
	parser: JS.Parser,
): NestedSubsetResult | undefined {
	const disjointElements = new Set<Node>();

	for (const { nested, nfa: nestedNfa } of iteratePartialAlternatives(
		alternative,
		parser,
	)) {
		if (hasSomeAncestor(nested, (a) => disjointElements.has(a))) {
			// there's no point in trying because the partial NFA of an
			// ancestor of this nested alternative was disjoint with the
			// target (others) NFA
			continue;
		}

		if (isDisjointWith(othersNfa, nestedNfa)) {
			disjointElements.add(nested);
			continue;
		}

		if (isSubsetOf(othersNfa, nestedNfa)) {
			return {
				alternative,
				nested,
				others: others
					.filter((o) => !isDisjointWith(o[0], nestedNfa))
					.map((o) => o[1]),
				type: "NestedSubset",
			};
		}
	}

	return undefined;
}

/**
 * Tries to find duplication in the given alternatives
 */
function* findDuplication(
	alternatives: Alternative[],
	flags: ReadonlyFlags,
	options: Options,
): Iterable<Result> {
	// AST-based approach
	if (options.fastAst) {
		yield* findDuplicationAstFast(alternatives, flags);
	} else {
		yield* findDuplicationAst(alternatives, flags, options.hasNothingAfter);
	}

	// NFA-based approach
	if (!options.noNfa) {
		yield* findDuplicationNfa(alternatives, flags, options);
	}
}

const RESULT_TYPE_ORDER: Result["type"][] = [
	"Duplicate",
	"Subset",
	"NestedSubset",
	"PrefixSubset",
	"PrefixNestedSubset",
	"Superset",
	"Overlap",
];

/**
 * Returns an array of the given results that is sorted by result type from
 * most important to least important.
 */
function deduplicateResults(
	unsorted: Iterable<Result>,
	{ reportExp }: FilterInfo,
): Result[] {
	const results = [...unsorted].sort(
		(a, b) =>
			RESULT_TYPE_ORDER.indexOf(a.type) - RESULT_TYPE_ORDER.indexOf(b.type),
	);

	const seen = new Map<Alternative, Result["type"]>();
	return results.filter(({ alternative, type }) => {
		const firstSeen = seen.get(alternative);

		if (firstSeen === undefined) {
			seen.set(alternative, type);
			return true;
		}

		if (reportExp && firstSeen === "PrefixSubset" && type !== "PrefixSubset") {
			// Prefix subset might overshadow some other results (Superset or
			// Overlap) that report exponential backtracking. In this case, we
			// want to report BOTH the Prefix subset and one Superset or
			// Overlap.
			seen.set(alternative, type);
			return true;
		}

		return false;
	});
}

function mentionNested(nested: NestedAlternative): string {
	if (nested.type === "Alternative" || nested.type === "StringAlternative") {
		return mention(nested);
	}

	return mentionChar(nested);
}

/**
 * Returns a fix that removes the given alternative.
 */
const enum MaybeBool {
	false = 0,
	true = 1,
	maybe = 2,
}

const enum ReportExponentialBacktracking {
	certain = "certain",
	none = "none",
	potential = "potential",
}
const enum ReportOption {
	all = "all",
	interesting = "interesting",
	trivial = "trivial",
}
const enum ReportUnreachable {
	certain = "certain",
	potential = "potential",
}

interface FilterInfo {
	nothingAfter: MaybeBool;
	reportExp: boolean;

	reportPrefix: boolean;
	stared: MaybeBool;
}

function fixRemoveNestedAlternative(
	context: PatternContext,
	alternative: NestedAlternative,
) {
	switch (alternative.type) {
		case "Alternative":
			return fixRemoveAlternative(context, alternative);

		case "Character":
		case "CharacterClass":
		case "CharacterClassRange":
		case "CharacterSet":
		case "ClassStringDisjunction":
		case "ExpressionCharacterClass": {
			if (alternative.parent.type !== "CharacterClass") {
				// This isn't supposed to happen. We can't just remove the only
				// alternative of its parent
				return () => null;
			}

			return fixRemoveCharacterClassElement(context, alternative);
		}
		case "StringAlternative":
			return fixRemoveStringAlternative(context, alternative);

		default:
			assertNever(alternative);
	}
}

export const rule = createPatternRule({
	create(context) {
		const reportExponentialBacktracking: ReportExponentialBacktracking =
			getOptions(context).reportExponentialBacktracking ??
			ReportExponentialBacktracking.potential;
		const reportUnreachable: ReportUnreachable =
			getOptions(context).reportUnreachable ?? ReportUnreachable.certain;
		const report: ReportOption =
			getOptions(context).report ?? ReportOption.trivial;

		const allowedRanges = getAllowedCharRanges(undefined);

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const { flags, getPatternLocation, getUsageOfPattern, node } =
				patternContext;

			const parser = getParser(patternContext);

			/** Returns the filter information for the given node */
			function getFilterInfo(parentNode: ParentNode): FilterInfo {
				const usage = getUsageOfPattern();

				let stared: MaybeBool;
				if (isStared(parentNode)) {
					stared = MaybeBool.true;
				} else if (
					usage === UsageOfPattern.partial ||
					usage === UsageOfPattern.mixed
				) {
					stared = MaybeBool.maybe;
				} else {
					stared = MaybeBool.false;
				}

				let nothingAfter: MaybeBool;
				if (!hasNothingAfterNode(parentNode)) {
					nothingAfter = MaybeBool.false;
				} else if (
					usage === UsageOfPattern.partial ||
					usage === UsageOfPattern.mixed
				) {
					nothingAfter = MaybeBool.maybe;
				} else {
					nothingAfter = MaybeBool.true;
				}

				let reportExp: boolean;
				switch (reportExponentialBacktracking) {
					case ReportExponentialBacktracking.certain:
						reportExp = stared === MaybeBool.true;
						break;

					case ReportExponentialBacktracking.none:
						reportExp = false;
						break;

					case ReportExponentialBacktracking.potential:
						reportExp = stared !== MaybeBool.false;
						break;

					default:
						assertNever(reportExponentialBacktracking);
				}

				let reportPrefix: boolean;
				switch (reportUnreachable) {
					case ReportUnreachable.certain:
						reportPrefix = nothingAfter === MaybeBool.true;
						break;

					case ReportUnreachable.potential:
						reportPrefix = nothingAfter !== MaybeBool.false;
						break;

					default:
						assertNever(reportUnreachable);
				}

				return { nothingAfter, reportExp, reportPrefix, stared };
			}

			/** Verify group node */
			function verify(parentNode: ParentNode) {
				const info = getFilterInfo(parentNode);

				const rawResults = findDuplication(parentNode.alternatives, flags, {
					fastAst: false,
					hasNothingAfter: info.reportPrefix,
					ignoreOverlap: !info.reportExp && report !== ReportOption.all,
					noNfa: false,
					parser,
				});

				let results = filterResults([...rawResults], info);
				results = deduplicateResults(results, info);
				results.forEach((result) => {
					reportResult(result, info);
				});
			}

			/** Filters the results of a parent node. */
			function filterResults(
				results: Result[],
				{ nothingAfter, reportExp, reportPrefix }: FilterInfo,
			): Result[] {
				switch (report) {
					case ReportOption.all: {
						// We really want to report _everything_.
						return results;
					}
					case ReportOption.interesting: {
						// For "interesting", we want to behave like "trivial"
						// but we also want to retain "Superset" results like
						// `\b(?:Foo|\w+)\b`. So "Overlap" types are always
						// removed and "Superset" types are removed if there is
						// nothing after it.

						return results.filter(({ type }) => {
							switch (type) {
								case "Duplicate":
								case "NestedSubset":
								case "Subset":
									return true;

								case "Overlap":
									return reportExp;

								case "PrefixNestedSubset":
								case "PrefixSubset":
									return reportPrefix;
								case "Superset":
									return reportExp || nothingAfter === MaybeBool.false;

								default:
									assertNever(type);
							}
						});
					}
					case ReportOption.trivial: {
						// For "trivial", we want to filter out all results
						// where the user cannot just remove the reported
						// alternative. So "Overlap" and "Superset" types are
						// removed.

						return results.filter(({ type }) => {
							switch (type) {
								case "Duplicate":
								case "NestedSubset":
								case "Subset":
									return true;

								case "Overlap":
								case "Superset":
									return reportExp;

								case "PrefixNestedSubset":
								case "PrefixSubset":
									return reportPrefix;

								default:
									assertNever(type);
							}
						});
					}
					default:
						assertNever(report);
				}
			}

			function printChar(char: number): string {
				if (inRange(allowedRanges, char)) {
					return String.fromCodePoint(char);
				}

				if (char === 0) {
					return "\\0";
				}

				if (char <= 0xff) {
					return `\\x${char.toString(16).padStart(2, "0")}`;
				}

				if (char <= 0xffff) {
					return `\\u${char.toString(16).padStart(4, "0")}`;
				}

				return `\\u{${char.toString(16)}}`;
			}

			function getSuggestions(
				result: Result,
			): Rule.SuggestionReportDescriptor[] {
				if (result.type === "Overlap" || result.type === "Superset") {
					// the types of results cannot be trivially fixed by
					// removing an alternative.
					return [];
				}

				const alternative =
					result.type === "NestedSubset" || result.type === "PrefixNestedSubset"
						? result.nested
						: result.alternative;

				const containsCapturingGroup = hasSomeDescendant(
					alternative,
					(d) => d.type === "CapturingGroup",
				);
				// Nor can the others capture, as then they'd capture what this matched,
				// which would change what exec() returns and its types, as in (?:no|([a-z]{2}))
				const othersCapture =
					"others" in result &&
					result.others.some((other) =>
						hasSomeDescendant(other, (d) => d.type === "CapturingGroup"),
					);
				if (containsCapturingGroup || othersCapture) {
					// we can't just remove a capturing group
					return [];
				}

				if (
					alternative.type === "Character" &&
					alternative.parent.type === "CharacterClassRange"
				) {
					const range = alternative.parent;

					let replacement;
					if (range.min.value + 1 === range.max.value) {
						replacement =
							range.min === alternative ? range.max.raw : range.min.raw;
					} else {
						if (range.min === alternative) {
							// replace with {min+1}-{max}
							const min = printChar(range.min.value + 1);
							replacement = `${min}-${range.max.raw}`;
						} else {
							// replace with {min}-{max-1}
							const max = printChar(range.max.value - 1);
							replacement = `${range.min.raw}-${max}`;
						}
					}

					return [
						{
							data: {
								range: mentionChar(range),
								replacement: mention(replacement),
							},
							fix: patternContext.fixReplaceNode(range, replacement),
							messageId: "replaceRange",
						},
					];
				}

				return [
					{
						data: {
							alternative: mentionNested(alternative),
							type:
								alternative.type === "Alternative" ? "alternative" : "element",
						},
						fix: fixRemoveNestedAlternative(patternContext, alternative),
						messageId: "remove",
					},
				];
			}

			function reportResult(result: Result, { stared }: FilterInfo) {
				let exp;
				if (stared === MaybeBool.true) {
					exp = " This ambiguity is likely to cause exponential backtracking.";
				} else if (stared === MaybeBool.maybe) {
					exp = " This ambiguity might cause exponential backtracking.";
				} else {
					exp = "";
				}

				const reportAlternative =
					result.type === "NestedSubset" || result.type === "PrefixNestedSubset"
						? result.nested
						: result.alternative;

				const loc = getPatternLocation(reportAlternative);

				const cap = hasSomeDescendant(
					reportAlternative,
					(d) => d.type === "CapturingGroup",
				)
					? " Careful! This alternative contains capturing groups which might be difficult to remove."
					: "";

				const others = mention(result.others.map((a) => a.raw).join("|"));

				const suggest = getSuggestions(result);

				switch (result.type) {
					case "Duplicate":
						context.report({
							data: { cap, exp },
							loc,
							messageId: "duplicate",
							node,
							suggest,
						});
						break;

					case "NestedSubset":
						context.report({
							data: {
								cap,
								exp,
								nested: mentionNested(result.nested),
								others,
								root: mention(result.alternative),
							},
							loc,
							messageId: "nestedSubset",
							node,
							suggest,
						});
						break;

					case "Overlap":
						context.report({
							data: {
								cap,
								exp,
								expr: mention(faToSource(result.overlap, flags)),
								others,
							},
							loc,
							messageId: "overlap",
							node,
							suggest,
						});
						break;

					case "PrefixNestedSubset":
						context.report({
							data: {
								cap,
								nested: mentionNested(result.nested),
								others,
								root: mention(result.alternative),
							},
							loc,
							messageId: "prefixNestedSubset",
							node,
							suggest,
						});
						break;

					case "PrefixSubset":
						context.report({
							data: { cap, others },
							loc,
							messageId: "prefixSubset",
							node,
							suggest,
						});
						break;

					case "Subset":
						context.report({
							data: { cap, exp, others },
							loc,
							messageId: "subset",
							node,
							suggest,
						});
						break;

					case "Superset":
						context.report({
							data: { cap, exp, others },
							loc,
							messageId: "superset",
							node,
							suggest,
						});
						break;

					default:
						assertNever(result);
				}
			}

			return {
				onAssertionEnter(aNode) {
					if (aNode.kind === "lookahead" || aNode.kind === "lookbehind") {
						verify(aNode);
					}
				},
				onCapturingGroupEnter: verify,
				onGroupEnter: verify,
				onPatternEnter: verify,
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
		});
	},
	meta: {
		defaultOptions: [
			{
				report: "trivial",
				reportExponentialBacktracking: "potential",
				reportUnreachable: "certain",
			},
		],
		docs: {
			description:
				"Disallow alternatives that overlap with or duplicate other alternatives.",
		},
		hasSuggestions: true,
		messages: {
			duplicate:
				"Unexpected duplicate alternative. This alternative can be removed.{{cap}}{{exp}}",
			nestedSubset:
				"Unexpected useless element. All paths of {{root}} that go through {{nested}} are a strict subset of {{others}}. This element can be removed.{{cap}}{{exp}}",
			overlap:
				"Unexpected overlap. This alternative overlaps with {{others}}. The overlap is {{expr}}.{{cap}}{{exp}}",
			prefixNestedSubset:
				"Unexpected useless element. All paths of {{root}} that go through {{nested}} are already covered by {{others}}. This element can be removed.{{cap}}",
			prefixSubset:
				"Unexpected useless alternative. This alternative is already covered by {{others}} and can be removed.{{cap}}",
			remove: "Remove the {{alternative}} {{type}}.",
			replaceRange: "Replace {{range}} with {{replacement}}.",

			subset:
				"Unexpected useless alternative. This alternative is a strict subset of {{others}} and can be removed.{{cap}}{{exp}}",
			superset:
				"Unexpected superset. This alternative is a superset of {{others}}. It might be possible to remove the other alternative(s).{{cap}}{{exp}}",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					report: {
						description: "Which kinds of overlaps to report.",
						enum: ["all", "trivial", "interesting"],
						type: "string",
					},
					reportExponentialBacktracking: {
						description:
							"Whether to report overlaps that the report option excludes, if they cause exponential backtracking.",
						enum: ["none", "certain", "potential"],
					},
					reportUnreachable: {
						description:
							"Whether to report alternatives that can't be reached in patterns that may only be used as part of another.",
						enum: ["certain", "potential"],
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-dupe-disjunctions",
});
