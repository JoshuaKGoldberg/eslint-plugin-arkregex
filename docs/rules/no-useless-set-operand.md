# no-useless-set-operand

📝 Disallow operands that have no effect in character class set operations.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Reports operands of `&&` and `--` in character classes that have no effect, or that make the class empty.
This only applies to patterns with the `v` flag.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\w--\\s]", "v");
regex("[\\w&&\\d]", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\w--\\d]", "v");
regex("[\\w&&\\p{L}]", "v");
```
