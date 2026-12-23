# no-regex-spaces

📝 Disallow multiple spaces next to each other.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

It's hard to see how many spaces there are when they're next to each other.
A quantifier makes it clear, and arkregex infers the same type for it.

Like ESLint's [`no-regex-spaces`](https://eslint.org/docs/latest/rules/no-regex-spaces), it doesn't report spaces written as escapes such as `\x20`, which are easy to count.
ESLint's rule doesn't check patterns given to `regex()`.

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
