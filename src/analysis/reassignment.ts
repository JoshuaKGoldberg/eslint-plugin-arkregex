import type { TSESTree } from "@typescript-eslint/utils";
import type { SourceCode } from "eslint";
import type * as ESTree from "estree";

import { AST_NODE_TYPES } from "@typescript-eslint/utils";

/** How far copies of a value, as in const b = a, are followed. */
const maximumCopyDepth = 4;

/**
 * Whether something other than a `regex()` call is checked against the type the call
 * gives, so changes to that type could break it. That's the case if the value can be
 * assigned again, as in let r = regex("a"); r = regex("b"), is copied somewhere that
 * can, or has its type taken, as in typeof r. forFlags is for changes to flags,
 * which subclasses' fields can't make either.
 */
export function isReassigned(
	call: TSESTree.Node,
	sourceCode: SourceCode,
	forFlags: boolean,
	depth = 0,
): boolean {
	let node = call;
	let { parent } = node;

	while (
		parent?.type === AST_NODE_TYPES.AwaitExpression ||
		parent?.type === AST_NODE_TYPES.ChainExpression ||
		parent?.type === AST_NODE_TYPES.LogicalExpression ||
		parent?.type === AST_NODE_TYPES.TSNonNullExpression ||
		parent?.type === AST_NODE_TYPES.TSSatisfiesExpression ||
		(parent?.type === AST_NODE_TYPES.SequenceExpression &&
			parent.expressions.at(-1) === node) ||
		(parent?.type === AST_NODE_TYPES.ConditionalExpression &&
			parent.test !== node)
	) {
		node = parent;
		parent = node.parent;
	}

	// Defaults, as in (pattern = regex("a")) => …, take the type the same way
	if (parent?.type === AST_NODE_TYPES.AssignmentPattern) {
		return parent.right === node;
	}

	if (
		parent?.type === AST_NODE_TYPES.VariableDeclarator &&
		parent.init === node &&
		!parent.id.typeAnnotation
	) {
		return isVariableReassigned(parent, sourceCode, forFlags, depth);
	}

	if (
		(parent?.type === AST_NODE_TYPES.AccessorProperty ||
			parent?.type === AST_NODE_TYPES.PropertyDefinition) &&
		parent.value === node &&
		!parent.typeAnnotation
	) {
		return isFieldReassigned(parent, sourceCode, forFlags);
	}

	return false;
}

/**
 * Results for variables, by whether they're for flags and found while finding
 * members' uses, as copies of copies can be reached in many ways. They're undefined
 * while being found, for copies of themselves.
 */
const variablesReassigned = Array.from(
	{ length: 4 },
	() => new WeakMap<TSESTree.VariableDeclarator, boolean | undefined>(),
);

function findVariableReassigned(
	declarator: TSESTree.VariableDeclarator,
	sourceCode: SourceCode,
	forFlags: boolean,
	depth: number,
) {
	const { id } = declarator;
	const declaration = declarator.parent;
	const constant =
		declaration.kind === "const" ||
		declaration.kind === "using" ||
		declaration.kind === "await using";

	// Namespaces' exports can be reached from outside, as in N.r, but not modules',
	// which only they can write
	if (
		declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration &&
		declaration.parent.parent.type === AST_NODE_TYPES.TSModuleBlock &&
		(!constant ||
			id.type !== AST_NODE_TYPES.Identifier ||
			findingUses ||
			getMembersUses(sourceCode).names.has(id.name))
	) {
		return true;
	}

	return sourceCode
		.getDeclaredVariables(declarator as unknown as ESTree.Node)
		.some((variable) =>
			variable.references.some((reference) => {
				const identifier = reference.identifier as unknown as TSESTree.Node;

				return (
					identifier !== id &&
					((!constant && reference.isWrite()) ||
						(reference.isRead() &&
							isCopiedOut(identifier, sourceCode, forFlags, depth + 1)))
				);
			}),
		);
}

function isVariableReassigned(
	declarator: TSESTree.VariableDeclarator,
	sourceCode: SourceCode,
	forFlags: boolean,
	depth: number,
) {
	const cache = variablesReassigned[Number(forFlags) * 2 + Number(findingUses)];
	if (cache?.has(declarator)) {
		return cache.get(declarator) ?? true;
	}

	cache?.set(declarator, undefined);
	const reassigned = findVariableReassigned(
		declarator,
		sourceCode,
		forFlags,
		depth,
	);
	cache?.set(declarator, reassigned);

	return reassigned;
}

/**
 * Whether a value read somewhere is copied, or has a property copied, somewhere a
 * change to its type could break, as in let other = it, or has its type taken, as in
 * const other: typeof it.infer = ….
 */
function isCopiedOut(
	node: TSESTree.Node,
	sourceCode: SourceCode,
	forFlags: boolean,
	depth: number,
): boolean {
	if (isTypeQueried(node)) {
		return true;
	}

	// Copies too deep to follow could go anywhere
	if (depth > maximumCopyDepth) {
		return true;
	}

	const { parent } = node;

	return (
		isReassigned(node, sourceCode, forFlags, depth) ||
		// Properties such as .flags and .infer have parts of its type
		(parent?.type === AST_NODE_TYPES.MemberExpression &&
			parent.object === node &&
			isReassigned(parent, sourceCode, forFlags, depth))
	);
}

function isFieldReassigned(
	field: TSESTree.AccessorProperty | TSESTree.PropertyDefinition,
	sourceCode: SourceCode,
	forFlags: boolean,
) {
	const { key } = field;

	// Without a name it can't be found, so it might be written anywhere, as can
	// fields that aren't readonly or #private, wherever instances go, even with
	// TypeScript's private, as in instance["r"] = …
	if (
		field.computed ||
		(key.type !== AST_NODE_TYPES.Identifier &&
			key.type !== AST_NODE_TYPES.PrivateIdentifier) ||
		(key.type !== AST_NODE_TYPES.PrivateIdentifier && !field.readonly)
	) {
		return true;
	}

	// Fields found while finding uses are treated as if they were
	if (findingUses) {
		return true;
	}

	const classBody = field.parent;
	const uses = getMembersUses(sourceCode);
	const subclassFields = uses.subclassFields.get(key.name);

	return (
		uses.names.has(key.name) ||
		uses.anyMemberClasses.has(classBody) ||
		uses.anyMemberClasses.has(undefined) ||
		// Subclasses' fields override their bases', which must take their types
		[...(subclassFields ?? [])].some(
			(subclassField) => subclassField !== classBody,
		) ||
		(forFlags && !!classBody.parent.superClass) ||
		// Objects of classes without private members are checked structurally, as in
		// const c: C = { r: regex("b") }, which instances' public fields are part of
		(!field.static &&
			key.type === AST_NODE_TYPES.Identifier &&
			!field.accessibility &&
			!isNominal(classBody))
	);
}

function isTypeQueried(node: TSESTree.Node) {
	let current = node;

	while (current.parent?.type === AST_NODE_TYPES.TSQualifiedName) {
		current = current.parent;
	}

	return current.parent?.type === AST_NODE_TYPES.TSTypeQuery;
}

/** Whether a class has private members, so only its instances fit its type. */
interface MembersUses {
	/**
	 * Classes whose members could all be written, as with this[key] = … in them, or
	 * undefined where that's outside of any class.
	 */
	anyMemberClasses: Set<TSESTree.ClassBody | undefined>;
	/** Names of members written, copied out or whose types are taken. */
	names: Set<string>;
	/** Classes that extend others and have fields of each name. */
	subclassFields: Map<string, Set<TSESTree.ClassBody>>;
}

function isNominal(classBody: TSESTree.ClassBody) {
	return classBody.body.some(
		(member) =>
			("accessibility" in member &&
				(member.accessibility === "private" ||
					member.accessibility === "protected")) ||
			("key" in member && member.key.type === AST_NODE_TYPES.PrivateIdentifier),
	);
}

const membersUses = new WeakMap<SourceCode, MembersUses>();

let findingUses = false;

/**
 * Finds the names of members written in a file, as in this.r = …, copied out, as in
 * let other = this.r, or whose types are taken, as in typeof C.r or C["r"].
 */
function getMembersUses(sourceCode: SourceCode) {
	const cached = membersUses.get(sourceCode);
	if (cached) {
		return cached;
	}

	const uses: MembersUses = {
		anyMemberClasses: new Set(),
		names: new Set(),
		subclassFields: new Map(),
	};

	function addAny(node: TSESTree.Node) {
		let current: TSESTree.Node | undefined = node.parent;

		while (current && current.type !== AST_NODE_TYPES.ClassBody) {
			current = current.parent;
		}

		uses.anyMemberClasses.add(current);
	}

	function addPattern(target: null | TSESTree.Node | undefined): void {
		switch (target?.type) {
			case AST_NODE_TYPES.ArrayPattern:
				target.elements.forEach(addPattern);
				break;
			case AST_NODE_TYPES.AssignmentPattern:
				addPattern(target.left);
				break;
			case AST_NODE_TYPES.MemberExpression: {
				const name = getStaticMemberName(target);

				if (name !== undefined) {
					uses.names.add(name);
				} else if (
					// Only this[key] = … can write readonly fields, and nothing computed
					// can write #private ones
					target.object.type === AST_NODE_TYPES.ThisExpression &&
					!(
						target.property.type === AST_NODE_TYPES.Literal &&
						typeof target.property.value === "number"
					)
				) {
					addAny(target);
				}

				break;
			}
			// Destructuring reads properties into what may be written, as in
			// let { r } = this
			case AST_NODE_TYPES.ObjectPattern:
				for (const property of target.properties) {
					if (property.type === AST_NODE_TYPES.Property) {
						const name = getStaticKeyName(property);
						if (name !== undefined) {
							uses.names.add(name);
						}

						addPattern(property.value);
					} else {
						addPattern(property.argument);
					}
				}

				break;
			case AST_NODE_TYPES.RestElement:
				addPattern(target.argument);
				break;
			case AST_NODE_TYPES.TSAsExpression:
			case AST_NODE_TYPES.TSNonNullExpression:
			case AST_NODE_TYPES.TSSatisfiesExpression:
			case AST_NODE_TYPES.TSTypeAssertion:
				addPattern(target.expression);
				break;
		}
	}

	function visit(node: TSESTree.Node) {
		switch (node.type) {
			case AST_NODE_TYPES.AssignmentExpression:
				addPattern(node.left);
				break;
			// Object.assign(this, …) can write any of them
			case AST_NODE_TYPES.CallExpression:
				if (
					node.callee.type === AST_NODE_TYPES.MemberExpression &&
					node.callee.object.type === AST_NODE_TYPES.Identifier &&
					node.callee.object.name === "Object" &&
					getStaticMemberName(node.callee) === "assign" &&
					node.arguments[0]?.type === AST_NODE_TYPES.ThisExpression
				) {
					addAny(node);
				}

				break;
			case AST_NODE_TYPES.ClassBody:
				if (node.parent.superClass) {
					for (const member of node.body) {
						if (
							(member.type === AST_NODE_TYPES.AccessorProperty ||
								member.type === AST_NODE_TYPES.PropertyDefinition) &&
							!member.computed &&
							member.key.type === AST_NODE_TYPES.Identifier
						) {
							const subclassFields =
								uses.subclassFields.get(member.key.name) ?? new Set();
							subclassFields.add(node);
							uses.subclassFields.set(member.key.name, subclassFields);
						}
					}
				}

				break;
			case AST_NODE_TYPES.ForInStatement:
			case AST_NODE_TYPES.ForOfStatement:
				addPattern(node.left);
				break;
			// Members read and copied somewhere that may be written take their types
			case AST_NODE_TYPES.MemberExpression: {
				const name = getStaticMemberName(node);
				if (name !== undefined && isCopiedOut(node, sourceCode, true, 1)) {
					uses.names.add(name);
				}

				break;
			}
			// Types of fields take theirs, as in const other: C["r"] = …
			case AST_NODE_TYPES.TSIndexedAccessType: {
				const name = getStaticTypeName(node.indexType);
				if (name !== undefined) {
					uses.names.add(name);
				}

				break;
			}
			// So do typeof C.r and typeof this.r
			case AST_NODE_TYPES.TSQualifiedName:
				uses.names.add(node.right.name);
				break;
			case AST_NODE_TYPES.UpdateExpression:
				addPattern(node.argument);
				break;
			case AST_NODE_TYPES.VariableDeclarator:
				addPattern(node.id);
				break;
		}

		for (const key of sourceCode.visitorKeys[node.type] ?? []) {
			for (const child of [
				(node as unknown as Record<string, unknown>)[key],
			].flat()) {
				if (isNode(child)) {
					visit(child);
				}
			}
		}
	}

	findingUses = true;

	try {
		visit(sourceCode.ast as unknown as TSESTree.Node);
	} finally {
		findingUses = false;
	}

	membersUses.set(sourceCode, uses);

	return uses;
}

function getStaticKeyName(property: TSESTree.Property) {
	const { key } = property;

	return !property.computed && key.type === AST_NODE_TYPES.Identifier
		? key.name
		: key.type === AST_NODE_TYPES.Literal && typeof key.value === "string"
			? key.value
			: undefined;
}

function getStaticMemberName(node: TSESTree.MemberExpression) {
	const { property } = node;

	return !node.computed &&
		(property.type === AST_NODE_TYPES.Identifier ||
			property.type === AST_NODE_TYPES.PrivateIdentifier)
		? property.name
		: property.type === AST_NODE_TYPES.Literal &&
			  typeof property.value === "string"
			? property.value
			: property.type === AST_NODE_TYPES.TemplateLiteral &&
				  property.expressions.length === 0
				? (property.quasis[0]?.value.cooked ?? undefined)
				: undefined;
}

function getStaticTypeName(node: TSESTree.TypeNode) {
	return node.type === AST_NODE_TYPES.TSLiteralType &&
		node.literal.type === AST_NODE_TYPES.Literal &&
		typeof node.literal.value === "string"
		? node.literal.value
		: node.type === AST_NODE_TYPES.TSTemplateLiteralType &&
			  node.types.length === 0
			? (node.quasis[0]?.value.cooked ?? undefined)
			: undefined;
}

function isNode(value: unknown): value is TSESTree.Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { type?: unknown }).type === "string"
	);
}
