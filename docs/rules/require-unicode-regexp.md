# require-unicode-regexp

📝 Enforce the `u` or `v` flag, so that emoji and other characters aren't split in half.

💼 This rule is enabled in the 🔒 `strict` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Without the `u` or `v` flag, patterns match UTF-16 code units instead of characters.
Emoji and many other characters are made of two of those, so `^.$` doesn't match `"👍"`, and `[^a]` can match half of it.

The rule only fixes patterns that would still find the same matches, so not patterns that can match an empty string, which the `u` flag stops from matching inside surrogate pairs.

Without TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks), arkregex rejects more negated classes with the `u` flag, such as `[^\\n]`.
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report those patterns in `regex()` calls if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("^.$");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^.$", "u");
regex("^.$", "v");
```
