import { getCapturingGroupNumber } from "regexp-ast-analysis";

import type { CapturingGroup } from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

/**
 * Returns an identifier for the given capturing group.
 *
 * This is either the name of the group or its number.
 */
function getCapturingGroupIdentifier(group: CapturingGroup): string {
	if (group.name) {
		return `'${group.name}'`;
	}

	return `number ${String(getCapturingGroupNumber(group))}`;
}

export const rule = createPatternRule({
	create(context) {
		const allowNamed: boolean = getOptions(context).allowNamed ?? false;

		function reportUnused(
			unused: Set<CapturingGroup>,
			patternContext: PatternContext,
		) {
			const {
				fixReplaceNode,
				getAllCapturingGroups,
				getPatternLocation,
				node,
			} = patternContext;

			if (allowNamed) {
				for (const cgNode of unused) {
					if (cgNode.name) {
						unused.delete(cgNode);
					}
				}
			}

			const fixableGroups = new Set<CapturingGroup>();
			for (const group of [...getAllCapturingGroups()].reverse()) {
				if (unused.has(group)) {
					fixableGroups.add(group);
				} else {
					break;
				}
			}

			for (const cgNode of unused) {
				const fix = fixableGroups.has(cgNode)
					? fixReplaceNode(
							cgNode,
							cgNode.raw.replace(/^\((?:\?<[^<>]+>)?/u, "(?:"),
						)
					: null;

				context.report({
					data: { identifier: getCapturingGroupIdentifier(cgNode) },
					loc: getPatternLocation(cgNode),
					messageId: "unusedCapturingGroup",
					node,
					suggest: fix ? [{ fix, messageId: "makeNonCapturing" }] : null,
				});
			}
		}

		function getCapturingGroupReferences(patternContext: PatternContext) {
			const capturingGroupReferences =
				patternContext.getCapturingGroupReferences();
			if (!capturingGroupReferences.length) {
				// unused regexp
				return null;
			}

			const indexRefs: number[] = [];
			const namedRefs: string[] = [];
			let hasUnknownName = false;
			let hasSplit = false;
			for (const ref of capturingGroupReferences) {
				if (ref.type === "UnknownUsage" || ref.type === "UnknownRef") {
					return null;
				}

				if (
					ref.type === "ArrayRef" ||
					ref.type === "ReplacementRef" ||
					ref.type === "ReplacerFunctionRef"
				) {
					if (ref.kind === "index") {
						if (ref.ref != null) {
							indexRefs.push(ref.ref);
						} else {
							return null;
						}
					} else {
						// named
						if (ref.ref) {
							namedRefs.push(ref.ref);
						} else {
							hasUnknownName = true;
						}
					}
				} else if (ref.type === "Split") {
					hasSplit = true;
				}
			}

			return {
				unusedIndexRef(index: number): boolean {
					if (hasSplit) {
						return false;
					}

					return !indexRefs.includes(index);
				},
				unusedNamedRef(name: string): boolean {
					if (hasUnknownName) {
						return false;
					}

					return !namedRefs.includes(name);
				},
			};
		}

		function createVisitor(patternContext: PatternContext): PatternVisitor {
			const references = getCapturingGroupReferences(patternContext);
			if (!references) {
				// unused regexp or unknown reference
				return {};
			}

			const unused = new Set<CapturingGroup>();
			const allCapturingGroups = patternContext.getAllCapturingGroups();
			for (let index = 0; index < allCapturingGroups.length; index++) {
				const cgNode = allCapturingGroups[index];
				if (cgNode.references.length || !references.unusedIndexRef(index + 1)) {
					continue;
				}

				if (cgNode.name && !references.unusedNamedRef(cgNode.name)) {
					continue;
				}

				unused.add(cgNode);
			}

			reportUnused(unused, patternContext);

			return {};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		defaultOptions: [{ allowNamed: false }],
		docs: {
			description: "Disallow capturing groups that are never used.",
		},
		hasSuggestions: true,
		messages: {
			unusedCapturingGroup:
				"Capturing group {{identifier}} is defined but never used.",

			// suggestions
			makeNonCapturing: "Making this a non-capturing group.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					allowNamed: {
						description: "Whether to ignore named groups.",
						type: "boolean",
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-unused-capturing-group",
});
