# optimal-quantifier-concatenation

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Quantifiers next to each other that match the same characters can be combined or simplified.
That's easier to read, and can reduce backtracking.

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
