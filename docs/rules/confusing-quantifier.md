# confusing-quantifier

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

A quantifier like `+` says that there has to be at least one match.
That's misleading if its element can match an empty string, because then the whole quantifier can too.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(a?){5}");
regex("(?:a?b*|c+){4}");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a*");
regex("(a|b|c)+");
```
