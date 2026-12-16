import type { AST, SourceCode } from "eslint";
import type { CallExpression, Expression } from "estree";

import {
	astRangeToLocation,
	getStringValueRange,
	isStringLiteral,
} from "./nodes.ts";

/** Creates the location of a flag in a call's flags, or of its flags or itself if that's not known. */
export function getFlagLocation(
	sourceCode: SourceCode,
	regexNode: CallExpression,
	flagsNode: Expression | undefined,
	flag: string,
) {
	const index =
		flagsNode && isStringLiteral(flagsNode)
			? flagsNode.value.indexOf(flag)
			: -1;
	const range =
		index !== -1 &&
		getStringValueRange(sourceCode, flagsNode as never, index, index + 1);

	return range
		? astRangeToLocation(sourceCode, range)
		: getLocation(flagsNode ?? regexNode);
}

/** Creates the location of a call's flags, or of itself if it doesn't have any. */
export function getFlagsLocation(
	sourceCode: SourceCode,
	regexNode: CallExpression,
	flagsNode: Expression | undefined,
) {
	const range = flagsNode && getFlagsRange(flagsNode);

	return range && range[0] < range[1]
		? astRangeToLocation(sourceCode, range)
		: getLocation(flagsNode ?? regexNode);
}

export function getFlagsRange(flagsNode: Expression): AST.Range | undefined {
	return isStringLiteral(flagsNode) && flagsNode.range
		? [flagsNode.range[0] + 1, flagsNode.range[1] - 1]
		: undefined;
}

function getLocation(node: Expression) {
	return node.loc as AST.SourceLocation;
}
