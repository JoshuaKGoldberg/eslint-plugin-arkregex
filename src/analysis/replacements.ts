type BaseCharacterElement<T> = T & {
	type: "CharacterElement";
	value: string;
};

type BaseDollarElement<T> = T & {
	kind: "$" | "&" | "'" | "`";
	type: "DollarElement";
};
type BaseReferenceElement<T> = T & {
	ref: number | string;
	refText: string;
	type: "ReferenceElement";
};
type BaseReplacementElement<T> =
	BaseCharacterElement<T> | BaseDollarElement<T> | BaseReferenceElement<T>;

export function baseParseReplacements<T, E extends { value: string }>(
	chars: E[],
	getData: (start: E, end: E) => T,
): BaseReplacementElement<T>[] {
	const elements: BaseReplacementElement<T>[] = [];
	let token;
	let index = 0;
	while ((token = chars[index++])) {
		if (token.value === "$") {
			const next = chars[index++];
			if (next) {
				if (
					next.value === "$" ||
					next.value === "&" ||
					next.value === "`" ||
					next.value === "'"
				) {
					elements.push({
						kind: next.value,
						type: "DollarElement",
						...getData(token, next),
					});
					continue;
				}

				if (parseNumberRef(token, next)) {
					continue;
				}

				if (parseNamedRef(token, next)) {
					continue;
				}

				index--;
			}
		}

		elements.push({
			type: "CharacterElement",
			value: token.value,
			...getData(token, token),
		});
	}

	return elements;

	function parseNumberRef(dollarToken: E, startToken: E): boolean {
		if (!/^\d$/u.test(startToken.value)) {
			return false;
		}

		if (startToken.value === "0") {
			// Check 01 - 09. Ignore 10 - 99 as they may be used in 1 - 9 and cannot be checked.
			const next = chars[index++];
			if (next) {
				if (/^[1-9]$/u.test(next.value)) {
					const ref = Number(next.value);
					elements.push({
						ref,
						refText: startToken.value + next.value,
						type: "ReferenceElement",
						...getData(dollarToken, next),
					});
					return true;
				}

				index--;
			}

			return false;
		}

		const ref = Number(startToken.value);
		elements.push({
			ref,
			refText: startToken.value,
			type: "ReferenceElement",
			...getData(dollarToken, startToken),
		});
		return true;
	}

	function parseNamedRef(dollarToken: E, startToken: E): boolean {
		if (startToken.value !== "<") {
			return false;
		}

		const startIndex = index;
		let t;
		while ((t = chars[index++])) {
			if (t.value === ">") {
				const refChars = chars.slice(startIndex, index - 1);
				const ref = refChars.map((c) => c.value).join("");
				elements.push({
					ref,
					refText: ref,
					type: "ReferenceElement",
					...getData(dollarToken, t),
				});
				return true;
			}
		}

		index = startIndex;
		return false;
	}
}

export function parseReplacementsForString(
	text: string,
): BaseReplacementElement<object>[] {
	return baseParseReplacements<object, { value: string }>(
		Array.from(text, (s) => ({ value: s })),
		() => ({}),
	);
}
