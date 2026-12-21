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
		 * .match()'s type. This follows the result through ?., !, ?? and the like to
		 * where it ends up:
		 * - Where it's only tested, as in if (…) or … !== null, it's safe
		 * - Where it can be changed later, as in a let or an array, it isn't, as what's
		 *   assigned later is checked against the type it gives
		 * - Where a function without a return type returns it, it isn't, as the function's
		 *   type comes from it
		 * - Where a callback returns it, it's safe only if what the callback returns
		 *   isn't used for its type, as with .filter()
		 * - Where a generic function is given it, it isn't, as types are inferred from it
		 * - In a const, it's safe if every use of the const is
		 * - Elsewhere, it's safe if arkregex's exec array fits .match()'s type, which it
		 *   doesn't when a group is optional, or if only an index, a group or the like is
		 *   read from it. Methods such as .includes() take the types of its elements.
		 */
		function keepsMatchType(
			node: TSESTree.CallExpression,
			pattern: TSESTree.Node,
		) {
			const execType = getExecType(pattern);
			const fits =
				!!execType &&
				// Added in TypeScript 5.4
				typeof checker.isTypeAssignableTo === "function" &&
				checker.isTypeAssignableTo(execType, services.getTypeAtLocation(node));

			return breaksAt(node, execType, fits, true);
		}

		function breaksAt(
			start: TSESTree.Node,
			execType: ts.Type | undefined,
			fits: boolean,
			followConst: boolean,
		): boolean {
			let current = start;
			let read = false;

			for (;;) {
				const parent: TSESTree.Node | undefined = current.parent;
				if (!parent) {
					return true;
				}

				if (
					parent.type === AST_NODE_TYPES.ChainExpression ||
					parent.type === AST_NODE_TYPES.TSNonNullExpression ||
					parent.type === AST_NODE_TYPES.TSSatisfiesExpression ||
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

				const name = getMemberName(parent);

				if (name === "groups") {
					// Only names in the pattern are in exec's groups, as in .groups?.[name]
					const group = parent.parent;
					const groupName =
						group.type === AST_NODE_TYPES.MemberExpression &&
						group.object === parent
							? getMemberName(group)
							: undefined;

					if (typeof groupName !== "string" || !hasGroup(execType, groupName)) {
						return true;
					}

					read = true;
					current = group;
					continue;
				}

				// Methods such as .includes() take the types of its elements
				if (
					typeof name !== "number" &&
					name !== "index" &&
					name !== "input" &&
					name !== "length"
				) {
					return true;
				}

				read = true;
				current = parent;
			}

			const { parent } = current;

			if (!parent) {
				return true;
			}

			if (isTested(current)) {
				return false;
			}

			switch (parent.type) {
				case AST_NODE_TYPES.AccessorProperty:
				case AST_NODE_TYPES.ArrayExpression:
				case AST_NODE_TYPES.AssignmentExpression:
				case AST_NODE_TYPES.AssignmentPattern:
				case AST_NODE_TYPES.Property:
				case AST_NODE_TYPES.PropertyDefinition:
				case AST_NODE_TYPES.SpreadElement:
					return true;
				case AST_NODE_TYPES.ExpressionStatement:
					return false;
				case AST_NODE_TYPES.VariableDeclarator:
					if (parent.parent.kind !== "const") {
						return true;
					}

					// Consts keep what they're given, so they're as safe as their uses
					if (
						followConst &&
						!fits &&
						!read &&
						parent.id.type === AST_NODE_TYPES.Identifier
					) {
						const { id } = parent;
						return sourceCode
							.getDeclaredVariables(parent)
							.some((variable) =>
								variable.references.some(
									(reference) =>
										reference.identifier !== id &&
										breaksAt(reference.identifier, execType, fits, false),
								),
							);
					}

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

			return !read && !fits;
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

		/** Whether exec's groups have a name, as in (?&lt;name>…). */
		function hasGroup(execType: ts.Type | undefined, name: string) {
			if (!execType) {
				return false;
			}

			const groups = checker.getPropertyOfType(
				checker.getNonNullableType(execType),
				"groups",
			);
			const declaration = groups?.valueDeclaration ?? groups?.declarations?.[0];

			return (
				!!groups &&
				!!declaration &&
				!!checker.getPropertyOfType(
					checker.getNonNullableType(
						checker.getTypeOfSymbolAtLocation(groups, declaration),
					),
					name,
				)
			);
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

			return !!declaration?.typeParameters?.length;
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
												`${followsWord(node, sourceCode) ? " " : ""}${getPatternText(pattern)}.exec(${getArgumentText(callee.object)})`,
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
