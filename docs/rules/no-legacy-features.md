# no-legacy-features

📝 Disallow `.compile()` and static `RegExp` properties such as `RegExp.$1`.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

`pattern.compile()` changes what a pattern matches, but not the types that arkregex inferred for it.

Static properties such as `RegExp.$1` and `RegExp.lastMatch` have the results of whichever pattern last matched anywhere in the program.
arkregex doesn't type them.

## Invalid Code

```ts
import { regex } from "arkregex";

const pattern = regex("a");

pattern.compile("b");

const group = RegExp.$1;
```

## Valid Code

```ts
import { regex } from "arkregex";

const pattern = regex("a(b)");

const group = pattern.exec(value)?.[1];
```
