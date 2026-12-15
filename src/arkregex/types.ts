import type ts from "typescript";

// Nothing here may import `typescript` at runtime: typescript-eslint can be
// using a different copy from the one this package would resolve.

/**
 * Whether a type is arkregex's `Regex`, extends it, or is a union of them.
 * That's not checked by file path because arktype includes its own copy of it.
 */
export function isRegexType(type: ts.Type, checker: ts.TypeChecker) {
	return !!checker.getPropertyOfType(
		checker.getNonNullableType(type),
		"inferExecArray",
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
