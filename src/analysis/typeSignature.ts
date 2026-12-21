import type { AST } from "@eslint-community/regexpp";

import { visitRegExpAST } from "@eslint-community/regexpp";

import { parsePattern } from "../patterns/parse.ts";

/**
 * How changing a pattern could change the types arkregex infers for it: those of what
 * it captures, or also those of what it matches, or neither. Patterns are compared by
 * what those types are made from. Changes to how characters are escaped, how lazy
 * quantifiers are, or how groups that don't capture are nested don't count, and nor
 * do classes arkregex gives the same types, as [0-9] and \d. Any other changes do,
 * even where arkregex gives the same types for both.
 */
export function getTypeChange(before: string, after: string, flags: string) {
	const beforeAst = parsePattern(before, flags);
	const afterAst = parsePattern(after, flags);

	if (!beforeAst || !afterAst) {
		return "matches";
	}

	if (
		describePattern(beforeAst, flags, false) ===
		describePattern(afterAst, flags, false)
	) {
		return undefined;
	}

	return describePattern(beforeAst, flags, true) ===
		describePattern(afterAst, flags, true)
		? "captures"
		: "matches";
}

/**
 * Describes a pattern, which can leave out which groups capture, as they don't change
 * the types of what it matches.
 */
function describeCharacter(character: AST.Character) {
	return `'${String(character.value)},`;
}

function describePattern(
	pattern: AST.Pattern,
	flags: string,
	matchesOnly: boolean,
) {
	// arkregex counts cased characters up to a limit, from where groups start, so
	// groups matter wherever case doesn't
	let keepsGroups = flags.includes("i");

	visitRegExpAST(pattern, {
		onGroupEnter(group) {
			keepsGroups ||= !!group.modifiers;
		},
	});

	function describeAlternatives(alternatives: AST.Alternative[]): string {
		return alternatives
			.map((alternative) => alternative.elements.map(describeElement).join(""))
			.join("|");
	}

	function describeElement(element: AST.Element): string {
		switch (element.type) {
			case "Assertion":
				return element.kind === "lookahead" || element.kind === "lookbehind"
					? `(${element.kind}${element.negate ? "!" : "="}${describeAlternatives(element.alternatives)})`
					: element.kind === "word"
						? `\\${element.negate ? "B" : "b"}`
						: element.kind;
			case "Backreference":
				return `\\k(${String(element.ref)})`;
			// arkregex types what quantified groups capture with what they match
			case "CapturingGroup":
				return matchesOnly && !isQuantified(element)
					? describeGroup(element)
					: `(capture ${element.name ?? ""}:${describeAlternatives(element.alternatives)})`;
			case "Character":
				return describeCharacter(element);
			case "CharacterClass":
				return describeClass(element);
			case "CharacterSet":
				return describeSet(element);
			case "ExpressionCharacterClass":
				return `(expression ${element.raw})`;
			// Groups that don't capture leave what's in them as it is, unless they modify
			// flags or hold alternatives
			case "Group":
				return element.modifiers
					? `(modifiers ${element.modifiers.raw}:${describeAlternatives(element.alternatives)})`
					: describeGroup(element);
			// Lazy and greedy quantifiers give the same types
			case "Quantifier":
				return `<${describeElement(element.element)}>{${String(element.min)},${String(element.max)}}`;
		}
	}

	function describeGroup(group: AST.CapturingGroup | AST.Group) {
		return group.alternatives.length === 1 && !keepsGroups
			? group.alternatives[0].elements.map(describeElement).join("")
			: `(${describeAlternatives(group.alternatives)})`;
	}

	return describeAlternatives(pattern.alternatives);
}

function isQuantified(node: AST.Node) {
	for (let current = node.parent; current; current = current.parent) {
		if (current.type === "Quantifier") {
			return true;
		}
	}

	return false;
}

/**
 * Classes give unions, so the order of what's in them doesn't matter, and arkregex
 * gives [0-9] the types \d has, [a-zA-Z0-9_] the types \w has, and [a] those a has.
 */
function describeClass(characterClass: AST.CharacterClass) {
	const elements = new Set<string>();

	for (const element of characterClass.elements) {
		switch (element.type) {
			case "Character":
				elements.add(describeCharacter(element));
				break;
			case "CharacterClassRange":
				elements.add(describeRange(element));
				break;
			case "CharacterSet":
				elements.add(describeSet(element));
				break;
			default:
				elements.add(`(${element.type} ${element.raw})`);
		}
	}

	const word = ["a-z", "A-Z", "0-9", "_"].map(describeRangeText);
	if (word.every((element) => elements.has(element))) {
		for (const element of word) {
			elements.delete(element);
		}

		elements.add("\\word");
	}

	if (elements.delete(describeRangeText("0-9"))) {
		elements.add("\\digit");
	}

	const [only] = elements;

	return !characterClass.negate && elements.size === 1 && only !== undefined
		? only
		: `[${characterClass.negate ? "^" : ""}${[...elements].sort().join("")}]`;
}

function describeRange(range: AST.CharacterClassRange) {
	return `${describeCharacter(range.min)}-${describeCharacter(range.max)}`;
}

/** Describes a range or character written as text, as in a-z or _. */
function describeRangeText(text: string) {
	const [min = "", max = min] = text.split("-");

	return min === max
		? `'${String(min.codePointAt(0))},`
		: `'${String(min.codePointAt(0))},-'${String(max.codePointAt(0))},`;
}

function describeSet(set: AST.CharacterSet) {
	switch (set.kind) {
		case "any":
			return ".";
		case "digit":
			return set.negate ? "\\digit negated" : "\\digit";
		case "property":
			return `\\p{${set.key}=${String(set.value)}${set.strings ? " strings" : ""}${set.negate ? " negated" : ""}}`;
		case "word":
			return set.negate ? "\\word negated" : "\\word";
		default:
			return `\\${set.kind}${set.negate ? " negated" : ""}`;
	}
}
