# no-never-narrowing

📝 Disallow `.test()` narrowing strings that don't match to `never`.

💼 This rule is enabled in the ☑️ `recommendedTypeChecked` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

💭 This rule requires [type information](https://typescript-eslint.io/linting/typed-linting).

<!-- end auto-generated rule header -->

arkregex's `.test()` is a type predicate: if it returns true, TypeScript narrows the string to the type that the pattern infers.
If it returns false, TypeScript removes that type from the string's type.

Many patterns infer `string`.
Removing `string` from `string` leaves `never`, even though there are many strings that don't match.

This rule reports calls to `.test()` that cause a string to be `never`:

- Where the string is used after the test fails
- In functions that return the failed test, as TypeScript infers a type predicate for them.
  Functions passed to something that doesn't use type predicates, such as `.some()`, aren't reported.

## Invalid Code

```ts
import { regex } from "arkregex";

const word = regex("\\w");

function describe(value: string) {
	if (!word.test(value)) {
		// Property 'length' does not exist on type 'never'.
		return value.length;
	}
}
```

```ts
import { regex } from "arkregex";

declare const lines: string[];

const word = regex("\\w");

// This is never[]
const withoutWords = lines.filter((line) => !word.test(line));
```

## Valid Code

`.exec()` isn't a type predicate, so it doesn't narrow:

```ts
import { regex } from "arkregex";

const word = regex("\\w");

function describe(value: string) {
	if (word.exec(value) === null) {
		return value.length;
	}
}
```

```ts
import { regex } from "arkregex";

declare const lines: string[];

const word = regex("\\w");

const withoutWords = lines.filter((line) => word.exec(line) === null);
```

Using `.exec()` also means that the string isn't narrowed if the pattern does match.

Strings that aren't used after the test fails aren't reported:

```ts
import { regex } from "arkregex";

const version = regex("^v\\d+$");

function assertVersion(value: string) {
	if (!version.test(value)) {
		throw new Error("Not a version.");
	}

	return value;
}
```

Neither are patterns that infer every string they match, as `never` is correct for them:

```ts
import { regex } from "arkregex";

const direction = regex("^(?:left|right)$");

function move(value: "left" | "right") {
	if (!direction.test(value)) {
		throw new Error(`Unknown direction: ${value}`);
	}
}
```

## Limitations

This rule doesn't report:

- Results that are stored in a variable before being checked
- Strings that lose only part of a union type
- Strings that are used after less common kinds of control flow, such as assertion functions, `break` in an endless loop, `switch (true)` or `try`
