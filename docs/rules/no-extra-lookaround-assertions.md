# no-extra-lookaround-assertions

📝 Disallow lookarounds that are unnecessarily nested.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A lookaround at the end of another one can be merged into it.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a(?=b(?=c))");
regex("(?<=(?<=a)b)c");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a(?=bc)");
regex("(?<=ab)c");
```
