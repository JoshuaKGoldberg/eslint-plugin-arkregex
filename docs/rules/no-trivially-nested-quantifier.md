# no-trivially-nested-quantifier

📝 Disallow nested quantifiers that can be written as one.

💼 This rule is enabled in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Quantifiers that are directly nested can be written as one.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:a{1,2})+");
regex("(?:a?)+");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a+");
regex("a{6}");
```

arkregex's types list each string that up to two repeats of a few characters or an alternation can match, and widen the rest of the string after that.
Nested quantifiers of those aren't reported, since merging them would make the types less precise:

```ts
import { regex } from "arkregex";

// "0000" | "0001" | ... | "1111", which [01]{4} would widen to `00${string}` | ...
regex("^(?:[01]{2}){2}$");
```
