# confusing-quantifier

📝 Disallow quantifiers that need a match, but whose element can be empty.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

A quantifier like `+` says that there has to be at least one match.
That's misleading if its element can match an empty string, because then the whole quantifier can too.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:a?){5}");
regex("(?:a?b*|c+){4}");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a*");
regex("(a|b|c)+");
```

When the element has a capturing group, as in `(a?){5}`, the rule doesn't propose a minimum of 0.
That would make the group's capture `undefined` when the quantifier matches nothing, which changes what `exec()` returns and arkregex's types for it.
