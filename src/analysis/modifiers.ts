import type { AST } from "@eslint-community/regexpp";
import type { CharSet, JS } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import {
	Chars,
	hasSomeDescendant,
	isEmptyBackreference,
	isStrictBackreference,
	toUnicodeSet,
} from "regexp-ast-analysis";

import type { PatternContext } from "./context.ts";

import { parsePattern } from "../patterns/parse.ts";
import { getJSRegexppAst } from "./refa.ts";

export interface ModifierFreePattern {
	ast: JS.RegexppAst;
	/** Finds the quantifier in the original pattern that one in `ast` was written from. */
	getOriginal: (quantifier: AST.Quantifier) => AST.Quantifier;
}

interface LocalFlags {
	dotAll: boolean;
	ignoreCase: boolean;
	multiline: boolean;
}

/**
 * Writes a pattern with groups such as (?i:a) as an equivalent one without them,
 * for analysis libraries that only know the pattern's flags, such as refa and scslre.
 * For example, (?i:a)b becomes [Aa]b without the i flag.
 * Backreferences under (?i:) are the one approximation: they're written as copies of
 * their groups that match every case of what the groups match, and nothing around them.
 */
export function getModifierFreePattern(
	context: PatternContext,
	ignoreSticky = false,
): ModifierFreePattern {
	const ast = getJSRegexppAst(context, ignoreSticky);
	const unchanged = {
		ast,
		getOriginal: (quantifier: AST.Quantifier) => quantifier,
	};

	if (!context.hasModifiers()) {
		return unchanged;
	}

	const { flags, patternAst } = context;
	const changes = (flag: keyof LocalFlags) =>
		hasSomeDescendant(
			patternAst,
			(node) =>
				node.type === "Group" &&
				!!node.modifiers &&
				(node.modifiers.add[flag] || !!node.modifiers.remove?.[flag]),
		);

	// Characters are written as classes of what they match with their local flags,
	// so the analysis can run without the flags that modifiers change
	const rewriteIgnoreCase = changes("ignoreCase");
	const rewriteDotAll = changes("dotAll");
	const newFlags: ReadonlyFlags = {
		...flags,
		dotAll: !rewriteDotAll && flags.dotAll,
		ignoreCase: !rewriteIgnoreCase && flags.ignoreCase,
	};
	const rewriteCharacters = rewriteIgnoreCase || rewriteDotAll;
	const quantifiers = new Map<string, AST.Quantifier>();
	const copying = new Set<AST.CapturingGroup>();
	const maxLength = Math.max(10_000, patternAst.raw.length * 20);
	// How long copies are, so other large parts of the pattern don't stop them
	let copied = 0;
	let copyBase = 0;
	let output = "";

	function writeCharacters(
		node:
			| AST.Character
			| AST.CharacterClass
			| AST.CharacterSet
			| AST.ExpressionCharacterClass,
		local: LocalFlags,
	) {
		if (!rewriteCharacters) {
			output += node.raw;
			return;
		}

		const set = toUnicodeSet(node, { ...flags, ...local });
		// Copies for backreferences under i match every case of what their groups match
		const close = (chars: CharSet) => (copying.size ? closeCase(chars) : chars);

		if (set.accept.isEmpty) {
			writeSet(close(set.chars));
			return;
		}

		// Strings such as \q{ab}, longest first, as classes match them
		const words = set.accept.wordSets.filter((word) => word.length > 1);
		const alternatives = words
			.toReversed()
			.map((word) => word.map((chars) => toSetSource(close(chars))).join(""));

		if (!set.chars.isEmpty) {
			alternatives.push(toSetSource(close(set.chars)));
		}

		if (set.accept.hasEmptyWord) {
			alternatives.push("");
		}

		output += `(?:${alternatives.join("|")})`;
	}

	/** Adds every case of each character, as a class does with the i flag. */
	function closeCase(chars: CharSet) {
		const pattern = parsePattern(
			toSetSource(chars),
			flags.unicodeSets ? "iv" : flags.unicode ? "iu" : "i",
		);
		const [element] = pattern?.alternatives[0]?.elements ?? [];

		return element?.type === "CharacterClass"
			? toUnicodeSet(element, { ...flags, ignoreCase: true }).chars
			: chars;
	}

	/** Writes a class with escapes, which are valid in any mode, even v. */
	function writeSet(chars: CharSet) {
		output += toSetSource(chars);
	}

	function toSetSource(chars: CharSet) {
		const escape = (char: number) =>
			flags.unicode || flags.unicodeSets
				? `\\u{${char.toString(16)}}`
				: `\\u${char.toString(16).padStart(4, "0")}`;

		return `[${chars.ranges
			.map(({ max, min }) =>
				min === max ? escape(min) : `${escape(min)}-${escape(max)}`,
			)
			.join("")}]`;
	}

	function writeAlternatives(
		alternatives: readonly AST.Alternative[],
		local: LocalFlags,
	) {
		alternatives.forEach((alternative, index) => {
			if (index) {
				output += "|";
			}

			for (const element of alternative.elements) {
				write(element, local);
			}
		});
	}

	function write(node: AST.Element, local: LocalFlags): void {
		switch (node.type) {
			case "Assertion":
				if (copying.size) {
					// A backreference only compares text, so what's around it doesn't matter
					output += "(?:)";
				} else if (node.kind === "lookahead" || node.kind === "lookbehind") {
					output += `(?${node.kind === "lookbehind" ? "<" : ""}${node.negate ? "!" : "="}`;
					writeAlternatives(node.alternatives, local);
					output += ")";
				} else if (
					(node.kind === "start" || node.kind === "end") &&
					local.multiline !== flags.multiline
				) {
					// ^ and $ as lookarounds that don't depend on the m flag
					const before = node.kind === "start" ? "<" : "";
					output += local.multiline
						? `(?${before}![^\\n\\r\\u2028\\u2029])`
						: `(?${before}![\\s\\S])`;
				} else if (node.kind === "word" && rewriteIgnoreCase) {
					// \b depends on the i flag with u or v, as in /\b/iu, where ſ is a word character
					const word = () => {
						writeSet(Chars.word({ ...flags, ignoreCase: local.ignoreCase }));
					};

					const around = (behind: string, ahead: string) => {
						output += `(?<${behind}`;
						word();
						output += `)(?${ahead}`;
						word();
						output += ")";
					};

					output += "(?:";
					around("=", node.negate ? "=" : "!");
					output += "|";
					around("!", node.negate ? "!" : "=");
					output += ")";
				} else {
					output += node.raw;
				}

				return;

			case "Backreference": {
				// Copies are only needed for i, and are limited, as nested ones can grow
				// exponentially, as in (a)(\1\1)(\2\2)(\3\3)
				if (
					!rewriteIgnoreCase ||
					(!local.ignoreCase && !copying.size) ||
					copied + (copying.size ? output.length - copyBase : 0) > maxLength
				) {
					output += node.raw;
					return;
				}

				// Under i, it matches what its group captured in any case, which the
				// analysis can't see once i is dropped, so it's written as a copy of the
				// group with every case of what it matches
				const groups = [node.resolved].flat();

				// A backreference in its own group only matches the empty string
				if (
					(!Array.isArray(node.resolved) &&
						isEmptyBackreference(node, flags)) ||
					groups.some((group) => copying.has(group) || isInside(node, group))
				) {
					output += "(?:)";
					return;
				}

				if (!copying.size) {
					copyBase = output.length;
				}

				output += "(?:";

				groups.forEach((group, index) => {
					const groupFlags = getLocalFlags(group, flags);

					if (index) {
						output += "|";
					}

					copying.add(group);
					output += "(?:";
					writeAlternatives(group.alternatives, {
						dotAll: !!groupFlags.dotAll,
						ignoreCase: !!groupFlags.ignoreCase,
						multiline: !!groupFlags.multiline,
					});
					output += ")";
					copying.delete(group);
				});

				// Groups that might not have matched yet leave it empty
				output +=
					!Array.isArray(node.resolved) && isStrictBackreference(node)
						? ")"
						: "|)";

				if (!copying.size) {
					copied += output.length - copyBase;
				}

				return;
			}

			case "CapturingGroup":
				// copies of groups don't capture, so their names aren't repeated
				output += copying.size ? "(?:" : node.name ? `(?<${node.name}>` : "(";
				writeAlternatives(node.alternatives, local);
				output += ")";
				return;

			case "Group": {
				const { modifiers } = node;
				output += "(?:";
				writeAlternatives(
					node.alternatives,
					modifiers
						? {
								dotAll:
									modifiers.add.dotAll ||
									(local.dotAll && !modifiers.remove?.dotAll),
								ignoreCase:
									modifiers.add.ignoreCase ||
									(local.ignoreCase && !modifiers.remove?.ignoreCase),
								multiline:
									modifiers.add.multiline ||
									(local.multiline && !modifiers.remove?.multiline),
							}
						: local,
				);
				output += ")";
				return;
			}

			case "Quantifier": {
				const start = output.length;
				write(node.element, local);
				output += node.raw.slice(node.element.raw.length);
				quantifiers.set(`${String(start)}-${String(output.length)}`, node);
				return;
			}

			default:
				writeCharacters(node, local);
		}
	}

	writeAlternatives(patternAst.alternatives, {
		dotAll: flags.dotAll,
		ignoreCase: flags.ignoreCase,
		multiline: flags.multiline,
	});

	const pattern = parsePattern(
		output,
		flags.unicodeSets ? "v" : flags.unicode ? "u" : "",
	);

	// This shouldn't happen, but the original is better than nothing
	if (!pattern) {
		return unchanged;
	}

	return {
		ast: {
			flags: {
				...ast.flags,
				dotAll: !!newFlags.dotAll,
				ignoreCase: !!newFlags.ignoreCase,
				raw: ast.flags.raw.replaceAll(
					new RegExp(
						`[${rewriteIgnoreCase ? "i" : ""}${rewriteDotAll ? "s" : ""}]`,
						"g",
					),
					"",
				),
			},
			pattern,
		},
		getOriginal: (quantifier) => {
			const original = quantifiers.get(
				`${String(quantifier.start)}-${String(quantifier.end)}`,
			);

			if (!original) {
				throw new Error(`Unknown quantifier ${quantifier.raw}`);
			}

			return original;
		},
	};
}

/** Finds the flags that apply to a node, including those of groups around it such as (?i:a). */
export function getLocalFlags(
	node: AST.Node,
	flags: ReadonlyFlags,
): ReadonlyFlags {
	const groups: AST.Group[] = [];

	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent.type === "Group" && parent.modifiers) {
			groups.unshift(parent);
		}
	}

	if (!groups.length) {
		return flags;
	}

	let local = { ...flags };

	for (const { modifiers } of groups) {
		for (const flag of ["dotAll", "ignoreCase", "multiline"] as const) {
			if (modifiers?.add[flag]) {
				local = { ...local, [flag]: true };
			} else if (modifiers?.remove?.[flag]) {
				local = { ...local, [flag]: false };
			}
		}
	}

	return local;
}

function isInside(node: AST.Node, ancestor: AST.Node) {
	for (let parent = node.parent; parent; parent = parent.parent) {
		if (parent === ancestor) {
			return true;
		}
	}

	return false;
}
