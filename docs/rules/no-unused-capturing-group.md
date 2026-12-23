# no-unused-capturing-group

📝 Disallow capturing groups that are never used.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports capturing groups that aren't referenced by the pattern or the code that uses it.
They could be non-capturing, which makes it clearer which groups matter.

Patterns that this rule can't see all uses of, such as exported ones, are ignored.

## Invalid Code

```ts
import { regex } from "arkregex";

const pattern = regex("(\\d+)-\\d+");

pattern.test(value);
```

## Valid Code

```ts
import { regex } from "arkregex";

const pattern = regex("(\\d+)-\\d+");

const first = pattern.exec(value)?.[1];
const other = regex("(?:\\d+)-\\d+");

other.test(value);
```

## Options

- `allowNamed` (default: `false`): Whether to ignore named groups, which can be there to explain the pattern.
