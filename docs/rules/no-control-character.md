# no-control-character

📝 Disallow control characters that don't have their own escape.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Control characters are invisible and rarely intended.
This rule reports those that don't have their own escape, such as `\x1f`, and those that aren't written with it, such as `\x0a` instead of `\n`.
That includes escapes in the pattern such as `\\cA` and, without the `u` or `v` flag, octal escapes such as `\\01`.
A backspace written as a string escape, `\x08`, is fine.
[`no-escape-backspace`](./no-escape-backspace.md) reports `[\\b]`.

Some patterns do need them, such as ones that match ANSI escape codes, so you can disable the rule for those.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\x1f");
regex("\x0a");
regex("\\cA");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\n");
regex("\t");
regex("\x08");
```
