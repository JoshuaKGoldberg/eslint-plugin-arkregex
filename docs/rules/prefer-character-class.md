# prefer-character-class

📝 Prefer character classes over alternatives of single characters.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Alternatives that are each one character are shorter, and can be faster, as a character class.

arkregex rejects most character classes without TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report `regex()` calls if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a|b|c");
regex("(?:a|b|c)+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[abc]");
regex("a|b");
```

## Options

- `minAlternatives` (default: `3`): How many alternatives of one character there need to be to report them.
