# no-useless-string-literal

📝 Disallow single characters in `\q{}`.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A single character in `\\q{}` can be written as the character.
This only applies to patterns with the `v` flag.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\q{a}]", "v");
regex("[\\q{a|bc}]", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[a]", "v");
regex("[a\\q{bc}]", "v");
```
