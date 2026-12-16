# no-regex-spaces

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

It's hard to see how many spaces there are when they're next to each other.
A quantifier makes it clear, and arkregex infers the same type for it.

This is the same as ESLint's [`no-regex-spaces`](https://eslint.org/docs/latest/rules/no-regex-spaces), which doesn't check patterns given to `regex()`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a   b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a b");
regex("a {3}b");
```
