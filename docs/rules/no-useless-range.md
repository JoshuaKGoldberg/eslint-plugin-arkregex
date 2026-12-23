# no-useless-range

📝 Disallow character ranges that match one or two characters.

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

arkregex's types list the cases of the first six characters for the `i` flag, but not of ranges.
So ranges of cased characters with `i` aren't reported in patterns with more than six, where the change would make the types less precise:

```ts
import { regex } from "arkregex";

regex("^[c-c]ase-sensitive$", "i");
```
