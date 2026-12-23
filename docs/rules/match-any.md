# match-any

📝 Enforce one way of writing a class that matches any character.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Enforces one way of writing a class that matches any character.
`.` doesn't match line breaks unless the pattern has the `s` flag.

Without TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks), arkregex only accepts `[^]` of these classes.
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report classes in `regex()` calls if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\S\\s]");
regex("[^]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\s\\S]");
regex(".", "s");
```

## Options

- `allows` (default: `["[\\s\\S]", "dotAll"]`): Which ways are allowed: `"[\\s\\S]"`, `"[\\S\\s]"`, `"[^]"` and `"dotAll"`.
  Fixes use the first one, unless it's `"dotAll"`, because that would need another flag.
