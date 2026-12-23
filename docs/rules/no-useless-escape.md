# no-useless-escape

📝 Disallow escapes that have no effect.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Reports escaped characters that mean the same without the backslash.
arkregex's types report most of those by themselves, but not in character classes.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\.]");
regex("[a\\=]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\.");
regex("[\\]]");
```
