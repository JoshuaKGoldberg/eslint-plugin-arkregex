import { rule as noAs } from "./no-as.ts";
import { rule as noInvalidRegex } from "./no-invalid-regex.ts";
import { rule as noLegacyFeatures } from "./no-legacy-features.ts";
import { rule as noMissingGFlag } from "./no-missing-g-flag.ts";
import { rule as noNeverNarrowing } from "./no-never-narrowing.ts";
import { rule as noRuntimeInfer } from "./no-runtime-infer.ts";
import { rule as noUnescapedBoundaries } from "./no-unescaped-boundaries.ts";
import { rule as noUntypedAs } from "./no-untyped-as.ts";
import { rule as noWideningAnnotations } from "./no-widening-annotations.ts";
import { rule as confusingQuantifier } from "./patterns/confusing-quantifier.ts";
import { rule as matchAny } from "./patterns/match-any.ts";
import { rule as negation } from "./patterns/negation.ts";
import { rule as noContradictionWithAssertion } from "./patterns/no-contradiction-with-assertion.ts";
import { rule as noControlCharacter } from "./patterns/no-control-character.ts";
import { rule as noDupeCharactersCharacterClass } from "./patterns/no-dupe-characters-character-class.ts";
import { rule as noDupeDisjunctions } from "./patterns/no-dupe-disjunctions.ts";
import { rule as noEmptyAlternative } from "./patterns/no-empty-alternative.ts";
import { rule as noEmptyCapturingGroup } from "./patterns/no-empty-capturing-group.ts";
import { rule as noEmptyCharacterClass } from "./patterns/no-empty-character-class.ts";
import { rule as noEmptyGroup } from "./patterns/no-empty-group.ts";
import { rule as noEmptyLookaroundsAssertion } from "./patterns/no-empty-lookarounds-assertion.ts";
import { rule as noEmptyStringLiteral } from "./patterns/no-empty-string-literal.ts";
import { rule as noEscapeBackspace } from "./patterns/no-escape-backspace.ts";
import { rule as noExtraLookaroundAssertions } from "./patterns/no-extra-lookaround-assertions.ts";
import { rule as noInvisibleCharacter } from "./patterns/no-invisible-character.ts";
import { rule as noLazyEnds } from "./patterns/no-lazy-ends.ts";
import { rule as noMisleadingCapturingGroup } from "./patterns/no-misleading-capturing-group.ts";
import { rule as noMisleadingUnicodeCharacter } from "./patterns/no-misleading-unicode-character.ts";
import { rule as noObscureRange } from "./patterns/no-obscure-range.ts";
import { rule as noOptionalAssertion } from "./patterns/no-optional-assertion.ts";
import { rule as noPotentiallyUselessBackreference } from "./patterns/no-potentially-useless-backreference.ts";
import { rule as noRegexSpaces } from "./patterns/no-regex-spaces.ts";
import { rule as noSuperLinearBacktracking } from "./patterns/no-super-linear-backtracking.ts";
import { rule as noSuperLinearMove } from "./patterns/no-super-linear-move.ts";
import { rule as noTriviallyNestedAssertion } from "./patterns/no-trivially-nested-assertion.ts";
import { rule as noTriviallyNestedQuantifier } from "./patterns/no-trivially-nested-quantifier.ts";
import { rule as noUnusedCapturingGroup } from "./patterns/no-unused-capturing-group.ts";
import { rule as noUselessAssertions } from "./patterns/no-useless-assertions.ts";
import { rule as noUselessBackreference } from "./patterns/no-useless-backreference.ts";
import { rule as noUselessCharacterClass } from "./patterns/no-useless-character-class.ts";
import { rule as noUselessDollarReplacements } from "./patterns/no-useless-dollar-replacements.ts";
import { rule as noUselessEscape } from "./patterns/no-useless-escape.ts";
import { rule as noUselessFlag } from "./patterns/no-useless-flag.ts";
import { rule as noUselessLazy } from "./patterns/no-useless-lazy.ts";
import { rule as noUselessNonCapturingGroup } from "./patterns/no-useless-non-capturing-group.ts";
import { rule as noUselessQuantifier } from "./patterns/no-useless-quantifier.ts";
import { rule as noUselessRange } from "./patterns/no-useless-range.ts";
import { rule as noUselessSetOperand } from "./patterns/no-useless-set-operand.ts";
import { rule as noUselessStringLiteral } from "./patterns/no-useless-string-literal.ts";
import { rule as noUselessTwoNumsQuantifier } from "./patterns/no-useless-two-nums-quantifier.ts";
import { rule as noZeroQuantifier } from "./patterns/no-zero-quantifier.ts";
import { rule as optimalLookaroundQuantifier } from "./patterns/optimal-lookaround-quantifier.ts";
import { rule as optimalQuantifierConcatenation } from "./patterns/optimal-quantifier-concatenation.ts";
import { rule as preferCharacterClass } from "./patterns/prefer-character-class.ts";
import { rule as preferD } from "./patterns/prefer-d.ts";
import { rule as preferPlusQuantifier } from "./patterns/prefer-plus-quantifier.ts";
import { rule as preferPredefinedAssertion } from "./patterns/prefer-predefined-assertion.ts";
import { rule as preferQuestionQuantifier } from "./patterns/prefer-question-quantifier.ts";
import { rule as preferSetOperation } from "./patterns/prefer-set-operation.ts";
import { rule as preferStarQuantifier } from "./patterns/prefer-star-quantifier.ts";
import { rule as preferW } from "./patterns/prefer-w.ts";
import { rule as requireUnicodeRegexp } from "./patterns/require-unicode-regexp.ts";
import { rule as simplifySetOperations } from "./patterns/simplify-set-operations.ts";
import { rule as sortFlags } from "./patterns/sort-flags.ts";
import { rule as strict } from "./patterns/strict.ts";
import { rule as useIgnoreCase } from "./patterns/use-ignore-case.ts";
import { rule as preferExec } from "./prefer-exec.ts";
import { rule as preferRegex } from "./prefer-regex.ts";
import { rule as validAsTypes } from "./valid-as-types.ts";

export const rules = {
	"confusing-quantifier": confusingQuantifier,
	"match-any": matchAny,
	negation,
	"no-as": noAs,
	"no-contradiction-with-assertion": noContradictionWithAssertion,
	"no-control-character": noControlCharacter,
	"no-dupe-characters-character-class": noDupeCharactersCharacterClass,
	"no-dupe-disjunctions": noDupeDisjunctions,
	"no-empty-alternative": noEmptyAlternative,
	"no-empty-capturing-group": noEmptyCapturingGroup,
	"no-empty-character-class": noEmptyCharacterClass,
	"no-empty-group": noEmptyGroup,
	"no-empty-lookarounds-assertion": noEmptyLookaroundsAssertion,
	"no-empty-string-literal": noEmptyStringLiteral,
	"no-escape-backspace": noEscapeBackspace,
	"no-extra-lookaround-assertions": noExtraLookaroundAssertions,
	"no-invalid-regex": noInvalidRegex,
	"no-invisible-character": noInvisibleCharacter,
	"no-lazy-ends": noLazyEnds,
	"no-legacy-features": noLegacyFeatures,
	"no-misleading-capturing-group": noMisleadingCapturingGroup,
	"no-misleading-unicode-character": noMisleadingUnicodeCharacter,
	"no-missing-g-flag": noMissingGFlag,
	"no-never-narrowing": noNeverNarrowing,
	"no-obscure-range": noObscureRange,
	"no-optional-assertion": noOptionalAssertion,
	"no-potentially-useless-backreference": noPotentiallyUselessBackreference,
	"no-regex-spaces": noRegexSpaces,
	"no-runtime-infer": noRuntimeInfer,
	"no-super-linear-backtracking": noSuperLinearBacktracking,
	"no-super-linear-move": noSuperLinearMove,
	"no-trivially-nested-assertion": noTriviallyNestedAssertion,
	"no-trivially-nested-quantifier": noTriviallyNestedQuantifier,
	"no-unescaped-boundaries": noUnescapedBoundaries,
	"no-untyped-as": noUntypedAs,
	"no-unused-capturing-group": noUnusedCapturingGroup,
	"no-useless-assertions": noUselessAssertions,
	"no-useless-backreference": noUselessBackreference,
	"no-useless-character-class": noUselessCharacterClass,
	"no-useless-dollar-replacements": noUselessDollarReplacements,
	"no-useless-escape": noUselessEscape,
	"no-useless-flag": noUselessFlag,
	"no-useless-lazy": noUselessLazy,
	"no-useless-non-capturing-group": noUselessNonCapturingGroup,
	"no-useless-quantifier": noUselessQuantifier,
	"no-useless-range": noUselessRange,
	"no-useless-set-operand": noUselessSetOperand,
	"no-useless-string-literal": noUselessStringLiteral,
	"no-useless-two-nums-quantifier": noUselessTwoNumsQuantifier,
	"no-widening-annotations": noWideningAnnotations,
	"no-zero-quantifier": noZeroQuantifier,
	"optimal-lookaround-quantifier": optimalLookaroundQuantifier,
	"optimal-quantifier-concatenation": optimalQuantifierConcatenation,
	"prefer-character-class": preferCharacterClass,
	"prefer-d": preferD,
	"prefer-exec": preferExec,
	"prefer-plus-quantifier": preferPlusQuantifier,
	"prefer-predefined-assertion": preferPredefinedAssertion,
	"prefer-question-quantifier": preferQuestionQuantifier,
	"prefer-regex": preferRegex,
	"prefer-set-operation": preferSetOperation,
	"prefer-star-quantifier": preferStarQuantifier,
	"prefer-w": preferW,
	"require-unicode-regexp": requireUnicodeRegexp,
	"simplify-set-operations": simplifySetOperations,
	"sort-flags": sortFlags,
	strict,
	"use-ignore-case": useIgnoreCase,
	"valid-as-types": validAsTypes,
};
