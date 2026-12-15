import type ts from "typescript";

// Nothing here may import `typescript` at runtime: typescript-eslint can be
// using a different copy from the one this package would resolve.

/**
 * Whether a type is arkregex's `Regex`.
 * That's not checked by file path because arktype includes its own copy of it.
 */
export function isRegexType(type: ts.Type, checker: ts.TypeChecker) {
	return (
		// Types without a symbol, such as primitives, have this as undefined
		(type.symbol as ts.Symbol | undefined)?.name === "Regex" &&
		!!checker.getPropertyOfType(type, "inferExecArray")
	);
}

export function isStringType(type: ts.Type, checker: ts.TypeChecker) {
	return (
		type !== checker.getNeverType() &&
		checker.isTypeAssignableTo(type, checker.getStringType()) &&
		// Only any is assignable to string while also accepting numbers
		!checker.isTypeAssignableTo(checker.getNumberType(), type)
	);
}
