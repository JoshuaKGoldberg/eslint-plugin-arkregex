# no-trivially-nested-quantifier

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Quantifiers that are directly nested can be written as one.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:a{1,2})+");
regex("(?:a?)+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a+");
regex("a{6}");
```
