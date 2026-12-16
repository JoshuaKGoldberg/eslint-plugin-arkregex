# prefer-set-operation

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A lookaround next to a character can be written as a set operation in one character class.
This only applies to patterns with the `v` flag.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?!\\d)\\w", "v");
regex("(?=\\d)\\w", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\w--\\d]", "v");
regex("(?!\\d)\\w");
```
