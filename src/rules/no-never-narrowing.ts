import type ts from "typescript";

import { RegExpParser } from "@eslint-community/regexpp";
import {
	AST_NODE_TYPES,
	ESLintUtils,
	TSESLint,
	TSESTree,
} from "@typescript-eslint/utils";
import { analyse } from "scslre";

import {
	getStaticFlags,
	isMemberNamed,
	resolveRegexCall,
} from "../arkregex/calls.ts";
import { isRegexType } from "../arkregex/types.ts";
import { followsWord, getSurroundingFunction } from "../nodes.ts";
import { parsePattern } from "../patterns/parse.ts";
import { getStaticString } from "../patterns/strings.ts";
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

				const predicateType = getPredicate(
					checker.getResolvedSignature(
						services.esTreeNodeToTSNodeMap.get(node),
					),
				)?.type;
				const valueType = services.getTypeAtLocation(value);

				if (
					!predicateType ||
					// Some other check already narrowed it
					valueType === never ||
					// The test failing leaves some types, so if it's later never, that's from some other check
					!checker.isTypeAssignableTo(valueType, predicateType) ||
					isAlwaysMatched(valueType, predicateType, callee.object)
				) {
					return;
				}

				const messageId = isReadAsNever(node, value)
					? "never"
					: isNeverPredicate(node, value)
						? "neverPredicate"
						: undefined;

				if (messageId) {
					context.report({
						data: { value: sourceCode.getText(value) },
						messageId,
						node,
						suggest: [
							{
								fix: (fixer) => getFix(fixer, node, callee),
								messageId: "useExec",
							},
						],
					});
				}
			},
		};

		function* getFix(
			fixer: TSESLint.RuleFixer,
			node: TSESTree.CallExpression,
			callee: TSESTree.MemberExpression,
		) {
			const negation =
				node.parent.type === AST_NODE_TYPES.UnaryExpression &&
				node.parent.operator === "!"
					? node.parent
					: undefined;
			const replaced = negation ?? node;
			const parent = replaced.parent;
			const parenthesized =
				parent.type === AST_NODE_TYPES.BinaryExpression ||
				parent.type === AST_NODE_TYPES.UnaryExpression ||
				// `return !` can be followed by a new line, but `return` can't
				replaced.loc.start.line !== node.loc.start.line;
			const before = parenthesized
				? "("
				: negation && followsWord(negation, sourceCode)
					? " "
					: "";

			yield negation
				? fixer.replaceTextRange(
						[negation.range[0], negation.range[0] + 1],
						before,
					)
				: fixer.insertTextBefore(node, before);
			yield fixer.replaceText(callee.property, "exec");
			yield fixer.insertTextAfter(node, ` ${negation ? "===" : "!=="} null`);
			yield fixer.insertTextAfter(replaced, parenthesized ? ")" : "");
		}

		function getPredicate(signature: ts.Signature | undefined) {
			return signature && checker.getTypePredicateOfSignature(signature);
		}

		/**
		 * Whether a pattern can be repeatedly used without changing its results.
		 * Types only show some flags, such as not for `regex.as("a", "g")`.
		 */
		function hasState(pattern: TSESTree.Expression, flags = "") {
			const type = checker.getNonNullableType(
				services.getTypeAtLocation(pattern),
			);
			const symbol = checker.getPropertyOfType(type, "flags");
			const typeFlags =
				symbol &&
				checker.getTypeOfSymbolAtLocation(
					symbol,
					services.esTreeNodeToTSNodeMap.get(pattern),
				);

			return /[gy]/.test(
				flags + (typeFlags?.isStringLiteral() ? typeFlags.value : ""),
			);
		}

		/** Whether a pattern matches all of a value's possible strings, so never is correct. */
		function isAlwaysMatched(
			valueType: ts.Type,
			predicateType: ts.Type,
			patternNode: TSESTree.Expression,
		) {
			const values = getStringLiterals(valueType);
			const call = resolveRegexCall(patternNode, sourceCode);
			const flags = call && getStaticFlags(call, sourceCode);

			if (!values || hasState(patternNode, flags)) {
				return false;
			}

			const source = call?.node.arguments.at(0);
			const pattern = source && getStaticString(source, sourceCode);

			const native =
				pattern !== undefined && flags !== undefined
					? getSafeRegExp(pattern, flags)
					: undefined;

			return native
				? values.every((value) => native.test(value))
				: !!getStringLiterals(predicateType);
		}

		function isNever(node: TSESTree.Node) {
			return services.getTypeAtLocation(node) === never;
		}

		/** Whether TypeScript infers that a function returning the test only accepts never. */
		function isNeverPredicate(
			node: TSESTree.CallExpression,
			value: TSESTree.Node,
		) {
			const callback = getReturningFunction(node);

			if (!callback || callback.returnType || isPredicateDiscarded(callback)) {
				return false;
			}

			const predicate = getPredicate(
				checker.getSignatureFromDeclaration(
					services.esTreeNodeToTSNodeMap.get(callback),
				),
			);

			return (
				predicate?.type === never &&
				predicate.parameterName === sourceCode.getText(value)
			);
		}

		/** Finds the types a function is expected to be, such as in `validate?: (value: string) => boolean`. */
		function getExpectedTypes(node: TSESTree.Node) {
			const { parent } = node;

			if (parent?.type !== AST_NODE_TYPES.Property || !parent.method) {
				return getContextualTypes(node);
			}

			// Methods aren't expressions, so they don't have a contextual type of their own
			const name = services.getSymbolAtLocation(parent.key)?.name;

			return getContextualTypes(parent.parent).flatMap((objectType) => {
				const property =
					name === undefined
						? undefined
						: checker.getPropertyOfType(objectType, name);
				const type = property
					? checker.getTypeOfSymbolAtLocation(
							property,
							services.esTreeNodeToTSNodeMap.get(node),
						)
					: objectType.getStringIndexType();

				return type ? getUnionTypes(type) : [];
			});
		}

		function getContextualTypes(node: TSESTree.Node) {
			const type =
				node.type === AST_NODE_TYPES.FunctionDeclaration
					? undefined
					: checker.getContextualType(
							services.esTreeNodeToTSNodeMap.get(node) as ts.Expression,
						);

			return type ? getUnionTypes(type) : [];
		}

		/** Whether a function is given to something that only expects a boolean, such as `.some()`. */
		function isPredicateDiscarded(
			node: NonNullable<ReturnType<typeof getSurroundingFunction>>,
		) {
			const signatures = getExpectedTypes(node).flatMap((type) =>
				type.getCallSignatures(),
			);

			return signatures.length > 0 && !signatures.some(getPredicate);
		}

		function isReadAsNever(
			node: TSESTree.CallExpression,
			value: TSESTree.Node,
		) {
			const text = sourceCode.getText(value);

			return getFailedBranches(node, isNever).some((branch) =>
				someDescendant(
					branch,
					sourceCode.visitorKeys,
					(descendant) =>
						descendant.type === value.type &&
						sourceCode.getText(descendant) === text &&
						isRead(descendant) &&
						isNever(descendant),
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

type IsNever = (node: TSESTree.Node) => boolean;

/** Whether code after a statement never runs. */
function alwaysExits(
	node: null | TSESTree.Statement | undefined,
	isNever: IsNever,
): boolean {
	switch (node?.type) {
		case AST_NODE_TYPES.BlockStatement:
			return node.body.some((statement) => alwaysExits(statement, isNever));

		case AST_NODE_TYPES.BreakStatement:
		case AST_NODE_TYPES.ContinueStatement:
		case AST_NODE_TYPES.ReturnStatement:
		case AST_NODE_TYPES.ThrowStatement:
			return true;

		case AST_NODE_TYPES.ExpressionStatement:
			return (
				node.expression.type === AST_NODE_TYPES.CallExpression &&
				isNever(node.expression)
			);

		case AST_NODE_TYPES.IfStatement:
			return (
				alwaysExits(node.consequent, isNever) &&
				alwaysExits(node.alternate, isNever)
			);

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
function getFailedBranches(
	node: TSESTree.Expression,
	isNever: IsNever,
): TSESTree.Node[] {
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

			case AST_NODE_TYPES.DoWhileStatement:
			case AST_NODE_TYPES.ForStatement:
			case AST_NODE_TYPES.WhileStatement:
				if (parent.test !== current) {
					return branches;
				}

				return [
					...branches,
					...(value ? [parent.body] : getFollowingStatements(parent, isNever)),
				];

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
					...(alwaysExits(passed, isNever)
						? getFollowingStatements(parent, isNever)
						: []),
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

			default:
				return branches;
		}

		current = parent;
	}
}

/** Finds the statements that only run after another one, if it didn't exit. */
function getFollowingStatements(
	node: TSESTree.Statement,
	isNever: IsNever,
): TSESTree.Node[] {
	const { parent } = node;

	switch (parent.type) {
		case AST_NODE_TYPES.BlockStatement:
			return [
				...getItemsAfter(parent.body, node),
				...getFollowingStatements(parent, isNever),
			];

		case AST_NODE_TYPES.IfStatement:
			return alwaysExits(
				parent.consequent === node ? parent.alternate : parent.consequent,
				isNever,
			)
				? getFollowingStatements(parent, isNever)
				: [];

		case AST_NODE_TYPES.LabeledStatement:
			return getFollowingStatements(parent, isNever);

		case AST_NODE_TYPES.Program:
		case AST_NODE_TYPES.StaticBlock:
		case AST_NODE_TYPES.TSModuleBlock:
			return getItemsAfter(parent.body, node);

		case AST_NODE_TYPES.SwitchCase:
			return getItemsAfter(parent.consequent, node);

		default:
			return [];
	}
}

function getItemsAfter<T>(items: T[], item: T) {
	return items.slice(items.indexOf(item) + 1);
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

function getStringLiterals(type: ts.Type) {
	const types = getUnionTypes(type);

	return types.every((constituent) => constituent.isStringLiteral())
		? types.map((constituent) => constituent.value)
		: undefined;
}

function getUnionTypes(type: ts.Type) {
	return type.isUnion() ? type.types : [type];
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

/**
 * Creates a RegExp for a pattern if it's safe to run on values from the code: the
 * engine running ESLint accepts it, which older ones don't for some syntax, such as
 * (?i:), and it can't backtrack super-linearly, which could make linting hang.
 */
function getSafeRegExp(pattern: string, flags: string) {
	const ast = parsePattern(pattern, flags);

	if (!ast) {
		return undefined;
	}

	try {
		const native = new RegExp(pattern, flags);
		const { reports } = analyse({
			flags: new RegExpParser().parseFlags(flags),
			pattern: ast,
		});

		return reports.length ? undefined : native;
	} catch {
		return undefined;
	}
}
