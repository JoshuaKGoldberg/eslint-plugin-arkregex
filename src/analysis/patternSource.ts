import type { TSESLint } from "@typescript-eslint/utils";
import type { AST, Rule, SourceCode } from "eslint";
import type { Expression, Literal } from "estree";

import type { RegexCall } from "../arkregex/calls.ts";

import { convertPattern } from "../patterns/convert.ts";
import { parsePattern } from "../patterns/parse.ts";
import { getStaticString } from "../patterns/strings.ts";
import { getUnsupportedSyntax } from "../patterns/unsupported.ts";
import {
	astRangeToLocation,
	dereferenceOwnedVariable,
	getStringValueRange,
	isStringLiteral,
} from "./nodes.ts";

/** The range of a node/construct within a pattern. */
export interface PatternRange {
	readonly end: number;
	readonly start: number;
}

/** A part of a pattern, such as one side of a `+`. */
interface PatternSegment extends PatternRange {
	node: Expression;
}

/** A change to part of a pattern. */
interface Replacement {
	range: PatternReplaceRange;
	text: string;
}

/** A range in source code that can be edited. */
export class PatternReplaceRange {
	/** Where this is in the pattern, as opposed to in the source code. */
	readonly patternRange: PatternRange;
	readonly range: AST.Range;
	readonly #node: Literal;
	readonly #source: PatternSource;

	constructor(
		source: PatternSource,
		node: Literal,
		range: AST.Range,
		patternRange: PatternRange,
	) {
		this.#source = source;
		this.#node = node;
		this.range = range;
		this.patternRange = patternRange;
	}

	getAstLocation(sourceCode: SourceCode): AST.SourceLocation {
		return astRangeToLocation(sourceCode, this.range);
	}

	remove(fixer: Rule.RuleFixer): null | Rule.Fix {
		return this.replace(fixer, "");
	}

	/** @returns The fix, or null if `regex()` wouldn't accept the changed pattern. */
	replace(fixer: Rule.RuleFixer, text: string): null | Rule.Fix {
		return this.#source.replaceAll(fixer, [{ range: this, text }])?.[0] ?? null;
	}

	/** Writes text as part of the string literal this range is in. */
	toSource(text: string) {
		const quote = this.#node.raw?.[0] ?? '"';

		return text
			.replaceAll("\\", "\\\\")
			.replaceAll("\n", "\\n")
			.replaceAll("\r", "\\r")
			.replaceAll("\t", "\\t")
			.replaceAll("\v", "\\v")
			.replaceAll("\f", "\\f")
			.replaceAll(quote, `\\${quote}`);
	}

	/** Combines this with another range in the same string literal, if they're next to each other. */
	union(other: PatternReplaceRange) {
		return this.#node === other.#node &&
			this.range[0] <= other.range[1] &&
			other.range[0] <= this.range[1]
			? new PatternReplaceRange(
					this.#source,
					this.#node,
					[
						Math.min(this.range[0], other.range[0]),
						Math.max(this.range[1], other.range[1]),
					],
					{
						end: Math.max(this.patternRange.end, other.patternRange.end),
						start: Math.min(this.patternRange.start, other.patternRange.start),
					},
				)
			: undefined;
	}
}

/** Maps between a pattern and the source code of the strings it's written as. */
export class PatternSource {
	readonly node: Expression;
	readonly value: string;
	readonly #flags: string;
	readonly #regexCall: RegexCall;
	readonly #segments: readonly PatternSegment[];
	readonly #sourceCode: SourceCode;

	private constructor(
		sourceCode: SourceCode,
		regexCall: RegexCall,
		node: Expression,
		flags: string,
		value: string,
		segments: readonly PatternSegment[],
	) {
		this.#sourceCode = sourceCode;
		this.#regexCall = regexCall;
		this.#flags = flags;
		this.node = node;
		this.value = value;
		this.#segments = segments;
	}

	static fromExpression(
		context: Rule.RuleContext,
		regexCall: RegexCall,
		expression: Expression,
		flags: string,
	) {
		const { sourceCode } = context;
		const node = dereferenceOwnedVariable(context, expression);
		const segments: PatternSegment[] = [];
		let value = "";

		for (const part of flattenPlus(context, node)) {
			const partValue = getStaticString(
				part as never,
				sourceCode as unknown as TSESLint.SourceCode,
			);

			if (partValue === undefined) {
				return undefined;
			}

			segments.push({
				end: value.length + partValue.length,
				node: part,
				start: value.length,
			});
			value += partValue;
		}

		return new PatternSource(
			sourceCode,
			regexCall,
			node,
			flags,
			value,
			segments,
		);
	}

	/**
	 * Whether a pattern can be changed to another one that means the same.
	 * That isn't the case if arkregex's types would then reject it or be wrong.
	 */
	accepts(pattern: string) {
		const { as, node } = this.#regexCall;

		if (!parsePattern(pattern, this.#flags)) {
			return false;
		}

		return as
			? // The types of groups and flags would have to change too
				(node.typeArguments?.params.length ?? 0) < 2
			: isAccepted(pattern, this.#flags) ||
					!isAccepted(this.value, this.#flags);
	}

	/**
	 * Returns an approximate AST source location for the given pattern range.
	 *
	 * DO NOT use this in fixes to edit source code. Use
	 * {@link PatternSource.getReplaceRange} instead.
	 */
	getAstLocation(range: PatternRange): AST.SourceLocation {
		return astRangeToLocation(this.#sourceCode, this.getAstRange(range));
	}

	getAstRange(range: PatternRange): AST.Range {
		const exact = this.getReplaceRange(range);
		if (exact) {
			return exact.range;
		}

		const ranges = this.#getSegments(range).map(({ node }) => getRange(node));

		// The range comes from multiple strings, or one that isn't a literal
		return ranges.length
			? [
					Math.min(...ranges.map(([start]) => start)),
					Math.max(...ranges.map(([, end]) => end)),
				]
			: getRange(this.node);
	}

	getReplaceRange(range: PatternRange) {
		const segments = this.#getSegments(range);
		const [segment] = segments;

		if (
			segments.length !== 1 ||
			!isStringLiteral(segment.node) ||
			segment.start > range.start ||
			segment.end < range.end
		) {
			return undefined;
		}

		const astRange = getStringValueRange(
			this.#sourceCode,
			segment.node,
			range.start - segment.start,
			range.end - segment.start,
		);

		return astRange
			? new PatternReplaceRange(this, segment.node, astRange, range)
			: undefined;
	}

	/** @returns The fixes, or null if `regex()` wouldn't accept the changed pattern. */
	replaceAll(
		fixer: Rule.RuleFixer,
		replacements: Replacement[],
	): null | Rule.Fix[] {
		let changed = this.value;

		for (const { range, text } of replacements.toSorted(
			(a, b) => b.range.patternRange.start - a.range.patternRange.start,
		)) {
			changed =
				changed.slice(0, range.patternRange.start) +
				text +
				changed.slice(range.patternRange.end);
		}

		return this.accepts(changed)
			? replacements.map(({ range, text }) =>
					fixer.replaceTextRange(range.range, range.toSource(text)),
				)
			: null;
	}

	#getSegments(range: PatternRange) {
		return this.#segments.filter(
			(segment) => segment.start < range.end && range.start < segment.end,
		);
	}
}

/**
 * Flattens binary + expressions into an array.
 *
 * This will automatically dereference owned constants.
 */
function flattenPlus(
	context: Rule.RuleContext,
	node: Expression,
): Expression[] {
	if (
		node.type === "BinaryExpression" &&
		node.operator === "+" &&
		node.left.type !== "PrivateIdentifier"
	) {
		return [
			...flattenPlus(context, node.left),
			...flattenPlus(context, node.right),
		];
	}

	const dereferenced = dereferenceOwnedVariable(context, node);

	return dereferenced === node ? [node] : flattenPlus(context, dereferenced);
}

function getRange(node: Expression) {
	return node.range as AST.Range;
}

function isAccepted(pattern: string, flags: string) {
	const ast = parsePattern(pattern, flags);

	return (
		!!ast &&
		!getUnsupportedSyntax(ast, flags) &&
		convertPattern(pattern, flags) === pattern
	);
}
