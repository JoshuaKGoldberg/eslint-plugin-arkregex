# no-empty-string-literal

📝 Disallow empty string literals in character classes.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

`\\q{}` in a character class matches the empty string, which is easy to miss.
This only applies to patterns with the `v` flag.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[\\q{}]", "v");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[\\q{abc}]", "v");
```
