# no-contradiction-with-assertion

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports elements that can never match because of an assertion next to them, such as a `\\b` between two letters.
Those are usually mistakes.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a\\b-?a");
regex("a\\b(a|-)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a\\b-a");
regex("a\\b-");
```
