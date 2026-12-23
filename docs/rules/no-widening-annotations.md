# no-widening-annotations

📝 Disallow type annotations that discard the types arkregex infers.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

`regex()` infers types for its pattern.
Annotating a `const` variable as `RegExp`, or as `Regex` without type arguments, discards them.

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report anything if it's off.

## Invalid Code

```ts
import { regex } from "arkregex";

const version: RegExp = regex("^v(\\d)$");
```

```ts
import { regex, type Regex } from "arkregex";

const version: Regex = regex("^v(\\d)$");
```

## Valid Code

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d)$");
```

Exported variables aren't reported, as the annotation might be there to keep arkregex out of a package's public types:

```ts
import { regex } from "arkregex";

export const version: RegExp = regex("^v(\\d)$");
```

Removing an annotation changes the type of `.test()`, which can incorrectly narrow strings to `never`.
[`no-never-narrowing`](./no-never-narrowing.md) reports where that happens.
