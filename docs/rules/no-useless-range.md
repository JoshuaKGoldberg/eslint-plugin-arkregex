# no-useless-range

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A range of one character can be written as the character, and one of two as both of them.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[a-a]");
regex("[a-b]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[a]");
regex("[ab]");
regex("[a-c]");
```
