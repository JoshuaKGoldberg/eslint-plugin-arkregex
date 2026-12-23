# no-contradiction-with-assertion

📝 Disallow elements that contradict an assertion next to them.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports elements that can never match, or always do, because of an assertion next to them, such as the `-?` in `a\\b-?a`, which has to match because of the `\\b`.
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

regex("a\\b.");
regex("\\w\\b.");
```
