# no-super-linear-backtracking

📝 Disallow quantifiers that can be exploited to cause exponential or polynomial backtracking.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports quantifiers that backtrack so much that they can take polynomial or exponential time to not match a string.
If others can choose the string, they can use that to make your program hang, which is called _ReDoS_.

The rule suggests an equivalent pattern if it can find one.
It doesn't for patterns with lazy quantifiers or groups such as `(?i:a)`, because the suggestion could match something else.

Patterns such as `\s+$` are slow for another reason, which [`no-super-linear-move`](./no-super-linear-move.md) reports.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("^(?:a+)+$");
regex("^\\s*(?:\\s*a)*$");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^a+$");
regex("^(?:a|b)+$");
```

## Options

- `report` (default: `"certain"`): Use `"potential"` to also report quantifiers that might only backtrack depending on how their pattern is used.
