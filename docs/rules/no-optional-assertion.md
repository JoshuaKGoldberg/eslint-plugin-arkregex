# no-optional-assertion

📝 Disallow assertions that don't have to match.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

Reports assertions in an optional part of a pattern.
If an assertion doesn't match, the part is skipped, so the assertion has no effect.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:\\b|(?=a))?");
regex("(?:^)*a");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(?:\\ba)?");
```
