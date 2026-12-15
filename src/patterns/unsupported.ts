import type { AST } from "@eslint-community/regexpp";

import { visitRegExpAST } from "@eslint-community/regexpp";

/**
 * Finds why arkregex's `regex()` types reject a valid pattern, if they do.
 *
 * This doesn't include escapes, which can be rewritten.
 * It was measured by type checking against arkregex: see convert.test.ts.
 */
export function getUnsupportedSyntax(pattern: AST.Pattern, flags: string) {
	let unsupported: string | undefined;

	visitRegExpAST(pattern, {
		onAssertionEnter(node) {
			if (
				(node.kind === "end" || node.kind === "start") &&
				!isMultiline(node, flags) &&
				isMidPattern(node, node.kind === "start")
			) {
				unsupported ??= `${node.raw} in the middle of a pattern`;
			}
		},
		onBackreferenceEnter(node) {
			const groups = [node.resolved].flat();

			if (groups.some((group) => group.start > node.start)) {
				unsupported ??= "references to later groups";
			} else if (groups.some((group) => group.end > node.start)) {
				unsupported ??= "references to the group they're in";
			}
		},
		onCharacterClassEnter(node) {
			if (!node.negate && node.elements.length === 0) {
				unsupported ??= "empty character classes";
			} else if (node.unicodeSets && isDigitsClass(node)) {
				unsupported ??= "classes of only digit ranges with the v flag";
			}
		},
		onQuantifierEnter(node) {
			if (node.element.type === "Assertion") {
				unsupported ??= "quantified lookaheads";
			}
		},
	});

	return unsupported;
}

/** Whether a node's type is string, as opposed to something more specific. */
function infersString(node: AST.Element): boolean {
	switch (node.type) {
		case "CapturingGroup":
		case "Group":
			return node.alternatives.some(isString);

		case "CharacterClass":
			return (
				node.negate ||
				node.elements.some(
					(element) => element.type === "CharacterSet" && infersString(element),
				)
			);

		case "CharacterSet":
			return node.kind !== "digit" || node.negate;

		case "Quantifier":
			return node.max > 0 && infersString(node.element);

		default:
			return false;
	}
}

/** Whether another alternative's type is string, which hides that this one has an anchor. */
function isAbsorbed({ parent }: AST.Alternative) {
	return parent.type !== "Pattern" && parent.alternatives.some(isString);
}

function isDigitsClass(node: AST.CharacterClass) {
	return (
		!node.negate &&
		// Classes nested in others are accepted
		(node.parent.type === "Alternative" || node.parent.type === "Quantifier") &&
		node.elements.some((element) => element.type === "CharacterClassRange") &&
		node.elements.every((element) => {
			switch (element.type) {
				case "Character":
					return !/^\\[cux]/.test(element.raw);

				case "CharacterClassRange":
					return /^\d-\d$/.test(element.raw);

				case "CharacterSet":
					return element.raw === "\\d";

				default:
					return false;
			}
		})
	);
}

/** Whether something other than a zero-width check comes before a `^` or after a `$`. */
function isMidPattern(node: AST.Node, atStart: boolean): boolean {
	const { parent } = node;

	if (!parent) {
		return false;
	}

	switch (parent.type) {
		case "Alternative": {
			const index = parent.elements.indexOf(node as AST.Element);
			const siblings = atStart
				? parent.elements.slice(0, index)
				: parent.elements.slice(index + 1);

			return (
				siblings.some(occupiesPattern) ||
				(!isAbsorbed(parent) && isMidPattern(parent, atStart))
			);
		}

		case "Assertion":
			return false;

		case "Quantifier":
			return isRepeated(parent, atStart) || isMidPattern(parent, atStart);

		default:
			return isMidPattern(parent, atStart);
	}
}

function isMultiline(node: AST.Node, flags: string) {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent.type === "Group" && parent.modifiers) {
			if (parent.modifiers.add.multiline) {
				return true;
			}

			if (parent.modifiers.remove?.multiline) {
				return false;
			}
		}
	}

	return flags.includes("m");
}

function isRepeated({ max, min }: AST.Quantifier, atStart: boolean) {
	// Types only write out an unbounded repetition's required matches, then any string
	return max === Infinity ? min > (atStart ? 1 : 0) : max > 1;
}

/** Whether a node could match characters, or is itself an anchor. */
function isString({ elements }: AST.Alternative) {
	const matching = elements.filter((element) => element.type !== "Assertion");

	return matching.length > 0 && matching.every(infersString);
}

function occupiesPattern(node: AST.Element): boolean {
	switch (node.type) {
		case "Assertion":
			return node.kind === "end" || node.kind === "start";

		case "CapturingGroup":
		case "Group":
			return node.alternatives.some((alternative) =>
				alternative.elements.some(occupiesPattern),
			);

		case "Quantifier":
			return node.max > 0 && occupiesPattern(node.element);

		default:
			return true;
	}
}
