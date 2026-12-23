# no-useless-assertions

📝 Disallow assertions that always or never match.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports assertions that always match, or never do, because of what's around them.
An assertion that never matches is usually a mistake.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a\\bb");
regex("a(?!b)c");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a\\b");
regex("a(?!b)\\w");
```
