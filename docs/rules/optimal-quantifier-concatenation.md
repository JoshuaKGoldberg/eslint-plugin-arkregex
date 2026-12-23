# optimal-quantifier-concatenation

📝 Enforce that quantifiers next to each other don't overlap.

💼 This rule is enabled in the 🎨 `stylistic` config.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Quantifiers next to each other that match the same characters can be combined or simplified.
That's easier to read, and can reduce backtracking.

Changes are suggestions rather than fixes, because they can widen the type arkregex infers.
For example, it infers `` `${number}${string}` `` for `^\\d\\d*$`, but `string` for `^\\d+$`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\w+\\d*");
regex("a+a*");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\w+\\s{4}");
regex("a+");
```

## Options

- `capturingGroups` (default: `"report"`): Use `"ignore"` to not report quantifiers whose change would affect what a group captures.
