# prefer-star-quantifier

📝 Prefer `*` over `{0,}`.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

`*` is a shorter way of writing `{0,}`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{0,}");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a*");
```
