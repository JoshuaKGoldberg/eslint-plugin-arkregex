# no-misleading-unicode-character

📝 Disallow multi-code-point characters in character classes and quantifiers.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Emoji and other characters that are made of multiple code units or code points are treated as separate characters in character classes and by quantifiers.
So `[👍]` without the `u` flag doesn't match 👍, only halves of it.

The `u` and `v` flags make patterns treat most of those as one character, so this rule doesn't report them with those flags.
arkregex still infers types for their halves in a character class, though, as in `regex("[👍👎]", "u")`.
The rule suggests alternatives such as `(?:👍|👎)`, which work with any flags.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[👍]");
regex("👍+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(?:👍|👎)");
regex("(?:👍)+");
```
