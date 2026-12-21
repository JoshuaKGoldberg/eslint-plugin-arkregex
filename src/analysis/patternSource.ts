import type { AST as RegexpAST } from "@eslint-community/regexpp";
import type { TSESLint, TSESTree } from "@typescript-eslint/utils";
import type { AST, Rule, SourceCode } from "eslint";
import type * as ESTree from "estree";
import type { Expression, Literal } from "estree";

import { visitRegExpAST } from "@eslint-community/regexpp";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import { hasSomeDescendant } from "regexp-ast-analysis";

import type { RegexCall } from "../arkregex/calls.ts";

import { unwrapTypes } from "../arkregex/calls.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import {
	convertPattern,
	isInClass,
	toStringContents,
} from "../patterns/convert.ts";
import { parsePattern } from "../patterns/parse.ts";
import {
	getStaticString,
	getTemplateElementRange,
	unwrapLooseTypes,
} from "../patterns/strings.ts";
import {
	getUnsupportedSyntax,
	hasZeroWidthSpaceInClass,
} from "../patterns/unsupported.ts";
import { hasTypeCaseMismatch } from "./caseVariation.ts";
import {
	astRangeToLocation,
	dereferenceOwnedVariable,
	getRawValueRange,
	getStringValueRange,
	isStringLiteral,
} from "./nodes.ts";
import { countSequenceSteps, maximumSequenceSteps } from "./sequenceSteps.ts";
import { hasStaleCaseFolding } from "./staleCaseFolding.ts";
import { hasStaleProperty } from "./staleProperties.ts";
import { parseFlags } from "./syntax.ts";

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

	remove(fixer: Rule.RuleFixer): null | Rule.Fix[] {
		return this.replace(fixer, "");
	}

	/** @returns The fix, or null if `regex()` wouldn't accept the changed pattern. */
	replace(fixer: Rule.RuleFixer, text: string): null | Rule.Fix[] {
		return this.#source.replaceAll(fixer, [{ range: this, text }]);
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
	#caseRisk: boolean | undefined;
	readonly #flags: string;
	#noStrictNullChecks: boolean | undefined;
	#reassigned: boolean | undefined;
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

	/** Whether `regex()` accepts the pattern with other flags, if it does now. */
	acceptsFlags(flags: string) {
		const rejections = this.#getRejections(this.value);

		return (
			this.#regexCall.as ||
			(this.#getRejections(this.value, flags).every((rejection) =>
				rejections.includes(rejection),
			) &&
				// i makes arkregex's types take a step for each character
				!this.deepens(this.value, flags))
		);
	}

	/**
	 * Whether a pattern could take arkregex's types more steps than TypeScript allows.
	 * The count is only an upper bound, so a pattern over the limit may already be at
	 * it, and any change that narrows its types could take it over, even one the count
	 * doesn't rise for. The exception is flags that don't change its types, as in
	 * removing m from the same pattern.
	 */
	deepens(pattern: string, flags: string) {
		const steps = this.#countSteps(pattern, flags);

		return (
			steps > maximumSequenceSteps &&
			!(
				pattern === this.value &&
				changesUntypedFlags(this.#flags, flags) &&
				steps <= this.#countSteps(this.value, this.#flags)
			)
		);
	}

	/** Whether a pattern or flags take more steps than this pattern does. */
	raisesSteps(pattern: string, flags: string) {
		return (
			this.#countSteps(pattern, flags) >
			this.#countSteps(this.value, this.#flags)
		);
	}

	#countSteps(pattern: string, flags: string) {
		const ast = parsePattern(pattern, flags);

		return ast ? countSequenceSteps(ast, flags) : 0;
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
			(!as && node.typeArguments) ||
			(pattern !== this.value && this.isReassigned())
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
	 * Whether the pattern uses a Unicode property that refa has out of date data for.
	 * Changes to it may rely on that data, so they're not made.
	 */
	#hasStaleProperty() {
		const ast = parsePattern(this.value, this.#flags);

		return !!ast && hasStaleProperty(ast);
	}

	/**
	 * Whether i, from the flags or (?i:), applies to characters whose cases edits
	 * could get wrong: ones arkregex's types leave some cases of out, such as ς for σ,
	 * which an edit could make the types exclude, and ones whose cases refa's
	 * Unicode data doesn't know, which edits that rely on it could change matches of.
	 */
	#findCaseRisk() {
		const ast = parsePattern(this.value, this.#flags);

		if (
			!ast ||
			(!this.#flags.includes("i") &&
				!hasSomeDescendant(
					ast,
					(node) => node.type === "Group" && !!node.modifiers?.add.ignoreCase,
				))
		) {
			return false;
		}

		const flags = parseFlags(`${this.#flags}i`);

		return hasTypeCaseMismatch(ast, flags) || hasStaleCaseFolding(ast, flags);
	}

	#hasCaseRisk() {
		this.#caseRisk ??= this.#findCaseRisk();
		return this.#caseRisk;
	}

	/**
	 * Whether an edit puts astral characters, such as 😀, where arkregex's types split
	 * them into their UTF-16 halves: under quantifiers, as 😀? is typed "\uD83D" | "😀",
	 * and in classes it lists, as [😀] is typed "\uD83D" | "\uDE00".
	 */
	#splitsAstral(changed: string) {
		// Whether a split shows in the types depends on what's around it, such as a
		// neighbor typed as string, or the i flag's limit on listed letters, so edits
		// that leave any are refused, as [b-b][a😀] becoming [b][a😀] would show one
		return getSplitAstral(changed, this.#flags).length > 0;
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

		if (
			!this.accepts(changed) ||
			this.#splitsAstral(changed) ||
			this.deepens(changed, this.#flags) ||
			this.#hasStaleProperty() ||
			this.#hasCaseRisk()
		) {
			return null;
		}

		const edits = replacements.map(({ range, text }) => ({
			node: range.node,
			range: range.range,
			text: range.toSource(text),
		}));

		if (!edits.every(({ node }) => this.#isValidAfter(node, edits))) {
			return null;
		}

		const fixes = edits.map(({ range, text }) =>
			fixer.replaceTextRange(range, text),
		);

		// arkregex only accepts ^ and $ at the ends, which is checked against this
		// pattern, so another fix in the same pass mustn't add one too, as in
		// (?<=^)\b(?<=^) becoming ^\b^. Fixes spanning the pattern don't overlap.
		// Likewise for patterns with astral characters, as fixes to [[😀]x[😁]] could
		// together make [😀x😁], which arkregex's types split into halves
		// And for edits that add steps for arkregex's types, which another edit's steps
		// could together take past TypeScript's limit
		if (
			countAnchors(changed, this.#flags) >
				countAnchors(this.value, this.#flags) ||
			hasAstral(changed, this.#flags) ||
			this.raisesSteps(changed, this.#flags)
		) {
			const [start, end] = getRange(this.node);
			fixes.push(
				fixer.insertTextBeforeRange([start, start], ""),
				fixer.insertTextAfterRange([end, end], ""),
			);
		}

		return fixes;
	}

	#getLiteralRange(range: PatternRange, exact: boolean) {
		const segments = this.#getSegments(range);
		const [segment] = segments;
		// as in "a" as const, but not "a" satisfies "a", which a fix would make an error
		const node =
			segment &&
			(unwrapLooseTypes(segment.node as never) as unknown as Expression);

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

		// An empty range can be at the end of one piece and the start of the next
		for (const { toSource, value, valueStart } of this.#getTextPieces(
			segment.node,
			0,
		) ?? []) {
			const start = segment.start + valueStart;

			if (
				start <= range.start &&
				range.end <= start + value.length &&
				this.value.slice(start, start + value.length) === value
			) {
				const astRange = toSource(
					range.start - start,
					range.end - start,
					exact,
				);

				if (astRange) {
					return astRange;
				}
			}
		}

		return undefined;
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
	#getRejections(pattern: string, flags = this.#flags) {
		const ast = parsePattern(pattern, flags);

		return [
			!ast && "invalid",
			ast && getUnsupportedSyntax(ast, flags),
			convertPattern(pattern, flags) !== pattern && "escapes",
			// arkregex's error messages end with one, so it thinks such a pattern is an error
			pattern.endsWith("\u200b") && "trailing zero-width space",
			// and it rejects one in a character class, which is checked on its own, as
			// getUnsupportedSyntax only finds one reason
			ast &&
				hasZeroWidthSpaceInClass(ast, flags) &&
				"zero-width space in a class",
			// Without strictNullChecks, arkregex rejects most character classes and
			// properties, though not in regex.as(). Each is its own rejection, so a
			// change may remove them but not add one more
			...(!this.#regexCall.as && ast && this.#lacksStrictNullChecks()
				? Array.from(
						{ length: countNullableSets(ast, flags) },
						(_, index) => `class without strictNullChecks ${String(index)}`,
					)
				: []),
		].filter(Boolean);
	}

	#getSegments(range: PatternRange) {
		// An empty range at the end of one segment is in it, as in the "a|" of "a|" + "|"
		if (range.start === range.end) {
			const segment = this.#segments.find(
				({ end, start }) => start <= range.start && range.end <= end,
			);

			return segment ? [segment] : [];
		}

		return this.#segments.filter(
			(segment) => segment.start < range.end && range.start < segment.end,
		);
	}

	/**
	 * Whether arkregex rejects character classes in this call, as regex() does without
	 * strictNullChecks, so advice to add one can't be followed.
	 */
	rejectsClasses() {
		return !this.#regexCall.as && this.#lacksStrictNullChecks();
	}

	/**
	 * Whether later assignments are checked against the type this call gives, as in
	 * let r = regex("a"); r = regex("b"), so changes that narrow it could break them.
	 */
	isReassigned() {
		this.#reassigned ??= isReassigned(this.#regexCall.node, this.#sourceCode);
		return this.#reassigned;
	}

	#lacksStrictNullChecks() {
		this.#noStrictNullChecks ??= lacksStrictNullChecksIn(this.#sourceCode);
		return this.#noStrictNullChecks;
	}
}

/**
 * Flattens binary + expressions into an array.
 *
 * This will automatically dereference owned constants.
 */
function countAnchors(pattern: string, flags: string) {
	let count = 0;
	const ast = parsePattern(pattern, flags);

	if (ast) {
		visitRegExpAST(ast, {
			onAssertionEnter(node) {
				if (
					(node.kind === "end" || node.kind === "start") &&
					!isInLookaround(node)
				) {
					count++;
				}
			},
		});
	}

	return count;
}

function flattenPlus(
	context: Rule.RuleContext,
	wrapped: Expression,
): Expression[] {
	// as in ("a" + "b") as string
	const node = unwrapLooseTypes(wrapped as never) as unknown as Expression;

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

	// The end of the text, for an empty range there
	indices.push(raw.length);

	let rawRangeStart = indices[start];
	let rawRangeEnd = indices[end - 1] + 1;

	// \r\n is one character, and so is a surrogate pair
	if (raw[rawRangeStart - 1] === "\r" && raw[rawRangeStart] === "\n") {
		rawRangeStart--;
	}

	if (isSurrogatePair(raw, rawRangeStart - 1)) {
		rawRangeStart--;
	}

	if (start === end) {
		return [rawStart + rawRangeStart, rawStart + rawRangeStart];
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

/** Whether a node is in a lookaround, where arkregex allows anchors anywhere. */
function isInLookaround(node: RegexpAST.Node) {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent.type === "Assertion") {
			return true;
		}
	}

	return false;
}

/**
 * Lists where astral characters are that arkregex's types split into UTF-16 halves:
 * quantifiers that apply to one, and classes with one that arkregex lists the
 * characters of. Without u or v, the engine splits them the same way.
 */
export function getSplitAstral(pattern: string, flags: string) {
	const found: string[] = [];

	if (!/[uv]/.test(flags) || !/[\uD800-\uDBFF]|\\u/.test(pattern)) {
		return found;
	}

	const ast = parsePattern(pattern, flags);

	if (ast) {
		visitRegExpAST(ast, {
			onCharacterClassEnter(node) {
				if (
					isListedClass(node) &&
					node.elements.some(
						(element) => element.type === "Character" && element.value > 0xffff,
					)
				) {
					found.push(`class ${node.raw}`);
				}
			},
			onCharacterEnter(node) {
				if (node.value > 0xffff && node.parent.type === "Quantifier") {
					found.push(`quantifier ${node.parent.raw}`);
				}
			},
		});
	}

	return found.sort();
}

/** Whether a pattern can have astral characters, written out or as \u escapes. */
function hasAstral(pattern: string, flags: string) {
	return /[uv]/.test(flags) && /[\uD800-\uDBFF]|\\u/.test(pattern);
}

/** Whether arkregex's types list a class's characters, rather than typing it as string. */
function isListedClass(node: RegexpAST.CharacterClass) {
	return (
		!node.negate &&
		node.parent.type !== "CharacterClass" &&
		node.parent.type !== "ClassIntersection" &&
		node.parent.type !== "ClassSubtraction" &&
		node.elements.every((element) => {
			switch (element.type) {
				case "Character":
					// It types classes with \x, \u and \c escapes as string
					return !/^\\[cux]/.test(element.raw);
				case "CharacterClassRange":
					return /^\d$/.test(element.min.raw) && /^\d$/.test(element.max.raw);
				case "CharacterSet":
					return element.kind === "digit" && !element.negate;
				default:
					return false;
			}
		})
	);
}

/**
 * Counts the parts of a pattern that arkregex rejects without strictNullChecks:
 * - Classes, apart from negated ones of only characters other than -, which may
 *   also be \d, \s and \w without u or v, but must be written as they are with u,
 *   apart from \]. With v, only [^] is left
 * - Properties
 * - Literal {s outside classes
 */
function countNullableSets(ast: RegexpAST.Pattern, flags: string) {
	let count = 0;

	function isAccepted(node: RegexpAST.CharacterClass) {
		if (!node.negate) {
			return false;
		}

		if (flags.includes("v")) {
			return node.elements.length === 0;
		}

		return node.elements.every((element) =>
			element.type === "Character"
				? element.value !== 0x2d &&
					(!flags.includes("u") ||
						!element.raw.startsWith("\\") ||
						element.raw === "\\]")
				: !flags.includes("u") &&
					element.type === "CharacterSet" &&
					element.kind !== "property",
		);
	}

	visitRegExpAST(ast, {
		onCharacterClassEnter(node) {
			if (!isAccepted(node)) {
				count++;
			}
		},
		onCharacterEnter(node) {
			if (node.raw === "{" && !isInClass(node)) {
				count++;
			}
		},
		onCharacterSetEnter(node) {
			if (node.kind === "property") {
				count++;
			}
		},
		onExpressionCharacterClassEnter() {
			count++;
		},
	});

	return count;
}

/** Whether flags only differ in ones that don't change arkregex's types, as i, u and v do. */
function changesUntypedFlags(before: string, after: string) {
	const typed = (flags: string) => flags.replaceAll(/[^iuv]/g, "");

	return typed(before) === typed(after);
}

/** Whether a value is given to a variable or field without a type that's written again. */
function isReassigned(
	call: TSESTree.Node,
	sourceCode: SourceCode,
	depth = 0,
): boolean {
	let node = call;
	let { parent } = node;

	while (
		parent?.type === AST_NODE_TYPES.AwaitExpression ||
		parent?.type === AST_NODE_TYPES.ChainExpression ||
		parent?.type === AST_NODE_TYPES.LogicalExpression ||
		parent?.type === AST_NODE_TYPES.TSNonNullExpression ||
		parent?.type === AST_NODE_TYPES.TSSatisfiesExpression ||
		(parent?.type === AST_NODE_TYPES.SequenceExpression &&
			parent.expressions.at(-1) === node) ||
		(parent?.type === AST_NODE_TYPES.ConditionalExpression &&
			parent.test !== node)
	) {
		node = parent;
		parent = node.parent;
	}

	// Defaults, as in (pattern = regex("a")) => …, take the type the same way
	if (parent?.type === AST_NODE_TYPES.AssignmentPattern) {
		return parent.right === node;
	}

	if (
		parent?.type === AST_NODE_TYPES.VariableDeclarator &&
		parent.init === node &&
		!parent.id.typeAnnotation
	) {
		const { id } = parent;
		const declaration = parent.parent;
		const constant =
			declaration.kind === "const" ||
			declaration.kind === "using" ||
			declaration.kind === "await using";

		// Namespaces' lets can be written from outside, as in N.r = …
		if (
			!constant &&
			declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration
		) {
			return true;
		}

		return sourceCode
			.getDeclaredVariables(parent as unknown as ESTree.Node)
			.some((variable) =>
				variable.references.some((reference) => {
					const identifier = reference.identifier as unknown as TSESTree.Node;
					if (identifier === id) {
						return false;
					}

					// Writes, or copies that take its type, as in let other = it, and
					// types of it, as in const other: typeof it = …
					return (
						(!constant && reference.isWrite()) ||
						identifier.parent?.type === AST_NODE_TYPES.TSTypeQuery ||
						(depth < 4 &&
							reference.isRead() &&
							isReassigned(identifier, sourceCode, depth + 1))
					);
				}),
			);
	}

	if (
		(parent?.type === AST_NODE_TYPES.AccessorProperty ||
			parent?.type === AST_NODE_TYPES.PropertyDefinition) &&
		parent.value === node &&
		!parent.typeAnnotation
	) {
		const { key } = parent;

		// Without a name it can't be found, so it might be written anywhere, as can
		// fields of exported classes, in other files, apart from #private ones
		if (
			parent.computed ||
			(key.type !== AST_NODE_TYPES.Identifier &&
				key.type !== AST_NODE_TYPES.PrivateIdentifier) ||
			(key.type !== AST_NODE_TYPES.PrivateIdentifier &&
				isExportedClass(parent.parent.parent, sourceCode))
		) {
			return true;
		}

		// Readonly fields can still be written in constructors
		const written = getWrittenMembers(sourceCode);

		return written.has(key.name) || written.has(anyMember);
	}

	return false;
}

const anyMember = Symbol("any member");
const writtenMembers = new WeakMap<
	SourceCode,
	Set<string | typeof anyMember>
>();

/**
 * Finds the names of members assigned anywhere in a file, as in this.r = …, with
 * anyMember for ones that could be any, as in this[key] = ….
 */
function getStaticName(node: TSESTree.MemberExpression) {
	return !node.computed && node.property.type === AST_NODE_TYPES.Identifier
		? node.property.name
		: undefined;
}

function getWrittenMembers(sourceCode: SourceCode) {
	let written = writtenMembers.get(sourceCode);
	if (written) {
		return written;
	}

	const names = new Set<string | typeof anyMember>();

	function addTarget(target: null | TSESTree.Node | undefined): void {
		switch (target?.type) {
			case AST_NODE_TYPES.ArrayPattern:
				target.elements.forEach(addTarget);
				break;
			case AST_NODE_TYPES.AssignmentPattern:
				addTarget(target.left);
				break;
			case AST_NODE_TYPES.MemberExpression: {
				const { property } = target;
				if (
					!target.computed &&
					(property.type === AST_NODE_TYPES.Identifier ||
						property.type === AST_NODE_TYPES.PrivateIdentifier)
				) {
					names.add(property.name);
				} else if (
					property.type === AST_NODE_TYPES.Literal &&
					typeof property.value === "string"
				) {
					names.add(property.value);
				} else {
					names.add(anyMember);
				}

				break;
			}
			case AST_NODE_TYPES.ObjectPattern:
				for (const property of target.properties) {
					addTarget(
						property.type === AST_NODE_TYPES.Property
							? property.value
							: property.argument,
					);
				}

				break;
			case AST_NODE_TYPES.RestElement:
				addTarget(target.argument);
				break;
			case AST_NODE_TYPES.TSAsExpression:
			case AST_NODE_TYPES.TSNonNullExpression:
			case AST_NODE_TYPES.TSSatisfiesExpression:
			case AST_NODE_TYPES.TSTypeAssertion:
				addTarget(target.expression);
				break;
		}
	}

	function visit(node: TSESTree.Node) {
		switch (node.type) {
			case AST_NODE_TYPES.AssignmentExpression:
				addTarget(node.left);
				break;
			// Object.assign(this, …) can write any of them
			case AST_NODE_TYPES.CallExpression:
				if (
					node.callee.type === AST_NODE_TYPES.MemberExpression &&
					node.callee.object.type === AST_NODE_TYPES.Identifier &&
					node.callee.object.name === "Object" &&
					getStaticName(node.callee) === "assign"
				) {
					names.add(anyMember);
				}

				break;
			// Subclasses' fields override their bases'
			case AST_NODE_TYPES.ClassBody:
				if (node.parent.superClass) {
					for (const member of node.body) {
						if (
							(member.type === AST_NODE_TYPES.AccessorProperty ||
								member.type === AST_NODE_TYPES.PropertyDefinition) &&
							!member.computed &&
							member.key.type === AST_NODE_TYPES.Identifier
						) {
							names.add(member.key.name);
						}
					}
				}

				break;
			case AST_NODE_TYPES.ForInStatement:
			case AST_NODE_TYPES.ForOfStatement:
				addTarget(node.left);
				break;
			// Types of fields take theirs, as in const other: C["r"] = …
			case AST_NODE_TYPES.TSIndexedAccessType:
				names.add(
					node.indexType.type === AST_NODE_TYPES.TSLiteralType &&
						node.indexType.literal.type === AST_NODE_TYPES.Literal &&
						typeof node.indexType.literal.value === "string"
						? node.indexType.literal.value
						: anyMember,
				);
				break;
			case AST_NODE_TYPES.UpdateExpression:
				addTarget(node.argument);
				break;
		}

		for (const key of sourceCode.visitorKeys[node.type] ?? []) {
			for (const child of [
				(node as unknown as Record<string, unknown>)[key],
			].flat()) {
				if (isNode(child)) {
					visit(child);
				}
			}
		}
	}

	visit(sourceCode.ast as unknown as TSESTree.Node);
	written = names;
	writtenMembers.set(sourceCode, written);

	return written;
}

/**
 * Whether other files could reach a class's fields: if it's exported in any way,
 * or another class extends it, which could be exported.
 */
function isExportedClass(node: TSESTree.Node, sourceCode: SourceCode) {
	const { parent } = node;

	if (
		parent?.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
		parent?.type === AST_NODE_TYPES.ExportNamedDeclaration
	) {
		return true;
	}

	const declared =
		node.type === AST_NODE_TYPES.ClassDeclaration
			? node
			: parent?.type === AST_NODE_TYPES.VariableDeclarator
				? parent
				: undefined;

	// Class expressions written elsewhere, as in f(class { … }), can't be followed
	if (!declared) {
		return true;
	}

	if (
		declared.type === AST_NODE_TYPES.VariableDeclarator &&
		declared.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration
	) {
		return true;
	}

	return sourceCode
		.getDeclaredVariables(declared as unknown as ESTree.Node)
		.some((variable) =>
			variable.references.some((reference) => {
				const { parent: user } =
					reference.identifier as unknown as TSESTree.Node;

				return (
					user?.type === AST_NODE_TYPES.ExportDefaultDeclaration ||
					user?.type === AST_NODE_TYPES.ExportSpecifier ||
					((user?.type === AST_NODE_TYPES.ClassDeclaration ||
						user?.type === AST_NODE_TYPES.ClassExpression) &&
						user.superClass === (reference.identifier as unknown))
				);
			}),
		);
}

function isNode(value: unknown): value is TSESTree.Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { type?: unknown }).type === "string"
	);
}
