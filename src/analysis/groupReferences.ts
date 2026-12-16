import type { Rule } from "eslint";
import type {
	ArrowFunctionExpression,
	CallExpression,
	Expression,
	FunctionExpression,
	Literal,
	MemberExpression,
	Pattern,
	RestElement,
} from "estree";
import type { ReadonlyFlags } from "regexp-ast-analysis";

import type { KnownMethodCall } from "./nodes.ts";
import type { PropertyReference } from "./propertyReferences.ts";

import { extractExpressionReferences } from "./expressionReferences.ts";
import {
	getParent,
	getStaticValue,
	isKnownMethodCall,
	parseReplacements,
} from "./nodes.ts";
import { extractPropertyReferencesForPattern } from "./propertyReferences.ts";
import { extractPropertyReferences } from "./propertyReferences.ts";
import { parseReplacementsForString } from "./replacements.ts";
import { isString, maybeString } from "./typeTracker.ts";

export type ArrayRef =
	| {
			kind: "index";
			prop: PropertyReference & { type: "destructuring" | "member" };
			ref: null | number; /* null for unknown index access.  */
			type: "ArrayRef";
	  }
	| {
			kind: "name";
			prop: PropertyReference & { type: "destructuring" | "member" };
			ref: string;
			type: "ArrayRef";
	  }
	| {
			kind: "name";
			prop: PropertyReference & { type: "iteration" | "unknown" };
			ref: null; /* null for unknown name access.  */
			type: "ArrayRef";
	  };
export type CapturingGroupReference =
	| ArrayRef
	| ReplacementRef
	| ReplacerFunctionRef
	| Split
	| UnknownRef
	| UnknownUsage
	| WithoutRef;
export type ReplacementRef =
	| {
			kind: "index";
			range?: [number, number];
			ref: number;
			type: "ReplacementRef";
	  }
	| {
			kind: "name";
			range?: [number, number];
			ref: string;
			type: "ReplacementRef";
	  };
export type ReplacerFunctionRef =
	| {
			arg: null;
			kind: "name";
			prop: PropertyReference & { type: "iteration" | "unknown" };
			ref: null; /* null for unknown name access.  */
			type: "ReplacerFunctionRef";
	  }
	| {
			arg: Pattern;
			kind: "index";
			ref: number;
			type: "ReplacerFunctionRef";
	  }
	| {
			arg: Pattern;
			kind: "name";
			prop: null;
			ref: null; /* null for unknown name access.  */
			type: "ReplacerFunctionRef";
	  }
	| {
			arg: Pattern;
			kind: "unknown";
			ref: null; /* null for unknown access.  */
			type: "ReplacerFunctionRef";
	  }
	| {
			kind: "name";
			prop: PropertyReference & { type: "destructuring" | "member" };
			ref: string;
			type: "ReplacerFunctionRef";
	  };
export interface Split {
	node: CallExpression;
	type: "Split";
}
export type UnknownRef =
	| {
			arg: RestElement;
			kind: "replacerFunction";
			type: "UnknownRef";
	  }
	| {
			kind: "array";
			prop: PropertyReference & { type: "iteration" | "unknown" };
			type: "UnknownRef";
	  };
export interface UnknownUsage {
	node: Expression;
	on?: "matchAll" | "replace" | "replaceAll";
	type: "UnknownUsage";
}
export interface WithoutRef {
	node: Expression;
	on:
		| "exec"
		| "match"
		| "matchAll"
		| "replace"
		| "replaceAll"
		| "search"
		| "test";
	type: "WithoutRef";
}

type ArrayMethodName =
	| "drop"
	| "take"
	| "toArray"
	| Exclude<keyof unknown[], "length" | number | symbol>;

interface ExtractCapturingGroupReferencesContext {
	context: Rule.RuleContext;
	countOfCapturingGroup: number;
	flags: ReadonlyFlags;
	isString: (node: Expression) => boolean;
}
const WELL_KNOWN_ARRAY_METHODS: Record<
	ArrayMethodName,
	{
		// If specified, the method receives a function that iterates the element.
		// Specify an array with the index of the argument that receives the element.
		elementParameters?: number[];
		result?:
			| "array" // The method returns an array with some of the elements.]
			| "element" // The method returns the element.
			| "iterator"; // The method returns an iterator with some of the elements.
	}
> = {
	concat: { result: "array" },
	every: { elementParameters: [0] },
	filter: { elementParameters: [0], result: "array" },
	forEach: { elementParameters: [0] },
	indexOf: {},
	join: {},
	lastIndexOf: {},
	map: { elementParameters: [0] },
	pop: { result: "element" },
	push: {},
	reduce: { elementParameters: [1] },
	reduceRight: { elementParameters: [1] },
	reverse: { result: "array" },
	shift: { result: "element" },
	slice: { result: "array" },
	some: { elementParameters: [0] },
	sort: { elementParameters: [0, 1], result: "array" },
	splice: { result: "array" },
	toLocaleString: {},
	toString: {},
	unshift: {},
	// ES2015
	copyWithin: { result: "array" },
	entries: {},
	fill: {},
	find: { elementParameters: [0], result: "element" },
	findIndex: { elementParameters: [0] },
	keys: {},
	values: { result: "iterator" },
	// ES2016
	includes: {},
	// ES2019
	flat: {},
	flatMap: { elementParameters: [0] },
	// ES2022
	at: { result: "element" },
	// ES2023
	findLast: { elementParameters: [0], result: "element" },
	findLastIndex: { elementParameters: [0] },
	toReversed: { result: "array" },
	toSorted: { elementParameters: [0, 1], result: "array" },
	toSpliced: { result: "array" },
	with: { result: "array" },
	// Iterator helpers
	drop: { result: "iterator" },
	take: { result: "iterator" },
	toArray: { result: "array" },
};

/**
 * Extracts the usage of the capturing group.
 */
export function* extractCapturingGroupReferences(
	node: Expression,
	flags: ReadonlyFlags,
	countOfCapturingGroup: number,
	context: Rule.RuleContext,
	options: {
		strictTypes: boolean;
	},
): Iterable<CapturingGroupReference> {
	const ctx: ExtractCapturingGroupReferencesContext = {
		context,
		countOfCapturingGroup,
		flags,
		isString: options.strictTypes
			? (n) => isString(context, n)
			: (n) => maybeString(context, n),
	};
	for (const ref of extractExpressionReferences(node, context)) {
		if (ref.type === "argument") {
			yield* iterateForArgument(ref.callExpression, ref.node, ctx);
		} else if (ref.type === "member") {
			yield* iterateForMember(ref.memberExpression, ref.node, ctx);
		} else {
			yield {
				node: ref.node,
				type: "UnknownUsage",
			};
		}
	}
}

/** Iterate the capturing group references for given argument expression node. */
function* iterateForArgument(
	callExpression: CallExpression,
	argument: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	if (
		!isKnownMethodCall(callExpression, {
			match: 1,
			matchAll: 1,
			replace: 2,
			replaceAll: 2,
			search: 1,
			split: 1,
		})
	) {
		return;
	}

	if (callExpression.arguments[0] !== argument) {
		return;
	}

	if (!ctx.isString(callExpression.callee.object)) {
		yield {
			node: argument,
			type: "UnknownUsage",
		};
		return;
	}

	if (callExpression.callee.property.name === "match") {
		yield* iterateForStringMatch(callExpression, argument, ctx);
	} else if (callExpression.callee.property.name === "search") {
		yield {
			node: argument,
			on: "search",
			type: "WithoutRef",
		};
	} else if (
		callExpression.callee.property.name === "replace" ||
		callExpression.callee.property.name === "replaceAll"
	) {
		yield* iterateForStringReplace(
			callExpression,
			argument,
			ctx,
			callExpression.callee.property.name,
		);
	} else if (callExpression.callee.property.name === "matchAll") {
		yield* iterateForStringMatchAll(callExpression, argument, ctx);
	} else if (callExpression.callee.property.name === "split") {
		yield {
			node: callExpression,
			type: "Split",
		};
	}
}

/** Iterate the capturing group references for given member expression node. */
function* iterateForMember(
	memberExpression: MemberExpression,
	object: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	const parent = getCallExpressionFromCalleeExpression(memberExpression);
	if (
		!parent ||
		!isKnownMethodCall(parent, {
			exec: 1,
			test: 1,
		})
	) {
		return;
	}

	if (parent.callee.property.name === "test") {
		yield {
			node: object,
			on: "test",
			type: "WithoutRef",
		};
	} else if (parent.callee.property.name === "exec") {
		yield* iterateForRegExpExec(parent, object, ctx);
	}
}

/** Iterate the capturing group references for String.prototype.match(). */
function* iterateForStringMatch(
	node: KnownMethodCall,
	argument: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	if (ctx.flags.global) {
		// String.prototype.match() with g flag
		yield {
			node: argument,
			on: "match",
			type: "WithoutRef",
		};
	} else {
		// String.prototype.match() without g flag
		let useRet = false;
		for (const ref of iterateForExecResult(node, ctx)) {
			useRet = true;
			yield ref;
		}

		if (!useRet) {
			yield {
				node: argument,
				on: "match",
				type: "WithoutRef",
			};
		}
	}
}

/** Iterate the capturing group references for String.prototype.replace() and String.prototype.replaceAll(). */
function* iterateForStringReplace(
	node: KnownMethodCall,
	argument: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
	on: "replace" | "replaceAll",
): Iterable<CapturingGroupReference> {
	const replacementNode = node.arguments[1];
	if (
		replacementNode.type === "FunctionExpression" ||
		replacementNode.type === "ArrowFunctionExpression"
	) {
		// replacer function
		yield* iterateForReplacerFunction(replacementNode, argument, on, ctx);
	} else {
		const replacement = node.arguments[1];
		if (!replacement) {
			yield {
				node: argument,
				on,
				type: "UnknownUsage",
			};
			return;
		}

		if (replacement.type === "Literal") {
			yield* verifyForReplaceReplacementLiteral(replacement, argument, on, ctx);
		} else {
			const evaluated = getStaticValue(ctx.context, replacement);
			if (!evaluated || typeof evaluated.value !== "string") {
				yield {
					node: argument,
					on,
					type: "UnknownUsage",
				};
				return;
			}

			yield* verifyForReplaceReplacement(evaluated.value, argument, on);
		}
	}
}

/** Iterate the capturing group references for String.prototype.matchAll(). */
function* iterateForStringMatchAll(
	node: CallExpression,
	argument: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	let useRet = false;
	for (const iterationRef of extractPropertyReferences(node, ctx.context)) {
		if (!iterationRef.extractPropertyReferences) {
			yield {
				node: argument,
				on: "matchAll",
				type: "UnknownUsage",
			};
			return;
		}

		if (hasNameRef(iterationRef)) {
			if (
				iterationRef.type === "member" &&
				isWellKnownArrayMethodName(iterationRef.name)
			) {
				const call = getCallExpressionFromCalleeExpression(iterationRef.node);
				if (call) {
					for (const cgRef of iterateForArrayMethodOfStringMatchAll(
						call,
						iterationRef.name,
						argument,
						ctx,
					)) {
						useRet = true;
						yield cgRef;
						if (cgRef.type === "UnknownRef") {
							return;
						}
					}
				}

				continue;
			}

			if (Number.isNaN(Number(iterationRef.name))) {
				// Not aimed to iteration.
				continue;
			}
		}

		for (const ref of iterationRef.extractPropertyReferences()) {
			for (const cgRef of iterateForRegExpMatchArrayReference(ref)) {
				useRet = true;
				yield cgRef;
				if (cgRef.type === "UnknownRef") {
					return;
				}
			}
		}
	}

	if (!useRet) {
		yield {
			node: argument,
			on: "matchAll",
			type: "WithoutRef",
		};
	}
}

/** Iterate the capturing group references for RegExp.prototype.exec() . */
function* iterateForRegExpExec(
	node: KnownMethodCall,
	object: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	let useRet = false;
	for (const ref of iterateForExecResult(node, ctx)) {
		useRet = true;
		yield ref;
	}

	if (!useRet) {
		yield {
			node: object,
			on: "exec",
			type: "WithoutRef",
		};
	}
}

/** Iterate the capturing group references for RegExp.prototype.exec() and String.prototype.match() result */
function* iterateForExecResult(
	node: KnownMethodCall,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	for (const ref of extractPropertyReferences(node, ctx.context)) {
		for (const cgRef of iterateForRegExpMatchArrayReference(ref)) {
			yield cgRef;
			if (cgRef.type === "UnknownRef") {
				return;
			}
		}
	}
}

/** Iterate the capturing group references for String.prototype.replace(regexp, "str") and String.prototype.replaceAll(regexp, "str") */
function* verifyForReplaceReplacementLiteral(
	substr: Literal,
	argument: Expression,
	on: "replace" | "replaceAll",
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	let useReplacement = false;
	for (const replacement of parseReplacements(ctx.context, substr)) {
		if (replacement.type === "ReferenceElement") {
			useReplacement = true;
			if (typeof replacement.ref === "number") {
				yield {
					kind: "index",
					range: replacement.range,
					ref: replacement.ref,
					type: "ReplacementRef",
				};
			} else {
				yield {
					kind: "name",
					range: replacement.range,
					ref: replacement.ref,
					type: "ReplacementRef",
				};
			}
		}
	}

	if (!useReplacement) {
		yield {
			node: argument,
			on,
			type: "WithoutRef",
		};
	}
}

/** Iterate the capturing group references for String.prototype.replace(regexp, str) and String.prototype.replaceAll(regexp, str) */
function* verifyForReplaceReplacement(
	substr: string,
	argument: Expression,
	on: "replace" | "replaceAll",
): Iterable<CapturingGroupReference> {
	let useReplacement = false;
	for (const replacement of parseReplacementsForString(substr)) {
		if (replacement.type === "ReferenceElement") {
			useReplacement = true;
			if (typeof replacement.ref === "number") {
				yield {
					kind: "index",
					ref: replacement.ref,
					type: "ReplacementRef",
				};
			} else {
				yield {
					kind: "name",
					ref: replacement.ref,
					type: "ReplacementRef",
				};
			}
		}
	}

	if (!useReplacement) {
		yield {
			node: argument,
			on,
			type: "WithoutRef",
		};
	}
}

/** Iterate the capturing group references for String.prototype.replace(regexp, fn) and String.prototype.replaceAll(regexp, fn) */
function* iterateForReplacerFunction(
	replacementNode: ArrowFunctionExpression | FunctionExpression,
	argument: Expression,
	on: "replace" | "replaceAll",
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	if (
		replacementNode.params.length < 2 &&
		!replacementNode.params.some((arg) => arg.type === "RestElement")
	) {
		yield {
			node: argument,
			on,
			type: "WithoutRef",
		};
		return;
	}

	for (let index = 0; index < replacementNode.params.length; index++) {
		const arg = replacementNode.params[index];
		if (arg.type === "RestElement") {
			yield {
				arg,
				kind: "replacerFunction",
				type: "UnknownRef",
			};
			return;
		}

		if (index === 0) {
			continue;
		} else if (index <= ctx.countOfCapturingGroup) {
			yield {
				arg,
				kind: "index",
				ref: index,
				type: "ReplacerFunctionRef",
			};
		} else if (ctx.countOfCapturingGroup + 3 === index) {
			if (arg.type === "Identifier" || arg.type === "ObjectPattern") {
				for (const ref of extractPropertyReferencesForPattern(
					arg,
					ctx.context,
				)) {
					if (hasNameRef(ref)) {
						yield {
							kind: "name",
							prop: ref,
							ref: ref.name,
							type: "ReplacerFunctionRef",
						};
					} else {
						yield {
							arg: null,
							kind: "name",
							prop: ref,
							ref: null,
							type: "ReplacerFunctionRef",
						};
					}
				}
			} else {
				yield {
					arg,
					kind: "name",
					prop: null,
					ref: null,
					type: "ReplacerFunctionRef",
				};
			}
		}
	}
}

/** Iterate the capturing group references for RegExpMatchArray reference. */
function* iterateForRegExpMatchArrayReference(
	ref: PropertyReference,
): Iterable<CapturingGroupReference> {
	if (hasNameRef(ref)) {
		if (ref.name === "groups") {
			for (const namedRef of ref.extractPropertyReferences()) {
				yield getNamedArrayRef(namedRef);
			}
		} else if (ref.name === "indices") {
			for (const indicesRef of ref.extractPropertyReferences()) {
				yield* iterateForRegExpIndicesArrayReference(indicesRef);
			}
		} else {
			if (ref.name === "input" || ref.name === "index") {
				return;
			}

			yield getIndexArrayRef(ref);
		}
	} else {
		yield {
			kind: "array",
			prop: ref,
			type: "UnknownRef",
		};
	}
}

/** Iterate the capturing group references for RegExpIndicesArray reference. */
function* iterateForRegExpIndicesArrayReference(
	ref: PropertyReference,
): Iterable<CapturingGroupReference> {
	if (hasNameRef(ref)) {
		if (ref.name === "groups") {
			for (const namedRef of ref.extractPropertyReferences()) {
				yield getNamedArrayRef(namedRef);
			}
		} else {
			yield getIndexArrayRef(ref);
		}
	} else {
		yield {
			kind: "array",
			prop: ref,
			type: "UnknownRef",
		};
	}
}

/** Iterate the capturing group references for Array method of String.prototype.matchAll(). */
function* iterateForArrayMethodOfStringMatchAll(
	node: CallExpression,
	methodsName: ArrayMethodName,
	argument: Expression,
	ctx: ExtractCapturingGroupReferencesContext,
): Iterable<CapturingGroupReference> {
	const arrayMethod = WELL_KNOWN_ARRAY_METHODS[methodsName];
	if (
		arrayMethod.elementParameters &&
		node.arguments[0] &&
		(node.arguments[0].type === "FunctionExpression" ||
			node.arguments[0].type === "ArrowFunctionExpression")
	) {
		const fnNode = node.arguments[0];
		for (const index of arrayMethod.elementParameters) {
			const param = fnNode.params[index];
			if (param) {
				for (const ref of extractPropertyReferencesForPattern(
					param,
					ctx.context,
				)) {
					yield* iterateForRegExpMatchArrayReference(ref);
				}
			}
		}
	}

	if (arrayMethod.result) {
		if (arrayMethod.result === "element") {
			for (const ref of extractPropertyReferences(node, ctx.context)) {
				yield* iterateForRegExpMatchArrayReference(ref);
			}
		} else if (
			arrayMethod.result === "array" ||
			arrayMethod.result === "iterator"
		) {
			yield* iterateForStringMatchAll(node, argument, ctx);
		}
	}
}

/** Checks whether the given reference is a named reference. */
function hasNameRef(
	ref: PropertyReference,
): ref is PropertyReference & { type: "destructuring" | "member" } {
	return ref.type === "destructuring" || ref.type === "member";
}

/** Get the index array ref from PropertyReference */
function getIndexArrayRef(
	ref: PropertyReference & { type: "destructuring" | "member" },
): CapturingGroupReference {
	const numRef = Number(ref.name);
	if (Number.isFinite(numRef)) {
		return {
			kind: "index",
			prop: ref,
			ref: numRef,
			type: "ArrayRef",
		};
	}

	return {
		kind: "index",
		prop: ref,
		ref: null,
		type: "ArrayRef",
	};
}

/** Get the named array ref from PropertyReference */
function getNamedArrayRef(
	namedRef: PropertyReference,
): CapturingGroupReference {
	if (hasNameRef(namedRef)) {
		return {
			kind: "name",
			prop: namedRef,
			ref: namedRef.name,
			type: "ArrayRef",
		};
	}

	// unknown used as name
	return {
		kind: "name",
		prop: namedRef,
		ref: null,
		type: "ArrayRef",
	};
}

/** Gets the CallExpression from the given callee node. */
function getCallExpressionFromCalleeExpression(
	expression: Expression,
): CallExpression | null {
	const parent = getParent(expression);
	if (parent?.type !== "CallExpression" || parent.callee !== expression) {
		return null;
	}

	return parent;
}

/** Checks whether the given name is a well known array method name. */
function isWellKnownArrayMethodName(name: string): name is ArrayMethodName {
	return Boolean(WELL_KNOWN_ARRAY_METHODS[name as ArrayMethodName]);
}
