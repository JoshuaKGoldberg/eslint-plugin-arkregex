# no-useless-lazy

📝 Disallow lazy quantifiers where being lazy has no effect.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A lazy quantifier is the same as a greedy one if it can only match a fixed number of times, or if what's after it can't match its element.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{2}?");
regex("a+?b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a{2}");
regex("a+b");
regex("a+?a");
```
