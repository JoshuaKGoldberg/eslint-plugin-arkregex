import type { ReadonlyFlags } from "regexp-ast-analysis";

import {
	getClosestAncestor,
	getMatchingDirection,
	isZeroLength,
} from "regexp-ast-analysis";

import type {
	Alternative,
	Backreference,
	CapturingGroup,
	Node as RegExpNode,
} from "../../analysis/ast.ts";
import type { PatternVisitor } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";

import { definePatternVisitor } from "../../analysis/context.ts";
import { mention } from "../../analysis/mention.ts";
import { createPatternRule } from "../../utils.ts";

type MessageId =
	| "backward"
	| "disjunctive"
	| "empty"
	| "forward"
	| "intoNegativeLookaround"
	| "nested";

/**
 * Returns whether the list of ancestors from `from` to `to` contains a negated
 * lookaround.
 */
function hasNegatedLookaroundInBetween(
	from: CapturingGroup,
	to: Alternative,
): boolean {
	for (let p: null | RegExpNode = from.parent; p && p !== to; p = p.parent) {
		if (
			p.type === "Assertion" &&
			(p.kind === "lookahead" || p.kind === "lookbehind") &&
			p.negate
		) {
			return true;
		}
	}

	return false;
}

/**
 * Returns the problem information specifying the reason why the backreference is
 * useless.
 */
function getUselessProblem(
	backRef: Backreference,
	flags: ReadonlyFlags,
): null | { group: CapturingGroup; messageId: MessageId; otherGroups: string } {
	const groups = [backRef.resolved].flat();

	const problems: { group: CapturingGroup; messageId: MessageId }[] = [];
	for (const group of groups) {
		const messageId = getUselessMessageId(backRef, group, flags);
		if (!messageId) {
			return null;
		}

		problems.push({ group, messageId });
	}

	if (problems.length === 0) {
		return null;
	}

	let problemsToReport;

	// Gets problems that appear in the same disjunction.
	const problemsInSameDisjunction = problems.filter(
		(problem) => problem.messageId !== "disjunctive",
	);

	if (problemsInSameDisjunction.length) {
		// Only report problems that appear in the same disjunction.
		problemsToReport = problemsInSameDisjunction;
	} else {
		// If all groups appear in different disjunctions, report it.
		problemsToReport = problems;
	}

	const [{ group, messageId }, ...other] = problemsToReport;
	let otherGroups = "";

	if (other.length === 1) {
		otherGroups = " and another group";
	} else if (other.length > 1) {
		otherGroups = ` and other ${String(other.length)} groups`;
	}

	return {
		group,
		messageId,
		otherGroups,
	};
}

/**
 * Returns the message id specifying the reason why the backreference is
 * useless.
 */
function getUselessMessageId(
	backRef: Backreference,
	group: CapturingGroup,
	flags: ReadonlyFlags,
): MessageId | null {
	const closestAncestor = getClosestAncestor(backRef, group);

	if (closestAncestor === group) {
		return "nested";
	} else if (closestAncestor.type !== "Alternative") {
		// if the closest common ancestor isn't an alternative => they're disjunctive.
		return "disjunctive";
	}

	if (hasNegatedLookaroundInBetween(group, closestAncestor)) {
		// if there are negated lookarounds between the group and the closest ancestor
		// => group has already failed when backRef starts to match.
		// e.g. `/(?!(a))\w\1/`
		return "intoNegativeLookaround";
	}

	const matchingDir = getMatchingDirection(closestAncestor);

	if (matchingDir === "ltr" && backRef.end <= group.start) {
		// backRef is left, group is right ('forward reference')
		// => group hasn't matched yet when backRef starts to match.
		return "forward";
	} else if (matchingDir === "rtl" && group.end <= backRef.start) {
		// the opposite of the previous when the regex is matching backwards
		// in a lookbehind context.
		return "backward";
	}

	if (isZeroLength(group, flags)) {
		// if the referenced group does not consume characters, then any
		// backreference will trivially be replaced with the empty string
		return "empty";
	}

	// not useless
	return null;
}

export const rule = createPatternRule({
	create(context) {
		function createVisitor({
			flags,
			getPatternLocation,
			node,
		}: PatternContext): PatternVisitor {
			return {
				onBackreferenceEnter(backRef) {
					const problem = getUselessProblem(backRef, flags);

					if (problem) {
						context.report({
							data: {
								bref: mention(backRef),
								group: mention(problem.group),
								otherGroups: problem.otherGroups,
							},
							loc: getPatternLocation(backRef),
							messageId: problem.messageId,
							node,
						});
					}
				},
			};
		}

		return definePatternVisitor(context, {
			createVisitor,
			supportsModifiers: true,
		});
	},
	meta: {
		docs: {
			description:
				"Disallow backreferences that always match the empty string.",
		},
		messages: {
			backward:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} which appears before in the same lookbehind.",
			disjunctive:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} which is in another alternative.",
			empty:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} which always captures zero characters.",
			forward:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} which appears later in the pattern.",
			intoNegativeLookaround:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} which is in a negative lookaround.",
			nested:
				"Backreference {{ bref }} will be ignored. It references group {{ group }}{{ otherGroups }} from within that group.",
		},
		schema: [],
		type: "suggestion",
	},
	name: "no-useless-backreference",
});
