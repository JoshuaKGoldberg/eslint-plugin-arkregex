# prefer-range

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Characters next to each other in a character class are shorter as a range.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[abcd]");
regex("[0123]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[a-d]");
regex("[0-3]");
```

## Options

- `target` (default: `"alphanumeric"`): Which characters should be in ranges: `"alphanumeric"`, `"all"`, or an array of those and ranges such as `"α-ω"`.
