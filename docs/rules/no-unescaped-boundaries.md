# no-unescaped-boundaries

📝 Disallow `\b` string escapes, which are backspaces, where `\\b` word boundaries were likely intended.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Regular expression literals use `\b` to match word boundaries.
In strings, `"\b"` is a backspace character instead.
Patterns for `regex()` are strings, so they need to use `"\\b"`.

TypeScript and arkregex both allow `regex("\bword\b")`, but it will only match a word surrounded by backspaces.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\bword\b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\bword\\b");
```

`\b` always means a backspace inside of a character class, so this rule doesn't report `regex("[\b]")`, though [`no-control-character`](./no-control-character.md) does.
To match a backspace, use a `\x08` string escape, as in `regex("\x08")`.
