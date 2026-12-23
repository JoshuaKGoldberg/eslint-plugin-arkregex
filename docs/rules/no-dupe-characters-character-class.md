# no-dupe-characters-character-class

📝 Disallow duplicate characters in character classes.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A character that's in a class twice has no effect the second time, and is often a typo.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\(\\)(]");
regex("[a-z\\s\\w]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\(\\)]");
regex("[\\w\\s]");
```
