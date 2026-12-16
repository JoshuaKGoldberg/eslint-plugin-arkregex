import type { ParserServicesWithTypeInformation } from "@typescript-eslint/utils";
import type { TSESTree } from "@typescript-eslint/utils";
import type { Rule } from "eslint";
import type { Expression } from "estree";

import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { isStringType } from "../arkregex/types.ts";
import { dereferenceVariable, findVariable } from "./nodes.ts";

const notStrings = new Set<string>([
	AST_NODE_TYPES.ArrayExpression,
	AST_NODE_TYPES.ArrowFunctionExpression,
	AST_NODE_TYPES.ClassExpression,
	AST_NODE_TYPES.FunctionExpression,
	AST_NODE_TYPES.NewExpression,
	AST_NODE_TYPES.ObjectExpression,
]);

const stringMethods = new Set([
	"concat",
	"normalize",
	"padEnd",
	"padStart",
	"repeat",
	"replace",
	"replaceAll",
	"slice",
	"substring",
	"toLowerCase",
	"toString",
	"toUpperCase",
	"trim",
	"trimEnd",
	"trimStart",
]);

/** Whether an expression is known to be a string, from types if they're available. */
export function isString(
	context: Rule.RuleContext,
	expression: Expression,
): boolean {
	const services = context.sourceCode
		.parserServices as Partial<ParserServicesWithTypeInformation>;

	return services.program && services.getTypeAtLocation
		? isStringType(
				services.getTypeAtLocation(expression as never),
				services.program.getTypeChecker(),
			)
		: isStringSyntax(context, expression as never, []);
}

/** Whether an expression isn't known to be something other than a string. */
export function maybeString(context: Rule.RuleContext, expression: Expression) {
	const value = dereferenceVariable(context, expression);

	return (
		isString(context, value) ||
		(!notStrings.has(value.type) &&
			!(value.type === "Literal" && typeof value.value !== "string"))
	);
}

function isStringAnnotation(node: TSESTree.Identifier) {
	return (
		node.typeAnnotation?.typeAnnotation.type === AST_NODE_TYPES.TSStringKeyword
	);
}

function isStringSyntax(
	context: Rule.RuleContext,
	node: TSESTree.Expression,
	seen: TSESTree.Node[],
): boolean {
	if (seen.includes(node)) {
		return false;
	}

	const check = (child: TSESTree.Expression) =>
		isStringSyntax(context, child, [...seen, node]);

	switch (node.type) {
		case AST_NODE_TYPES.BinaryExpression:
			return node.operator === "+" && [node.left, node.right].some(check);

		case AST_NODE_TYPES.CallExpression:
			return (
				(node.callee.type === AST_NODE_TYPES.Identifier &&
					node.callee.name === "String") ||
				(node.callee.type === AST_NODE_TYPES.MemberExpression &&
					node.callee.property.type === AST_NODE_TYPES.Identifier &&
					!node.callee.computed &&
					stringMethods.has(node.callee.property.name) &&
					check(node.callee.object))
			);

		case AST_NODE_TYPES.ConditionalExpression:
			return check(node.consequent) && check(node.alternate);

		case AST_NODE_TYPES.Identifier: {
			const definition = findVariable(context, node)?.defs[0] as
				| undefined
				| { name: TSESTree.Node; node: TSESTree.Node; parent?: TSESTree.Node };

			return (
				!!definition &&
				definition.name.type === AST_NODE_TYPES.Identifier &&
				(isStringAnnotation(definition.name) ||
					(definition.node.type === AST_NODE_TYPES.VariableDeclarator &&
						definition.node.id === definition.name &&
						definition.node.parent.kind === "const" &&
						!!definition.node.init &&
						check(definition.node.init)))
			);
		}

		case AST_NODE_TYPES.Literal:
			return typeof node.value === "string";

		case AST_NODE_TYPES.LogicalExpression:
			return check(node.left) && check(node.right);

		case AST_NODE_TYPES.TemplateLiteral:
			return true;

		case AST_NODE_TYPES.TSAsExpression:
			return (
				node.typeAnnotation.type === AST_NODE_TYPES.TSStringKeyword ||
				check(node.expression)
			);

		default:
			return false;
	}
}
