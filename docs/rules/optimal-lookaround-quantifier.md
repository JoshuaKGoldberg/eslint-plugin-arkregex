# optimal-lookaround-quantifier

📝 Disallow quantifiers at the edge of lookarounds that match more than they need to.

💼 This rule is enabled in the 🎨 `stylistic` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

A quantifier at the end of a lookahead, or the start of a lookbehind, only needs to match as little as it can.
Matching more has no effect on whether the lookaround matches.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?=ba*)");
regex("(?<!a+b)c");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(?=b)");
regex("(?<!ab)c");
```
