import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { getRegexCalls } from "../../arkregex/calls.ts";
import { sortFlags } from "../../patterns/flags.ts";
import { getFlagsError } from "../../patterns/parse.ts";
import { createRule } from "../../utils.ts";

export const rule = createRule<[], "unsorted">({
	create(context) {
		return {
			Program() {
				for (const { node } of getRegexCalls(context.sourceCode)) {
					const flags = node.arguments.at(1);

					if (
						flags?.type !== AST_NODE_TYPES.Literal ||
						typeof flags.value !== "string"
					) {
						continue;
					}

					const sorted = sortFlags(flags.value);

					if (flags.value !== sorted) {
						context.report({
							data: { flags: flags.value, sorted },
							// Type arguments such as regex<"a", "ig"> can include the flags, and
							// flags that are already invalid are left to no-invalid-regex
							fix:
								node.typeArguments || getFlagsError(flags.value)
									? null
									: (fixer) =>
											fixer.replaceTextRange(
												[flags.range[0] + 1, flags.range[1] - 1],
												sorted,
											),
							messageId: "unsorted",
							node: flags,
						});
					}
				}
			},
		};
	},
	meta: {
		docs: {
			description: "Enforce that flags are in alphabetical order.",
			stylistic: true,
		},
		fixable: "code",
		messages: {
			unsorted: "The flags '{{flags}}' should be in the order '{{sorted}}'.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "sort-flags",
});
