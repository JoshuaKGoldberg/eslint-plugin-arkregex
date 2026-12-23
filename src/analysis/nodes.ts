import type { AST, Rule, Scope, SourceCode } from "eslint";
import type {
	ArrowFunctionExpression,
	CallExpression,
	Expression,
	FunctionDeclaration,
	FunctionExpression,
	Identifier,
	Literal,
	MemberExpression,
	Node,
	TemplateLiteral,
} from "estree";

import { ASTUtils } from "@typescript-eslint/utils";

import { baseParseReplacements } from "./replacements.ts";
import { parseStringLiteral, parseStringTokens } from "./stringLiteral.ts";

/** Gets a node's parent, which ESLint always sets but its types don't have. */
export function getParent(node: Node | null) {
	return (node as null | { parent?: Node })?.parent ?? null;
}

/**
 * Find the variable of a given name.
 */
type SimpleVariable = Scope.Variable & {
	defs: [
		Scope.Definition & { node: { id: Identifier } } & { type: "Variable" },
	];
};

export function findVariable(
	context: Rule.RuleContext,
	node: Identifier,
): null | Scope.Variable {
	return ASTUtils.findVariable(
		getScope(context, node) as never,
		node as never,
	) as null | Scope.Variable;
}

/**
 * Finds a variable of the form `{var,let,const} identifier ( = &lt;init> )?`.
 *
 * The returned variable is also guaranteed to have exactly one definition.
 */
function findSimpleVariable(
	context: Rule.RuleContext,
	identifier: Identifier,
): null | SimpleVariable {
	const variable = findVariable(context, identifier);

	if (variable?.defs.length !== 1) {
		// we want a variable with 1 definition
		return null;
	}

	const def = variable.defs[0];
	if (def.type !== "Variable" || def.node.id.type !== "Identifier") {
		// we want a simple variable
		return null;
	}

	return variable as SimpleVariable;
}

/**
 * Get the value of a given node if it's a constant of string.
 */
type GetStaticValueResult =
	{ optional?: true; value: undefined } | { value: unknown };

export function getStringIfConstant(
	context: Rule.RuleContext,
	node: Node,
): null | string {
	// Supports `regexp.source` that eslint-utils#getStringIfConstant does not track.
	if (
		node.type === "BinaryExpression" ||
		node.type === "MemberExpression" ||
		node.type === "Identifier" ||
		node.type === "TemplateLiteral"
	) {
		const evaluated = getStaticValue(context, node);
		return evaluated && String(evaluated.value);
	}

	return ASTUtils.getStringIfConstant(
		node as never,
		getScope(context, node) as never,
	);
}

/**
 * Get the value of a given node if it's a static value.
 */
export function getStaticValue(
	context: Rule.RuleContext,
	node: Node,
): GetStaticValueResult | null {
	// Supports `regexp.source` that eslint-utils#getStaticValue does not track.
	if (node.type === "BinaryExpression") {
		if (node.operator === "+") {
			const left = getStaticValue(context, node.left);
			if (left == null) {
				return null;
			}

			const right = getStaticValue(context, node.right);
			if (right == null) {
				return null;
			}

			return typeof left.value === "string" && typeof right.value === "string"
				? { value: left.value + right.value }
				: null;
		}
	} else if (node.type === "MemberExpression") {
		const propName = getPropertyName(node, context);
		if (propName === "source") {
			const object = getStaticValue(context, node.object);
			if (object && object.value instanceof RegExp) {
				return { value: object.value.source };
			}
		}
	} else if (node.type === "TemplateLiteral") {
		const expressions: GetStaticValueResult[] = [];

		for (const expr of node.expressions) {
			const exprValue = getStaticValue(context, expr);
			if (!exprValue) {
				return null;
			}

			expressions.push(exprValue);
		}

		let value = node.quasis[0].value.cooked!;
		for (let i = 0; i < expressions.length; ++i) {
			value += String(expressions[i].value);
			value += node.quasis[i + 1].value.cooked!;
		}

		return { value };
	} else if (node.type === "Identifier") {
		const deRef = dereferenceVariable(context, node);
		if (deRef !== node) {
			return getStaticValue(context, deRef);
		}
	}

	return ASTUtils.getStaticValue(
		node as never,
		getScope(context, node) as never,
	);
}

/**
 * Gets the scope for the current node
 */
export type KnownMethodCall = CallExpression & {
	arguments: Expression[];
	callee: MemberExpression & { object: Expression; property: Identifier };
	parent: Node;
};

export function findFunction(
	context: Rule.RuleContext,
	id: Identifier,
): ArrowFunctionExpression | FunctionDeclaration | FunctionExpression | null {
	let target = id;

	const set = new Set<Identifier>();
	for (;;) {
		if (set.has(target)) {
			return null;
		}

		set.add(target);
		const calleeVariable = findVariable(context, target);
		if (!calleeVariable) {
			return null;
		}

		if (calleeVariable.defs.length === 1) {
			const def = calleeVariable.defs[0];
			// Parameters' definitions also have the node of the function they're in
			if (
				def.type === "FunctionName" &&
				def.node.type === "FunctionDeclaration"
			) {
				return def.node;
			}

			if (
				def.type === "Variable" &&
				def.parent.kind === "const" &&
				def.node.init
			) {
				if (
					def.node.init.type === "FunctionExpression" ||
					def.node.init.type === "ArrowFunctionExpression"
				) {
					return def.node.init;
				}

				if (def.node.init.type === "Identifier") {
					target = def.node.init;
					continue;
				}
			}
		}

		return null;
	}
}

function getScope(context: Rule.RuleContext, currentNode: Node): Scope.Scope {
	const scopeManager: Scope.ScopeManager = context.sourceCode.scopeManager;

	let node: (Node & { parent?: Node }) | null = currentNode;
	for (; node; node = node.parent ?? null) {
		const scope = scopeManager.acquire(node, false);

		if (scope) {
			if (scope.type === "function-expression-name") {
				return scope.childScopes[0];
			}

			return scope;
		}
	}

	return scopeManager.scopes[0];
}

/**
 * Checks whether given node is expected method call
 */
export interface CharacterElement extends BaseElement {
	type: "CharacterElement";
	value: string;
}

export interface DollarElement extends BaseElement {
	kind: "$" | "&" | "'" | "`";
	type: "DollarElement";
}
export type ReplacementElement =
	CharacterElement | DollarElement | ReferenceElement;
interface BaseElement {
	range: [number, number];
	type: string;
}
export function isKnownMethodCall(
	node: CallExpression,
	methods: Record<string, number>,
): node is KnownMethodCall {
	const mem = node.callee;
	if (
		mem.type !== "MemberExpression" ||
		mem.computed ||
		mem.property.type !== "Identifier"
	) {
		return false;
	}

	const argLength = methods[mem.property.name];
	if (node.arguments.length !== argLength) {
		return false;
	}

	if (node.arguments.some((arg) => arg.type === "SpreadElement")) {
		return false;
	}

	const object = mem.object;
	if (object.type === "Super") {
		return false;
	}

	return true;
}

// $1, $<name>
export interface ReferenceElement extends BaseElement {
	ref: number | string;
	refText: string;
	type: "ReferenceElement";
}

/**
 * Parse replacements string
 */
export function parseReplacements(
	context: Rule.RuleContext,
	node: Literal,
): ReplacementElement[] {
	const tokens = parseStringLiteral(context.sourceCode.text, {
		end: node.range![1],
		start: node.range![0],
	}).filter((t) => t.value);

	return baseParseReplacements(tokens, (start, end) => {
		return {
			range: [start.range[0], end.range[1]],
		};
	});
}

/**
 * Creates source range from the given offset range of the value of the given string literal.
 *
 * `exact` disallows ranges that start or end inside of a token, such as one for half of an emoji.
 * Replacing those would also replace the rest of the token.
 */
export function getStringValueRange(
	sourceCode: SourceCode,
	node: Literal | TemplateLiteral,
	startOffset: number,
	endOffset: number,
	exact = false,
): AST.Range | null {
	if (!node.range) {
		// no range information
		return null;
	}

	const value =
		node.type === "Literal" ? node.value : node.quasis[0].value.cooked;

	if (typeof value !== "string") {
		return null;
	}

	return getRawValueRange(
		sourceCode.text.slice(node.range[0] + 1, node.range[1] - 1),
		node.range[0] + 1,
		value,
		startOffset,
		endOffset,
		exact,
		node.type === "TemplateLiteral",
	);
}

/**
 * Finds where part of a string's value is written, from the string's text between quotes.
 * @param raw The text between the quotes.
 * @param rawStart Where that text starts in the source code.
 */
interface ParsedTokens {
	/** Where each token's value starts in the string's value. */
	starts: number[];
	tokens: ReturnType<typeof parseStringTokens>;
	value: string;
}

export function getRawValueRange(
	raw: string,
	rawStart: number,
	value: string,
	startOffset: number,
	endOffset: number,
	exact = false,
	template = false,
): AST.Range | null {
	if (value.length < endOffset) {
		return null;
	}

	const parsed = getParsedTokens(raw, template);

	// The value doesn't match what's written, as with templates that have expressions
	if (parsed?.value !== value) {
		return null;
	}

	const { starts, tokens } = parsed;

	// An empty range is between tokens, or at the end
	if (startOffset === endOffset) {
		let index = findLastTokenAtOrBefore(starts, startOffset);

		// Before the first token at the index, as with line continuations
		while (index > 0 && starts[index - 1] === startOffset) {
			index--;
		}

		if (index >= 0 && starts[index] === startOffset) {
			return [
				rawStart + tokens[index].range[0],
				rawStart + tokens[index].range[0],
			];
		}

		return startOffset === value.length
			? [rawStart + raw.length, rawStart + raw.length]
			: null;
	}

	const startIndex = findLastTokenAtOrBefore(starts, startOffset);
	const endIndex = findLastTokenAtOrBefore(starts, endOffset - 1);
	const startToken = tokens[startIndex];
	const endToken = tokens[endIndex];

	if (
		startIndex < 0 ||
		!startToken.value ||
		!endToken.value ||
		(exact &&
			(starts[startIndex] !== startOffset ||
				starts[endIndex] + endToken.value.length !== endOffset))
	) {
		return null;
	}

	return [rawStart + startToken.range[0], rawStart + endToken.range[1]];
}

// Rules look up many ranges in the same strings, so their tokens are kept
const parsedTokensCache = new Map<string, null | ParsedTokens>();

function getParsedTokens(raw: string, template: boolean) {
	const key = `${template ? "`" : "'"}${raw}`;
	let parsed = parsedTokensCache.get(key);

	if (parsed === undefined) {
		try {
			const tokens = parseStringTokens(raw, template);
			const starts: number[] = [];
			let value = "";

			for (const token of tokens) {
				starts.push(value.length);
				value += token.value;
			}

			parsed = { starts, tokens, value };
		} catch {
			parsed = null;
		}

		if (parsedTokensCache.size >= 64) {
			parsedTokensCache.clear();
		}

		parsedTokensCache.set(key, parsed);
	}

	return parsed;
}

/** Finds the last token whose value starts at or before an index in the value. */
function findLastTokenAtOrBefore(starts: readonly number[], index: number) {
	let low = 0;
	let high = starts.length - 1;
	let found = -1;

	while (low <= high) {
		const middle = (low + high) >> 1;

		if (starts[middle] <= index) {
			found = middle;
			low = middle + 1;
		} else {
			high = middle - 1;
		}
	}

	return found;
}

/**
 * Check if the given expression node is string literal.
 */
export function isStringLiteral(
	node: Expression,
): node is Literal & { value: string } {
	return node.type === "Literal" && typeof node.value === "string";
}

/**
 * Returns the string value of the property name accessed.
 *
 * This is guaranteed to return `null` for private properties.
 * @param node
 * @returns
 */
function getPropertyName(
	node: MemberExpression,
	context?: Rule.RuleContext,
): null | string {
	const prop = node.property;
	if (prop.type === "PrivateIdentifier") {
		return null;
	}

	if (!node.computed) {
		return (prop as Identifier).name;
	}

	if (context) {
		return getStringIfConstant(context, prop);
	}

	if (isStringLiteral(prop)) {
		return prop.value;
	}

	return null;
}

/**
 * Converts an range into a source location.
 */
export function astRangeToLocation(
	sourceCode: SourceCode,
	range: AST.Range,
): AST.SourceLocation {
	return {
		end: sourceCode.getLocFromIndex(range[1]),
		start: sourceCode.getLocFromIndex(range[0]),
	};
}

/**
 * If the given expression is the identifier of an owned variable, then the
 * value of the variable will be returned.
 *
 * Owned means that the variable is readonly and only referenced by this
 * expression.
 *
 * In all other cases, the given expression will be returned as is.
 *
 * Note: This will recursively dereference owned variables. I.e. of the given
 * identifier resolves to a variable `a` that is assigned an owned variable `b`,
 * then this will return the value of `b`. Example:
 *
 * ```js
 * const c = 5;
 * const b = c;
 * const a = b;
 *
 * foo(a);
 * ```
 *
 * Dereferencing `a` in `foo(a)` will return `5`.
 */
export function dereferenceOwnedVariable(
	context: Rule.RuleContext,
	expression: Expression,
): Expression {
	if (expression.type === "Identifier") {
		const variable = findSimpleVariable(context, expression);

		if (!variable) {
			// we want a variable with 1 definition
			return expression;
		}

		const def = variable.defs[0];

		if ((def.node.id as { typeAnnotation?: unknown }).typeAnnotation) {
			// its type might only allow the current value
			return expression;
		}

		const grandParent = getParent(def.parent);
		if (grandParent?.type === "ExportNamedDeclaration") {
			// exported variables are not owned because they can be referenced
			// by modules that import this module
			return expression;
		}

		// we expect there two be exactly 2 references:
		//  1. for initializing the variable
		//  2. the reference given to this function
		if (variable.references.length !== 2) {
			return expression;
		}

		const [initRef, thisRef] = variable.references;
		if (
			!(
				initRef.init &&
				initRef.writeExpr &&
				initRef.writeExpr === def.node.init
			) ||
			thisRef.identifier !== expression
		) {
			return expression;
		}

		return dereferenceOwnedVariable(context, def.node.init);
	}

	return expression;
}

/**
 * If the given expression is the identifier of a variable, then the value of
 * the variable will be returned if that value can be statically known.
 *
 * This method assumes that the value of the variable is immutable. This is
 * important because it means that expression that resolve to primitives
 * (numbers, string, ...) behave as expected. However, if the value is mutable
 * (e.g. arrays and objects), then the object might be mutated. This is because
 * objects are passed by reference. So the reference can be statically known
 * (the value of the variable) but the value of the object cannot be statically
 * known. If the object is immutable (e.g. RegExp and symbols), then they behave
 * like primitives.
 */
export function dereferenceVariable(
	context: Rule.RuleContext,
	expression: Expression,
): Expression {
	if (expression.type === "Identifier") {
		const variable = findSimpleVariable(context, expression);

		if (variable) {
			const def = variable.defs[0];
			if (def.node.init) {
				if (def.parent.kind === "const") {
					// const variables are always what they are initialized to
					return dereferenceVariable(context, def.node.init);
				}

				// we might still be able to dereference var and let variables,
				// they just have to never re-assigned
				const refs = variable.references;

				const inits = refs.filter((r) => r.init).length;
				const reads = refs.filter((r) => r.isReadOnly()).length;
				if (inits === 1 && reads + inits === refs.length) {
					// there is only one init and all other references only read
					return dereferenceVariable(context, def.node.init);
				}
			}
		}
	}

	return expression;
}
