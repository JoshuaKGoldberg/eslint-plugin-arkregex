# no-empty-capturing-group

📝 Disallow capturing groups that only capture empty strings.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

A group that can only capture an empty string, such as one that only contains an assertion, isn't useful.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a(\\b)");
regex("a($)|b");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(a)\\b");
regex("(a)$");
```
