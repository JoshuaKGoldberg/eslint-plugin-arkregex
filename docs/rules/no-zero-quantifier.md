# no-zero-quantifier

📝 Disallow quantifiers with a maximum of zero.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

An element that's quantified with `{0}` never matches anything, so both can be removed.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a{0}");
regex("a{0,0}");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a?");
regex("a{1}");
```
