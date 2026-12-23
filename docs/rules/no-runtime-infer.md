# no-runtime-infer

📝 Disallow using the type-only `infer` properties of patterns as values.

💼 This rule is enabled in the ☑️ `recommendedTypeChecked` config.

💭 This rule requires [type information](https://typescript-eslint.io/linting/typed-linting).

<!-- end auto-generated rule header -->

arkregex's patterns have properties for accessing their inferred types, such as `typeof pattern.infer`.
They only exist in types.
At runtime, they're `undefined`.

This rule reports using `infer`, `inferCaptures`, `inferExecArray` and `inferNamedCaptures` as values.

## Invalid Code

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d+)$");

console.log(version.infer);
```

## Valid Code

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d+)$");

type Version = typeof version.infer;
```

## When Not To Use It

Tests for types, such as those that use [`@ark/attest`](https://github.com/arktypeio/arktype/tree/main/ark/attest), use these properties as values on purpose.
Turn this rule off in those files.
