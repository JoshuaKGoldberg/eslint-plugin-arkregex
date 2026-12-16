import { ruleTester } from "../ruleTester.ts";
import { rule as noInvisibleCharacter } from "./no-invisible-character.ts";
import { rule as noTriviallyNestedQuantifier } from "./no-trivially-nested-quantifier.ts";
import { rule as noUselessNonCapturingGroup } from "./no-useless-non-capturing-group.ts";
import { rule as optimalQuantifierConcatenation } from "./optimal-quantifier-concatenation.ts";
import { rule as strict } from "./strict.ts";

/*
 * These are patterns that eslint-plugin-regexp 3.3.1 gives wrong results for.
 */

ruleTester.run("no-invisible-character after spaces", noInvisibleCharacter, {
	invalid: [
		{
			code: `import { regex } from "arkregex"; regex("a b  c\u00a0d");`,
			errors: [{ column: 48, endColumn: 49, messageId: "unexpected" }],
			output: String.raw`import { regex } from "arkregex"; regex("a b  c\xa0d");`,
		},
	],
	valid: [],
});

ruleTester.run("modifiers", noUselessNonCapturingGroup, {
	invalid: [],
	valid: [
		String.raw`import { regex } from "arkregex"; regex("(?-m:\\B)*a");`,
		`import { regex } from "arkregex"; regex("(?i:a)b");`,

		// Assertions can only be quantified in groups
		`import { regex } from "arkregex"; regex("(?:(?!b)){0,2}");`,
	],
});

ruleTester.run("nested modifiers", noTriviallyNestedQuantifier, {
	invalid: [],
	valid: [`import { regex } from "arkregex"; regex("(?i:a+)+");`],
});

ruleTester.run("modifiers are valid", strict, {
	invalid: [],
	valid: [`import { regex } from "arkregex"; regex("(?i:a)");`],
});

ruleTester.run("empty quantifiers in loops", optimalQuantifierConcatenation, {
	invalid: [],
	valid: [
		String.raw`import { regex } from "arkregex"; regex("(?:,{1,2}|\\'{0})*a{0,}");`,
	],
});
