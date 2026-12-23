# prefer-d

📝 Prefer `\d` over `[0-9]`.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

`\\d` and `[0-9]` match the same characters in JavaScript, and arkregex infers the same type for them.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[0-9]");
regex("[^0-9]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("\\d");
regex("\\D");
```

## Options

- `insideCharacterClass` (default: `"ignore"`): Which to use in classes with other elements: `"d"`, `"range"`, or `"ignore"` to allow both.
