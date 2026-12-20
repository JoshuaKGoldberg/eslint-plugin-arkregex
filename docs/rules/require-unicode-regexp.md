# require-unicode-regexp

💼 This rule is enabled in the 🔒 `strict` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Without the `u` or `v` flag, patterns match UTF-16 code units instead of characters.
Emoji and many other characters are made of two of those, so `^.$` doesn't match `"👍"`, and `[^a]` can match half of it.

The rule only fixes patterns that would still find the same matches, so not patterns that can match an empty string, which the `u` flag stops from matching inside surrogate pairs.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("^.$");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^.$", "u");
regex("^.$", "v");
```
