# prefer-set-operation

📝 Prefer character class set operations over lookarounds.

💼 This rule is enabled in the 🎨 `stylistic` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

A lookaround next to a character can be written as a set operation in one character class.
This only applies to patterns with the `v` flag.

Changes are suggestions rather than fixes, because they can widen the type arkregex infers.
For example, it infers `` `${number}` `` for `^(?!0)\\d$`, but `string` for `^[\\d--0]$`.

arkregex rejects set operations without TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report `regex()` calls if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?!\\d)\\w", "v");
regex("(?=\\d)\\w", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\w--\\d]", "v");
regex("(?!\\d)\\w");
```
