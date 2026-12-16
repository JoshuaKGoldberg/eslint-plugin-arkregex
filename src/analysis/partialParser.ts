import type { AST } from "@eslint-community/regexpp";
import type {
	CharRange,
	Concatenation,
	Element,
	Expression,
	NoParent,
} from "refa";

import { JS } from "refa";

import { assertNever } from "./util.ts";

export type NestedAlternative =
	AST.Alternative | AST.CharacterClassElement | AST.StringAlternative;

type Parsable = AST.CharacterClassElement | JS.ParsableElement;

class Context {
	/**
	 * The ancestor nodes of the alternative + the alternative itself.
	 */
	public readonly alternative: NestedAlternative;

	public readonly ancestors: ReadonlySet<AST.Node>;

	public constructor(alternative: NestedAlternative) {
		this.alternative = alternative;

		const ancestors = new Set<AST.Node>();
		for (let n: AST.Node | null = alternative; n; n = n.parent) {
			ancestors.add(n);
		}

		this.ancestors = ancestors;
	}
}

export class PartialParser {
	private readonly nativeCache = new WeakMap<Parsable, NoParent<Element>>();

	private readonly options: JS.ParseOptions;

	private readonly parser: JS.Parser;

	public constructor(parser: JS.Parser, options: JS.ParseOptions = {}) {
		this.parser = parser;
		this.options = options;
	}

	/**
	 * Parses the given element while guaranteeing that all paths of the returned
	 * expression go through the given alternative.
	 */
	public parse(
		node: JS.ParsableElement,
		alternative: NestedAlternative,
	): NoParent<Expression> {
		switch (node.type) {
			case "Alternative":
				return {
					alternatives: [this.parseAlternative(node, new Context(alternative))],
					type: "Expression",
				};

			case "Pattern":
				return {
					alternatives: this.parseAlternatives(
						node.alternatives,
						new Context(alternative),
					),
					type: "Expression",
				};

			default:
				return {
					alternatives: [
						{
							elements: [this.parseElement(node, new Context(alternative))],
							type: "Concatenation",
						},
					],
					type: "Expression",
				};
		}
	}

	private nativeParseElement(element: Parsable): NoParent<Element> {
		let cached = this.nativeCache.get(element);
		if (!cached) {
			cached = this.nativeParseElementUncached(element);
			this.nativeCache.set(element, cached);
		}

		return cached;
	}

	private nativeParseElementUncached(element: Parsable): NoParent<Element> {
		if (element.type === "CharacterClassRange") {
			const range: CharRange = {
				max: element.max.value,
				min: element.min.value,
			};
			return {
				characters: JS.createCharSet([range], this.parser.flags),
				type: "CharacterClass",
			};
		} else if (element.type === "ClassStringDisjunction") {
			return {
				alternatives: element.alternatives.map((a) =>
					this.parseStringAlternative(a),
				),
				type: "Alternation",
			};
		}

		const { expression } = this.parser.parseElement(element, this.options);

		if (expression.alternatives.length === 1) {
			const elements = expression.alternatives[0].elements;
			if (elements.length === 1) {
				return elements[0];
			}
		}

		return {
			alternatives: expression.alternatives,
			type: "Alternation",
		};
	}

	private parseAlternative(
		alternative: AST.Alternative,
		context: Context,
	): NoParent<Concatenation> {
		return {
			elements: alternative.elements.map((e) => this.parseElement(e, context)),
			type: "Concatenation",
		};
	}

	private parseAlternatives(
		alternatives: readonly AST.Alternative[],
		context: Context,
	): NoParent<Concatenation>[] {
		const ancestor = alternatives.find((a) => context.ancestors.has(a));
		if (ancestor) {
			return [this.parseAlternative(ancestor, context)];
		}

		const result: NoParent<Concatenation>[] = [];
		for (const a of alternatives) {
			result.push(
				...this.parser.parseElement(a, this.options).expression.alternatives,
			);
		}

		return result;
	}

	private parseCharacterClass(
		cc: AST.CharacterClass,
		context: Context,
	): NoParent<Element> {
		if (
			cc.negate ||
			!context.ancestors.has(cc) ||
			context.alternative.type === "Alternative"
		) {
			return this.nativeParseElement(cc);
		}

		for (const e of cc.elements) {
			if (context.ancestors.has(e)) {
				return this.parseElement(e, context);
			}
		}

		// this means that cc === context.alternative
		return this.nativeParseElement(cc);
	}

	private parseElement(
		element: AST.CharacterClassRange | AST.ClassStringDisjunction | AST.Element,
		context: Context,
	): NoParent<Element> {
		if (!context.ancestors.has(element)) {
			return this.nativeParseElement(element);
		}

		switch (element.type) {
			case "Assertion":
			case "Backreference":
			case "Character":
			case "CharacterSet":
			case "ExpressionCharacterClass":
				return this.nativeParseElement(element);

			case "CapturingGroup":
			case "Group":
				return {
					alternatives: this.parseAlternatives(element.alternatives, context),
					type: "Alternation",
				};

			case "CharacterClass":
				return this.parseCharacterClass(element, context);

			case "CharacterClassRange":
				if (context.alternative === element.min) {
					return this.nativeParseElement(context.alternative);
				} else if (context.alternative === element.max) {
					return this.nativeParseElement(context.alternative);
				}

				return this.nativeParseElement(element);
			case "ClassStringDisjunction":
				return {
					alternatives: this.parseStringAlternatives(
						element.alternatives,
						context,
					),
					type: "Alternation",
				};

			case "Quantifier": {
				const alternatives: NoParent<Concatenation>[] =
					element.element.type === "Group" ||
					element.element.type === "CapturingGroup"
						? this.parseAlternatives(element.element.alternatives, context)
						: [
								{
									elements: [this.parseElement(element.element, context)],
									type: "Concatenation",
								},
							];

				return {
					alternatives,
					lazy: !element.greedy,
					max: element.max,
					min: element.min,
					type: "Quantifier",
				};
			}

			default:
				assertNever(element);
		}
	}

	private parseStringAlternative(
		alternative: AST.StringAlternative,
	): NoParent<Concatenation> {
		return {
			elements: alternative.elements.map((e) => this.nativeParseElement(e)),
			type: "Concatenation",
		};
	}

	private parseStringAlternatives(
		alternatives: readonly AST.StringAlternative[],
		context: Context,
	): NoParent<Concatenation>[] {
		const ancestor = alternatives.find((a) => context.ancestors.has(a));
		if (ancestor) {
			return [this.parseStringAlternative(ancestor)];
		}

		return alternatives.map((a) => this.parseStringAlternative(a));
	}
}
