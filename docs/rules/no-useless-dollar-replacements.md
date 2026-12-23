# no-useless-dollar-replacements

📝 Disallow `$` replacements that refer to missing groups.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

Reports `$1` and `$<name>` in replacement strings if the pattern doesn't have that group.
They'd be inserted as they are, or replaced with nothing.

## Invalid Code

```ts
import { regex } from "arkregex";

"John Smith".replace(regex("(\\w+)\\s(\\w+)"), "$3, $1");
```

## Valid Code

```ts
import { regex } from "arkregex";

"John Smith".replace(regex("(\\w+)\\s(\\w+)"), "$2, $1");
```
