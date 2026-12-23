# sort-flags

📝 Enforce that flags are in alphabetical order.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Flags have the same meaning in any order, so this rule enforces that they're sorted.
arkregex accepts flags in any order too.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a", "mi");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^a", "im");
```
