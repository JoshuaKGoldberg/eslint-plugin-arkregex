# no-useless-character-class

📝 Disallow character classes with only one character.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A character class with only one character can be written as the character.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a[b]c");
regex("[\\d]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("abc");
regex("\\d");
regex("[ab]");
```

## Options

- `ignores` (default: `["="]`): Characters that are allowed to be the only one in a class.
