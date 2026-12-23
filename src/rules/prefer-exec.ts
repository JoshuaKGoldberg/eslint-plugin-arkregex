import {
	AST_NODE_TYPES,
	ESLintUtils,
	TSESTree,
} from "@typescript-eslint/utils";
import ts from "typescript";

import {
	getStaticFlags,
	isMemberNamed,
	resolveRegexCall,
} from "../arkregex/calls.ts";
import { lacksStrictNullChecksIn } from "../arkregex/strictNullChecks.ts";
import { isRegexType, isStringType } from "../arkregex/types.ts";
import { followsWord } from "../nodes.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "preferExec" | "useExec">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();
		const { sourceCode } = context;

		// Without strictNullChecks, arkregex's types reject character classes
		if (lacksStrictNullChecksIn(sourceCode)) {
			return {};
		}

		function getArgumentText(node: TSESTree.Node) {
			const text = sourceCode.getText(node);

			return node.type === AST_NODE_TYPES.SequenceExpression
				? `(${text})`
				: text;
		}

		/** Whether a node has comments that would be lost by only keeping some of its descendants. */
		function hasOtherComments(node: TSESTree.Node, ...kept: TSESTree.Node[]) {
			const [count, ...keptCounts] = [node, ...kept].map(
				(commented) => sourceCode.getCommentsInside(commented).length,
			);

			return count > keptCounts.reduce((a, b) => a + b);
		}

		/**
		 * Whether .exec() in place of .match() could break code that relies on
		 * .match()'s type. This follows the result through ?., !, ?? and the like, and
		 * reads of indexes and groups, comparing the types .exec() and .match() give
		 * there, to where it ends up:
		 * - Where it's only tested, as in if (…) or … !== null, it's safe
		 * - Where it can be changed later, as in a let or an array, it isn't, as what's
		 *   assigned later is checked against the type it gives
		 * - Where a function without a return type returns it, or a generic function is
		 *   given it, it isn't, as their types come from it
		 * - Where a callback returns it, it's safe only if what the callback returns
		 *   isn't used for its type, as with .filter()
		 * - In a const, it's safe if every use of the const is, and it isn't exported
		 * - Elsewhere, it's safe if .exec()'s type fits .match()'s, which it doesn't when
		 *   a group is optional. Methods such as .includes() take the types of elements.
		 */
		function keepsMatchType(
			node: TSESTree.CallExpression,
			pattern: TSESTree.Node,
		) {
			const execType = getExecType(pattern);

			return !execType || breaksAt(node, [execType], 0);
		}

		function breaksAt(
			start: TSESTree.Node,
			startExecTypes: ts.Type[],
			depth: number,
		): boolean {
			let current = start;
			let execTypes = narrowLike(startExecTypes, start);

			for (;;) {
				const parent: TSESTree.Node | undefined = current.parent;
				if (!parent) {
					return true;
				}

				// !, and the left of ?? or ||, take out undefined as well as null
				if (
					parent.type === AST_NODE_TYPES.TSNonNullExpression ||
					(parent.type === AST_NODE_TYPES.LogicalExpression &&
						parent.left === current &&
						parent.operator !== "&&")
				) {
					// What's on the right can then be given too, as in m[1] ?? fallback,
					// if the left could be nullish, or falsy for ||
					const givesRight =
						parent.type === AST_NODE_TYPES.LogicalExpression &&
						execTypes.some((type) =>
							parent.operator === "??" ? isNullish(type) : canBeFalsy(type),
						);

					execTypes = execTypes.filter((type) => !isNullish(type));

					if (givesRight) {
						const right = services.getTypeAtLocation(parent.right);
						const rightTypes = right.isUnion() ? right.types : [right];

						// null can't be told apart from .match()'s, which narrowing takes out
						if (rightTypes.some((type) => type.flags & ts.TypeFlags.Null)) {
							return true;
						}

						execTypes.push(...rightTypes);
					}

					current = parent;
					continue;
				}

				// satisfies checks it against its type, as in … satisfies string
				if (parent.type === AST_NODE_TYPES.TSSatisfiesExpression) {
					if (
						!fitsAt(
							execTypes,
							services.getTypeFromTypeNode(parent.typeAnnotation),
						)
					) {
						return true;
					}

					current = parent;
					continue;
				}

				if (
					parent.type === AST_NODE_TYPES.ChainExpression ||
					parent.type === AST_NODE_TYPES.LogicalExpression ||
					(parent.type === AST_NODE_TYPES.SequenceExpression &&
						parent.expressions.at(-1) === current) ||
					(parent.type === AST_NODE_TYPES.ConditionalExpression &&
						parent.test !== current)
				) {
					current = parent;
					continue;
				}

				if (
					parent.type !== AST_NODE_TYPES.MemberExpression ||
					parent.object !== current
				) {
					break;
				}

				// Methods such as .includes() take the types of its elements
				const name = getMemberName(parent);
				if (
					name === undefined ||
					(typeof name === "string" &&
						!["groups", "index", "input", "length"].includes(name) &&
						name !== getGroupNameRead(parent))
				) {
					return true;
				}

				const properties = getPropertyTypes(execTypes, String(name), parent);
				if (!properties) {
					return true;
				}

				current = parent;
				execTypes = narrowLike(properties, current);
			}

			const { parent } = current;

			if (!parent) {
				return true;
			}

			if (isTested(current)) {
				return false;
			}

			switch (parent.type) {
				// Types are taken from these, as in yield …, and typeof m
				case AST_NODE_TYPES.AccessorProperty:
				case AST_NODE_TYPES.ArrayExpression:
				case AST_NODE_TYPES.AssignmentExpression:
				case AST_NODE_TYPES.AssignmentPattern:
				case AST_NODE_TYPES.AwaitExpression:
				case AST_NODE_TYPES.ExportDefaultDeclaration:
				case AST_NODE_TYPES.ExportSpecifier:
				case AST_NODE_TYPES.ForOfStatement:
				case AST_NODE_TYPES.JSXExpressionContainer:
				case AST_NODE_TYPES.Property:
				case AST_NODE_TYPES.PropertyDefinition:
				case AST_NODE_TYPES.SpreadElement:
				case AST_NODE_TYPES.TSTypeQuery:
				case AST_NODE_TYPES.YieldExpression:
					return true;
				// Comparisons need types that overlap, as in m[1] === "a"
				case AST_NODE_TYPES.BinaryExpression: {
					const other = parent.left === current ? parent.right : parent.left;

					// The other side's type changes too if it's read from the same, as in
					// m[1] === m[2], so its type now can't be gone by
					if (["!=", "!==", "==", "==="].includes(parent.operator)) {
						return (
							readsSame(other, current) ||
							!overlaps(execTypes, services.getTypeAtLocation(other))
						);
					}

					if (
						parent.operator === "+" &&
						!readsSame(other, current) &&
						isStringLike(services.getTypeAtLocation(other))
					) {
						return false;
					}

					break;
				}
				case AST_NODE_TYPES.ExpressionStatement:
					return false;
				case AST_NODE_TYPES.SwitchStatement:
					return parent.cases.some(
						(switchCase) =>
							switchCase.test &&
							!overlaps(execTypes, services.getTypeAtLocation(switchCase.test)),
					);
				// Template literals take anything, apart from tags' generic functions
				// or literal types, as with as const
				case AST_NODE_TYPES.TemplateLiteral:
					return (
						parent.parent.type === AST_NODE_TYPES.TaggedTemplateExpression ||
						keepsLiteralTypes(parent)
					);
				// Casts need types that overlap, as in m[1] as string
				case AST_NODE_TYPES.TSAsExpression:
				case AST_NODE_TYPES.TSTypeAssertion:
					return !overlaps(
						execTypes,
						services.getTypeFromTypeNode(parent.typeAnnotation),
					);
				case AST_NODE_TYPES.UnaryExpression:
					if (parent.operator === "delete") {
						return true;
					}

					break;
				case AST_NODE_TYPES.VariableDeclarator:
					return breaksInConst(parent, execTypes, depth);

				default:
					break;
			}

			const contextual = checker.getContextualType(
				services.esTreeNodeToTSNodeMap.get(current) as ts.Expression,
			);

			// Callbacks' results, as with .map(), give types that later code may rely
			// on, as in .filter((match): match is RegExpMatchArray => …)
			if (isCallbackResult(current)) {
				return !(
					contextual &&
					contextual.flags &
						(ts.TypeFlags.Any |
							ts.TypeFlags.BooleanLike |
							ts.TypeFlags.Unknown |
							ts.TypeFlags.Void)
				);
			}

			// Functions without return types take their types from what they return
			const fn = getReturningFunction(current);
			if (fn && !fn.returnType) {
				return true;
			}

			// Generic calls infer types from it, as in use<T>(value: T | undefined)
			if (
				contextual?.isTypeParameter() ||
				((parent.type === AST_NODE_TYPES.CallExpression ||
					parent.type === AST_NODE_TYPES.NewExpression) &&
					parent.arguments.includes(
						current as TSESTree.CallExpressionArgument,
					) &&
					isGenericCall(parent))
			) {
				return true;
			}

			// What it's given to decides what it must fit, as in use(s: string)
			return !fitsAt(
				execTypes,
				contextual ?? services.getTypeAtLocation(current),
			);
		}

		/** Whether a const could break, as it's as safe as its uses. */
		function breaksInConst(
			declarator: TSESTree.VariableDeclarator,
			execTypes: ts.Type[],
			depth: number,
		) {
			const declaration = declarator.parent;
			if (
				declaration.kind !== "const" ||
				declarator.id.type !== AST_NODE_TYPES.Identifier ||
				// Other modules may use it
				declaration.parent.type === AST_NODE_TYPES.ExportNamedDeclaration ||
				depth > 4
			) {
				return true;
			}

			const { id } = declarator;

			// Annotations check it, as in const group: string = m[1]
			if (id.typeAnnotation) {
				return !fitsAt(
					execTypes,
					services.getTypeFromTypeNode(id.typeAnnotation.typeAnnotation),
				);
			}

			return sourceCode
				.getDeclaredVariables(declarator)
				.some((variable) =>
					variable.references.some(
						(reference) =>
							reference.identifier !== id &&
							breaksAt(reference.identifier, execTypes, depth + 1),
					),
				);
		}

		/** Whether what .exec() gives, which may be any of some types, fits a type. */
		function fitsAt(execTypes: ts.Type[], target: ts.Type) {
			// Added in TypeScript 5.4
			return (
				typeof checker.isTypeAssignableTo === "function" &&
				execTypes.every((execType) =>
					checker.isTypeAssignableTo(execType, target),
				)
			);
		}

		/**
		 * Whether a template literal's type is kept as a literal, as with as const, or
		 * where a literal or generic type is expected.
		 */
		function keepsLiteralTypes(template: TSESTree.TemplateLiteral) {
			const { parent } = template;
			if (
				((parent.type === AST_NODE_TYPES.CallExpression ||
					parent.type === AST_NODE_TYPES.NewExpression) &&
					parent.arguments.includes(template) &&
					isGenericCall(parent)) ||
				((parent.type === AST_NODE_TYPES.TSAsExpression ||
					parent.type === AST_NODE_TYPES.TSTypeAssertion) &&
					parent.typeAnnotation.type === AST_NODE_TYPES.TSTypeReference &&
					parent.typeAnnotation.typeName.type === AST_NODE_TYPES.Identifier &&
					parent.typeAnnotation.typeName.name === "const")
			) {
				return true;
			}

			const contextual = checker.getContextualType(
				services.esTreeNodeToTSNodeMap.get(template),
			);

			return (
				!!contextual &&
				(contextual.isUnion() ? contextual.types : [contextual]).some(
					(type) =>
						!!(
							type.flags &
							(ts.TypeFlags.Instantiable |
								ts.TypeFlags.StringLiteral |
								ts.TypeFlags.TemplateLiteral)
						),
				)
			);
		}

		/**
		 * Whether what .exec() gives, which may be any of some types, could be
		 * compared with a type, as TypeScript only allows when they overlap.
		 */
		function overlaps(execTypes: ts.Type[], other: ts.Type) {
			return (
				typeof checker.isTypeAssignableTo === "function" &&
				execTypes.some(
					(execType) =>
						checker.isTypeAssignableTo(execType, other) ||
						checker.isTypeAssignableTo(other, execType),
				)
			);
		}

		/**
		 * Narrows what .exec() gives like what .match() gives at a node, as in
		 * if (m) m[1], where .match()'s isn't null. This only takes null out, not
		 * undefined, which a group that didn't match gives.
		 */
		function narrowLike(execTypes: ts.Type[], node: TSESTree.Node) {
			const members = (type: ts.Type) => (type.isUnion() ? type.types : [type]);
			const isNull = (type: ts.Type) => !!(type.flags & ts.TypeFlags.Null);
			const nullable = members(services.getTypeAtLocation(node)).some(isNull);
			const types = execTypes.flatMap(members);

			return nullable ? types : types.filter((type) => !isNull(type));
		}

		/**
		 * The types of a property, as in [1] or .groups, of what .exec() gives.
		 * arkregex's exec arrays are built on unions of tuples, as in
		 * ["b" | "ab", "a"] | ["b" | "ab", undefined], where TypeScript reads an index
		 * as any of their elements, so this takes the element of each.
		 */
		function getPropertyTypes(
			execTypes: ts.Type[],
			name: string,
			node: TSESTree.MemberExpression,
		) {
			const location = services.esTreeNodeToTSNodeMap.get(node);
			const types: ts.Type[] = [];

			// null and undefined have no properties, so only ?. can skip them
			for (const execType of execTypes) {
				if (execType.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined)) {
					if (!node.optional) {
						return undefined;
					}

					continue;
				}

				const type = checker.getNonNullableType(execType);
				const tuples =
					/^\d+$/.test(name) &&
					(type.symbol as ts.Symbol | undefined)?.name === "RegexExecArray"
						? checker.getTypeArguments(type as ts.TypeReference).at(0)
						: undefined;
				const owners = tuples
					? tuples.isUnion()
						? tuples.types
						: [tuples]
					: type.isUnion()
						? type.types
						: [type];

				for (const owner of owners) {
					// Elements of tuples like [string, undefined] read as never otherwise
					if (/^\d+$/.test(name) && checker.isTupleType(owner)) {
						const element = checker
							.getTypeArguments(owner as ts.TypeReference)
							.at(Number(name));
						if (!element) {
							return undefined;
						}

						types.push(element);
						continue;
					}

					const property = checker.getPropertyOfType(owner, name);
					if (!property) {
						return undefined;
					}

					types.push(checker.getTypeOfSymbolAtLocation(property, location));
				}
			}

			// Nothing has it, as in .groups.name where exec's groups are undefined
			return types.length ? types : undefined;
		}

		/** What the pattern's .exec() returns. */
		function getExecType(pattern: TSESTree.Node) {
			const patternType = services.getTypeAtLocation(pattern);
			const exec = checker.getPropertyOfType(patternType, "exec");
			const signature = (
				exec
					? checker
							.getTypeOfSymbolAtLocation(
								exec,
								services.esTreeNodeToTSNodeMap.get(pattern),
							)
							.getCallSignatures()
					: []
			).at(0);

			return signature && checker.getReturnTypeOfSignature(signature);
		}

		/** Whether a call's function is generic, so types are inferred from its arguments. */
		function isGenericCall(
			node: TSESTree.CallExpression | TSESTree.NewExpression,
		) {
			const signature = checker.getResolvedSignature(
				services.esTreeNodeToTSNodeMap.get(node),
			);

			// Signatures that TypeScript makes up, as for unions, have no declaration
			const declaration = signature?.getDeclaration();

			// Classes' constructors take the class's, as in new Box<T>(value: T)
			return (
				!!declaration?.typeParameters?.length ||
				(!!declaration &&
					ts.isConstructorDeclaration(declaration) &&
					!!declaration.parent.typeParameters?.length)
			);
		}

		function getPatternText(node: TSESTree.Node) {
			const text = sourceCode.getText(node);

			switch (node.type) {
				case AST_NODE_TYPES.TSAsExpression:
				case AST_NODE_TYPES.TSSatisfiesExpression:
				case AST_NODE_TYPES.TSTypeAssertion:
					return `(${text})`;

				default:
					return text;
			}
		}

		return {
			CallExpression(node) {
				const { callee } = node;

				if (
					!isMemberNamed(callee, "match") ||
					isInOptionalChain(callee) ||
					node.arguments.length !== 1
				) {
					return;
				}

				const [pattern] = node.arguments;
				const call = resolveRegexCall(pattern, sourceCode);

				if (
					!call ||
					!isRegexType(services.getTypeAtLocation(pattern), checker) ||
					getStaticFlags(call, sourceCode)?.includes("g") !== false ||
					!isStringType(services.getTypeAtLocation(callee.object), checker)
				) {
					return;
				}

				/**
				 * What the text needs before it: a space after a word, as in return…, or a
				 * semicolon where a statement starting with ( would continue the one
				 * before, as in log()\n(pattern as Regex&lt;"a">).exec(…).
				 */
				function getPrefix(replaced: TSESTree.Node, text: string) {
					if (followsWord(replaced, sourceCode)) {
						return " ";
					}

					const before = sourceCode.getTokenBefore(replaced);

					return /^[([`]/.test(text) &&
						startsStatement(replaced) &&
						before &&
						![";", "{", "}"].includes(before.value)
						? ";"
						: "";
				}

				context.report({
					messageId: "preferExec",
					node: callee.property,
					suggest:
						hasOtherComments(node, callee.object, pattern) ||
						keepsMatchType(node, pattern)
							? []
							: [
									{
										fix: (fixer) =>
											fixer.replaceText(
												node,
												`${getPrefix(node, getPatternText(pattern))}${getPatternText(pattern)}.exec(${getArgumentText(callee.object)})`,
											),
										messageId: "useExec",
									},
								],
				});
			},
		};
	},
	meta: {
		docs: {
			description:
				"Prefer `.exec()`, which arkregex types, over a string's `.match()`.",
			requiresTypeChecking: true,
		},
		hasSuggestions: true,
		messages: {
			preferExec:
				"Prefer the pattern's .exec(), which has inferred types, over .match().",
			useExec: "Use .exec().",
		},
		schema: [],
		type: "suggestion",
	},
	name: "prefer-exec",
});

/** Whether `?.` could skip evaluating a member, which can't be done for an argument. */
function isInOptionalChain(node: TSESTree.Node): boolean {
	switch (node.type) {
		case AST_NODE_TYPES.CallExpression:
			return node.optional || isInOptionalChain(node.callee);

		case AST_NODE_TYPES.MemberExpression:
			return node.optional || isInOptionalChain(node.object);

		case AST_NODE_TYPES.TSNonNullExpression:
			return isInOptionalChain(node.expression);

		default:
			return false;
	}
}

/** Whether a node is what a function passed as an argument returns. */
function getFunction(node: TSESTree.Node) {
	for (let current = node.parent; current; current = current.parent) {
		if (
			current.type === AST_NODE_TYPES.ArrowFunctionExpression ||
			current.type === AST_NODE_TYPES.FunctionExpression
		) {
			return current;
		}

		if (current.type === AST_NODE_TYPES.FunctionDeclaration) {
			return undefined;
		}
	}

	return undefined;
}

function isCallbackResult(node: TSESTree.Node) {
	const { parent } = node;
	const fn =
		parent?.type === AST_NODE_TYPES.ArrowFunctionExpression
			? parent
			: parent?.type === AST_NODE_TYPES.ReturnStatement
				? getFunction(parent)
				: undefined;

	return (
		fn?.parent.type === AST_NODE_TYPES.CallExpression && fn.parent.callee !== fn
	);
}

/** Whether a value is only tested, as in if (…), !…, … !== null or Boolean(…). */
function isTested(node: TSESTree.Node) {
	const { parent } = node;

	switch (parent?.type) {
		case AST_NODE_TYPES.BinaryExpression: {
			const other = parent.left === node ? parent.right : parent.left;
			return (
				["!=", "!==", "==", "==="].includes(parent.operator) &&
				((other.type === AST_NODE_TYPES.Literal && other.value === null) ||
					(other.type === AST_NODE_TYPES.Identifier &&
						other.name === "undefined"))
			);
		}
		case AST_NODE_TYPES.CallExpression:
			return (
				parent.callee.type === AST_NODE_TYPES.Identifier &&
				parent.callee.name === "Boolean" &&
				parent.arguments[0] === node
			);
		case AST_NODE_TYPES.ConditionalExpression:
		case AST_NODE_TYPES.DoWhileStatement:
		case AST_NODE_TYPES.ForStatement:
		case AST_NODE_TYPES.IfStatement:
		case AST_NODE_TYPES.WhileStatement:
			return parent.test === node;
		case AST_NODE_TYPES.UnaryExpression:
			return parent.operator === "!";
		default:
			return false;
	}
}

/** A member's name, or its index as in [1], if it's written as one. */
function getMemberName(node: TSESTree.MemberExpression) {
	if (!node.computed) {
		return node.property.type === AST_NODE_TYPES.Identifier
			? node.property.name
			: undefined;
	}

	return node.property.type === AST_NODE_TYPES.Literal &&
		(typeof node.property.value === "number" ||
			typeof node.property.value === "string")
		? node.property.value
		: undefined;
}

/** The function a value is returned from, if it is, as in return … or () => …. */
function getEnclosingFunction(node: TSESTree.Node) {
	for (let current = node.parent; current; current = current.parent) {
		if (
			current.type === AST_NODE_TYPES.ArrowFunctionExpression ||
			current.type === AST_NODE_TYPES.FunctionDeclaration ||
			current.type === AST_NODE_TYPES.FunctionExpression
		) {
			return current;
		}
	}

	return undefined;
}

function getReturningFunction(node: TSESTree.Node) {
	const { parent } = node;

	return parent?.type === AST_NODE_TYPES.ArrowFunctionExpression &&
		parent.body === node
		? parent
		: parent?.type === AST_NODE_TYPES.ReturnStatement
			? getEnclosingFunction(parent)
			: undefined;
}

/**
 * The name of a group read from .groups, as in .groups.name, which is only a name
 * exec's groups have if its type has it.
 */
function getGroupNameRead(node: TSESTree.MemberExpression) {
	const object =
		node.object.type === AST_NODE_TYPES.TSNonNullExpression
			? node.object.expression
			: node.object;
	const name = getMemberName(node);

	return object.type === AST_NODE_TYPES.MemberExpression &&
		getMemberName(object) === "groups" &&
		typeof name === "string"
		? name
		: undefined;
}

function getRoot(node: TSESTree.Node): TSESTree.Node {
	switch (node.type) {
		case AST_NODE_TYPES.ChainExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
			return getRoot(node.expression);
		case AST_NODE_TYPES.MemberExpression:
			return getRoot(node.object);
		default:
			return node;
	}
}

function isNullish(type: ts.Type) {
	return !!(type.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined));
}

function isStringLike(type: ts.Type) {
	return (type.isUnion() ? type.types : [type]).every(
		(member) => !!(member.flags & ts.TypeFlags.StringLike),
	);
}

/** Whether two values are read from the same variable, as in m[1] and m[2]. */
function readsSame(node: TSESTree.Node, other: TSESTree.Node) {
	const root = getRoot(node);
	const otherRoot = getRoot(other);

	return (
		root.type === AST_NODE_TYPES.Identifier &&
		otherRoot.type === AST_NODE_TYPES.Identifier &&
		root.name === otherRoot.name
	);
}

/** Whether a value of a type could be falsy, as "" or undefined can, but objects can't. */
function canBeFalsy(type: ts.Type) {
	if (type.isStringLiteral()) {
		return type.value === "";
	}

	if (type.isNumberLiteral()) {
		return type.value === 0;
	}

	if (type.flags & ts.TypeFlags.BooleanLiteral) {
		return (type as { intrinsicName?: string }).intrinsicName === "false";
	}

	return !(type.flags & ts.TypeFlags.Object);
}

/** Whether a node is what a statement in a list starts with, as in m.exec(…). */
function startsStatement(node: TSESTree.Node) {
	let current = node;

	while (current.parent?.range[0] === node.range[0]) {
		current = current.parent;

		// Statements in lists can continue the one before, but not bodies such as
		// if (…) …, after a )
		if (current.type === AST_NODE_TYPES.ExpressionStatement) {
			return statementLists.has(current.parent.type);
		}
	}

	return false;
}

const statementLists = new Set<AST_NODE_TYPES>([
	AST_NODE_TYPES.BlockStatement,
	AST_NODE_TYPES.Program,
	AST_NODE_TYPES.StaticBlock,
	AST_NODE_TYPES.SwitchCase,
	AST_NODE_TYPES.TSModuleBlock,
]);
