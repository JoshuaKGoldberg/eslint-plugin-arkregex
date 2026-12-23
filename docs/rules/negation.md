# negation

📝 Enforce negated escapes, such as `\D`, over negated classes.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A class that only negates an escape, such as `[^\\d]`, can be written as the negated escape.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[^\\d]");
regex("[^\\W]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\D");
regex("\\w");
regex("[^\\d\\s]");
```
