# no-as

📝 Disallow `regex.as()`, whose types aren't inferred from its pattern.

💼 This rule is enabled in the 🔒 `strict` config.

<!-- end auto-generated rule header -->

`regex.as()` creates a pattern without checking it or inferring its types.
Its types are whatever its type arguments say, so they can be wrong.

This rule reports all `regex.as()` calls.
Patterns that are too complex for TypeScript to infer, or that aren't known until runtime, do need it, so you can disable the rule for those.

These rules allow `regex.as()`, but report likely mistakes with it:

- [`no-untyped-as`](./no-untyped-as.md) reports calls without type arguments on patterns that `regex()` can infer
- [`valid-as-types`](./valid-as-types.md) reports type arguments that don't match the pattern

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report anything if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

regex.as("^a$");
regex.as<"a">("^a$");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^a$");
```
