import type { Rule } from "eslint";
import type {
	ArrayExpression,
	ArrayPattern,
	AssignmentProperty,
	Expression,
	ForOfStatement,
	MemberExpression,
	ObjectExpression,
	ObjectPattern,
	Pattern,
	Property,
	SpreadElement,
} from "estree";

import {
	extractExpressionReferences,
	extractExpressionReferencesForVariable,
} from "./expressionReferences.ts";
import { getParent, getStringIfConstant } from "./nodes.ts";

export type PropertyReference =
	| {
			// Property name is unknown.
			extractPropertyReferences?: () => Iterable<PropertyReference>;
			node: AssignmentProperty | Expression | ForOfStatement | Pattern;
			type: "unknown";
	  }
	| {
			extractPropertyReferences: () => Iterable<PropertyReference>;
			name: string;
			node: AssignmentProperty | Pattern;
			type: "destructuring";
	  }
	| {
			extractPropertyReferences: () => Iterable<PropertyReference>;
			name: string;
			node: MemberExpression;
			type: "member";
	  }
	| {
			extractPropertyReferences: () => Iterable<PropertyReference>;
			node: ForOfStatement;
			type: "iteration";
	  };
/** Extract property references from the given expression */
export function* extractPropertyReferences(
	node: Expression,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	if (isShallowCopy(node)) {
		yield* iteratePropertyReferencesForShallowCopy(node, context);
		return;
	}

	for (const ref of extractExpressionReferences(node, context)) {
		if (ref.type === "member") {
			yield* iteratePropertyReferencesForMemberExpression(
				ref.memberExpression,
				context,
			);
		} else if (ref.type === "destructuring") {
			yield* iteratePropertyReferencesForPattern(ref.pattern, context);
		} else if (ref.type === "iteration") {
			yield* iteratePropertyReferencesForForOf(ref.for, context);
		} else {
			if (ref.node !== node && isShallowCopy(ref.node)) {
				yield* iteratePropertyReferencesForShallowCopy(ref.node, context);
				return;
			}

			yield { node: ref.node, type: "unknown" };
		}
	}
}

/** Extract property references from the given pattern */
export function* extractPropertyReferencesForPattern(
	node: Pattern,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	yield* iteratePropertyReferencesForPattern(node, context);
}

/** Checks whether the given expression is shallow copied. */
function isShallowCopy(node: Expression): node is Expression & {
	parent: SpreadElement & { parent: ArrayExpression | ObjectExpression };
} {
	const parent = getParent(node);
	if (parent?.type === "SpreadElement") {
		const spreadParent = getParent(parent);
		if (
			spreadParent?.type === "ObjectExpression" ||
			spreadParent?.type === "ArrayExpression"
		) {
			return true;
		}
	}

	return false;
}

/** Iterate property references from the given member expression */
function* iteratePropertyReferencesForMemberExpression(
	node: MemberExpression,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	const property = getProperty(node, context);
	if (property == null) {
		yield {
			*extractPropertyReferences() {
				yield* extractPropertyReferences(node, context);
			},
			node,
			type: "unknown",
		};
		return;
	}

	yield {
		*extractPropertyReferences() {
			yield* extractPropertyReferences(node, context);
		},
		name: property,
		node,
		type: "member",
	};
}

/** Iterate property references from the given object pattern */
function* iteratePropertyReferencesForObjectPattern(
	node: ObjectPattern,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	for (const prop of node.properties) {
		if (prop.type === "RestElement") {
			yield* iteratePropertyReferencesForPattern(prop.argument, context);
			continue;
		}

		const property = getProperty(prop, context);
		if (property == null) {
			yield {
				*extractPropertyReferences() {
					yield* iteratePropertyReferencesForPattern(prop.value, context);
				},
				node,
				type: "unknown",
			};
			continue;
		}

		yield {
			*extractPropertyReferences() {
				yield* iteratePropertyReferencesForPattern(prop.value, context);
			},
			name: property,
			node: prop,
			type: "destructuring",
		};
	}
}

/** Iterate property references from the given array pattern */
function* iteratePropertyReferencesForArrayPattern(
	node: ArrayPattern,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	let index = 0;
	for (; index < node.elements.length; index++) {
		const element = node.elements[index];
		if (!element) {
			continue;
		}

		if (element.type === "RestElement") {
			for (const ref of iteratePropertyReferencesForPattern(
				element.argument,
				context,
			)) {
				yield offsetRef(ref, index);
			}

			index++;
			break;
		}

		yield {
			*extractPropertyReferences() {
				yield* iteratePropertyReferencesForPattern(element, context);
			},
			name: String(index),
			node: element,
			type: "destructuring",
		};
	}

	for (; index < node.elements.length; index++) {
		const element = node.elements[index];
		if (!element) {
			continue;
		}

		yield {
			*extractPropertyReferences() {
				yield* iteratePropertyReferencesForPattern(element, context);
			},
			node: element,
			type: "unknown",
		};
	}
}

/** Iterate property references from the given for of statement */
function* iteratePropertyReferencesForForOf(
	node: ForOfStatement,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	yield {
		*extractPropertyReferences() {
			let left = node.left;
			if (left.type === "VariableDeclaration") {
				left = left.declarations[0].id;
			}

			yield* iteratePropertyReferencesForPattern(left, context);
		},
		node,
		type: "iteration",
	};
}

/** Iterate property references from the given pattern */
function* iteratePropertyReferencesForPattern(
	node: Pattern,
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	let target = node;
	while (target.type === "AssignmentPattern") {
		target = target.left;
	}

	if (target.type === "Identifier") {
		for (const exprRef of extractExpressionReferencesForVariable(
			target,
			context,
		)) {
			yield* extractPropertyReferences(exprRef.node, context);
		}
	} else if (target.type === "ObjectPattern") {
		yield* iteratePropertyReferencesForObjectPattern(target, context);
	} else if (target.type === "ArrayPattern") {
		yield* iteratePropertyReferencesForArrayPattern(target, context);
	} else {
		yield { node: target, type: "unknown" };
	}
}

/** Iterate property references from the given shallow copy expression */
function getProperty(
	node: MemberExpression | Property,
	context: Rule.RuleContext,
): null | string {
	if (node.type === "MemberExpression") {
		if (node.computed) {
			if (node.property.type === "Literal") {
				if (
					typeof node.property.value === "string" ||
					typeof node.property.value === "number"
				) {
					return String(node.property.value);
				}
			}

			return getStringIfConstant(context, node.property);
		} else if (node.property.type === "Identifier") {
			return node.property.name;
		}
	}

	if (node.type === "Property") {
		if (node.key.type === "Literal") {
			if (
				typeof node.key.value === "string" ||
				typeof node.key.value === "number"
			) {
				return String(node.key.value);
			}
		}

		if (node.computed) {
			return getStringIfConstant(context, node.key);
		} else if (node.key.type === "Identifier") {
			return node.key.name;
		}
	}

	return null;
}

function* iteratePropertyReferencesForShallowCopy(
	node: Expression & {
		parent: SpreadElement & { parent: ArrayExpression | ObjectExpression };
	},
	context: Rule.RuleContext,
): Iterable<PropertyReference> {
	const spread = node.parent;
	const spreadParent = spread.parent;
	if (spreadParent.type === "ObjectExpression") {
		yield* extractPropertyReferences(spreadParent, context);
	} else if (spreadParent.type === "ArrayExpression") {
		const index = spreadParent.elements.indexOf(spread);
		if (index === 0) {
			// e.g. [...expr] or [...expr, after]
			yield* extractPropertyReferences(spreadParent, context);
			return;
		}

		const hasSpread = spreadParent.elements
			.slice(0, index)
			.some((e) => e?.type === "SpreadElement");
		if (hasSpread) {
			for (const ref of extractPropertyReferences(spreadParent, context)) {
				yield {
					extractPropertyReferences: ref.extractPropertyReferences,
					node: ref.node,
					type: "unknown",
				};
			}
		} else {
			for (const ref of extractPropertyReferences(spreadParent, context)) {
				yield offsetRef(ref, -index);
			}
		}
	}
}

/** Moves the reference position of the index reference. */
function offsetRef(ref: PropertyReference, offset: number): PropertyReference {
	if (ref.type === "member" || ref.type === "destructuring") {
		const num = Number(ref.name) + offset;
		if (!Number.isNaN(num)) {
			return { ...ref, name: String(num) };
		}
	}

	return ref;
}
