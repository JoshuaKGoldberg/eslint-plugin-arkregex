# no-empty-alternative

📝 Disallow alternatives without elements.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

An empty alternative matches the empty string.
That can be written more clearly with `?`, and is often an accident.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a+|b+|");
regex("(?:a|b|)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(?:a+|b+)?");
regex("a+|b+");
```
