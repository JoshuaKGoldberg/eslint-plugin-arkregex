# no-misleading-unicode-character

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Emoji and other characters that are made of multiple code units or code points are treated as separate characters in character classes and by quantifiers.
So `[👍]` without the `u` flag doesn't match 👍, only halves of it.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[👍]");
regex("👍+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[👍]", "u");
regex("(?:👍)+");
```
