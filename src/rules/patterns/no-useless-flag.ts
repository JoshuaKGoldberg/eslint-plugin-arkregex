import type { Rule } from "eslint";
import type { CallExpression, Expression, Node, Statement } from "estree";

import { hasSomeDescendant } from "regexp-ast-analysis";

import type { Pattern } from "../../analysis/ast.ts";
import type { PatternContext } from "../../analysis/context.ts";
import type { KnownMethodCall } from "../../analysis/nodes.ts";

import { isCaseVariant } from "../../analysis/caseVariation.ts";
import {
	compositingVisitors,
	definePatternVisitor,
} from "../../analysis/context.ts";
import { extractExpressionReferences } from "../../analysis/expressionReferences.ts";
import { isKnownMethodCall } from "../../analysis/nodes.ts";
import { hasStaleCaseFolding } from "../../analysis/staleCaseFolding.ts";
import { isString, maybeString } from "../../analysis/typeTracker.ts";
import { createPatternRule, getOptions } from "../../utils.ts";

interface CodePathStack {
	codePathId: string;
	loopStack: Statement[];
	upper: CodePathStack | null;
}

/**
 * A key that identifies the code path and loop.
 * If there is a difference in this key between the definition location and the usage location,
 * it may have been used multiple times.
 */
interface CodePathId {
	codePathId: string;
	loopNode: Statement | undefined;
}

type RegExpMethodKind =
	| "exec"
	| "match"
	| "matchAll"
	| "replace"
	| "replaceAll"
	| "search"
	| "split"
	| "test";

class RegExpReference {
	public defineId?: CodePathId;

	public readonly patternContext: PatternContext;

	public readonly readNodes = new Map<
		Expression,
		{
			marked?: boolean;
			usedInExec?: { id: CodePathId };
			usedInTest?: { id: CodePathId };
		}
	>();

	public get defineNode(): CallExpression {
		return this.patternContext.regexNode;
	}

	private readonly state: {
		hasUnusedExpression?: boolean;
		track: boolean;
		usedNodes: Map<RegExpMethodKind, Expression[]>;
	} = {
		track: true,
		usedNodes: new Map(),
	};

	public constructor(patternContext: PatternContext) {
		this.patternContext = patternContext;
	}

	public addReadNode(node: Expression) {
		this.readNodes.set(node, {});
	}

	public getUsedNodes() {
		return this.state.usedNodes;
	}

	public isCannotTrack() {
		return !this.state.track;
	}

	public isUsed(kinds: RegExpMethodKind[]) {
		for (const kind of kinds) {
			if (this.state.usedNodes.has(kind)) {
				return true;
			}
		}

		return false;
	}

	public markAsCannotTrack() {
		this.state.track = false;
	}

	public markAsUsed(
		kind: "match" | "matchAll" | "replace" | "replaceAll",
		exprNode: Expression,
	) {
		this.addUsedNode(kind, exprNode);
	}

	public markAsUsedInExec(
		node: Expression,
		codePathId: string,
		loopNode: Statement | undefined,
	) {
		const exprState = this.readNodes.get(node);
		if (exprState) {
			exprState.marked = true;
			exprState.usedInExec = { id: { codePathId, loopNode } };
		}

		this.addUsedNode("exec", node);
	}

	public markAsUsedInSearch(node: Expression) {
		const exprState = this.readNodes.get(node);
		if (exprState) {
			exprState.marked = true;
		}

		this.addUsedNode("search", node);
	}

	public markAsUsedInSplit(node: Expression) {
		const exprState = this.readNodes.get(node);
		if (exprState) {
			exprState.marked = true;
		}

		this.addUsedNode("split", node);
	}

	public markAsUsedInTest(
		node: Expression,
		codePathId: string,
		loopNode: Statement | undefined,
	) {
		const exprState = this.readNodes.get(node);
		if (exprState) {
			exprState.marked = true;
			exprState.usedInTest = { id: { codePathId, loopNode } };
		}

		this.addUsedNode("test", node);
	}

	public setDefineId(codePathId: string, loopNode: Statement | undefined) {
		this.defineId = { codePathId, loopNode };
	}

	private addUsedNode(kind: RegExpMethodKind, exprNode: Expression) {
		const list = this.state.usedNodes.get(kind);
		if (list) {
			list.push(exprNode);
		} else {
			this.state.usedNodes.set(kind, [exprNode]);
		}
	}
}

/**
 * Returns a fixer that removes the given flag.
 */
function fixRemoveFlag(
	{ fixReplaceFlags, flagsString }: PatternContext,
	flag: "g" | "i" | "m" | "s" | "y",
) {
	if (flagsString) {
		return fixReplaceFlags(flagsString.replace(flag, ""));
	}

	return null;
}

/**
 * Create visitor for verify unnecessary i flag
 */
function createUselessIgnoreCaseFlagVisitor(context: Rule.RuleContext) {
	return definePatternVisitor(context, {
		createVisitor(patternContext: PatternContext) {
			const { flags, getFlagLocation, ownsFlags, regexNode } = patternContext;

			if (!flags.ignoreCase || !ownsFlags) {
				return {};
			}

			return {
				onPatternLeave(pattern) {
					if (
						!isCaseVariant(pattern, flags, false) &&
						// as in /ƛ/i, which matches U+A7DC
						!hasStaleCaseFolding(pattern, flags)
					) {
						context.report({
							// arkregex's types use Uppercase and Lowercase, so they would change
							// for characters like ß even though the pattern's matches wouldn't
							fix: hasTypeCaseVariants(pattern)
								? undefined
								: fixRemoveFlag(patternContext, "i"),
							loc: getFlagLocation("i"),
							messageId: "uselessIgnoreCaseFlag",
							node: regexNode,
						});
					}
				},
			};
		},
	});
}

/**
 * Create visitor for verify unnecessary m flag
 */
function createUselessMultilineFlagVisitor(context: Rule.RuleContext) {
	return definePatternVisitor(context, {
		createVisitor(patternContext: PatternContext) {
			const { flags, getFlagLocation, ownsFlags, regexNode } = patternContext;

			if (!flags.multiline || !ownsFlags) {
				return {};
			}

			let unnecessary = true;
			return {
				onAssertionEnter(node) {
					if (node.kind === "start" || node.kind === "end") {
						unnecessary = false;
					}
				},
				onPatternLeave() {
					if (unnecessary) {
						context.report({
							fix: fixRemoveFlag(patternContext, "m"),
							loc: getFlagLocation("m"),
							messageId: "uselessMultilineFlag",
							node: regexNode,
						});
					}
				},
			};
		},
	});
}

/**
 * Create visitor for verify unnecessary s flag
 */
function createUselessDotAllFlagVisitor(context: Rule.RuleContext) {
	return definePatternVisitor(context, {
		createVisitor(patternContext: PatternContext) {
			const { flags, getFlagLocation, ownsFlags, regexNode } = patternContext;

			if (!flags.dotAll || !ownsFlags) {
				return {};
			}

			let unnecessary = true;
			return {
				onCharacterSetEnter(node) {
					if (node.kind === "any") {
						unnecessary = false;
					}
				},
				onPatternLeave() {
					if (unnecessary) {
						context.report({
							fix: fixRemoveFlag(patternContext, "s"),
							loc: getFlagLocation("s"),
							messageId: "uselessDotAllFlag",
							node: regexNode,
						});
					}
				},
			};
		},
	});
}

/**
 * Create visitor for verify unnecessary g flag
 */
function createUselessGlobalFlagVisitor(
	context: Rule.RuleContext,
	strictTypes: boolean,
) {
	const enum ReportKind {
		// It is used only in "split".
		usedOnlyInSplit,
		// It is used only in "search".
		usedOnlyInSearch,
		// It is used only once in "exec".
		usedOnlyOnceInExec,
		// It is used only once in "test".
		usedOnlyOnceInTest,
		// The global flag is given, but it is not used.
		unused,
	}

	interface ReportData {
		fixable?: boolean;
		kind: ReportKind;
	}

	/**
	 * Report for useless global flag
	 */
	function reportUselessGlobalFlag(
		regExpReference: RegExpReference,
		data: ReportData,
	) {
		const { getFlagLocation } = regExpReference.patternContext;
		const node = regExpReference.defineNode;

		context.report({
			fix: data.fixable
				? fixRemoveFlag(regExpReference.patternContext, "g")
				: null,
			loc: getFlagLocation("g"),
			messageId:
				data.kind === ReportKind.usedOnlyInSplit
					? "uselessGlobalFlagForSplit"
					: data.kind === ReportKind.usedOnlyInSearch
						? "uselessGlobalFlagForSearch"
						: data.kind === ReportKind.usedOnlyOnceInTest
							? "uselessGlobalFlagForTest"
							: data.kind === ReportKind.usedOnlyOnceInExec
								? "uselessGlobalFlagForExec"
								: "uselessGlobalFlag",
			node,
		});
	}

	/**
	 * Checks if it needs to be reported and returns the report data if it needs to be reported.
	 */
	function getReportData(regExpReference: RegExpReference): null | ReportData {
		let countOfUsedInExecOrTest = 0;
		for (const readData of regExpReference.readNodes.values()) {
			if (!readData.marked) {
				// There is expression node whose usage is unknown.
				return null;
			}

			const usedInExecOrTest = readData.usedInExec ?? readData.usedInTest;
			if (usedInExecOrTest) {
				if (!regExpReference.defineId) {
					// The definition scope is unknown. Probably broken.
					return null;
				}

				if (
					regExpReference.defineId.codePathId ===
						usedInExecOrTest.id.codePathId &&
					regExpReference.defineId.loopNode === usedInExecOrTest.id.loopNode
				) {
					countOfUsedInExecOrTest++;
					if (countOfUsedInExecOrTest > 1) {
						// Multiple `exec` or `test` have been used.
						return null;
					}

					continue;
				} else {
					// Used `exec` or` test` in different scopes. It may be called multiple times.
					return null;
				}
			}
		}

		// Need to report
		return buildReportData(regExpReference);
	}

	function buildReportData(regExpReference: RegExpReference) {
		const usedNodes = regExpReference.getUsedNodes();
		if (usedNodes.size === 1) {
			const [[method, nodes]] = usedNodes;
			// Make it fixable only if the regex is used directly.
			const fixable =
				nodes.length === 1 && nodes.includes(regExpReference.defineNode);
			if (method === "split") {
				return {
					fixable,
					kind: ReportKind.usedOnlyInSplit,
				};
			}

			if (method === "search") {
				return { fixable, kind: ReportKind.usedOnlyInSearch };
			}

			if (method === "exec" && nodes.length === 1) {
				return { fixable, kind: ReportKind.usedOnlyOnceInExec };
			}

			if (method === "test" && nodes.length === 1) {
				return { fixable, kind: ReportKind.usedOnlyOnceInTest };
			}
		}

		return { kind: ReportKind.unused };
	}

	return createRegExpReferenceExtractVisitor(context, {
		exit(regExpReferenceList) {
			for (const regExpReference of regExpReferenceList) {
				const report = getReportData(regExpReference);
				if (report != null) {
					reportUselessGlobalFlag(regExpReference, report);
				}
			}
		},
		flag: "global",
		isUsedShortCircuit(regExpReference) {
			return regExpReference.isUsed([
				"match",
				"matchAll",
				"replace",
				"replaceAll",
			]);
		},
		strictTypes,
	});
}

/**
 * Create visitor for verify unnecessary y flag
 */
function createUselessStickyFlagVisitor(
	context: Rule.RuleContext,
	strictTypes: boolean,
) {
	interface ReportData {
		fixable?: boolean;
	}

	/**
	 * Report for useless sticky flag
	 */
	function reportUselessStickyFlag(
		regExpReference: RegExpReference,
		data: ReportData,
	) {
		const { getFlagLocation } = regExpReference.patternContext;
		const node = regExpReference.defineNode;

		context.report({
			fix: data.fixable
				? fixRemoveFlag(regExpReference.patternContext, "y")
				: null,
			loc: getFlagLocation("y"),
			messageId: "uselessStickyFlag",
			node,
		});
	}

	/**
	 * Checks if it needs to be reported and returns the report data if it needs to be reported.
	 */
	function getReportData(regExpReference: RegExpReference): null | ReportData {
		for (const readData of regExpReference.readNodes.values()) {
			if (!readData.marked) {
				// There is expression node whose usage is unknown.
				return null;
			}
		} // Need to report

		return buildReportData(regExpReference);
	}

	function buildReportData(regExpReference: RegExpReference) {
		const usedNodes = regExpReference.getUsedNodes();
		if (usedNodes.size === 1) {
			const [[method, nodes]] = usedNodes;
			// Make it fixable only if the regex is used directly.
			const fixable =
				nodes.length === 1 && nodes.includes(regExpReference.defineNode);
			if (method === "split") {
				return {
					fixable,
				};
			}
		}

		return {};
	}

	return createRegExpReferenceExtractVisitor(context, {
		exit(regExpReferenceList) {
			for (const regExpReference of regExpReferenceList) {
				const report = getReportData(regExpReference);
				if (report != null) {
					reportUselessStickyFlag(regExpReference, report);
				}
			}
		},
		flag: "sticky",
		isUsedShortCircuit(regExpReference) {
			return regExpReference.isUsed([
				"search",
				"exec",
				"test",
				"match",
				"matchAll",
				"replace",
				"replaceAll",
			]);
		},
		strictTypes,
	});
}

/**
 * Create a visitor that extracts RegExpReference.
 */
function createRegExpReferenceExtractVisitor(
	context: Rule.RuleContext,
	{
		exit,
		flag,
		isUsedShortCircuit,
		strictTypes,
	}: {
		exit: (list: RegExpReference[]) => void;
		flag: "global" | "sticky";
		isUsedShortCircuit: (regExpReference: RegExpReference) => boolean;
		strictTypes: boolean;
	},
) {
	let stack: CodePathStack | null = null;

	const regExpReferenceMap = new Map<Node, RegExpReference>();
	const regExpReferenceList: RegExpReference[] = [];

	/** Verify for String.prototype.search() or String.prototype.split() */
	function verifyForSearchOrSplit(
		node: KnownMethodCall,
		kind: "search" | "split",
	) {
		const regExpReference = regExpReferenceMap.get(node.arguments[0]);
		if (regExpReference == null || isUsedShortCircuit(regExpReference)) {
			return;
		}

		if (
			strictTypes
				? !isString(context, node.callee.object)
				: !maybeString(context, node.callee.object)
		) {
			regExpReference.markAsCannotTrack();
			return;
		}

		if (kind === "search") {
			// String.prototype.search()
			regExpReference.markAsUsedInSearch(node.arguments[0]);
		} else {
			// String.prototype.split()
			regExpReference.markAsUsedInSplit(node.arguments[0]);
		}
	}

	/** Verify for RegExp.prototype.exec() or RegExp.prototype.test() */
	function verifyForExecOrTest(node: KnownMethodCall, kind: "exec" | "test") {
		const regExpReference = regExpReferenceMap.get(node.callee.object);
		if (regExpReference == null || isUsedShortCircuit(regExpReference)) {
			return;
		}

		if (kind === "exec") {
			// RegExp.prototype.exec()
			regExpReference.markAsUsedInExec(
				node.callee.object,
				stack!.codePathId,
				stack!.loopStack[0],
			);
		} else {
			// RegExp.prototype.test()
			regExpReference.markAsUsedInTest(
				node.callee.object,
				stack!.codePathId,
				stack!.loopStack[0],
			);
		}
	}

	return compositingVisitors(
		definePatternVisitor(context, {
			createVisitor(patternContext: PatternContext) {
				const { flags, regexNode } = patternContext;
				if (flags[flag]) {
					const regExpReference = new RegExpReference(patternContext);
					regExpReferenceList.push(regExpReference);
					regExpReferenceMap.set(regexNode, regExpReference);
					for (const ref of extractExpressionReferences(regexNode, context)) {
						if (ref.type === "argument" || ref.type === "member") {
							regExpReferenceMap.set(ref.node, regExpReference);
							regExpReference.addReadNode(ref.node);
						} else {
							regExpReference.markAsCannotTrack();
						}
					}
				}

				return {}; // not visit RegExpNodes
			},
		}),
		{
			onCodePathEnd() {
				stack = stack?.upper ?? null;
			},
			onCodePathStart(codePath) {
				stack = {
					codePathId: codePath.id,
					loopStack: [],
					upper: stack,
				};
			},
			"Program:exit"() {
				exit(
					regExpReferenceList.filter((regExpReference) => {
						if (!regExpReference.readNodes.size) {
							// Unused variable
							return false;
						}

						if (regExpReference.isCannotTrack()) {
							// There is expression node whose usage is unknown.
							return false;
						}

						if (isUsedShortCircuit(regExpReference)) {
							// The flag was used.
							return false;
						}

						return true;
					}),
				);
			},

			// Stacks the scope of the loop statement. e.g. `for ( target )`
			["WhileStatement, DoWhileStatement, ForStatement, ForInStatement, ForOfStatement, " +
				":matches(WhileStatement, DoWhileStatement, ForStatement, ForInStatement, ForOfStatement) > :statement" +
				":exit"]() {
				stack?.loopStack.shift();
			},

			["WhileStatement, DoWhileStatement, ForStatement, ForInStatement, ForOfStatement, " +
				// Stacks the scope of statement inside the loop statement. e.g. `for (;;) { target }`
				":matches(WhileStatement, DoWhileStatement, ForStatement, ForInStatement, ForOfStatement) > :statement"](
				node: Statement,
			) {
				stack?.loopStack.unshift(node);
			},
			"CallExpression:exit"(node: CallExpression) {
				if (!stack) {
					return;
				}

				if (
					!isKnownMethodCall(node, {
						// marked as unused
						search: 1,
						split: 1,

						// If called only once, it will be marked as unused.
						exec: 1,
						test: 1,

						// marked as used
						match: 1,
						matchAll: 1,
						replace: 2,
						replaceAll: 2,
					})
				) {
					return;
				}

				if (
					node.callee.property.name === "search" ||
					node.callee.property.name === "split"
				) {
					verifyForSearchOrSplit(node, node.callee.property.name);
				} else if (
					node.callee.property.name === "test" ||
					node.callee.property.name === "exec"
				) {
					verifyForExecOrTest(node, node.callee.property.name);
				} else if (
					node.callee.property.name === "match" ||
					node.callee.property.name === "matchAll" ||
					node.callee.property.name === "replace" ||
					node.callee.property.name === "replaceAll"
				) {
					const regExpReference = regExpReferenceMap.get(node.arguments[0]);
					regExpReference?.markAsUsed(
						node.callee.property.name,
						node.arguments[0],
					);
				}
			},
			"Literal, NewExpression, CallExpression:exit"(node: Node) {
				if (!stack) {
					return;
				}

				const regExpReference = regExpReferenceMap.get(node);
				if (regExpReference?.defineNode !== node) {
					return;
				}

				regExpReference.setDefineId(stack.codePathId, stack.loopStack[0]);
			},
		},
	);
}

export const rule = createPatternRule({
	create(context) {
		const { ignore: ignored = [], strictTypes = true } = getOptions(
			context,
		) as {
			ignore?: string[];
			strictTypes?: boolean;
		};
		const ignore = new Set(ignored);

		let visitor: Rule.RuleListener = {};
		if (!ignore.has("i")) {
			visitor = compositingVisitors(
				visitor,
				createUselessIgnoreCaseFlagVisitor(context),
			);
		}

		if (!ignore.has("m")) {
			visitor = compositingVisitors(
				visitor,
				createUselessMultilineFlagVisitor(context),
			);
		}

		if (!ignore.has("s")) {
			visitor = compositingVisitors(
				visitor,
				createUselessDotAllFlagVisitor(context),
			);
		}

		if (!ignore.has("g")) {
			visitor = compositingVisitors(
				visitor,
				createUselessGlobalFlagVisitor(context, strictTypes),
			);
		}

		if (!ignore.has("y")) {
			visitor = compositingVisitors(
				visitor,
				createUselessStickyFlagVisitor(context, strictTypes),
			);
		}

		return visitor;
	},
	meta: {
		defaultOptions: [{ ignore: [], strictTypes: true }],
		docs: {
			description: "Disallow flags that have no effect.",
		},
		fixable: "code",
		messages: {
			uselessDotAllFlag:
				"The 's' flag is unnecessary because the pattern does not contain dots (.).",
			uselessGlobalFlag:
				"The 'g' flag is unnecessary because the regex does not use global search.",
			uselessGlobalFlagForExec:
				"The 'g' flag is unnecessary because the regex is used only once in 'RegExp.prototype.exec'.",
			uselessGlobalFlagForSearch:
				"The 'g' flag is unnecessary because 'String.prototype.search' ignores the 'g' flag.",
			uselessGlobalFlagForSplit:
				"The 'g' flag is unnecessary because 'String.prototype.split' ignores the 'g' flag.",
			uselessGlobalFlagForTest:
				"The 'g' flag is unnecessary because the regex is used only once in 'RegExp.prototype.test'.",
			uselessIgnoreCaseFlag:
				"The 'i' flag is unnecessary because the pattern only contains case-invariant characters.",
			uselessMultilineFlag:
				"The 'm' flag is unnecessary because the pattern does not contain start (^) or end ($) assertions.",
			uselessStickyFlag:
				"The 'y' flag is unnecessary because 'String.prototype.split' ignores the 'y' flag.",
		},
		schema: [
			{
				additionalProperties: false,
				properties: {
					ignore: {
						description: "Flags to not report.",
						items: {
							enum: ["i", "m", "s", "g", "y"],
						},
						type: "array",
						uniqueItems: true,
					},
					strictTypes: {
						description:
							"Whether to only check calls on values that are known to be strings.",
						type: "boolean",
					},
				},
				type: "object",
			},
		],
		type: "suggestion",
	},
	name: "no-useless-flag",
});

/** Whether a pattern has characters outside classes that change with toUpperCase() or toLowerCase(). */
function hasTypeCaseVariants(pattern: Pattern) {
	return hasSomeDescendant(pattern, (node) => {
		if (node.type !== "Character" || node.parent.type === "CharacterClass") {
			return false;
		}

		const char = String.fromCodePoint(node.value);

		return char.toUpperCase() !== char || char.toLowerCase() !== char;
	});
}
