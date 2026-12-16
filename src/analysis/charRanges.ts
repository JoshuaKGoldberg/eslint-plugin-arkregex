import type { CharRange } from "refa";

const ALL_RANGES: readonly CharRange[] = [{ max: 0x10ffff, min: 0 }];
const ALPHANUMERIC_RANGES: readonly CharRange[] = [
	// digits 0-9
	{ max: 0x39, min: 0x30 },
	// Latin A-Z
	{ max: 0x5a, min: 0x41 },
	// Latin a-z
	{ max: 0x7a, min: 0x61 },
];

/**
 * Returns all character ranges allowed by the user.
 */
export function getAllowedCharRanges(
	allowedByRuleOption: readonly string[] | string | undefined,
): readonly CharRange[] {
	let target = allowedByRuleOption;

	if (!target) {
		// defaults to "alphanumeric"
		return ALPHANUMERIC_RANGES;
	}

	if (typeof target === "string") {
		target = [target];
	}

	const allowed: CharRange[] = [];

	for (const range of target) {
		if (range === "all") {
			return ALL_RANGES;
		} else if (range === "alphanumeric") {
			if (target.length === 1) {
				return ALPHANUMERIC_RANGES;
			}

			allowed.push(...ALPHANUMERIC_RANGES);
		} else {
			// parse
			const chars = Array.from(range);
			if (chars.length !== 3 || chars[1] !== "-") {
				throw new Error(
					`Invalid format: The range ${JSON.stringify(
						range,
					)} is not of the form \`<char>-<char>\`.`,
				);
			}

			const min = chars[0].codePointAt(0)!;
			const max = chars[2].codePointAt(0)!;
			allowed.push({ max, min });
		}
	}

	return allowed;
}

/**
 * Returns the schema of a value accepted by {@link getAllowedCharRanges}.
 */
export function getAllowedCharValueSchema() {
	return {
		anyOf: [
			{ enum: ["all", "alphanumeric"] },
			{
				additionalItems: false,
				items: [{ enum: ["all", "alphanumeric"] }],
				minItems: 1,
				type: "array",
			},
			{
				additionalItems: false,
				items: {
					anyOf: [
						{ const: "alphanumeric" },
						{
							pattern:
								/^(?:[\ud800-\udbff][\udc00-\udfff]|[^\ud800-\udfff])-(?:[\ud800-\udbff][\udc00-\udfff]|[^\ud800-\udfff])$/
									.source,
							type: "string",
						},
					],
				},
				minItems: 1,
				type: "array",
				uniqueItems: true,
			},
		],
	};
}

/**
 * Returns whether the given range is in the given list of ranges.
 */
export function inRange(
	ranges: Iterable<CharRange>,
	min: number,
	max: number = min,
): boolean {
	for (const range of ranges) {
		if (range.min <= min && max <= range.max) {
			return true;
		}
	}

	return false;
}
