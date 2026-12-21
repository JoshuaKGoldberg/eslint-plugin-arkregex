import type { AST } from "@eslint-community/regexpp";

import { parsePattern } from "../patterns/parse.ts";

/**
 * Whether changing a pattern could change the types arkregex infers for it.
 * Patterns are compared by what those types are made from, so changes such as to how
 * characters are escaped, how lazy quantifiers are, or how groups that don't capture
 * are nested don't count, but any to characters, classes, quantifiers, groups that
 * capture, or assertions do, even where arkregex gives the same types for both.
 */
export function changesTypes(before: string, after: string, flags: string) {
	const beforeAst = parsePattern(before, flags);
	const afterAst = parsePattern(after, flags);

	return (
		!beforeAst ||
		!afterAst ||
		describeAlternatives(beforeAst.alternatives) !==
			describeAlternatives(afterAst.alternatives)
	);
}

function describeAlternatives(alternatives: AST.Alternative[]): string {
	return alternatives
		.map((alternative) => alternative.elements.map(describeElement).join(""))
		.join("|");
}

function describeCharacter(character: AST.Character) {
	return `'${String(character.value)},`;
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
		case "CapturingGroup":
			return `(capture ${element.name ?? ""}:${describeAlternatives(element.alternatives)})`;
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
				: element.alternatives.length === 1
					? element.alternatives[0].elements.map(describeElement).join("")
					: `(${describeAlternatives(element.alternatives)})`;
		// Lazy and greedy quantifiers give the same types
		case "Quantifier":
			return `<${describeElement(element.element)}>{${String(element.min)},${String(element.max)}}`;
	}
}

/** Classes give unions, so the order of what's in them doesn't matter. */
function describeClass(characterClass: AST.CharacterClass) {
	const elements = new Set<string>();

	for (const element of characterClass.elements) {
		switch (element.type) {
			case "Character":
				elements.add(describeCharacter(element));
				break;
			case "CharacterClassRange":
				elements.add(
					`${describeCharacter(element.min)}-${describeCharacter(element.max)}`,
				);
				break;
			case "CharacterSet":
				elements.add(describeSet(element));
				break;
			default:
				elements.add(`(${element.type} ${element.raw})`);
		}
	}

	return `[${characterClass.negate ? "^" : ""}${[...elements].sort().join("")}]`;
}

function describeSet(set: AST.CharacterSet) {
	switch (set.kind) {
		case "any":
			return ".";
		case "property":
			return `\\p{${set.key}=${String(set.value)}${set.strings ? " strings" : ""}${set.negate ? " negated" : ""}}`;
		default:
			return `\\${set.kind}${set.negate ? " negated" : ""}`;
	}
}
