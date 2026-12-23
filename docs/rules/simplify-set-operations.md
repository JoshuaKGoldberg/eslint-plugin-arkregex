# simplify-set-operations

📝 Enforce that character class set operations are written in the simplest way.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Set operations with negated classes can be written in a simpler way without them.
This only applies to patterns with the `v` flag.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[a&&[^b]]", "v");
regex("[[^a]&&[^b]]", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[a--b]", "v");
regex("[^ab]", "v");
```
