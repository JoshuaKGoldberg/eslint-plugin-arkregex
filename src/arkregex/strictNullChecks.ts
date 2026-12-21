import type { ParserServicesWithTypeInformation } from "@typescript-eslint/utils";
import type ts from "typescript";

/**
 * Whether typed linting shows strictNullChecks is off.
 * arkregex's types need it, as they reject character classes without it.
 */
export function lacksStrictNullChecksIn(sourceCode: {
	readonly parserServices?: unknown;
}) {
	const program = (
		sourceCode.parserServices as
			Partial<ParserServicesWithTypeInformation> | undefined
	)?.program;

	return !!program && !hasStrictNullChecks(program);
}

/**
 * Whether a program checks nulls strictly. TypeScript 6 turns strict on when tsconfigs
 * don't set it, so the checker knows better than the options.
 */
function hasStrictNullChecks(program: ts.Program) {
	const checker = program.getTypeChecker();
	// Added in TypeScript 5.4, before which strict was off by default
	if (typeof checker.isTypeAssignableTo !== "function") {
		const options = program.getCompilerOptions();
		return !!(options.strictNullChecks ?? options.strict);
	}

	return !checker.isTypeAssignableTo(
		checker.getNullType(),
		checker.getStringType(),
	);
}
