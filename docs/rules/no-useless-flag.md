# no-useless-flag

📝 Disallow flags that have no effect.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Reports flags that don't change anything, such as `i` on a pattern without letters.
Those suggest that the pattern was meant to be different.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\w", "i");
regex("a.b", "m");
regex("a", "s");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a", "i");
regex("^a$", "m");
regex("a.b", "s");
```

## Options

- `ignore` (default: `[]`): Flags to not report, such as `["i"]`.
- `strictTypes` (default: `true`): Whether to only check calls like `value.split(pattern)` if `value` is known to be a string.
