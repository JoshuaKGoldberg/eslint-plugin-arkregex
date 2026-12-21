import type {
	ParserServicesWithTypeInformation,
	TSESTree,
} from "@typescript-eslint/utils";
import type { SourceCode } from "eslint";
import type * as ESTree from "estree";

import { AST_NODE_TYPES } from "@typescript-eslint/utils";

/** How far copies of a value, as in const b = a, are followed. */
const maximumCopyDepth = 4;

/** Members that RegExp has, which arkregex doesn't give its own types. */
const regExpMembers = new Set([
	"dotAll",
	"global",
	"hasIndices",
	"ignoreCase",
	"lastIndex",
	"multiline",
	"source",
	"sticky",
	"unicode",
	"unicodeSets",
]);

/** String methods that take patterns, whatever their types. */
const stringMethods = new Set([
	"match",
	"matchAll",
	"replace",
	"replaceAll",
	"search",
	"split",
]);

/**
 * Whether anything could rely on the types a `regex()` call gives, so changes to them
 * could break it. It's only known not to when every use of the value is one that
 * takes any pattern: calling .test() or .exec() on it, whose results are typed by it
 * but which are what arkregex is for, reading members RegExp has such as .source,
 * giving it to a string method such as .replace(), or not using it at all. Values may
 * be held in variables that aren't exported or written again, and in private
 * fields, that are only used so.
 */
export function isTypeReliedOn(call: TSESTree.Node, sourceCode: SourceCode) {
	return !isOnlyUsedSafely(call, sourceCode, 0);
}

function isOnlyUsedSafely(
	node: TSESTree.Node,
	sourceCode: SourceCode,
	depth: number,
): boolean {
	const { parent } = node;

	switch (parent?.type) {
		// As in text.replace(regex("a"), "")
		case AST_NODE_TYPES.CallExpression:
			return (
				parent.arguments[0] === node &&
				parent.callee.type === AST_NODE_TYPES.MemberExpression &&
				stringMethods.has(getMemberName(parent.callee) ?? "") &&
				isLibraryCall(parent, sourceCode)
			);
		case AST_NODE_TYPES.ExpressionStatement:
			return true;
		// As in regex("a").test(text)
		case AST_NODE_TYPES.MemberExpression: {
			const name = parent.object === node ? getMemberName(parent) : undefined;

			return (
				regExpMembers.has(name ?? "") ||
				((name === "exec" || name === "test" || name === "toString") &&
					parent.parent.type === AST_NODE_TYPES.CallExpression &&
					parent.parent.callee === parent)
			);
		}
		case AST_NODE_TYPES.PropertyDefinition:
			return (
				parent.value === node &&
				isPrivateFieldOnlyUsedSafely(parent, sourceCode, depth)
			);
		case AST_NODE_TYPES.VariableDeclarator:
			return (
				parent.init === node &&
				isVariableOnlyUsedSafely(parent, sourceCode, depth)
			);
		default:
			return false;
	}
}

function isVariableOnlyUsedSafely(
	declarator: TSESTree.VariableDeclarator,
	sourceCode: SourceCode,
	depth: number,
) {
	const { id } = declarator;
	const declaration = declarator.parent;

	return (
		declaration.kind !== "await using" &&
		declaration.kind !== "using" &&
		id.type === AST_NODE_TYPES.Identifier &&
		!id.typeAnnotation &&
		// Other files and namespaces' other blocks can use exports
		declaration.parent.type !== AST_NODE_TYPES.ExportNamedDeclaration &&
		depth < maximumCopyDepth &&
		sourceCode
			.getDeclaredVariables(declarator as unknown as ESTree.Node)
			.every((variable) =>
				variable.references.every((reference) => {
					const identifier = reference.identifier as unknown as TSESTree.Node;

					return (
						identifier === id ||
						(!reference.isWrite() &&
							isOnlyUsedSafely(identifier, sourceCode, depth + 1))
					);
				}),
			)
	);
}

/**
 * Whether a private field is only used safely, which needs every member of its name in
 * the file to be. Only its class can use #private fields, and while other files can
 * use TypeScript's private ones as in instance["r"], subclasses can't redeclare them.
 */
interface MemberUses {
	/** Members by their names, with # for #private ones. */
	members: Map<string, TSESTree.MemberExpression[]>;

	/**
	 * Names that types or patterns take, as in typeof this.r, C["r"] and { r } = this.
	 */
	typeNames: Set<string>;
}

function isPrivateFieldOnlyUsedSafely(
	field: TSESTree.PropertyDefinition,
	sourceCode: SourceCode,
	depth: number,
) {
	const { key } = field;
	const name =
		key.type === AST_NODE_TYPES.PrivateIdentifier
			? `#${key.name}`
			: key.type === AST_NODE_TYPES.Identifier &&
				  field.accessibility === "private"
				? key.name
				: undefined;

	if (
		name === undefined ||
		field.computed ||
		field.declare ||
		field.typeAnnotation ||
		depth >= maximumCopyDepth
	) {
		return false;
	}

	const uses = getMemberUses(sourceCode);

	return (
		!uses.typeNames.has(name) &&
		(uses.members.get(name) ?? []).every((member) =>
			isOnlyUsedSafely(member, sourceCode, depth + 1),
		)
	);
}

const memberUses = new WeakMap<SourceCode, MemberUses>();

function getMemberUses(sourceCode: SourceCode) {
	const cached = memberUses.get(sourceCode);
	if (cached) {
		return cached;
	}

	const uses: MemberUses = { members: new Map(), typeNames: new Set() };

	function visit(node: TSESTree.Node) {
		switch (node.type) {
			case AST_NODE_TYPES.MemberExpression: {
				const name = getMemberName(node);
				if (name !== undefined) {
					const members = uses.members.get(name) ?? [];
					members.push(node);
					uses.members.set(name, members);
				}

				break;
			}
			case AST_NODE_TYPES.Property:
				if (node.parent.type === AST_NODE_TYPES.ObjectPattern) {
					addName(getPropertyName(node));
				}

				break;
			case AST_NODE_TYPES.TSIndexedAccessType:
				addName(getLiteralTypeName(node.indexType));
				break;
			case AST_NODE_TYPES.TSQualifiedName:
				addName(node.right.name);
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

	function addName(name: string | undefined) {
		if (name !== undefined) {
			uses.typeNames.add(name);
		}
	}

	visit(sourceCode.ast as unknown as TSESTree.Node);
	memberUses.set(sourceCode, uses);

	return uses;
}

/**
 * Whether a call is to the standard library, as typed linting shows. Without it, a
 * call to a method with a string method's name is taken to be one.
 */
function getLiteralTypeName(node: TSESTree.TypeNode) {
	return node.type === AST_NODE_TYPES.TSLiteralType &&
		node.literal.type === AST_NODE_TYPES.Literal &&
		typeof node.literal.value === "string"
		? node.literal.value
		: node.type === AST_NODE_TYPES.TSTemplateLiteralType &&
			  node.types.length === 0
			? (node.quasis[0]?.value.cooked ?? undefined)
			: undefined;
}

function getMemberName(node: TSESTree.MemberExpression) {
	const { property } = node;

	if (!node.computed) {
		return property.type === AST_NODE_TYPES.PrivateIdentifier
			? `#${property.name}`
			: property.type === AST_NODE_TYPES.Identifier
				? property.name
				: undefined;
	}

	return property.type === AST_NODE_TYPES.Literal &&
		typeof property.value === "string"
		? property.value
		: property.type === AST_NODE_TYPES.TemplateLiteral &&
			  property.expressions.length === 0
			? (property.quasis[0]?.value.cooked ?? undefined)
			: undefined;
}

function getPropertyName(property: TSESTree.Property) {
	const { key } = property;

	return !property.computed && key.type === AST_NODE_TYPES.Identifier
		? key.name
		: key.type === AST_NODE_TYPES.Literal && typeof key.value === "string"
			? key.value
			: undefined;
}

function isLibraryCall(call: TSESTree.CallExpression, sourceCode: SourceCode) {
	const services = sourceCode.parserServices as
		Partial<ParserServicesWithTypeInformation> | undefined;
	const { esTreeNodeToTSNodeMap, program } = services ?? {};
	if (!program || !esTreeNodeToTSNodeMap) {
		return true;
	}

	const declaration = program
		.getTypeChecker()
		.getResolvedSignature(esTreeNodeToTSNodeMap.get(call))?.declaration;

	return (
		!!declaration &&
		program.isSourceFileDefaultLibrary(declaration.getSourceFile())
	);
}

function isNode(value: unknown): value is TSESTree.Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { type?: unknown }).type === "string"
	);
}
