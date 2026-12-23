# no-misleading-capturing-group

📝 Disallow capturing groups that don't capture what they seem to.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports capturing groups that capture less than it looks like, because a quantifier before them already matches the same characters.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\d+(\\d*)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\d+(a*)");
regex("(\\d+)");
```

## Options

- `reportBacktrackingEnds` (default: `true`): Whether to also report groups whose last quantifier gives up characters to what's after them.
