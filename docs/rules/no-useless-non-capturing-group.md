# no-useless-non-capturing-group

📝 Disallow non-capturing groups that have no effect.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A non-capturing group without a quantifier or alternatives has no effect.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a(?:b)c");
regex("a(?:b)+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("abc");
regex("(?:ab)+");
regex("a(?:b|c)");
```

## Options

- `allowTop` (default: `"partial"`): Whether to allow groups around a whole pattern: `"always"`, `"never"`, or `"partial"` for patterns that may be used as part of another.
