# no-empty-group

📝 Disallow empty groups.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

An empty group has no effect on what a pattern matches.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a()");
regex("a(?:)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(a)");
regex("(?:a|b)c");
```
