# no-useless-backreference

📝 Disallow backreferences that always match the empty string.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

Reports backreferences that always match the empty string.
That's the case if their group is after them, contains them, or is in another alternative.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:(a)|\\1b)");
regex("(a(?!(b))\\2)");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(a)\\1");
regex("(a|b)\\1");
```
