import type { Rule, Scope } from "eslint";
import type {
	ArrayPattern,
	ArrowFunctionExpression,
	CallExpression,
	ConditionalExpression,
	Expression,
	ForOfStatement,
	FunctionDeclaration,
	FunctionExpression,
	Identifier,
	IfStatement,
	LogicalExpression,
	MemberExpression,
	ObjectPattern,
	Pattern,
	UnaryExpression,
} from "estree";

import { findFunction, findVariable, getParent } from "./nodes.ts";

export type ExpressionReference =
	| {
			// The expression is exported.
			node: Expression;
			type: "exported";
	  }
	| {
			// The expression is referenced for destructuring.
			node: Expression;
			pattern: ArrayPattern | ObjectPattern;
			type: "destructuring";
	  }
	| {
			// The expression is referenced for iteration.
			for: ForOfStatement;
			node: Expression;
			type: "iteration";
	  }
	| {
			// The expression is referenced for member access.
			memberExpression: MemberExpression;
			node: Expression;
			type: "member";
	  }
	| {
			// The expression is referenced to call.
			node: Expression;
			type: "call";
	  }
	| {
			// The expression is referenced to give as an argument.
			callExpression: CallExpression;
			node: Expression;
			type: "argument";
	  }
	| {
			// The result of the expression is not referenced.
			node: Expression;
			type: "unused";
	  }
	| {
			// Unknown what the expression was referenced for.
			node: Expression;
			type: "unknown";
	  };

interface AlreadyChecked {
	functions: Map<
		ArrowFunctionExpression | FunctionDeclaration | FunctionExpression,
		Set<number>
	>;
	variables: Set<Scope.Variable>;
}
/** Extract references from the given expression */
export function* extractExpressionReferences(
	node: Expression,
	context: Rule.RuleContext,
): Iterable<ExpressionReference> {
	yield* iterateReferencesForExpression(node, context, {
		functions: new Map(),
		variables: new Set(),
	});
}

/** Extract references from the given identifier */
export function* extractExpressionReferencesForVariable(
	node: Identifier,
	context: Rule.RuleContext,
): Iterable<ExpressionReference> {
	yield* iterateReferencesForVariable(node, context, {
		functions: new Map(),
		variables: new Set(),
	});
}

/** Expressions that have the same value as the expression in them. */
const wrappers = new Set<string>([
	"ChainExpression",
	"TSAsExpression",
	"TSNonNullExpression",
	"TSSatisfiesExpression",
	"TSTypeAssertion",
]);

/** Iterate references from the given expression */
function* iterateReferencesForExpression(
	expression: Expression,
	context: Rule.RuleContext,
	alreadyChecked: AlreadyChecked,
): Iterable<ExpressionReference> {
	let node = expression;
	let parent = getParent(node);
	while (parent && wrappers.has(parent.type)) {
		node = parent as Expression;
		parent = getParent(node);
	}

	if (!parent || parent.type === "ExpressionStatement") {
		yield { node, type: "unused" };
		return;
	}

	if (parent.type === "MemberExpression") {
		if (parent.object === node) {
			yield { memberExpression: parent, node, type: "member" };
		} else {
			yield { node, type: "unknown" };
		}
	} else if (parent.type === "AssignmentExpression") {
		if (parent.right === node && parent.operator === "=") {
			yield* iterateReferencesForESPattern(
				node,
				parent.left,
				context,
				alreadyChecked,
			);
		} else {
			yield { node, type: "unknown" };
		}
	} else if (parent.type === "VariableDeclarator") {
		if (parent.init === node) {
			const pp = getParent(getParent(parent));
			if (pp?.type === "ExportNamedDeclaration") {
				yield { node, type: "exported" };
			}

			yield* iterateReferencesForESPattern(
				node,
				parent.id,
				context,
				alreadyChecked,
			);
		} else {
			yield { node, type: "unknown" };
		}
	} else if (parent.type === "CallExpression") {
		const argIndex = parent.arguments.indexOf(node);
		if (argIndex > -1) {
			// `foo(regexp)`
			if (parent.callee.type === "Identifier") {
				const fn = findFunction(context, parent.callee);
				if (fn) {
					yield* iterateReferencesForFunctionArgument(
						node,
						fn,
						argIndex,
						context,
						alreadyChecked,
					);
					return;
				}
			}

			yield { callExpression: parent, node, type: "argument" };
		} else {
			yield { node, type: "call" };
		}
	} else if (
		parent.type === "ExportSpecifier" ||
		parent.type === "ExportDefaultDeclaration"
	) {
		yield { node, type: "exported" };
	} else if (parent.type === "ForOfStatement") {
		if (parent.right === node) {
			yield { for: parent, node, type: "iteration" };
		} else {
			yield { node, type: "unknown" };
		}
	} else if (
		parent.type === "IfStatement" ||
		parent.type === "ConditionalExpression" ||
		parent.type === "LogicalExpression" ||
		parent.type === "UnaryExpression"
	) {
		if (isUsedInTest(parent, node)) {
			// The expression used in the test does not need to be tracked and returns nothing.
		} else {
			yield { node, type: "unknown" };
		}
	} else {
		yield { node, type: "unknown" };
	}
}

/** Checks whether the expression is used in the test. */
function isUsedInTest(
	parent:
		ConditionalExpression | IfStatement | LogicalExpression | UnaryExpression,
	node: Expression,
) {
	if (parent.type === "IfStatement") {
		return parent.test === node;
	}

	if (parent.type === "ConditionalExpression") {
		return parent.test === node;
	}

	if (parent.type === "LogicalExpression") {
		return parent.operator === "&&" && parent.left === node;
	}

	if (parent.type === "UnaryExpression") {
		return parent.operator === "!" && parent.argument === node;
	}

	return false;
}

/** Iterate references for the given pattern node. */
function* iterateReferencesForESPattern(
	expression: Expression,
	pattern: Pattern,
	context: Rule.RuleContext,
	alreadyChecked: AlreadyChecked,
): Iterable<ExpressionReference> {
	let target = pattern;
	while (target.type === "AssignmentPattern") {
		target = target.left;
	}

	if (target.type === "Identifier") {
		// e.g. const foo = expr
		yield* iterateReferencesForVariable(target, context, alreadyChecked);
	} else if (
		target.type === "ObjectPattern" ||
		target.type === "ArrayPattern"
	) {
		yield { node: expression, pattern: target, type: "destructuring" };
	} else {
		yield { node: expression, type: "unknown" };
	}
}

/** Iterate references for the given variable id node. */
function* iterateReferencesForVariable(
	identifier: Identifier,
	context: Rule.RuleContext,
	alreadyChecked: AlreadyChecked,
): Iterable<ExpressionReference> {
	const variable = findVariable(context, identifier);
	if (!variable) {
		yield { node: identifier, type: "unknown" };
		return;
	}

	if (alreadyChecked.variables.has(variable)) {
		return;
	}

	alreadyChecked.variables.add(variable);
	if ((variable as { eslintUsed?: boolean }).eslintUsed) {
		yield { node: identifier, type: "exported" };
	}

	const readReferences = variable.references.filter((ref) => ref.isRead());
	if (!readReferences.length) {
		yield { node: identifier, type: "unused" };
		return;
	}

	for (const reference of readReferences) {
		if (reference.identifier.type === "JSXIdentifier") {
			continue;
		}

		yield* iterateReferencesForExpression(
			reference.identifier,
			context,
			alreadyChecked,
		);
	}
}

/** Iterate references for the given function argument. */
function* iterateReferencesForFunctionArgument(
	expression: Expression,
	fn: ArrowFunctionExpression | FunctionDeclaration | FunctionExpression,
	argIndex: number,
	context: Rule.RuleContext,
	alreadyChecked: AlreadyChecked,
): Iterable<ExpressionReference> {
	let alreadyIndexes = alreadyChecked.functions.get(fn);
	if (!alreadyIndexes) {
		alreadyIndexes = new Set();
		alreadyChecked.functions.set(fn, alreadyIndexes);
	}

	if (alreadyIndexes.has(argIndex)) {
		// cannot check
		return;
	}

	alreadyIndexes.add(argIndex);
	const params = fn.params.slice(0, argIndex + 1);
	const argNode = params[argIndex];
	if (!argNode || params.some((param) => param?.type === "RestElement")) {
		yield { node: expression, type: "unknown" };
		return;
	}

	yield* iterateReferencesForESPattern(
		expression,
		argNode,
		context,
		alreadyChecked,
	);
}
