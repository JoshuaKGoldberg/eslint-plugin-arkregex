# no-control-character

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Control characters are invisible and rarely intended.
This rule reports those that don't have their own escape, such as `\x1f`, and those that aren't written with it, such as `\x0a` instead of `\n`.

Some patterns do need them, such as ones that match ANSI escape codes, so you can disable the rule for those.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\x1f");
regex("\x0a");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\n");
regex("\t");
```
