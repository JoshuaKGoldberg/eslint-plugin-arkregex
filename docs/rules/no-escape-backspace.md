# no-escape-backspace

📝 Disallow `[\b]`, which matches backspaces.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

`[\\b]` matches a backspace, unlike `\\b`, which is a word boundary.
A `\x08` string escape is easier to understand.
arkregex's types don't accept a `\\x08` pattern escape outside a class, and widen a class with one to `string`.

See also [`no-unescaped-boundaries`](./no-unescaped-boundaries.md), which reports `\b` string escapes.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\b]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\b");
regex("\x08");
```
