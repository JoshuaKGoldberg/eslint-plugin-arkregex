# prefer-predefined-assertion

📝 Prefer `\b`, `\B`, `^` and `$` over equivalent lookarounds.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Some lookarounds do the same as `\\b`, `\\B`, `^` or `$`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\w(?!\\w)");
regex("(?<![\\s\\S])a");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\w\\b");
regex("^a");
```
