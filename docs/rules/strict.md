# strict

📝 Disallow syntax that's only allowed for backwards compatibility.

💼 This rule is enabled in the 🔒 `strict` config.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Without the `u` or `v` flag, JavaScript allows some syntax only for backwards compatibility with old websites.
This rule reports it, because it's easy to misread.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a]");
regex("{");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a\\]");
regex("\\{");
```
