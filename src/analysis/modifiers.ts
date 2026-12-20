import type { AST } from "@eslint-community/regexpp";
import type { JS } from "refa";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import { hasSomeDescendant, toUnicodeSet } from "regexp-ast-analysis";

import type { PatternContext } from "./context.ts";

import { parsePattern } from "../patterns/parse.ts";
import { getJSRegexppAst, toCharSetSource } from "./refa.ts";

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

/** Thrown for patterns that can't be written without modifiers. */
class Unsupported extends Error {}

/**
 * Writes a pattern with groups such as (?i:a) as an equivalent one without them,
 * for analysis libraries that only know the pattern's flags, such as refa and scslre.
 * For example, (?i:a)b becomes [Aa]b without the i flag.
 * @returns undefined if the pattern can't be written that way.
 */
export function getModifierFreePattern(
	context: PatternContext,
	ignoreSticky = false,
): ModifierFreePattern | undefined {
	const ast = getJSRegexppAst(context, ignoreSticky);

	if (!context.hasModifiers()) {
		return { ast, getOriginal: (quantifier) => quantifier };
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

		if (!set.accept.isEmpty) {
			// strings such as \q{ab}
			throw new Unsupported();
		}

		output += toCharSetSource(set.chars, newFlags);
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
				if (node.kind === "lookahead" || node.kind === "lookbehind") {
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
				} else {
					output += node.raw;
				}

				return;

			case "Backreference":
				if (rewriteIgnoreCase && local.ignoreCase) {
					// it would match what its group captured in another case
					throw new Unsupported();
				}

				output += node.raw;
				return;

			case "CapturingGroup":
				output += node.name ? `(?<${node.name}>` : "(";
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

	try {
		writeAlternatives(patternAst.alternatives, {
			dotAll: flags.dotAll,
			ignoreCase: flags.ignoreCase,
			multiline: flags.multiline,
		});
	} catch (error) {
		if (error instanceof Unsupported) {
			return undefined;
		}

		throw error;
	}

	const pattern = parsePattern(
		output,
		flags.unicodeSets ? "v" : flags.unicode ? "u" : "",
	);

	if (!pattern) {
		return undefined;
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
