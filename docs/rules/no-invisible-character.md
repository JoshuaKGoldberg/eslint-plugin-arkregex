# no-invisible-character

📝 Disallow invisible characters that aren't escaped.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Invisible characters, such as non-breaking spaces, can't be told apart from spaces or from nothing at all.
The fix writes them as escapes.
It checks strings and templates, but not `String.raw` templates, where an escape would change the pattern, or line breaks in templates.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\xa0");
regex(" ");
```
