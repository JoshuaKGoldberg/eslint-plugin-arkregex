# no-empty-character-class

📝 Disallow character classes that can't match anything.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

Reports character classes that can't match any character, so their pattern can't either.
arkregex's types report `[]` by themselves, but not classes like `[^\\s\\S]`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[^\\s\\S]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[^\\s]");
regex("[\\s\\S]");
```
