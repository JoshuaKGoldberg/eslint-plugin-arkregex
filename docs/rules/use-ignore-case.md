# use-ignore-case

📝 Prefer the `i` flag over listing both cases of letters.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

If a pattern has both cases of every letter, the `i` flag does the same and is easier to read.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[a-zA-Z]");
regex("[aA][bB]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[a-z]", "i");
regex("ab", "i");
```
