# prefer-w

📝 Prefer `\w` over equivalent character classes.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

`\\w` is a shorter way of writing `[A-Za-z0-9_]`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[0-9a-zA-Z_]");
regex("[^0-9a-zA-Z_]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\w");
regex("\\W");
```
