# no-missing-g-flag

📝 Disallow passing patterns without the `g` flag to `matchAll()` and `replaceAll()`.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

`matchAll()` and `replaceAll()` throw a `TypeError` if they're given a pattern without the `g` flag.
TypeScript doesn't report that, even though arkregex's types know the flags of patterns.

This rule checks patterns created in the same file.

## Invalid Code

```ts
import { regex } from "arkregex";

const digits = regex("\\d+");

value.matchAll(digits);
```

## Valid Code

```ts
import { regex } from "arkregex";

const digits = regex("\\d+", "g");

value.matchAll(digits);
```
