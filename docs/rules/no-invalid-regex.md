# no-invalid-regex

📝 Disallow invalid patterns and flags in `regex()` and `regex.as()`.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

arkregex's types find many mistakes in patterns, but not all of them.
Patterns they miss throw a `SyntaxError` when they're created.

This rule is like ESLint's [`no-invalid-regexp`](https://eslint.org/docs/latest/rules/no-invalid-regexp), which only checks `RegExp()`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\p{Nope}", "u");
```

```ts
import { regex } from "arkregex";

regex.as("(");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\p{Letter}", "u");
```

```ts
import { regex } from "arkregex";

regex.as<`${string}(${string}`>("\\(");
```
