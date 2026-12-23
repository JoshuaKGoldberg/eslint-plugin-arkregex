# prefer-exec

📝 Prefer `.exec()`, which arkregex types, over a string's `.match()`.

💼 This rule is enabled in the ☑️ `recommendedTypeChecked` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

💭 This rule requires [type information](https://typescript-eslint.io/linting/typed-linting).

<!-- end auto-generated rule header -->

A string's `.match()` and a pattern's `.exec()` return the same results if the pattern doesn't have the `g` flag.
Only `.exec()` has the types that arkregex infers for the pattern's groups.

This rule checks patterns created in the same file.

Its suggestion is left out where `.exec()`'s more precise types might not fit, such as where a group that may be `undefined` is passed as a `string`, or where the result is stored somewhere other than a `const`.

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report anything if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

declare const value: string;

const version = regex("^v(\\d)$");

// The type of major is string | undefined
const major = value.match(version)?.[1];
```

## Valid Code

```ts
import { regex } from "arkregex";

declare const value: string;

const version = regex("^v(\\d)$");

// The type of major is `${number}` | undefined
const major = version.exec(value)?.[1];
```

`.match()` returns all matches if the pattern has the `g` flag, so this isn't reported:

```ts
import { regex } from "arkregex";

declare const value: string;

const digits = regex("\\d", "g");

const matches = value.match(digits);
```
