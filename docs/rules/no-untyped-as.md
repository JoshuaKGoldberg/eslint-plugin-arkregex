# no-untyped-as

📝 Disallow `regex.as()` without type arguments on patterns that `regex()` can infer.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

`regex.as()` creates a pattern without inferring its types.
Without type arguments, it can be less type-safe than `new RegExp()`: results never have groups, and `.test()` can narrow strings to `never`.

This rule reports `regex.as()` calls without type arguments when `regex()` would be able to infer types for their pattern.

## Invalid Code

```ts
import { regex } from "arkregex";

const version = regex.as("^v(\\d+)$");
```

## Valid Code

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d+)$");
```

```ts
import { regex } from "arkregex";

const version = regex.as<`v${number}`, { captures: [`${number}`] }>(
	"^v(\\d+)$",
);
```

```ts
import { regex, type Regex } from "arkregex";

const word: Regex<`a${string}`> = regex.as("^a");
```

Patterns that `regex()` doesn't accept, and patterns that aren't known ahead of time, aren't reported:

```ts
import { regex } from "arkregex";

const middle = regex.as("^a(?:$|,)+");
const dynamic = regex.as(value);
```

## When Not To Use It

Some patterns are too complex for TypeScript to infer.
Write their types as type arguments, or disable this rule for them with a comment.

This rule doesn't need type information, so it only recognizes types that are written as annotations or assertions.
It also reports calls that get their types from somewhere else, such as from the parameter of a function they're passed to.

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report anything if it's off, as `regex.as()` is then the only way to use arkregex.
