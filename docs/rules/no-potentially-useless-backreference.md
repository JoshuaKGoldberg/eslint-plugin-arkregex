# no-potentially-useless-backreference

📝 Disallow backreferences to groups that might not have matched.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

A backreference to a group that didn't match anything always matches the empty string.
This rule reports backreferences to groups that only sometimes match before them.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("(?:(a)|b)\\1");
regex("(a)?b\\1");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("(a)b\\1");
regex("(?:(a)\\1|b)");
```
