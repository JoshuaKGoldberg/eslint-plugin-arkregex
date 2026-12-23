# no-empty-lookarounds-assertion

📝 Disallow empty lookaheads and lookbehinds.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

An empty lookahead or lookbehind always matches, or never does if it's negated.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("x(?=)");
regex("x(?!)");
regex("(?<=)x");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("x(?=y)");
regex("(?<!y)x");
```
