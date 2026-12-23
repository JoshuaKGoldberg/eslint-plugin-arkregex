# no-lazy-ends

📝 Disallow lazy quantifiers at the end of a pattern.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

A lazy quantifier at the end of a pattern always matches as little as it can.
So `a+?` is the same as `a`, and `a*?` only matches the empty string.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("ab+?").test(value);
regex("ab*?").test(value);
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("ab+").test(value);
regex("ab*?$").test(value);
```

## Options

- `ignorePartial` (default: `true`): Whether to ignore patterns that may only be used as part of another, because they're exported or their `source` is used.
