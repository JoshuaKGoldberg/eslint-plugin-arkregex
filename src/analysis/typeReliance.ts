import type {
	ParserServicesWithTypeInformation,
	TSESTree,
} from "@typescript-eslint/utils";
import type { SourceCode } from "eslint";
import type * as ESTree from "estree";

import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import ts from "typescript";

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
 * Which types changing flags changes: only the flags in a regex's types, or also what
 * it matches. i adds cases, m lets ^ and $ match in lines, v changes what classes
 * mean, and u changes how i folds cases and what \p, \u{…} and astral characters mean.
 */
export function getFlagsTypeChange(
	pattern: string,
	before: string,
	after: string,
): TypeChange {
	const changed = [...new Set(before + after)].filter(
		(flag) => before.includes(flag) !== after.includes(flag),
	);

	return changed.includes("i") ||
		changed.includes("v") ||
		(changed.includes("m") && /[$^]/.test(pattern)) ||
		(changed.includes("u") &&
			(before.includes("i") ||
				/\\[Pp]|\\u\{|[\u{10000}-\u{10FFFF}]/u.test(pattern)))
		? "matches"
		: "flags";
}

/**
 * Whether anything could rely on the types a `regex()` call gives, so changes to them
 * could break it. It's only known not to when every use of the value is one that
 * takes any pattern: reading members RegExp has such as .source, giving it to a
 * string method such as .replace(), or to a parameter that takes any RegExp, as typed
 * linting shows, or not using it at all. Values may be held in consts and lets that
 * aren't exported or assigned again, and in #private fields, that are only used so.
 *
 * Calling .test() and .exec() is safe too where what they give is unused, or is only
 * tested. Where what it matches doesn't change, variables .test() narrows are also
 * safe, and so are parts of what .exec() gives that don't have the types that do.
 */
/** Which types change: only the flags in a regex's types, what it captures, or also what it matches. */
export type TypeChange = "captures" | "flags" | "matches";

interface Check {
	change: TypeChange;
	depth: number;
	sourceCode: SourceCode;
}

export function isTypeReliedOn(
	call: TSESTree.Node,
	sourceCode: SourceCode,
	change: TypeChange,
) {
	// JSDoc types in JavaScript files can take them, as in @type {typeof r}
	return (
		hasJSDocTypes(sourceCode) ||
		!isOnlyUsedSafely(call, { change, depth: 0, sourceCode })
	);
}

function isOnlyUsedSafely(node: TSESTree.Node, check: Check): boolean {
	const { parent } = node;

	switch (parent?.type) {
		// As in text.replace(regex("a"), "") and expect(text).toMatch(regex("a"))
		case AST_NODE_TYPES.CallExpression:
			return (
				parent.callee !== node &&
				((parent.arguments[0] === node &&
					parent.callee.type === AST_NODE_TYPES.MemberExpression &&
					stringMethods.has(getMemberName(parent.callee) ?? "") &&
					isLibraryCall(parent, check.sourceCode)) ||
					takesAnyRegExp(parent, node, check.sourceCode))
			);
		case AST_NODE_TYPES.ExpressionStatement:
			return true;
		// As in regex("a").test(text)
		case AST_NODE_TYPES.MemberExpression: {
			if (parent.object !== node) {
				return false;
			}

			const name = getMemberName(parent);
			const call = parent.parent;

			if (regExpMembers.has(name ?? "")) {
				return true;
			}

			return (
				call.type === AST_NODE_TYPES.CallExpression &&
				call.callee === parent &&
				(name === "toString" ||
					(name === "test" && isTestSafe(call, check)) ||
					(name === "exec" && isExecResultSafe(call, check)))
			);
		}
		case AST_NODE_TYPES.PropertyDefinition:
			return (
				parent.value === node && isPrivateFieldOnlyUsedSafely(parent, check)
			);
		case AST_NODE_TYPES.VariableDeclarator:
			return (
				parent.init === node &&
				isVariableOnlyUsedSafely(parent, check, isOnlyUsedSafely)
			);
		default:
			return false;
	}
}

/**
 * Whether .test() can't narrow what it's given to types that other code relies on.
 * Only the flags in its types changing don't change those, and nor does it narrow
 * where what it gives is unused, or what it's given isn't a variable or member.
 */
function isNarrowable(node: TSESTree.Node): boolean {
	switch (node.type) {
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
			return isNarrowable(node.expression);
		case AST_NODE_TYPES.Identifier:
		case AST_NODE_TYPES.ThisExpression:
			return true;
		case AST_NODE_TYPES.MemberExpression:
			return isNarrowable(node.object);
		default:
			return false;
	}
}

function isTestSafe(call: TSESTree.CallExpression, check: Check) {
	const [argument] = call.arguments;

	return (
		check.change !== "matches" ||
		call.parent.type === AST_NODE_TYPES.ExpressionStatement ||
		(argument !== undefined && !isNarrowable(argument))
	);
}

/**
 * Whether what .exec() gives is only tested or has parts read from it, as in m?.[1].
 * Those parts have the types of what it matches, so can only be read where only the
 * flags in its types change, which they don't have, unlike the whole of it and
 * .indices.
 */
function isExecResultSafe(node: TSESTree.Node, check: Check): boolean {
	const { parent } = node;

	switch (parent?.type) {
		case AST_NODE_TYPES.BinaryExpression:
			return ["!=", "!==", "==", "==="].includes(parent.operator);
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
			return isExecResultSafe(parent, check);
		case AST_NODE_TYPES.ConditionalExpression:
		case AST_NODE_TYPES.DoWhileStatement:
		case AST_NODE_TYPES.ForStatement:
		case AST_NODE_TYPES.IfStatement:
		case AST_NODE_TYPES.WhileStatement:
			return parent.test === node;
		case AST_NODE_TYPES.ExpressionStatement:
			return true;
		case AST_NODE_TYPES.MemberExpression:
			return parent.object === node && isExecMemberSafe(parent, check);
		case AST_NODE_TYPES.UnaryExpression:
			return parent.operator === "!";
		case AST_NODE_TYPES.VariableDeclarator:
			return (
				parent.init === node &&
				isVariableOnlyUsedSafely(parent, check, isExecResultSafe)
			);
		default:
			return false;
	}
}

/**
 * Parts of what .exec() gives have the types of what it captures, apart from what it
 * matches at [0] and what it was given at .input, which have the types of what it
 * matches, and where it's at, which has neither.
 */
function isExecMemberSafe(member: TSESTree.MemberExpression, check: Check) {
	const name = getMemberName(member);

	switch (check.change) {
		case "captures":
			return name === "0" || name === "index" || name === "input";
		case "flags":
			return name !== "indices";
		case "matches":
			return name === "index";
	}
}

function isVariableOnlyUsedSafely(
	declarator: TSESTree.VariableDeclarator,
	check: Check,
	isUseSafe: (node: TSESTree.Node, check: Check) => boolean,
) {
	const { id } = declarator;
	const declaration = declarator.parent;

	// vars can be declared again with other types, as in var r: typeof other
	return (
		(declaration.kind === "const" || declaration.kind === "let") &&
		id.type === AST_NODE_TYPES.Identifier &&
		!id.typeAnnotation &&
		// Other files and namespaces' other blocks can use exports
		declaration.parent.type !== AST_NODE_TYPES.ExportNamedDeclaration &&
		check.depth < maximumCopyDepth &&
		check.sourceCode
			.getDeclaredVariables(declarator as unknown as ESTree.Node)
			.every((variable) =>
				variable.references.every((reference) => {
					const identifier = reference.identifier as unknown as TSESTree.Node;

					return (
						identifier === id ||
						(!reference.isWrite() &&
							isUseSafe(identifier, { ...check, depth: check.depth + 1 }))
					);
				}),
			)
	);
}

/**
 * Whether a #private field is only used safely, which needs every use of its name in
 * the file to be. Only its class can use it, and only by its name. TypeScript's
 * private fields aren't included, as other code can use them as in instance["r"].
 */
function isPrivateFieldOnlyUsedSafely(
	field: TSESTree.PropertyDefinition,
	check: Check,
) {
	if (
		field.key.type !== AST_NODE_TYPES.PrivateIdentifier ||
		field.typeAnnotation ||
		check.depth >= maximumCopyDepth
	) {
		return false;
	}

	return (getPrivateMembers(check.sourceCode).get(field.key.name) ?? []).every(
		(member) => isOnlyUsedSafely(member, { ...check, depth: check.depth + 1 }),
	);
}

const privateMembers = new WeakMap<
	SourceCode,
	Map<string, TSESTree.MemberExpression[]>
>();

/** Finds the uses of #private members in a file, by their names. */
function getPrivateMembers(sourceCode: SourceCode) {
	const cached = privateMembers.get(sourceCode);
	if (cached) {
		return cached;
	}

	const members = new Map<string, TSESTree.MemberExpression[]>();

	function visit(node: TSESTree.Node) {
		if (
			node.type === AST_NODE_TYPES.MemberExpression &&
			node.property.type === AST_NODE_TYPES.PrivateIdentifier
		) {
			const named = members.get(node.property.name) ?? [];
			named.push(node);
			members.set(node.property.name, named);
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

	visit(sourceCode.ast as unknown as TSESTree.Node);
	privateMembers.set(sourceCode, members);

	return members;
}

function getTypeInformation(sourceCode: SourceCode) {
	const { esTreeNodeToTSNodeMap, program } =
		(sourceCode.parserServices as
			Partial<ParserServicesWithTypeInformation> | undefined) ?? {};

	return esTreeNodeToTSNodeMap && program
		? { esTreeNodeToTSNodeMap, program }
		: undefined;
}

function hasJSDocTypes(sourceCode: SourceCode) {
	return sourceCode
		.getAllComments()
		.some((comment) => /@satisfies\b|@type\b|\btypeof\b/.test(comment.value));
}

/**
 * Whether a call is to the standard library, as typed linting shows. Without it, a
 * call to a method with a string method's name is taken to be one.
 */
function isLibraryCall(call: TSESTree.CallExpression, sourceCode: SourceCode) {
	const types = getTypeInformation(sourceCode);
	if (!types) {
		return true;
	}

	const declaration = types.program
		.getTypeChecker()
		.getResolvedSignature(types.esTreeNodeToTSNodeMap.get(call))?.declaration;

	return (
		!!declaration &&
		types.program.isSourceFileDefaultLibrary(declaration.getSourceFile())
	);
}

/**
 * Whether typed linting shows an argument is given to a parameter that takes any
 * RegExp, and maybe strings, as in toMatch(expected: string | RegExp), of a function
 * that isn't generic, so nothing else takes its types.
 */
function getMemberName(node: TSESTree.MemberExpression) {
	const { property } = node;

	if (!node.computed) {
		return property.type === AST_NODE_TYPES.Identifier
			? property.name
			: undefined;
	}

	return property.type === AST_NODE_TYPES.Literal &&
		(typeof property.value === "number" || typeof property.value === "string")
		? String(property.value)
		: undefined;
}

function isNode(value: unknown): value is TSESTree.Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { type?: unknown }).type === "string"
	);
}

function isRegExpType(type: ts.Type, program: ts.Program) {
	const symbol = type.getSymbol();

	return (
		symbol?.getName() === "RegExp" &&
		!!symbol
			.getDeclarations()
			?.every((declaration) =>
				program.isSourceFileDefaultLibrary(declaration.getSourceFile()),
			)
	);
}

function takesAnyRegExp(
	call: TSESTree.CallExpression,
	argument: TSESTree.Node,
	sourceCode: SourceCode,
) {
	const types = getTypeInformation(sourceCode);
	const index = call.arguments.indexOf(
		argument as TSESTree.CallExpressionArgument,
	);
	if (!types || index === -1) {
		return false;
	}

	const checker = types.program.getTypeChecker();
	const tsCall = types.esTreeNodeToTSNodeMap.get(call);
	const signature = checker.getResolvedSignature(tsCall);
	const declaration = signature?.declaration;
	const parameter = signature?.getParameters()[index];

	if (
		!declaration ||
		!parameter ||
		("typeParameters" in declaration && declaration.typeParameters?.length)
	) {
		return false;
	}

	const type = checker.getTypeOfSymbolAtLocation(parameter, tsCall);
	const members = type.isUnion() ? type.types : [type];

	return (
		members.some((member) => isRegExpType(member, types.program)) &&
		members.every(
			(member) =>
				isRegExpType(member, types.program) ||
				!!(
					member.flags &
					(ts.TypeFlags.StringLike | ts.TypeFlags.Null | ts.TypeFlags.Undefined)
				),
		)
	);
}
