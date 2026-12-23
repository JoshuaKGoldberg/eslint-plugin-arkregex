# no-trivially-nested-assertion

📝 Disallow lookarounds that only contain another assertion.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

A lookaround that only contains another assertion can be written as that assertion.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a(?=$)");
regex("(?!(?=a))b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a$");
regex("(?!a)\\w");
```
