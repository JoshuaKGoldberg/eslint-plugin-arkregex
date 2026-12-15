# no-untyped-as

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

`regex.as()` creates a pattern without inferring its types.
Without type arguments, it's no more type-safe than `new RegExp()`.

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

const middle = regex.as("a$|b^c");
const dynamic = regex.as(value);
```

## When Not To Use It

Some patterns are too complex for TypeScript to infer.
Write their types as type arguments, or disable this rule for them with a comment.

This rule doesn't use type information, so it can't see when `regex.as()` gets its types from a function's parameter.
