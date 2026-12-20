import type { AST as RegExpAST } from "@eslint-community/regexpp";
import type { AST, Rule, SourceCode } from "eslint";
import type { Expression, Literal } from "estree";

import {
	AST_NODE_TYPES,
	type TSESLint,
	type TSESTree,
} from "@typescript-eslint/utils";
import { hasSomeDescendant } from "regexp-ast-analysis";

import type { RegexCall } from "../arkregex/calls.ts";

import { unwrapTypes } from "../arkregex/calls.ts";
import { convertPattern, toStringContents } from "../patterns/convert.ts";
import { parsePattern } from "../patterns/parse.ts";
import {
	getStaticString,
	getTemplateElementRange,
} from "../patterns/strings.ts";
import { getUnsupportedSyntax } from "../patterns/unsupported.ts";
import {
	astRangeToLocation,
	dereferenceOwnedVariable,
	getRawValueRange,
	getStringValueRange,
	isStringLiteral,
} from "./nodes.ts";

/** The range of a node/construct within a pattern. */
export interface PatternRange {
	readonly end: number;
	readonly start: number;
}

/** Text in a string or template, rather than in an expression. */
interface TextPiece {
	/** Finds where part of the value is written in the source code. */
	toSource: (start: number, end: number, exact: boolean) => AST.Range | null;
	value: string;
	/** Where the value starts in the value of the segment it's in. */
	valueStart: number;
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
class PatternReplaceRange {
	/** Where this is in the pattern, as opposed to in the source code. */
	readonly node: Literal;
	readonly patternRange: PatternRange;
	readonly range: AST.Range;
	readonly #source: PatternSource;

	constructor(
		source: PatternSource,
		node: Literal,
		range: AST.Range,
		patternRange: PatternRange,
	) {
		this.#source = source;
		this.node = node;
		this.range = range;
		this.patternRange = patternRange;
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
		const quote = this.node.raw?.[0] ?? '"';

		return toStringContents(text, quote);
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

	/** Whether `regex()` accepts the pattern with part of it replaced, if it does now. */
	acceptsReplacement({ end, start }: PatternRange, text: string) {
		const rejections = this.#getRejections(this.value);

		return this.#getRejections(
			this.value.slice(0, start) + text + this.value.slice(end),
		).every((rejection) => rejections.includes(rejection));
	}

	/**
	 * Whether a pattern can be changed to another one that means the same.
	 * That isn't the case if arkregex's types would then reject it or be wrong.
	 */
	accepts(pattern: string) {
		const { as, node } = this.#regexCall;

		if (
			!parsePattern(pattern, this.#flags) ||
			// regex<"a">("a") would no longer match its type argument
			(!as && node.typeArguments)
		) {
			return false;
		}

		return as
			? // The types of groups and flags would have to change too
				(node.typeArguments?.params.length ?? 0) < 2
			: this.#getRejections(pattern).every((rejection) =>
					this.#getRejections(this.value).includes(rejection),
				);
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
		const writtenRange = this.#getWrittenRange(range, false);
		if (writtenRange) {
			return writtenRange;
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

	/**
	 * Returns the source code that writes exactly the given pattern range, such as `\\t` for a tab,
	 * if it comes from one string literal or template literal without expressions.
	 */
	getReplaceRange(range: PatternRange) {
		const literalRange = this.#getLiteralRange(range, true);

		// Fixes only write string literals
		return literalRange?.node.type === "Literal"
			? new PatternReplaceRange(
					this,
					literalRange.node,
					literalRange.astRange,
					range,
				)
			: undefined;
	}

	getSourceText(range: PatternRange) {
		const writtenRange = this.#getWrittenRange(range, true);

		return writtenRange && this.#sourceCode.text.slice(...writtenRange);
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

		if (!this.accepts(changed)) {
			return null;
		}

		const edits = replacements.map(({ range, text }) => ({
			node: range.node,
			range: range.range,
			text: range.toSource(text),
		}));

		return edits.every(({ node }) => this.#isValidAfter(node, edits))
			? edits.map(({ range, text }) => fixer.replaceTextRange(range, text))
			: null;
	}

	#getLiteralRange(range: PatternRange, exact: boolean) {
		const segments = this.#getSegments(range);
		const [segment] = segments;
		// as in "a" as const, but not "a" satisfies "a", which a fix would make an error
		const node = segment && unwrapLooseTypes(segment.node);

		if (
			segments.length !== 1 ||
			!isStringLiteral(node) ||
			segment.start > range.start ||
			segment.end < range.end
		) {
			return undefined;
		}

		const astRange = getStringValueRange(
			this.#sourceCode,
			node,
			range.start - segment.start,
			range.end - segment.start,
			exact,
		);

		return astRange ? { astRange, node } : undefined;
	}

	/**
	 * Finds where part of the pattern is written: in a string, a template, even with
	 * expressions, a String.raw template, or one in a TypeScript wrapper such as "a" as const.
	 */
	#getWrittenRange(range: PatternRange, exact: boolean) {
		const segments = this.#getSegments(range);
		const [segment] = segments;

		if (
			segments.length !== 1 ||
			segment.start > range.start ||
			segment.end < range.end
		) {
			return undefined;
		}

		const pieces = this.#getTextPieces(segment.node, 0);
		const piece = pieces?.find(
			({ value, valueStart }) =>
				segment.start + valueStart <= range.start &&
				range.end <= segment.start + valueStart + value.length &&
				this.value.slice(
					segment.start + valueStart,
					segment.start + valueStart + value.length,
				) === value,
		);

		return (
			piece?.toSource(
				range.start - segment.start - piece.valueStart,
				range.end - segment.start - piece.valueStart,
				exact,
			) ?? undefined
		);
	}

	/**
	 * Finds the parts of a string or template that are written as text, rather than as
	 * expressions, and how to find where part of their values is written.
	 */
	#getTextPieces(
		wrapped: Expression,
		valueStart: number,
	): TextPiece[] | undefined {
		const { text } = this.#sourceCode;
		// as in "a" as const
		const node = unwrapTypes(wrapped as never) as unknown as Expression;

		if (isStringLiteral(node)) {
			const [start, end] = getRange(node);
			const raw = text.slice(start + 1, end - 1);

			return [
				{
					toSource: (from, to, exact) =>
						getRawValueRange(raw, start + 1, node.value, from, to, exact),
					value: node.value,
					valueStart,
				},
			];
		}

		const cooked = node.type === "TemplateLiteral";
		const template =
			node.type === "TaggedTemplateExpression" &&
			getStaticString(node as never, this.#sourceCode as never) !== undefined
				? node.quasi
				: cooked
					? node
					: undefined;

		if (!template) {
			return undefined;
		}

		const pieces: TextPiece[] = [];

		for (const [index, quasi] of template.quasis.entries()) {
			const [rawStart, rawEnd] = getTemplateElementRange(
				quasi as never,
				this.#sourceCode as unknown as TSESLint.SourceCode,
			);
			const raw = text.slice(rawStart, rawEnd);
			const value = cooked
				? quasi.value.cooked
				: raw.replaceAll(/\r\n?/g, "\n");

			if (value == null) {
				return undefined;
			}

			pieces.push({
				toSource: cooked
					? (from, to, exact) =>
							getRawValueRange(raw, rawStart, value, from, to, exact, true)
					: (from, to) => getRawTemplateRange(raw, rawStart, from, to),
				value,
				valueStart,
			});
			valueStart += value.length;

			const expression = template.expressions.at(index);

			if (expression) {
				const expressionValue = getStaticString(
					expression as never,
					this.#sourceCode as unknown as TSESLint.SourceCode,
				);

				if (expressionValue === undefined) {
					return undefined;
				}

				// as in `a${"b"}`
				pieces.push(...(this.#getTextPieces(expression, valueStart) ?? []));
				valueStart += expressionValue.length;
			}
		}

		return pieces;
	}

	/**
	 * Whether a string literal is still valid code after edits. They can make an escape
	 * before them invalid, as when "\\0(?:1)" becomes "\\01", an octal escape.
	 */
	#isValidAfter(
		node: Literal,
		edits: readonly { node: Literal; range: AST.Range; text: string }[],
	) {
		const [start, end] = getRange(node);
		let text = this.#sourceCode.text.slice(start, end);

		for (const edit of edits
			.filter((edit) => edit.node === node)
			.toSorted((a, b) => b.range[0] - a.range[0])) {
			text =
				text.slice(0, edit.range[0] - start) +
				edit.text +
				text.slice(edit.range[1] - start);
		}

		return !/(?<!\\)(?:\\\\)*\\0\d/.test(text);
	}

	/** Finds why `regex()` may reject a pattern. That can include reasons it wouldn't. */
	#getRejections(pattern: string) {
		const ast = parsePattern(pattern, this.#flags);

		return [
			!ast && "invalid",
			ast && getUnsupportedSyntax(ast, this.#flags),
			convertPattern(pattern, this.#flags) !== pattern && "escapes",
			// arkregex's error messages end with one, so it thinks such a pattern is an error
			pattern.endsWith("\u200b") && "trailing zero-width space",
			// and it rejects one in a character class
			ast &&
				hasZeroWidthSpaceInClass(ast, this.#flags) &&
				"zero-width space in a class",
		].filter(Boolean);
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
	wrapped: Expression,
): Expression[] {
	// as in ("a" + "b") as string
	const node = unwrapLooseTypes(wrapped);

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

function hasZeroWidthSpaceInClass(pattern: RegExpAST.Pattern, flags: string) {
	return hasSomeDescendant(pattern, (node) => {
		// as in [\u200b] or [\\\u200b], but not [\\u200b]
		if (node.type !== "Character" || !/^\\?\u200b$/.test(node.raw)) {
			return false;
		}

		let outer:
			RegExpAST.CharacterClass | RegExpAST.ExpressionCharacterClass | undefined;

		for (
			let parent: null | RegExpAST.Node = node.parent;
			parent;
			parent = parent.parent
		) {
			switch (parent.type) {
				case "CharacterClass":
				case "ExpressionCharacterClass":
					outer = parent;
					break;
				// arkregex doesn't check what's in \q{}
				case "ClassStringDisjunction":
					return false;
			}
		}

		if (!outer?.negate || flags.includes("v")) {
			return !!outer;
		}

		// arkregex only reads a negated class without v if it has ranges, or escapes with u
		const body = outer.raw.slice(2, -1);

		// arkregex accepts \] there, as in [^\u200b\]] with u
		return body.includes("-") || (flags.includes("u") && /\\(?!\])/.test(body));
	});
}

/**
 * Finds where part of a String.raw template's value is written. Its value is what's
 * written, apart from line breaks, which are always \n.
 */
function getRawTemplateRange(
	raw: string,
	rawStart: number,
	start: number,
	end: number,
): AST.Range {
	// Where each character of the value is written
	const indices: number[] = [];

	for (let index = 0; index < raw.length; index++) {
		if (!(raw[index] === "\r" && raw[index + 1] === "\n")) {
			indices.push(index);
		}
	}

	let rawRangeStart = indices[start];
	let rawRangeEnd = indices[end - 1] + 1;

	// \r\n is one character, and so is a surrogate pair
	if (raw[rawRangeStart - 1] === "\r" && raw[rawRangeStart] === "\n") {
		rawRangeStart--;
	}

	if (isSurrogatePair(raw, rawRangeStart - 1)) {
		rawRangeStart--;
	}

	if (isSurrogatePair(raw, rawRangeEnd - 1)) {
		rawRangeEnd++;
	}

	return [rawStart + rawRangeStart, rawStart + rawRangeEnd];
}

function isSurrogatePair(text: string, index: number) {
	return (
		/[\ud800-\udbff]/.test(text[index] ?? "") &&
		/[\udc00-\udfff]/.test(text[index + 1] ?? "")
	);
}

/** Unwraps TypeScript wrappers that don't need the string to stay the same, as in "a" as const. */
function unwrapLooseTypes(node: Expression): Expression {
	const wrapper = node as unknown as TSESTree.Node;

	if (wrapper.type === AST_NODE_TYPES.TSNonNullExpression) {
		return unwrapLooseTypes(wrapper.expression as unknown as Expression);
	}

	if (
		wrapper.type !== AST_NODE_TYPES.TSAsExpression &&
		wrapper.type !== AST_NODE_TYPES.TSSatisfiesExpression &&
		wrapper.type !== AST_NODE_TYPES.TSTypeAssertion
	) {
		return node;
	}

	const type = wrapper.typeAnnotation;
	const loose =
		type.type === AST_NODE_TYPES.TSAnyKeyword ||
		type.type === AST_NODE_TYPES.TSStringKeyword ||
		type.type === AST_NODE_TYPES.TSUnknownKeyword ||
		(type.type === AST_NODE_TYPES.TSTypeReference &&
			type.typeName.type === AST_NODE_TYPES.Identifier &&
			type.typeName.name === "const");

	return loose
		? unwrapLooseTypes(wrapper.expression as unknown as Expression)
		: node;
}
