import { rule as noUnescapedBoundaries } from "../no-unescaped-boundaries.ts";
import { createRuleTester } from "../ruleTester.ts";
import { rule as matchAny } from "./match-any.ts";
import { rule as negation } from "./negation.ts";
import { rule as noContradictionWithAssertion } from "./no-contradiction-with-assertion.ts";
import { rule as noControlCharacter } from "./no-control-character.ts";
import { rule as noDupeCharactersCharacterClass } from "./no-dupe-characters-character-class.ts";
import { rule as noDupeDisjunctions } from "./no-dupe-disjunctions.ts";
import { rule as noEmptyCharacterClass } from "./no-empty-character-class.ts";
import { rule as noEmptyGroup } from "./no-empty-group.ts";
import { rule as noExtraLookaroundAssertions } from "./no-extra-lookaround-assertions.ts";
import { rule as noInvisibleCharacter } from "./no-invisible-character.ts";
import { rule as noLazyEnds } from "./no-lazy-ends.ts";
import { rule as noMisleadingUnicodeCharacter } from "./no-misleading-unicode-character.ts";
import { rule as noObscureRange } from "./no-obscure-range.ts";
import { rule as noPotentiallyUselessBackreference } from "./no-potentially-useless-backreference.ts";
import { rule as noRegexSpaces } from "./no-regex-spaces.ts";
import { rule as noSuperLinearBacktracking } from "./no-super-linear-backtracking.ts";
import { rule as noSuperLinearMove } from "./no-super-linear-move.ts";
import { rule as noTriviallyNestedAssertion } from "./no-trivially-nested-assertion.ts";
import { rule as noTriviallyNestedQuantifier } from "./no-trivially-nested-quantifier.ts";
import { rule as noUselessAssertions } from "./no-useless-assertions.ts";
import { rule as noUselessCharacterClass } from "./no-useless-character-class.ts";
import { rule as noUselessEscape } from "./no-useless-escape.ts";
import { rule as noUselessFlag } from "./no-useless-flag.ts";
import { rule as noUselessNonCapturingGroup } from "./no-useless-non-capturing-group.ts";
import { rule as noUselessQuantifier } from "./no-useless-quantifier.ts";
import { rule as noUselessRange } from "./no-useless-range.ts";
import { rule as noUselessSetOperand } from "./no-useless-set-operand.ts";
import { rule as noUselessStringLiteral } from "./no-useless-string-literal.ts";
import { rule as optimalQuantifierConcatenation } from "./optimal-quantifier-concatenation.ts";
import { rule as preferCharacterClass } from "./prefer-character-class.ts";
import { rule as preferD } from "./prefer-d.ts";
import { rule as preferPlusQuantifier } from "./prefer-plus-quantifier.ts";
import { rule as preferPredefinedAssertion } from "./prefer-predefined-assertion.ts";
import { rule as preferQuestionQuantifier } from "./prefer-question-quantifier.ts";
import { rule as preferSetOperation } from "./prefer-set-operation.ts";
import { rule as preferW } from "./prefer-w.ts";
import { rule as requireUnicodeRegexp } from "./require-unicode-regexp.ts";
import { rule as sortFlags } from "./sort-flags.ts";
import { rule as strict } from "./strict.ts";
import { rule as useIgnoreCase } from "./use-ignore-case.ts";

const ruleTester = createRuleTester();

/*
 * These are patterns that eslint-plugin-regexp 3.3.1 gives wrong results for,
 * or that only go wrong in strings or with arkregex's types.
 */

ruleTester.run("no-invisible-character after spaces", noInvisibleCharacter, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a b  c\u00a0d");
`,
			errors: [{ column: 14, endColumn: 15, messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a b  c\xa0d");
`,
		},
	],
	valid: [],
});

ruleTester.run("modifiers", noUselessNonCapturingGroup, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(?-m:\\B)*a");
`,
		`
import { regex } from "arkregex";
regex("(?i:a)b");
`,

		// Assertions can only be quantified in groups
		`
import { regex } from "arkregex";
regex("(?:(?!b)){0,2}");
`,
	],
});

ruleTester.run("nested modifiers", noTriviallyNestedQuantifier, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?i:a+)+");
`,
	],
});

ruleTester.run("modifiers are valid", strict, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?i:a)");
`,
	],
});

ruleTester.run("empty quantifiers in loops", optimalQuantifierConcatenation, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(?:,{1,2}|\\'{0})*a{0,}");
`,
	],
});

ruleTester.run("the i flag with backreferences", noUselessFlag, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(\\w)\\1", "i");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<a>\\w)\\k<a>", "i");
`,
	],
});

ruleTester.run("halves of emoji", noDupeCharactersCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[👍👎]");
`,
			errors: [{ messageId: "duplicate" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("halves of emoji in quantifiers", noUselessQuantifier, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("👍{1}");
`,
			errors: [{ messageId: "constOne" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("quantifiers that skip empty matches", noUselessQuantifier, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?:a??)?");
`,
		`
import { regex } from "arkregex";
regex("(?:|a)?");
`,
	],
});

ruleTester.run("dots", preferSetOperation, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(?!\\d).", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?=\\w).", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{ab|c}](?<!\\w)", "v");
`,
	],
});

ruleTester.run("emoji in classes", preferCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("^(?:👍|👎|🤷)$", "u");
`,
	],
});

ruleTester.run("modifiers in alternatives", preferCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("x(?-i:a|A|b)", "i");
`,
	],
});

ruleTester.run("empty strings in classes", noUselessStringLiteral, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a|}]", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\q{a||b}]", "v");
`,
	],
});

ruleTester.run(
	"alternatives that match empty strings",
	preferQuestionQuantifier,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("(?:abc||def|)");
`,
			`
import { regex } from "arkregex";
regex("(?:a??|)b?");
`,
			`
import { regex } from "arkregex";
regex("(?i:ab|)c");
`,
		],
	},
);

ruleTester.run("flags in modifiers", optimalQuantifierConcatenation, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?-i:[A-Z])[a-z]+", "i");
`,
		`
import { regex } from "arkregex";
regex("a+(?i:a)b");
`,
	],
});

ruleTester.run("flags in modifiers for classes", preferW, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?-i:[a-z0-9_])b", "i");
`,
	],
});

ruleTester.run("flags in modifiers for assertions", noUselessAssertions, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("a(?-m:$)\nb", "m");
`,
	],
});

ruleTester.run("flags in modifiers for disjunctions", noDupeDisjunctions, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?-i:a)|A", "i");
`,
	],
});

ruleTester.run("replacements that arkregex rejects", noUselessCharacterClass, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\n]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\x41]");
`,
	],
});

ruleTester.run("anchors that arkregex rejects", preferPredefinedAssertion, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("^add(?:,|(?![^]))(.*)");
`,
	],
});

ruleTester.run(
	"nested anchors that arkregex rejects",
	noTriviallyNestedAssertion,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("(a(?=$)|b)c?");
`,
		],
	},
);

ruleTester.run("where flags are added", useIgnoreCase, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(("[a-zA-Z]"));
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex(("[a-z]"), "i");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[a-zA-Z]",);
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("[a-z]", "i");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\0[a-zA-Z]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\x00[a-z]", "i");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[[\\q{}\\q{bc}d]&&[]]", "v");
`,
	],
});

ruleTester.run("escapes in patterns whose flags change", noUselessFlag, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\x1b\\[\\d+", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: String.raw`
import { regex } from "arkregex";
regex("\x1b\\[\\d+");
`,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\ud800-\udbff]", "m");
`,
			errors: [{ messageId: "uselessMultilineFlag" }],
			output: String.raw`
import { regex } from "arkregex";
regex("[\ud800-\udbff]");
`,
		},
	],
	valid: [],
});

ruleTester.run(
	"ranges made by removing dashes",
	noDupeCharactersCharacterClass,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[\\W-0-9]");
`,
				errors: [{ messageId: "subset" }, { messageId: "duplicate" }],
				output: [
					String.raw`
import { regex } from "arkregex";
regex("[\\W-09]");
`,
					String.raw`
import { regex } from "arkregex";
regex("[\\W09]");
`,
				],
			},
		],
		valid: [],
	},
);

ruleTester.run(
	"backreferences to multiple groups",
	noPotentiallyUselessBackreference,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("(?:(?<q>')|(?<q>\"))x\\k<q>");
`,
		],
	},
);

ruleTester.run("types of constants", useIgnoreCase, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
const a: "[a-zA-Z]" = "[a-zA-Z]";
regex(a);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex.as<string>("[a-zA-Z]");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// Second review round

ruleTester.run("octal escapes made by fixes", noUselessNonCapturingGroup, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\0(?:1)");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('x\0(?:5)x');
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run(
	"invisible characters written by fixes",
	noUselessNonCapturingGroup,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("x(?:a\u200db)y");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("xa\u200dby");
`,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("x(?:\u2800)y");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("x\u2800y");
`,
			},
		],
		valid: [],
	},
);

ruleTester.run("backtracking with modifiers", noSuperLinearBacktracking, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^(?i:a*)A*b$");
`,
			errors: [{ messageId: "trade" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^(?-i:x)*(?-i:X)*y$", "i");
`,
	],
});

ruleTester.run("flag-independent rules with modifiers", noEmptyCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?i:x)[]");
`,
			errors: [{ messageId: "empty" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x[^[^a--a]]", "v");
`,
			errors: [{ messageId: "cannotMatchAny" }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("x[^\\w--\\w]", "v");
`,
	],
});

// Only the inner classes match any character
ruleTester.run("nested negated classes", matchAny, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("x[^[^a--a]]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("x[^[\\s\\S]]", "v");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("x[^[^a&&b]]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("x[^[\\s\\S]]", "v");
`,
		},
	],
	valid: [],
});

ruleTester.run(
	"ranges made by removing elements",
	noDupeCharactersCharacterClass,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[\\s--_\\W]");
`,
				errors: [
					{ messageId: "subset" },
					{ messageId: "subset" },
					{ messageId: "duplicate" },
				],
				output: [
					String.raw`
import { regex } from "arkregex";
regex("[\\s-_\\W]");
`,
					String.raw`
import { regex } from "arkregex";
regex("[-_\\W]");
`,
					String.raw`
import { regex } from "arkregex";
regex("[_\\W]");
`,
				],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[a\\D--0-9]");
`,
				errors: [
					{ messageId: "subset" },
					{ messageId: "subset" },
					{ messageId: "duplicate" },
				],
				output: String.raw`
import { regex } from "arkregex";
regex("[\\D--0-9]");
`,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[\\sa-c\\s-c0-9]", "i");
`,
				errors: [{ messageId: "duplicate" }, { messageId: "subset" }],
				output: [
					String.raw`
import { regex } from "arkregex";
regex("[\\sa-c-c0-9]", "i");
`,
					String.raw`
import { regex } from "arkregex";
regex("[\\sa-c-0-9]", "i");
`,
				],
			},
		],
		valid: [],
	},
);

ruleTester.run("types arkregex would widen", optimalQuantifierConcatenation, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^\\d\\d*$");
`,
			errors: [
				{
					messageId: "combine",
					suggestions: [
						{
							messageId: "widen",
							output: String.raw`
import { regex } from "arkregex";
regex("^\\d+$");
`,
						},
					],
				},
			],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("calls with type arguments", preferPlusQuantifier, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex<"a{1,}">("a{1,}");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("flags in type arguments", sortFlags, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex<"a", "ig">("a", "ig");
`,
			errors: [{ messageId: "unsorted" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("patterns ending in a zero-width space", noUselessQuantifier, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\u200b{1}");
`,
			errors: [{ messageId: "constOne" }],
			output: null,
		},
	],
	// (\d*)? and (\d*) differ in whether the group is undefined, and in its type
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(\\d*)?x");
`,
	],
});

ruleTester.run("backreferences to uncased groups", noUselessFlag, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(\\d)\\1", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: String.raw`
import { regex } from "arkregex";
regex("(\\d)\\1");
`,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(a\\2)(\\d\\1)", "i");
`,
	],
});

// Third review round

ruleTester.run("captures of removed quantifiers", noUselessQuantifier, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("x(){0}");
`,
			errors: [{ messageId: "empty", suggestions: [] }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("x()?");
`,
			errors: [{ messageId: "empty", suggestions: [] }],
		},
	],
	valid: [],
});

ruleTester.run("zero-width spaces in classes", preferCharacterClass, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?:a|b|c|\u200b)x");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("classes in modifiers", noEmptyCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("x(?-i:[a&&A])", "iv");
`,
			errors: [{ messageId: "cannotMatchAny" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("x(?i:[a&&A])", "v");
`,
		String.raw`
import { regex } from "arkregex";
regex("x(?i:[\\p{Lu}&&[a-z]])", "v");
`,
	],
});

ruleTester.run(
	"backslashes before invisible characters",
	noInvisibleCharacter,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("a\\\u00a0b");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("a\xa0b");
`,
			},
			{
				code: `
import { regex } from "arkregex";
regex("a\\\\\u00a0b");
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
regex("a\\\xa0b");
`,
			},
		],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex(
	"a\
b",
);
`,
			`
import { regex } from "arkregex";
regex("a\\\r
b");
`,
			`
import { regex } from "arkregex";
regex("a\\\u2028b");
`,
		],
	},
);

ruleTester.run(
	"modifiers in backtracking analysis",
	noSuperLinearBacktracking,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("(?i:(a*)*b)");
`,
				errors: [{ messageId: "self" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?i:(a*)*b\\1)");
`,
				errors: [{ messageId: "self" }],
			},
			{
				code: `
import { regex } from "arkregex";
regex("(?i:x)(?=(a*)*b)");
`,
				errors: [{ messageId: "self" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?i:[\\[x])(a*)*b", "v");
`,
				errors: [{ messageId: "self" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?i:\\p{Lu})(a*)*b", "v");
`,
				errors: [{ messageId: "self" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?i:x)[\\q{ab}](a*)*b", "v");
`,
				errors: [{ messageId: "self" }],
			},
		],
		valid: [],
	},
);

ruleTester.run("modifiers in move analysis", noSuperLinearMove, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?i:\\p{Lu})|a*b", "v");
`,
			errors: [{ data: { attack: "/a+/" }, messageId: "unexpected" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?i:x)|[\\q{ab}]|a*b", "v");
`,
			errors: [{ data: { attack: "/a+/" }, messageId: "unexpected" }],
		},
	],
	valid: [],
});

// Only ^ is multiline there, so $ can't match early before a line break
ruleTester.run("anchors in move analysis", noSuperLinearMove, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?m:^)\\s*$");
`,
			errors: [
				{
					data: { attack: String.raw`/[\n\r\u2028\u2029]+/` },
					messageId: "unexpected",
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?s:.*)x*y");
`,
			errors: [
				{ data: { attack: "/[^]+/" }, messageId: "unexpected" },
				{ data: { attack: "/x+/" }, messageId: "unexpected" },
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("^\\s*$", "m");
`,
	],
});

ruleTester.run("spaces without known source", noRegexSpaces, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(String.raw\`a  b\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex('a  \x20b');
`,
			errors: [{ messageId: "spaces" }],
			output: String.raw`
import { regex } from "arkregex";
regex('a {2}\x20b');
`,
		},
	],
	valid: [],
});

ruleTester.run("backspaces without known source", noControlCharacter, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex(String.raw\`[\\b]\`);
`,
	],
});

/* Fourth review round */

// arkregex reads a zero-width space in a class as an error, unless it's in \q{}
ruleTester.run("zero-width spaces made by fixes", noUselessStringLiteral, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[\\\\q{\u200b}--a]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[^\\\\q{\u200b}]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[\\\\q{\u200b}]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("zero-width spaces made by suggestions", preferSetOperation, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?!\u200b)[^a]", "v");
`,
			errors: [{ messageId: "unexpected", suggestions: [] }],
		},
	],
	valid: [],
});

ruleTester.run(
	"backtracking with backreferences in modifiers",
	noSuperLinearBacktracking,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(x)(?i:\\1a+A+)$");
`,
				errors: [{ messageId: "trade" }],
			},
		],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("^(['\"])(?-i:[a-z]+[A-Z]+)\\1$", "i");
`,
			String.raw`
import { regex } from "arkregex";
regex("(x)\\1(?-i:a+A+)$", "i");
`,
			String.raw`
import { regex } from "arkregex";
regex("[\\q{ab}]x(?-i:a+A+)$", "iv");
`,
		],
	},
);

ruleTester.run("spaces in templates and wrappers", noRegexSpaces, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a  b" as const);
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a {2}b" as const);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a  \${"x"}  b\`);
`,
			errors: [{ messageId: "spaces" }, { messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a " + "  b");
`,
			errors: [{ column: 15, messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a " + " {2}b");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a  " + "  b");
`,
			errors: [{ messageId: "spaces" }, { messageId: "spaces" }],
			output: [
				`
import { regex } from "arkregex";
regex("a {2}" + "  b");
`,
				`
import { regex } from "arkregex";
regex("a {2}" + " {2}b");
`,
			],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("a\x20\x20b" as const);
`,
		String.raw`
import { regex } from "arkregex";
regex("a\x20\x20b" satisfies string);
`,
		`
import { regex } from "arkregex";
regex(\`a\\x20\\x20\${"b"}\`);
`,
		String.raw`
import { regex } from "arkregex";
const sep = "\x20\x20";
regex("a" + sep + "b");
`,
		`
import { regex } from "arkregex";
regex(String.raw\`a \` + String.raw\` b\`);
`,
	],
});

ruleTester.run("invisible characters in templates", noInvisibleCharacter, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(\`a\u200bb\`);
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex(\`a\\u200bb\`);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a\u00a0\${"x"}\u200bb\`);
`,
			errors: [{ messageId: "unexpected" }, { messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex(\`a\\xa0\${"x"}\\u200bb\`);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a" + "\u200b");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a" + "\u200b");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a\u200bb" as const);
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a\u200bb" as const);
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex(String.raw\`a\u200bb\`);
`,
		`
import { regex } from "arkregex";
regex(\`a
b\`);
`,
		`
import { regex } from "arkregex";
regex(\`a\r
b\`);
`,
		`
import { regex } from "arkregex";
regex(\`a\\\u2028b\`);
`,
	],
});

ruleTester.run("character classes in nested modifiers", noEmptyCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("(?-i:[[a&&A]])", "iv");
`,
			errors: [
				{ messageId: "cannotMatchAny" },
				{ messageId: "cannotMatchAny" },
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?i:(?-i:[a&&A]))", "v");
`,
			errors: [{ messageId: "cannotMatchAny" }],
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("(?-i:(?i:[a&&A]))", "v");
`,
	],
});

ruleTester.run("empty quantifiers without captures", noUselessQuantifier, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("((?:)){1,2}");
`,
			errors: [
				{
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("((?:))");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("(?:)*a");
`,
			errors: [
				{
					messageId: "empty",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("(?:)a");
`,
						},
					],
				},
			],
		},
	],
	valid: [],
});

/* Fifth review round */

// Under i, a backreference matches what its group captured in any case
ruleTester.run(
	"backreferences under i in modifiers",
	noSuperLinearBacktracking,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(a)(?i:\\1+)A*$");
`,
				errors: [{ messageId: "trade" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?-i:(a))\\1+(?-i:A*)$", "i");
`,
				errors: [{ messageId: "trade" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?<a>a)(?i:\\k<a>+)A*$");
`,
				errors: [{ messageId: "trade" }],
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?:(?<n>a)|(?<n>b))(?i:\\k<n>+)[AB]*$", "v");
`,
				errors: [{ messageId: "trade" }],
			},
		],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("(?i:(a\\1)+x)");
`,
		],
	},
);

// Callees in TypeScript wrappers
ruleTester.run("wrapped callees", noEmptyGroup, {
	invalid: [
		{
			code: `
import * as ark from "arkregex";
ark!.regex("()");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex!("()");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
(regex as typeof regex)("()");
`,
			errors: [{ messageId: "unexpected" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex!.as<string>("()");
`,
			errors: [{ messageId: "unexpected" }],
		},
	],
	valid: [],
});

ruleTester.run("wrapped callees with flags", sortFlags, {
	invalid: [
		{
			code: `
import * as ark from "arkregex";
ark!.regex("a", "mi");
`,
			errors: [{ messageId: "unsorted" }],
			output: `
import * as ark from "arkregex";
ark!.regex("a", "im");
`,
		},
	],
	valid: [],
});

ruleTester.run("spaces in more kinds of strings", noRegexSpaces, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(\`a  b
c\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a  b\r
c\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex(String.raw\`a\r
b  c\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a\${"  "}b\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a\${\`  \`}b\`);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex(("a  b" + "c") as string);
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex(("a {2}b" + "c") as string);
`,
		},
		// A fix would make this a type error
		{
			code: `
import { regex } from "arkregex";
regex("a  b" satisfies "a  b");
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("escapes in literal types", noUselessEscape, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\-b" satisfies "a\\-b");
`,
			errors: [{ messageId: "unnecessary" }],
			output: null,
		},
	],
	valid: [],
});

// arkregex accepts a pattern that ends with one, but not one in a class
ruleTester.run("trailing zero-width spaces", preferCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("b|c|\u200b");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run(
	"control characters in template expressions",
	noControlCharacter,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex(\`a\${"\\n"}\`);
`,
			`
import { regex } from "arkregex";
regex(\`a\${"\\\\n"}\`);
`,
		],
	},
);

ruleTester.run("invisible characters in expressions", noInvisibleCharacter, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
const q = "\u200b";
regex(q + "a");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const q = "\u200b";
regex(q + "a");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a\${"\u200b"}\`);
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex(\`a\${"\\u200b"}\`);
`,
		},
	],
	valid: [],
});

/* Sixth review round */

ruleTester.run(
	"empty ranges at the end of String.raw text",
	noDupeDisjunctions,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex(String.raw\`(?:|\${"|"})\`);
`,
				errors: [
					{ column: 22, endColumn: 22, messageId: "duplicate" },
					{ column: 26, endColumn: 26, messageId: "duplicate" },
				],
			},
		],
		valid: [],
	},
);

ruleTester.run("locations in String.raw and line separators", noRegexSpaces, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(String.raw\`a\r
b  c\`);
`,
			errors: [{ column: 2, endColumn: 4, line: 4, messageId: "spaces" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a\u2028b  c");
`,
			errors: [{ column: 2, endColumn: 4, line: 4, messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a\u2028b {2}c");
`,
		},
	],
	valid: [],
});

ruleTester.run("surrogate pairs in String.raw", noMisleadingUnicodeCharacter, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(String.raw\`[🇯🇵]\`);
`,
			errors: [{ column: 19, endColumn: 23, messageId: "characterClass" }],
		},
	],
	valid: [],
});

ruleTester.run("fixes through TypeScript wrappers", noRegexSpaces, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a  b" as any);
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a {2}b" as any);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a  b" as unknown as string);
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a {2}b" as unknown as string);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex(<string>"a  b");
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex(<string>"a {2}b");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("a  b"!);
`,
			errors: [{ messageId: "spaces" }],
			output: `
import { regex } from "arkregex";
regex("a {2}b"!);
`,
		},
		{
			code: `
import { regex } from "arkregex";
type Spaces = string;
regex("a  b" as Spaces);
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run(
	"invisible characters in owned wrapped variables",
	noInvisibleCharacter,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
const x = "\u00a0" as const;
regex(\`a\${x}b\`);
`,
				errors: [{ messageId: "unexpected" }],
				output: `
import { regex } from "arkregex";
const x = "\\xa0" as const;
regex(\`a\${x}b\`);
`,
			},
			{
				code: `
import { regex } from "arkregex";
const x = "\u00a0" as const;
regex("a" + x);
`,
				errors: [{ messageId: "unexpected" }],
				output: String.raw`
import { regex } from "arkregex";
const x = "\xa0" as const;
regex("a" + x);
`,
			},
		],
		valid: [],
	},
);

// Copies of groups for backreferences don't backtrack, so these are only reported once
ruleTester.run("backreference copies", noSuperLinearBacktracking, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(.+)(?i:\\1)+$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^([^a])(?i:\\1)*A*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^((?-i:a))(?i:\\1)*A*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(^a)(?i:\\1)*A*$");
`,
			errors: [{ messageId: "trade" }],
		},
		// Groups that might not have matched yet
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(?i:([:;])?[a-z]+\\1[a-z0-9]*)$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?i:(x)?a+\\1a+!)");
`,
			errors: [{ messageId: "trade" }],
		},
		// Copies after large classes
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\p{L}(a)(?i:\\1)*A*!", "u");
`,
			errors: [{ messageId: "trade" }],
		},
		// Trades are the same either way around
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"(?:\\p{RGI_Emoji_Flag_Sequence}+?\\p{RGI_Emoji_Flag_Sequence}+?)*$",
	"v",
);
`,
			errors: [
				{ messageId: "trade" },
				{ messageId: "self" },
				{ messageId: "self" },
			],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(.+)(?:,(?i:\\1))*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)(?:(?i:\\1)\\w?)*$");
`,
			errors: [{ messageId: "trade" }, { messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\p{L}+)-(?i:\\1)-(?:(?i:\\1)|\\p{L})+$", "u");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(a+)-(?:(?i:\\1)|[\\q{aa}])+$", "v");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?i:(\\w+)=(?:\\1|\\w)+;)");
`,
			errors: [{ messageId: "self" }],
		},
		// whatever case or local flags they have
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^([a-z]+)=(?:(?i:\\1)?[A-Z])*$");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)(?:\\n(?i:\\1)|(?s:.)(?i:\\1))*$");
`,
			errors: [{ messageId: "trade" }, { messageId: "self" }],
		},
		// unless what they start with tells the ways apart
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\S+)(?:,(?i:\\1)|;(?i:\\1))*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(.+)(?:,\\s*(?i:\\1)|;\\s*(?i:\\1))*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(.+)(?:,(?i:\\1)(?:;(?i:\\1))?)*$");
`,
			errors: [{ messageId: "trade" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)(?:_(?i:\\1)?)*$");
`,
			errors: [{ messageId: "trade" }, { messageId: "self" }],
		},
		// Copies that can be skipped or swapped move what's around them
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?i:\\1)?\\w)*$");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?:(?i:\\1)|)\\w)*$");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?i:\\1)\\w|(?i:\\1))*$");
`,
			errors: [{ messageId: "self" }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?i:\\1)|\\w(?i:\\1))*$");
`,
			errors: [{ messageId: "self" }],
		},
		// Loops with other ways to match what a copy does
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(?i:(\\w+):(?:\\1|.)*)$");
`,
			errors: [{ messageId: "self" }],
		},
	],
	valid: [
		// Backreferences match fixed text, which doesn't trade
		// Copies that can't be skipped or swapped ambiguously
		String.raw`
import { regex } from "arkregex";
regex("^(\\S+)\\s(\\d+)(?:,(?i:\\1)(?:-(?i:\\2))?)*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^([^;]+)=(\\w+);(?:,(?i:\\1)|;(?i:\\2))*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^([a-z]+)=(\\d+);(?:(?i:\\1)(?i:\\2)?a)*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?i:\\1){2}\\w)*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(\\w+)=(?:(?i:\\1)a|;)*$");
`,
		// Loops in copies match fixed text too
		String.raw`
import { regex } from "arkregex";
regex("^([a-z]+)=((?:\\1|[A-Z])+);(?i:\\2)$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(?i:(\\s*)[a-z]+(?:\\n\\1\\s*[a-z]+)*)$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(\\w+)(?:\\s(?i:\\1)\\w*)*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(\\w+)\\s+(?i:\\1)\\w*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^([a-z]+)_(?i:\\1)[a-z0-9]*$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(?:(\\w+)\\s(?i:\\1)\\s?)+$");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b(\\w+)\\s+(?i:\\1)\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(\\w+)(?:,(?i:\\1))*$");
`,
	],
});

/* Seventh review round */

ruleTester.run("empty ranges in strings", noDupeDisjunctions, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a||");
`,
			errors: [
				{
					column: 11,
					endColumn: 11,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a|");
`,
						},
					],
				},
			],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|" + "|");
`,
			errors: [{ column: 16, endColumn: 16, messageId: "duplicate" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex(\`a|\${"|"}\`);
`,
			errors: [{ column: 14, endColumn: 14, messageId: "duplicate" }],
		},
		{
			code: `
import { regex } from "arkregex";
regex("a|||b");
`,
			errors: [
				{
					column: 11,
					endColumn: 11,
					messageId: "duplicate",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a||b");
`,
						},
					],
				},
				{
					column: 12,
					endColumn: 13,
					messageId: "prefixSubset",
					suggestions: [
						{
							messageId: "remove",
							output: `
import { regex } from "arkregex";
regex("a||");
`,
						},
					],
				},
			],
		},
	],
	valid: [],
});

ruleTester.run(
	"String.raw ranges that start at a line break",
	noControlCharacter,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex(String.raw\`a\r
b\`);
`,
				errors: [
					{
						column: 19,
						endColumn: 1,
						endLine: 4,
						line: 3,
						messageId: "unexpected",
					},
				],
			},
		],
		valid: [],
	},
);

/* Tenth review round */

// These would find other matches
ruleTester.run("assertions next to assertions", preferPredefinedAssertion, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(?<=\\w)(?=\\w)", "g");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\b(?!\\w)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<!\\w)\\b");
`,
		String.raw`
import { regex } from "arkregex";
regex("\\B(?=\\w)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?<=\\w)\\B");
`,
	],
});

ruleTester.run(
	"nested quantifiers that find other matches",
	noTriviallyNestedQuantifier,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("(?:(a)?){2}");
`,
			String.raw`
import { regex } from "arkregex";
regex("(?:(a)?){2}b\\1");
`,
			`
import { regex } from "arkregex";
regex("(?:(a)*|b){2,}");
`,
			`
import { regex } from "arkregex";
regex("(?:(?:|a){1,2})?");
`,
			String.raw`
import { regex } from "arkregex";
regex("(?:(?:a??){1,2}){2}\\b");
`,
			`
import { regex } from "arkregex";
regex("(?:(?:a??){0,2}|b)?");
`,
			`
import { regex } from "arkregex";
regex("(?:(a?)+|b){2,}");
`,
			String.raw`
import { regex } from "arkregex";
regex("(?:(?:ab|a)+|(b)){2,}\\1");
`,
		],
	},
);

ruleTester.run("empty backreferences", preferQuestionQuantifier, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("(a?)(?:\\1|b|)");
`,
		String.raw`
import { regex } from "arkregex";
regex("(?:(a)|b)(?:\\1|c|)");
`,
	],
});

// u stops empty matches inside surrogate pairs
ruleTester.run("empty matches", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a*", "g");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\\B");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

// The result's type would have to change too
ruleTester.run("checked types", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const f: () => T = () => regex("0", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const o: { f(): T } = {
	f() {
		return regex("0", "i");
	},
};
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const o: { f: () => T } = { f: () => regex("0", "i") };
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
async function f(): Promise<T> {
	return await regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
function* g(): Generator<T> {
	yield regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const a: T[] = [...[regex("0", "i")]];
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
let r: T;
r = (0, regex("0", "i"));
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const xs: T[] = ["a"].map(() => regex("0", "i"));
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
declare const f: "i";
switch (f) {
	case regex("0", "i").flags:
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const o = { i: 1 };
o[regex("0", "i").flags];
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const x: "i" = \`\${regex("0", "i").flags}\` as const;
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const C: new () => { m(): T } = class {
	m() {
		return regex("0", "i");
	}
};
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
switch (0) {
	case 0:
		function g(): T;
		function g() {
			return regex("0", "i");
		}
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
declare const t: { i: 1 };
const { [regex("0", "i").flags]: v } = t;
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
const o: { i: 1 } = { [regex("0", "i").flags]: 1 };
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
declare const o: { i: 1 } | { u: 1 };
if (regex("0", "i").flags in o) {
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
class C {
	[regex("0", "i").flags]() {}
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<"0", { flags: "i" }>;
function f() {
	return regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
	],
	valid: [],
});

/* Eleventh review round */

// The merged quantifier would try lengths in another order
ruleTester.run(
	"merged quantifiers that find other matches",
	noTriviallyNestedQuantifier,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("(?:\\d{2,3})+");
`,
			`
import { regex } from "arkregex";
regex("(?:a{2,3}){1,3}");
`,
			`
import { regex } from "arkregex";
regex("(?:(a{1,2})+){2}");
`,
			`
import { regex } from "arkregex";
regex("^(?:(?:a|b){2,}?){1,2}?(?!a)");
`,
		],
	},
);

// Removing these escapes would make new ones, as in \ca or \xa1
ruleTester.run("escapes that would make new ones", noUselessEscape, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x\\a1]");
`,
			errors: [{ messageId: "unnecessary" }],
			output: null,
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\\c\\a]");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\\c\\_]");
`,
	],
});

ruleTester.run("identity escapes that would make new ones", strict, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as("\\c\\a");
`,
			errors: [
				{ messageId: "invalidControlEscape" },
				{ messageId: "uselessEscape" },
			],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as("(a)\\1\\8");
`,
			errors: [{ messageId: "uselessEscape" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as("\\x\\a1");
`,
			errors: [
				{ messageId: "incompleteEscapeSequence" },
				{ messageId: "uselessEscape" },
			],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("quantifiers between escapes", noUselessQuantifier, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex.as("\\c{1}A");
`,
			errors: [{ messageId: "constOne" }],
			output: null,
		},
	],
	valid: [],
});

// \c0 is a control character only in a class
ruleTester.run("class-only escapes", noUselessCharacterClass, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex.as("[\\c0]*\\c{0}");
`,
	],
});

// These fold together with u since Unicode 15.1, which refa doesn't know
ruleTester.run("new case folding", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("ΐ", "i");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("more checked types", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
class C implements I {
	r() {
		return regex("0", "i");
	}
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
class C implements J {
	r = regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
const r: T = (() => regex("0", "i"))();
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		// Without types, callbacks' parameters may check their results
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
setTimeout(() => regex("0", "i"));
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
[1].forEach(() => regex("0", "i"));
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		// Other code can use TypeScript's private fields, as in new C()["r"]
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
class C {
	private readonly r = regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		// Nothing checks these
		{
			code: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
class C {
	readonly #r = regex("0", "i");
}
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex, type Regex } from "arkregex";
type T = Regex<\`\${string}0\${string}\`, { flags: "i" }>;
interface I {
	r(): T;
}
interface J {
	r: T;
}
class C {
	readonly #r = regex("0");
}
`,
		},
	],
	valid: [],
});

/* Twelfth review round */

// With u or v, unwrapping would join two halves of a surrogate pair into one character
ruleTester.run("unwrapping surrogate halves", noUselessNonCapturingGroup, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\uD83D(?:\uDE00)", "u");
`,
	],
});

ruleTester.run(
	"unwrapping classes of surrogate halves",
	noUselessCharacterClass,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex.as("\\uD83D[\\uDE00]", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex.as("\\uD83D[\\uDE00-\\uDE00]", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex("[\uD83D[\uDE00]]", "v");
`,
		],
	},
);

ruleTester.run("quantified surrogate halves", noUselessQuantifier, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\uD83D{1}\uDE00", "u");
`,
			errors: [{ messageId: "constOne" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("string literals of surrogate halves", noUselessStringLiteral, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\uD83D\\q{\\uDE00}]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// The engine knows case variants that refa's Unicode data doesn't, as in ƛ and U+A7DC
ruleTester.run("i flags with newer case variants", noUselessFlag, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("ƛ", "i");
`,
		`
import { regex } from "arkregex";
regex("ΐ", "iu");
`,
	],
});

ruleTester.run("adding i with newer case variants", useIgnoreCase, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("[aA]ƛ");
`,
		`
import { regex } from "arkregex";
regex("[aA]ﬅ", "u");
`,
	],
});

ruleTester.run("adding u with newer case variants", requireUnicodeRegexp, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\u{10D70}", "i");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

// Each removal was checked alone, but both together changed how \c and \\ are read
ruleTester.run(
	"several removals next to backslashes",
	noDupeCharactersCharacterClass,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("[c\\c\\\\c]");
`,
				errors: [
					{ messageId: "duplicate" },
					{ messageId: "duplicateNonObvious" },
					{ messageId: "duplicate" },
				],
				output: [
					String.raw`
import { regex } from "arkregex";
regex("[c\\c\\\\]");
`,
					String.raw`
import { regex } from "arkregex";
regex("[c\\c]");
`,
				],
			},
		],
		valid: [],
	},
);

// arkregex rejects ^ after another, which each fix checks against the pattern before it
ruleTester.run("several anchors in one pass", noTriviallyNestedAssertion, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(?<=^)\\b(?<=^)");
`,
			errors: [{ messageId: "unexpected" }, { messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("^\\b(?<=^)");
`,
		},
	],
	valid: [],
});

// arkregex counts * and + as taking up space, as in $(?:)*
ruleTester.run("anchors next to repeated nothing", noTriviallyNestedAssertion, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("(?=$)(?:)*");
`,
	],
});

// Callbacks, overloads and members of checked values are checked against their types
ruleTester.run("flags of checked callbacks", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
declare function make(f: () => unknown): void;
make(() => regex("0", "i"));
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
declare function make(f: () => unknown): void;
make(function () {
	return regex("0", "i");
});
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const xs: unknown[] = ["a"].map(() => regex("0", "i")).filter(Boolean);
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
function f(): unknown;
function f() {
	return regex("0", "i");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
class A {
	f(): unknown;
	f() {
		return regex("0", "i");
	}
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const a: unknown = [regex("0", "i")][0];
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const a: unknown = { r: regex("0", "i") }.r;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const a: { r: unknown } = { ...{ r: regex("0", "i") } };
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

/* Thirteenth review round */

// refa's Unicode property data is older than the engine's, as with letters added in Unicode 16
ruleTester.run("properties with newer data", noDupeCharactersCharacterClass, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\P{L}\\u1C89]", "u");
`,
			errors: [{ messageId: "subset" }],
			output: null,
		},
	],
	valid: [],
});

// refa doesn't know newer scripts at all, so patterns with them are reported without fixes
ruleTester.run("newer properties", preferD, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[0-9]\\p{Script=Kawi}", "u");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// Callbacks in arguments' objects and arrays, overloads with any names, and compared flags
ruleTester.run("more flags of checked callbacks", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
declare function use(o: unknown): void;
use({ make: () => regex("0", "i") });
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
declare function use(o: unknown): void;
use({
	make() {
		return regex("0", "i");
	},
});
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
declare function use(o: unknown): void;
use([() => regex("0", "i")]);
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
declare const b: boolean;
declare function use(o: unknown): void;
use(b ? () => regex("0", "i") : null);
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
class C {
	#m(): unknown;
	#m() {
		return regex("0", "i");
	}
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
class C {
	"m"(): unknown;
	"m"() {
		return regex("0", "i");
	}
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
export const a = regex("0", "i").flags === "i";
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
switch (regex("0", "i").flags) {
	case "i":
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

// arkregex's types use Uppercase and Lowercase, which change ß even though i doesn't
ruleTester.run("i flags that change types", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^ß$", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
	],
	valid: [],
});

// Fixes leave flags that are already invalid to no-invalid-regex
ruleTester.run("flags that are already invalid", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a", "ii");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("sorting flags that are already invalid", sortFlags, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a", "xu");
`,
			errors: [{ messageId: "unsorted" }],
			output: null,
		},
	],
	valid: [],
});

// arkregex accepts empty classes nested in others, but not on their own
ruleTester.run("fixes to empty classes", noUselessSetOperand, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[[\\q{}\\q{bc}d]&&[]]", "v");
`,
			errors: [{ messageId: "intersectionDisjoint" }],
			output: null,
		},
	],
	valid: [],
});

// prefer-regex writes NULs as \x00, and "\b" string escapes are left to no-unescaped-boundaries
ruleTester.run("escaped NULs and backspaces", noControlCharacter, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("\x00");
`,
		String.raw`
import { regex } from "arkregex";
regex("\u0000");
`,
		String.raw`
import { regex } from "arkregex";
regex("\bword\b");
`,
	],
});

/* Fourteenth review round */
// arkregex's types for i use Uppercase and Lowercase, which don't match what i folds
ruleTester.run("i flags on classes that change types", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[ß]", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[ŉ]", "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("case variants whose types differ with i", useIgnoreCase, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("[ßẞ]", "u");
`,
		`
import { regex } from "arkregex";
regex("^[σςΣ]$", "u");
`,
		`
import { regex } from "arkregex";
regex("^[aA]ß$");
`,
	],
});

// Ranges written with string escapes are as clear as with pattern escapes
ruleTester.run("ranges written as string escapes", noObscureRange, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("[\u0300-\u036f]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\u4e00-\u9fff]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\xC0-\xFF]", "u");
`,
		String.raw`
import { regex } from "arkregex";
regex("[\u200b-\u200d\ufeff]", "u");
`,
	],
});

ruleTester.run(
	"ranges written as string escapes",
	noMisleadingUnicodeCharacter,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("[\u0300-\u036f]", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex("[\u4e00-\u9fff]", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex("[\xC0-\xFF]", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex("[\u200b-\u200d\ufeff]", "u");
`,
		],
	},
);

// Empty classes are left to no-empty-character-class
ruleTester.run("empty nested classes", noDupeCharactersCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("[[]]", "v");
`,
		`
import { regex } from "arkregex";
regex("[a[]]", "v");
`,
	],
});

/* Fifteenth review round */
// arkregex's types list case variants for i of only the first six cased characters
ruleTester.run("adding i past arkregex's case variants", useIgnoreCase, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[aA][bB][cC][dD][eE][fF]$");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^[a][b][c][d][e][f]$", "i");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^[aA][bB][cC][dD][eE][fF][gG]$");
`,
		`
import { regex } from "arkregex";
regex("^[aA]bcdefg$");
`,
	],
});

ruleTester.run("cased ranges with i", noUselessRange, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[a-a]bcdefg$");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^[a]bcdefg$");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^[a-a]bcdefg$", "i");
`,
	],
});

ruleTester.run("cased ranges with i", noUselessCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("^[a-a]bcdefg$", "i");
`,
	],
});

/* Sixteenth review round */
ruleTester.run("cased ranges in (?i:)", noUselessRange, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("^(?i:[a-b]cdefgh)$");
`,
	],
});

ruleTester.run("cased ranges in (?i:)", noUselessCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("^(?i:[a-a]bcdefg)$");
`,
	],
});

// arkregex's types repeat unions twice before widening them to string
ruleTester.run("merging quantifiers of unions", noTriviallyNestedQuantifier, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^(?:a{2}){2}$");
`,
			errors: [{ messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("^a{4}$");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("^(?:[01]+)+$");
`,
			errors: [{ messageId: "nested" }],
			output: `
import { regex } from "arkregex";
regex("^[01]+$");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^(?:[01]{2}){2}$");
`,
		`
import { regex } from "arkregex";
regex("^(?:a{2}){2}$", "i");
`,
		`
import { regex } from "arkregex";
regex("^(?:={40}){30}$");
`,
	],
});

/* Eighteenth review round */
// arkregex's types list case variants for i for the first six characters
ruleTester.run("cased ranges with i within six", noUselessRange, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[c-c]ase$", "i");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^[c]ase$", "i");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^[c-c]ase-sensitive$", "i");
`,
	],
});

ruleTester.run("cased ranges with i within six", noUselessCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[c-c]ase$", "i");
`,
			errors: [{ messageId: "unexpectedCharacterClassWith" }],
			output: `
import { regex } from "arkregex";
regex("^case$", "i");
`,
		},
	],
	valid: [
		`
import { regex } from "arkregex";
regex("^[c-c]ase-sensitive$", "i");
`,
	],
});

// arkregex's types give classes with ranges, ., \d and \w string or `${number}`
ruleTester.run(
	"merging quantifiers of non-unions",
	noTriviallyNestedQuantifier,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("^#(?:[0-9a-f]{2}){3}$", "i");
`,
				errors: [{ messageId: "nested" }],
				output: `
import { regex } from "arkregex";
regex("^#[0-9a-f]{6}$", "i");
`,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("^(?:\\d{2}){2}$");
`,
				errors: [{ messageId: "nested" }],
				output: String.raw`
import { regex } from "arkregex";
regex("^\\d{4}$");
`,
			},
		],
		valid: [
			`
import { regex } from "arkregex";
regex("^(?:[ab]{2}){3}$");
`,
		],
	},
);

ruleTester.run("modifier groups elsewhere", preferD, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("a(?i:b)[0-9]");
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
regex("a(?i:b)\\d");
`,
		},
	],
	valid: [],
});

ruleTester.run("modifier groups elsewhere", noUselessStringLiteral, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a(?i:b)[\\q{g}]", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("a(?i:b)[g]", "v");
`,
		},
	],
	valid: [],
});

ruleTester.run(
	"pieces that would join into new escapes",
	preferCharacterClass,
	{
		invalid: [
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?:\\x|4|1)");
`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?:[a\\c]|[0-9])");
`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?:[\\1]|0)");
`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
			{
				code: String.raw`
import { regex } from "arkregex";
regex("(?:[\\0]|1)");
`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
		],
		valid: [],
	},
);

ruleTester.run(
	"escapes that mean something else outside classes",
	noUselessCharacterClass,
	{
		invalid: [],
		valid: [
			String.raw`
import { regex } from "arkregex";
regex("x[\\B]y");
`,
			String.raw`
import { regex } from "arkregex";
regex("x[\\b-\\b]y");
`,
			String.raw`
import { regex } from "arkregex";
regex("x[\\b-\\b]y", "u");
`,
			String.raw`
import { regex } from "arkregex";
regex("(a)[\\1-\\1]");
`,
		],
	},
);

/* Nineteenth review round */
ruleTester.run("lazy ends with captures", noLazyEnds, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
const r = regex("(b)(a)??");
r.exec("");
`,
			errors: [
				{
					messageId: "uselessElement",
					suggestions: [
						{
							messageId: "suggestMakeGreedy",
							output: `
import { regex } from "arkregex";
const r = regex("(b)(a)?");
r.exec("");
`,
						},
					],
				},
			],
		},
	],
	valid: [],
});

ruleTester.run("braces of property escapes without u", strict, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^\\p{L}+$");
`,
			errors: [
				{ messageId: "invalidPropertyEscape" },
				{ messageId: "unescapedSourceCharacter" },
				{ messageId: "unescapedSourceCharacter" },
			],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("classes in (?-i:) with i", preferD, {
	invalid: [],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("^(?-i:[a-z\\W_])$", "i");
`,
	],
});

// arkregex's types give ranges of digits `${number}`, which with other characters
// make unions it repeats twice
ruleTester.run(
	"merging quantifiers of digit ranges",
	noTriviallyNestedQuantifier,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("^(?:[1-2a]{2}){2}$");
`,
			`
import { regex } from "arkregex";
regex("^(?:[1-9_]{2}){2}$");
`,
		],
	},
);

// arkregex's types list σ and Σ for σ with i, but not ς
ruleTester.run(
	"ranges of characters with cases types leave out",
	noUselessRange,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("^[σ-σ]$", "i");
`,
			`
import { regex } from "arkregex";
regex("^x[µ-µ]$", "i");
`,
		],
	},
);

ruleTester.run(
	"ranges of characters with cases types leave out",
	noUselessCharacterClass,
	{
		invalid: [],
		valid: [
			`
import { regex } from "arkregex";
regex("^[σ-σ]$", "i");
`,
		],
	},
);

/* Twentieth review round */
// arkregex's types list σ and Σ for σ with i, and leave out ς
ruleTester.run(
	"characters with cases types leave out",
	noDupeCharactersCharacterClass,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("^[σς]$", "i");
`,
				errors: [{ messageId: "duplicateNonObvious" }],
				output: null,
			},
		],
		valid: [],
	},
);

ruleTester.run(
	"characters with cases types leave out",
	noUselessCharacterClass,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("^[[σ]]$", "iv");
`,
				errors: [
					{ messageId: "unexpectedCharacterClassWith" },
					{ messageId: "unexpectedCharacterClassWith" },
				],
				output: null,
			},
		],
		valid: [],
	},
);

// arkregex's types give Lowercase<ǅ> | Uppercase<ǅ>, which leaves out ǅ
ruleTester.run("letters in title case", noUselessRange, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
regex("[ǅ-ǅ]", "i");
`,
	],
});

// refa's Unicode data doesn't know ΐ and ΐ are cases of each other
ruleTester.run("case pairs newer than refa's data", noUselessSetOperand, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("[ΐ--ΐ]", "iv");
`,
			errors: [{ messageId: "subtractionSubset" }],
			output: null,
		},
	],
	valid: [],
});

// Removing captures would change the groups exec() returns
ruleTester.run("lookarounds with captures", noUselessAssertions, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^(?:(a)(?=b)c|(d))$");
`,
			errors: [{ messageId: "alwaysForLookaround", suggestions: [] }],
		},
	],
	valid: [
		String.raw`
import { regex } from "arkregex";
regex("^(?=(?<first>\\w))\\w+$");
`,
		String.raw`
import { regex } from "arkregex";
regex("^(?=(\\w))\\w+\\1$", "u");
`,
	],
});

ruleTester.run("quantifiers with captures", noContradictionWithAssertion, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^a(?!b)(b)*(c)$", "u");
`,
			errors: [{ messageId: "cannotEnterQuantifier", suggestions: [] }],
		},
	],
	valid: [],
});

ruleTester.run("octal escapes that would join what's before them", strict, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("(a)\\1\\060");
`,
			errors: [{ messageId: "octalEscape", suggestions: [] }],
			output: null,
		},
	],
	valid: [],
});

/* Twenty-first review round */
// arkregex's types apply quantifiers to an astral character's low half, and list
// classes' characters by UTF-16 unit, so 😀? is typed "\uD83D" | "😀"
ruleTester.run(
	"astral characters under quantifiers",
	noUselessNonCapturingGroup,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
regex("^(?:😀)?$", "u");
`,
				errors: [{ messageId: "unexpected" }],
				output: null,
			},
		],
		valid: [],
	},
);

ruleTester.run("astral characters under quantifiers", noUselessCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[😀]*$", "v");
`,
			errors: [{ messageId: "unexpectedCharacterClassWith" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("^[😀]$", "v");
`,
			errors: [{ messageId: "unexpectedCharacterClassWith" }],
			output: `
import { regex } from "arkregex";
regex("^😀$", "v");
`,
		},
		// arkregex's types give astral letters no cases
		{
			code: `
import { regex } from "arkregex";
regex("[𐐀]", "iu");
`,
			errors: [{ messageId: "unexpectedCharacterClassWith" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("astral characters in classes", noUselessStringLiteral, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^[\\q{😀}]$", "v");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// Astral letters, such as 𐐀, only have cases with u
ruleTester.run("astral letters with i", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("𐐀", "i");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("😀", "i");
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
regex("😀", "iu");
`,
		},
	],
	valid: [],
});

// The capturing alternative would capture what the removed one matched
ruleTester.run("alternatives covered by captures", noDupeDisjunctions, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^(?:no|([a-z]{2}))$", "u");
`,
			errors: [{ messageId: "subset", suggestions: [] }],
		},
	],
	valid: [],
});

// Without v, [ in a class doesn't start another class
ruleTester.run("[ in classes before captures", noUselessAssertions, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^(?:[^[]+(?=\\s)(a)|b)$");
`,
			errors: [{ messageId: "alwaysForLookaround", suggestions: [] }],
		},
	],
	valid: [],
});

// arkregex rejects \/
ruleTester.run("octal escapes for slashes", strict, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\\057b");
`,
			errors: [
				{
					messageId: "octalEscape",
					suggestions: [
						{
							messageId: "hexEscapeSuggestion",
							output: `
import { regex } from "arkregex";
regex("a/b");
`,
						},
					],
				},
			],
		},
	],
	valid: [],
});

// Flags that can't be read statically could include i, or u or v, which change how
// patterns parse
ruleTester.run("flags that aren't static", preferCharacterClass, {
	invalid: [],
	valid: [
		`
import { regex } from "arkregex";
declare const ignoreCase: boolean;
regex("(?:b|ab|A|c)", ignoreCase ? "i" : "");
`,
		`
import { regex } from "arkregex";
export const emoji = (flags: "u" | "gu") => regex("^[😀👍]+$", flags);
`,
	],
});

/* Twenty-second review round */
// Removing the flags argument has to step past parentheses and keep comments
ruleTester.run("flags arguments that go", noUselessFlag, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(("[0-9]"), "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex(("[0-9]"));
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]", ("i"));
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex("[0-9]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]", "i",);
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex("[0-9]");
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]" /* digits */, "i");
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex("[0-9]" /* digits */);
`,
		},
		{
			code: `
import { regex } from "arkregex";
regex("[0-9]", "i" /* flags */);
`,
			errors: [{ messageId: "uselessIgnoreCaseFlag" }],
			output: `
import { regex } from "arkregex";
regex("[0-9]", "" /* flags */);
`,
		},
	],
	valid: [],
});

// [%-0-9] would make %-0 a range
ruleTester.run("ranges next to hyphens", preferD, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[%-\\d]");
`,
			errors: [{ messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: null,
		},
	],
	valid: [],
});

// arkregex lists the characters of classes with \d and digit ranges, splitting 😀 into
// halves, and types classes with \x, \u and \c escapes as string
ruleTester.run("classes arkregex lists", noDupeCharactersCharacterClass, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^[😀\\d\\x30]$", "u");
`,
			errors: [{ messageId: "subset" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^[😀\\u{1F600}]$", "u");
`,
			errors: [{ messageId: "duplicateNonObvious" }],
			output: null,
		},
	],
	valid: [],
});

// Each fix alone leaves a nested class or range, but together they'd make [😀x😁]
ruleTester.run("fixes that together list astral characters", noUselessRange, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[a-a😀b-b]$", "u");
`,
			errors: [{ messageId: "unexpected" }, { messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^[a😀b-b]$", "u");
`,
		},
	],
	valid: [],
});

/* Twenty-third review round */
// [b-b] is typed as string, which hides the halves [a😀] is typed as, until it's b
ruleTester.run("splits neighbors hide", noUselessRange, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("^[b-b][a😀]$", "u");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
regex("^😀[b-b]$", "u");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
regex("^😀[b]$", "u");
`,
		},
	],
	valid: [],
});

// Without u, \1 and \c followed by 0 are other escapes
ruleTester.run("ranges after escapes that take digits", preferD, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\0\\d]");
`,
			errors: [{ messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\1\\d]");
`,
			errors: [{ messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\c\\d]");
`,
			errors: [{ messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("[\\x3\\d]");
`,
			errors: [{ messageId: "unexpected" }],
			options: [{ insideCharacterClass: "range" }],
			output: null,
		},
	],
	valid: [],
});

// \x2B is +, so escaping the backspace would make \b+, a syntax error, and \x5c is a
// backslash, so \x5c\\b would match a backslash and b
ruleTester.run("backspaces the source doesn't show", noUnescapedBoundaries, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\b\x2B");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("a\b{" + "2}");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
		{
			code: String.raw`
import { regex } from "arkregex";
regex("\x5c\b");
`,
			errors: [{ messageId: "unescaped", suggestions: [] }],
		},
	],
	valid: [],
});

/* Twenty-fourth review round */
// Joining sequences, or adding i, can take arkregex's types more steps than TypeScript allows
ruleTester.run("sequences that unwrapping joins", noUselessNonCapturingGroup, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"^\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.(?:\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.)$",
);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("lookarounds that inlining joins", noExtraLookaroundAssertions, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex(
	"^(?=\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.(?=\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.\\.))",
);
`,
			errors: [{ messageId: "canBeInlined" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("i on long text", useIgnoreCase, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^[vV]1\\.0\\.0 - 2024-01-01 12:00:00 - 2024-12-31 23:59:59$");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// Backspaces in classes are left as they are, so only those outside are counted
ruleTester.run("backspaces in classes and outside", noUnescapedBoundaries, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("^[\b\t]*\bword\b", "u");
`,
			errors: [
				{
					messageId: "unescaped",
					suggestions: [
						{
							messageId: "escapeBoundary",
							output: String.raw`
import { regex } from "arkregex";
regex("^[\b\t]*\\bword\\b", "u");
`,
						},
					],
				},
			],
		},
	],
	valid: [],
});

// Each alternative takes arkregex's types a step
ruleTester.run("many short alternatives", noUselessNonCapturingGroup, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex("q|r|s|t|u|v|w|x|y|z|0|1|2|3|4|5|(?:a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p)");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

// With v, each element of a class takes arkregex's types half a step
ruleTester.run("long classes with v", preferCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(
	"[一丁丂七丄丅丆万丈三上下丌不与丏丐丑丒专且丕世丗丘丙业丛东丝丞丟丠両丢丣两严並丧丨丩个丫丬中丮丯丰丱串丳临丵丶丷丸丹为主丼丽举丿乀乁乂乃乄久乆乇么义乊之乌乍乎乏乐乑乒乓乔乕乖乗乘乙乚乛乜]|九",
	"v",
);
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
	],
	valid: [],
});

ruleTester.run("nested long classes with v", noUselessCharacterClass, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
regex(
	"[[一丁丂七丄丅丆万丈三上下丌不与丏丐丑丒专且丕世丗丘丙业丛东丝丞丟丠両丢丣两严並丧丨丩个丫丬中丮][丯丰丱串丳临丵丶丷丸丹为主丼丽举丿乀乁乂乃乄久乆乇么义乊之乌乍乎乏乐乑乒乓乔乕乖乗乘乙乚乛乜九]]",
	"v",
);
`,
			errors: [
				{ messageId: "unexpectedUnnecessaryNestingCharacterClass" },
				{ messageId: "unexpectedUnnecessaryNestingCharacterClass" },
			],
			output: null,
		},
	],
	valid: [],
});

// Later assignments are checked against the type the first value gives
ruleTester.run("flags of values that can change", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
let hex = regex("^[0-9a-f]+$");
hex = regex("^[0-9]+$");
`,
			errors: [{ messageId: "require" }, { messageId: "require" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class C {
	separator = regex("\s+");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

// Later writes are checked against the type the first value gives
ruleTester.run("patterns of values that are written again", negation, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
export function count(text: string, digit = regex("[^\\D]")) {
	digit = regex("x");
	return text.split(digit);
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class A {
	constructor(public separator = regex("[^\\D]")) {}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class B {
	separator = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class C {
	separator = regex("[^\\D]");
	swap() {
		[this.separator] = [regex(",")];
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class D {
	separator = regex("[^\\D]");
	all() {
		for (this.separator of [regex(",")]);
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class E {
	separator = regex("[^\\D]");
	reset() {
		this.separator! = regex(",");
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
namespace N {
	export let r = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class G {
	readonly separator = regex("[^\\D]");
	constructor() {
		this.separator = regex(",");
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class H {
	separator = regex("[^\\D]");
}
export { H };
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class I {
	separator = regex("[^\\D]");
}
export class J extends I {}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const fallback = regex("[^\\D]");
export function split(commas: boolean) {
	let separator = fallback;
	if (commas) separator = regex(",");
	return separator;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const fallback = regex("[^\\D]");
export const other: typeof fallback = fallback;
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export async function f() {
	let separator = await regex("[^\\D]");
	separator = regex(",");
	return separator;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class K {
	separator = regex("[^\\D]");
}
class L extends K {
	override separator = regex(",");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class F {
	readonly separator = regex("[^\\D]");
	#other = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }, { messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
class F {
	readonly separator = regex("[^\\D]");
	#other = regex("\\d");
}
`,
		},
	],
	valid: [],
});

// Directly nested capturing groups take arkregex's types two steps each
ruleTester.run("nested capturing groups", noRegexSpaces, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
regex("((((((((((((((((((((x  y\\.\\.\\.\\.\\.))))))))))))))))))))");
`,
			errors: [{ messageId: "spaces" }],
			output: null,
		},
	],
	valid: [],
});

// Readonly fields can still be written in constructors
ruleTester.run("flags of readonly fields written again", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
class C {
	readonly separator = regex("a");
	constructor() {
		this.separator = regex("b");
	}
}
`,
			errors: [{ messageId: "require" }, { messageId: "require" }],
			output: null,
		},
	],
	valid: [],
});

/* Thirtieth review round */

// Types are taken through members, copies of members and structural checks
ruleTester.run("patterns whose types are taken in other ways", negation, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
const sep = regex("[^\\D]");
export const s: typeof sep.infer = ",";
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class C {
	static readonly sep = regex("[^\\D]");
}
export const x: typeof C.sep = regex(",");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class C {
	readonly sep = regex("[^\\D]");
	declare other: typeof this.sep;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
namespace N {
	export const sep = regex("[^\\D]");
}
export const x: typeof N.sep = regex(",");
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const a = regex("[^\\D]");
const b = a;
const c = b;
const d = c;
const e = d;
export function f(x: boolean) {
	let s = e;
	if (x) s = regex(",");
	return s;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class C {
	private readonly re = regex("[^\\D]");
	f(b: boolean) {
		let s = this.re;
		if (b) s = regex(",");
		return s;
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class C {
	readonly #re = regex("[^\\D]");
	f(b: boolean) {
		let { re } = { re: this.#re };
		if (b) re = regex(",");
		return re;
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
export class C {
	readonly sep = regex("[^\\D]");
}
export const c: C = { sep: regex(",") };
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
class B {
	protected readonly sep = regex("[^\\D]");
}
class D extends B {
	protected override readonly sep = regex(",");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// Other code can use TypeScript's private fields, as in new C()["digit"]
		{
			code: String.raw`
import { regex } from "arkregex";
export class ParseError extends Error {
	private readonly digit = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const field = "digit";
export class C {
	private digit = regex("[^\\D]");
	reset() {
		this[field] = regex(",");
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// What .test() narrows to and what .exec() matches would change
		{
			code: String.raw`
import { regex } from "arkregex";
const version = regex("^v([^\\D])$");
export function major(s: string) {
	let n = version.exec(s)?.[1];
	if (n === undefined) n = "none";
	return n;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const digit = regex("^[^\\D]$");
export function f(s: string) {
	if (digit.test(s)) {
		let t = s;
		t = "zz";
		return t;
	}
}
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// vars can be declared again with other types
		{
			code: String.raw`
import { regex } from "arkregex";
var r = regex("[^\\D]");
var r: typeof r;
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		// as can JSDoc types
		{
			code: String.raw`
import { regex } from "arkregex";
const r = regex("[^\\D]");
/** @type {typeof r} */ export const z = r;
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},

		// Subclasses' own fields may narrow
		{
			code: String.raw`
import { regex } from "arkregex";
export class ParseError extends Error {
	readonly #digit = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
export class ParseError extends Error {
	readonly #digit = regex("\\d");
}
`,
		},
		// this[key] = … in other classes can't write it
		{
			code: String.raw`
import { regex } from "arkregex";
class Options {
	constructor(o: object) {
		Object.assign(this, o);
	}
}
export class C {
	readonly #digit = regex("[^\\D]");
}
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
class Options {
	constructor(o: object) {
		Object.assign(this, o);
	}
}
export class C {
	readonly #digit = regex("\\d");
}
`,
		},
		// Unused results and arguments that can't be narrowed take no types
		{
			code: String.raw`
import { regex } from "arkregex";
const digit = regex("[^\\D]");
export function f(s: string) {
	digit.test(s);
	return digit.test(s.trim()) && digit.exec(s) !== null;
}
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const digit = regex("\\d");
export function f(s: string) {
	digit.test(s);
	return digit.test(s.trim()) && digit.exec(s) !== null;
}
`,
		},
	],
	valid: [],
});

ruleTester.run(
	"flags whose types are taken in other ways",
	requireUnicodeRegexp,
	{
		invalid: [
			{
				code: `
import { regex } from "arkregex";
const re = regex("1");
export const f: typeof re.flags = "";
`,
				errors: [{ messageId: "require" }],
				output: null,
			},
			{
				code: `
import { regex } from "arkregex";
const re = regex("1");
export function g(b: boolean) {
	let f = re.flags;
	if (b) f = regex("x").flags;
	return f;
}
`,
				errors: [{ messageId: "require" }, { messageId: "require" }],
				output: null,
			},
			// Subclasses' fields must take their bases' flags
			{
				code: `
import { regex } from "arkregex";
class Base {
	protected readonly digit = regex("1");
}
export class ParseError extends Base {
	protected override readonly digit = regex("2");
}
`,
				errors: [{ messageId: "require" }, { messageId: "require" }],
				output: null,
			},
		],
		valid: [],
	},
);

/* Thirty-first review round */

// Changes to types are only made where every use is known not to rely on them
ruleTester.run("uses that rely on types", requireUnicodeRegexp, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
let x = regex("b", "u");
x = r;
export { x };
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export const c = r satisfies RegExp;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export const c = r as RegExp;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
export class Parser {
	public readonly separator = regex("a");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
function same<T>(a: T, b: T) {
	return a === b;
}
const r = regex("a");
export const x = same(r, r);
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
namespace N {
	export const sep = regex("a");
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export const f = r.flags;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
export class C {
	private readonly r = regex("a");
	f(s: string) {
		return s.match(this.r);
	}
}
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export const m = r.exec("a");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a", "d");
export const i = r.exec("a")?.indices;
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
var r = regex("a");
r.test("a");
`,
			errors: [{ messageId: "require" }],
			output: null,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export function f(s: string) {
	r.lastIndex = 0;
	let p = r.lastIndex;
	p = r.lastIndex;
	return r.test(s) && p > 0 && r.source;
}
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
const r = regex("a", "u");
export function f(s: string) {
	r.lastIndex = 0;
	let p = r.lastIndex;
	p = r.lastIndex;
	return r.test(s) && p > 0 && r.source;
}
`,
		},
		{
			code: `
import { regex } from "arkregex";
const r = regex("a");
export const parts = (s: string) =>
	s
		.split(r)
		.concat(s.replace(r, ""))
		.concat(String(r.exec(s)?.[0]));
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
const r = regex("a", "u");
export const parts = (s: string) =>
	s
		.split(r)
		.concat(s.replace(r, ""))
		.concat(String(r.exec(s)?.[0]));
`,
		},
		{
			code: `
import { regex } from "arkregex";
export class C {
	static readonly #r = regex("a");
	f(s: string) {
		return C.#r.test(s);
	}
}
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
export class C {
	static readonly #r = regex("a", "u");
	f(s: string) {
		return C.#r.test(s);
	}
}
`,
		},
		{
			code: `
import { regex } from "arkregex";
export class C {
	readonly #r = regex("a");
	f(s: string) {
		return s.match(this.#r);
	}
}
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
export class C {
	readonly #r = regex("a", "u");
	f(s: string) {
		return s.match(this.#r);
	}
}
`,
		},
		// Only the flags in its types change, which what .test() narrows to and what
		// .exec() matches don't have
		{
			code: `
import { regex } from "arkregex";
const r = regex("(a)");
export function f(s: string) {
	const m = r.exec(s);
	if (r.test(s)) return s;
	return m?.[1] ?? m?.index;
}
`,
			errors: [{ messageId: "require" }],
			output: `
import { regex } from "arkregex";
const r = regex("(a)", "u");
export function f(s: string) {
	const m = r.exec(s);
	if (r.test(s)) return s;
	return m?.[1] ?? m?.index;
}
`,
		},
	],
	valid: [],
});

/* Thirty-second review round */

// Under i, arkregex counts cased characters from where groups start
ruleTester.run("groups under i", noUselessNonCapturingGroup, {
	invalid: [
		{
			code: String.raw`
import { regex } from "arkregex";
const keyword = regex("^(?:select|(?:\\d)+x)$", "iu");
export const f = (s: string) => keyword.exec(s)?.[0];
`,
			errors: [{ messageId: "unexpected" }],
			output: null,
		},
		{
			code: String.raw`
import { regex } from "arkregex";
const keyword = regex("^(?:select|(?:\\d)+x)$", "u");
export const f = (s: string) => keyword.exec(s)?.[0];
`,
			errors: [{ messageId: "unexpected" }],
			output: String.raw`
import { regex } from "arkregex";
const keyword = regex("^(?:select|\\d+x)$", "u");
export const f = (s: string) => keyword.exec(s)?.[0];
`,
		},
	],
	valid: [],
});

// The types of regex.as() come from its type arguments
ruleTester.run("patterns of regex.as()", noUselessRange, {
	invalid: [
		{
			code: `
import { regex } from "arkregex";
export const bit = regex.as<\`\${number}\`>("^[0-1]$", "u");
`,
			errors: [{ messageId: "unexpected" }],
			output: `
import { regex } from "arkregex";
export const bit = regex.as<\`\${number}\`>("^[01]$", "u");
`,
		},
	],
	valid: [],
});
