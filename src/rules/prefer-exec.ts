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
		 * - Where a callback returns it, it's safe only if what the callback returns
		 *   isn't used for its type, as with .filter()
		 * - Elsewhere, it's safe if arkregex's exec array fits .match()'s type, which it
		 *   doesn't when a group is optional, or if only a property of it is read.
		 */
		function keepsMatchType(
			node: TSESTree.CallExpression,
			pattern: TSESTree.Node,
		) {
			let current: TSESTree.Node = node;
			let read = false;

			for (;;) {
				const parent: TSESTree.Node = current.parent;

				if (
					parent.type === AST_NODE_TYPES.ChainExpression ||
					parent.type === AST_NODE_TYPES.TSNonNullExpression ||
					parent.type === AST_NODE_TYPES.LogicalExpression ||
					(parent.type === AST_NODE_TYPES.ConditionalExpression &&
						parent.test !== current)
				) {
					current = parent;
				} else if (
					parent.type === AST_NODE_TYPES.MemberExpression &&
					parent.object === current
				) {
					// exec's groups only have the names in the pattern, as in .groups?.[name]
					if (
						parent.computed &&
						parent.property.type !== AST_NODE_TYPES.Literal
					) {
						return true;
					}

					read = true;
					current = parent;
				} else {
					break;
				}
			}

			const { parent } = current;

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
			}

			const contextual = checker.getContextualType(
				services.esTreeNodeToTSNodeMap.get(current),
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

			// Generic calls infer types from it, as in use<T>(value: T)
			if (contextual?.isTypeParameter()) {
				return true;
			}

			return !read && !fitsMatchType(node, pattern);
		}

		/** Whether what the pattern's .exec() returns can be given where .match()'s went. */
		function fitsMatchType(
			node: TSESTree.CallExpression,
			pattern: TSESTree.Node,
		) {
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

			// Added in TypeScript 5.4
			if (!signature || typeof checker.isTypeAssignableTo !== "function") {
				return false;
			}

			return checker.isTypeAssignableTo(
				checker.getReturnTypeOfSignature(signature),
				services.getTypeAtLocation(node),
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
