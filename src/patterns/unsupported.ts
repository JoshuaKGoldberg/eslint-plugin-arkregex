import type { AST } from "@eslint-community/regexpp";

import { visitRegExpAST } from "@eslint-community/regexpp";
import { hasSomeDescendant } from "regexp-ast-analysis";

/**
 * Finds why arkregex's `regex()` types may reject a valid pattern, if they would.
 * Uncommon uses of anchors can be reported even though they'd be accepted.
 *
 * This doesn't include escapes, which can be rewritten.
 * It was measured by type checking against arkregex: see arkregex.test.ts.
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
			// arkregex accepts empty classes nested in others, as in [a[]] with v
			if (
				!node.negate &&
				node.elements.length === 0 &&
				node.parent.type !== "CharacterClass" &&
				node.parent.type !== "ClassIntersection" &&
				node.parent.type !== "ClassSubtraction"
			) {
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

	if (!unsupported && hasZeroWidthSpaceInClass(pattern, flags)) {
		unsupported = "zero-width spaces in classes";
	}

	// arkregex's error messages end with one, so it thinks such a pattern is an error.
	// An escape such as \u200b is accepted, but it's rejected here, as escapes are
	// converted to what they match.
	if (
		!unsupported &&
		hasSomeDescendant(
			pattern,
			(node) =>
				node.type === "Character" &&
				node.value === 0x200b &&
				node.end === pattern.end,
		)
	) {
		unsupported = "trailing zero-width spaces";
	}

	return unsupported;
}

/** Finds what's before and after a node, other than zero-width checks. */
function getSurroundingElements(node: AST.Node): AST.Element[] {
	const { parent } = node;

	if (!parent) {
		return [];
	}

	const siblings =
		parent.type === "Alternative"
			? parent.elements.filter(
					(element) => element !== node && element.type !== "Assertion",
				)
			: [];

	return [...siblings, ...getSurroundingElements(parent)];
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

/**
 * Whether a pattern's type is string because of another alternative.
 * That hides that this alternative has an anchor, as in /^(\w+)(?:\s|$)(.*)/.
 */
function isAbsorbed(node: AST.Alternative) {
	const { parent } = node;

	return (
		parent.type !== "Pattern" &&
		parent.alternatives.some((other) => other !== node && isString(other)) &&
		getSurroundingElements(parent).every(infersString)
	);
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
	return max > 1 && !(atStart && max === Infinity && min < 2);
}

function isString({ elements }: AST.Alternative) {
	const matching = elements.filter((element) => element.type !== "Assertion");

	return matching.length > 0 && matching.every(infersString);
}

/** Whether a node could match characters, or is itself an anchor. */
function getAncestors(node: AST.Node) {
	const ancestors: AST.Node[] = [];

	for (let parent = node.parent; parent; parent = parent.parent) {
		ancestors.push(parent);
	}

	return ancestors;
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

		// arkregex counts * and + as taking up space, even around nothing, as in $(?:)*
		case "Quantifier":
			return (
				node.max === Infinity || (node.max > 0 && occupiesPattern(node.element))
			);

		default:
			return true;
	}
}

/** Finds whether arkregex rejects a zero-width space in a class, as in [\u200b]. */
export function hasZeroWidthSpaceInClass(pattern: AST.Pattern, flags: string) {
	return hasSomeDescendant(pattern, (node) => {
		// as in [\u200b] or [\\\u200b], but not [\\u200b]
		if (node.type !== "Character" || !/^\\?\u200b$/.test(node.raw)) {
			return false;
		}

		let outer: AST.CharacterClass | AST.ExpressionCharacterClass | undefined;

		for (const parent of getAncestors(node)) {
			switch (parent.type) {
				case "CharacterClass":
				case "ExpressionCharacterClass":
					outer = parent;
					break;
				// arkregex doesn't check what's in \q{}
				case "ClassStringDisjunction":
					return false;
				default:
					break;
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
