# no-useless-quantifier

📝 Disallow quantifiers that can be removed.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports quantifiers that don't change anything, such as `{1}`, or that are on elements that only match the empty string.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{1}");
regex("(?:\\b)+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a");
regex("a{2}");
regex("\\b");
```
