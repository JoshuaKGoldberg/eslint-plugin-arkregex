# no-useless-two-nums-quantifier

📝 Prefer `{n}` over `{n,n}`.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A quantifier with the same minimum and maximum can be written with one number.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{2,2}");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a{2}");
regex("a{2,3}");
```
