# prefer-question-quantifier

📝 Prefer `?` over `{0,1}` and empty alternatives.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

`?` is a shorter way of writing `{0,1}`, or of adding an empty alternative.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{0,1}");
regex("(?:abc|)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a?");
regex("(?:abc)?");
```
