import type ts from "typescript";

import {
	AST_NODE_TYPES,
	ESLintUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";

import {
	getStaticFlags,
	isMemberNamed,
	resolveRegexCall,
} from "../arkregex/calls.ts";
import { isRegexType } from "../arkregex/types.ts";
import { getSurroundingFunction } from "../nodes.ts";
import { createRule } from "../utils.ts";

export const rule = createRule<[], "never" | "neverPredicate" | "useExec">({
	create(context) {
		const services = ESLintUtils.getParserServices(context);
		const checker = services.program.getTypeChecker();
		const never = checker.getNeverType();
		const { sourceCode } = context;

		return {
			CallExpression(node) {
				const { callee } = node;
				const value = node.arguments.at(0);

				if (
					!isMemberNamed(callee, "test") ||
					!value ||
					!isRegexType(services.getTypeAtLocation(callee.object), checker)
				) {
					return;
				}

				const predicateType = getPredicateType(
					checker.getResolvedSignature(
						services.esTreeNodeToTSNodeMap.get(node),
					),
				);
				const valueType = services.getTypeAtLocation(value);

				if (
					!predicateType ||
					// Some other check already narrowed it
					valueType === never ||
					// The test failing leaves some types, so if it's later never, that's from some other check
					!checker.isTypeAssignableTo(valueType, predicateType) ||
					isExact(predicateType, callee.object)
				) {
					return;
				}

				const messageId = isReadAsNever(node, value)
					? "never"
					: isNeverPredicate(node)
						? "neverPredicate"
						: undefined;

				if (messageId) {
					context.report({
						data: { value: sourceCode.getText(value) },
						messageId,
						node,
						suggest: [
							{
								fix: (fixer) => getFix(fixer, node, callee, value),
								messageId: "useExec",
							},
						],
					});
				}
			},
		};

		function getFix(
			fixer: TSESLint.RuleFixer,
			node: TSESTree.CallExpression,
			callee: TSESTree.MemberExpression,
			value: TSESTree.Node,
		) {
			const negated =
				node.parent.type === AST_NODE_TYPES.UnaryExpression &&
				node.parent.operator === "!";
			const replaced = negated ? node.parent : node;
			const text = `${sourceCode.getText(callee.object)}.exec(${sourceCode.getText(value)}) ${negated ? "===" : "!=="} null`;

			return fixer.replaceText(
				replaced,
				needsParentheses(replaced) ? `(${text})` : text,
			);
		}

		function getPredicateType(signature: ts.Signature | undefined) {
			return signature && checker.getTypePredicateOfSignature(signature)?.type;
		}

		/** Whether a predicate type has only strings that the pattern matches, so never is correct. */
		function isExact(type: ts.Type, pattern: TSESTree.Expression) {
			const types = type.isUnion() ? type.types : [type];

			if (!types.every((constituent) => constituent.isStringLiteral())) {
				return false;
			}

			const call = resolveRegexCall(pattern, sourceCode);

			// With these flags, .test() can return false for a string that matches
			return !(call && /[gy]/.test(getStaticFlags(call, sourceCode) ?? ""));
		}

		/** Whether TypeScript infers that a function returning the test only accepts never. */
		function isNeverPredicate(node: TSESTree.CallExpression) {
			const callback = getReturningFunction(node);

			return (
				!!callback &&
				!callback.returnType &&
				getPredicateType(
					checker.getSignatureFromDeclaration(
						services.esTreeNodeToTSNodeMap.get(callback),
					),
				) === never
			);
		}

		function isReadAsNever(
			node: TSESTree.CallExpression,
			value: TSESTree.Node,
		) {
			const text = sourceCode.getText(value);

			return getFailedBranches(node).some((branch) =>
				someDescendant(
					branch,
					sourceCode.visitorKeys,
					(descendant) =>
						descendant.type === value.type &&
						sourceCode.getText(descendant) === text &&
						isRead(descendant) &&
						services.getTypeAtLocation(descendant) === never,
				),
			);
		}
	},
	meta: {
		docs: {
			description:
				"Disallow `.test()` narrowing strings that don't match to `never`.",
			requiresTypeChecking: true,
		},
		hasSuggestions: true,
		messages: {
			never:
				"If this pattern doesn't match, TypeScript will incorrectly narrow {{ value }} to never.",
			neverPredicate:
				"TypeScript will incorrectly infer that this function returns true only if {{ value }} is never.",
			useExec: "Use .exec(), which doesn't narrow.",
		},
		schema: [],
		type: "problem",
	},
	name: "no-never-narrowing",
});

/** Whether a statement always leaves the block it's in. */
function alwaysExits(node: null | TSESTree.Statement | undefined): boolean {
	switch (node?.type) {
		case AST_NODE_TYPES.BlockStatement:
			return alwaysExits(node.body.at(-1));

		case AST_NODE_TYPES.BreakStatement:
		case AST_NODE_TYPES.ContinueStatement:
		case AST_NODE_TYPES.ReturnStatement:
		case AST_NODE_TYPES.ThrowStatement:
			return true;

		case AST_NODE_TYPES.IfStatement:
			return alwaysExits(node.consequent) && alwaysExits(node.alternate);

		default:
			return false;
	}
}

/** Given `node === true` and similar, gets whether it has the same value as the node. */
function getBooleanComparison(
	node: TSESTree.BinaryExpression,
	operand: TSESTree.Node,
) {
	const other = node.left === operand ? node.right : node.left;

	if (
		other.type !== AST_NODE_TYPES.Literal ||
		typeof other.value !== "boolean"
	) {
		return undefined;
	}

	switch (node.operator) {
		case "!=":
		case "!==":
			return !other.value;

		case "==":
		case "===":
			return other.value;

		default:
			return undefined;
	}
}

/** Finds the code that only runs if a condition is false. */
function getFailedBranches(node: TSESTree.Expression): TSESTree.Node[] {
	const branches: TSESTree.Node[] = [];
	let current: TSESTree.Node = node;
	// What the current expression evaluates to when the condition is false
	let value = false;

	for (;;) {
		const parent: TSESTree.Node = current.parent;

		switch (parent.type) {
			case AST_NODE_TYPES.BinaryExpression: {
				const comparison = getBooleanComparison(parent, current);

				if (comparison === undefined) {
					return branches;
				}

				value = value === comparison;
				break;
			}

			case AST_NODE_TYPES.ConditionalExpression:
				return parent.test === current
					? [...branches, value ? parent.consequent : parent.alternate]
					: branches;

			case AST_NODE_TYPES.IfStatement: {
				if (parent.test !== current) {
					return branches;
				}

				const [failed, passed] = value
					? [parent.consequent, parent.alternate]
					: [parent.alternate, parent.consequent];

				return [
					...branches,
					...(failed ? [failed] : []),
					...(alwaysExits(passed) ? getFollowingStatements(parent) : []),
				];
			}

			case AST_NODE_TYPES.LogicalExpression:
				// The whole expression can only be known from one side with these
				if (parent.operator !== (value ? "&&" : "||")) {
					return branches;
				}

				if (parent.left === current) {
					branches.push(parent.right);
				}

				break;

			case AST_NODE_TYPES.UnaryExpression:
				if (parent.operator !== "!") {
					return branches;
				}

				value = !value;
				break;

			case AST_NODE_TYPES.WhileStatement:
				return parent.test === current && value
					? [...branches, parent.body]
					: branches;

			default:
				return branches;
		}

		current = parent;
	}
}

function getFollowingStatements(node: TSESTree.IfStatement): TSESTree.Node[] {
	const { parent } = node;
	const siblings =
		parent.type === AST_NODE_TYPES.BlockStatement ||
		parent.type === AST_NODE_TYPES.Program
			? parent.body
			: parent.type === AST_NODE_TYPES.SwitchCase
				? parent.consequent
				: [];

	return siblings.slice(siblings.indexOf(node) + 1);
}

/** Finds the function that returns a condition, if it returns true when the condition is false. */
function getReturningFunction(node: TSESTree.Expression) {
	let current: TSESTree.Node = node;
	let value = false;

	for (;;) {
		const parent: TSESTree.Node = current.parent;

		switch (parent.type) {
			case AST_NODE_TYPES.ArrowFunctionExpression:
				return value && parent.body === current ? parent : undefined;

			case AST_NODE_TYPES.BinaryExpression: {
				const comparison = getBooleanComparison(parent, current);

				if (comparison === undefined) {
					return undefined;
				}

				value = value === comparison;
				break;
			}

			case AST_NODE_TYPES.LogicalExpression:
				break;

			case AST_NODE_TYPES.ReturnStatement:
				return value ? getSurroundingFunction(parent) : undefined;

			case AST_NODE_TYPES.UnaryExpression:
				if (parent.operator !== "!") {
					return undefined;
				}

				value = !value;
				break;

			default:
				return undefined;
		}

		current = parent;
	}
}

/** Whether an identifier or member refers to a value, as opposed to being a name. */
function isRead(node: TSESTree.Node) {
	const { parent } = node;

	switch (parent?.type) {
		case AST_NODE_TYPES.MemberExpression:
			return parent.computed || parent.property !== node;

		case AST_NODE_TYPES.Property:
			return parent.computed || parent.shorthand || parent.key !== node;

		default:
			return true;
	}
}

function needsParentheses({ parent }: TSESTree.Node) {
	switch (parent?.type) {
		case AST_NODE_TYPES.AwaitExpression:
		case AST_NODE_TYPES.BinaryExpression:
		case AST_NODE_TYPES.MemberExpression:
		case AST_NODE_TYPES.TSAsExpression:
		case AST_NODE_TYPES.TSNonNullExpression:
		case AST_NODE_TYPES.TSSatisfiesExpression:
		case AST_NODE_TYPES.UnaryExpression:
			return true;

		default:
			return false;
	}
}

function someDescendant(
	node: TSESTree.Node,
	visitorKeys: TSESLint.SourceCode.VisitorKeys,
	predicate: (node: TSESTree.Node) => boolean,
): boolean {
	return (
		predicate(node) ||
		(visitorKeys[node.type] ?? []).some((key) =>
			[node[key as keyof TSESTree.Node] as unknown]
				.flat()
				.some(
					(child) =>
						!!child &&
						someDescendant(child as TSESTree.Node, visitorKeys, predicate),
				),
		)
	);
}
