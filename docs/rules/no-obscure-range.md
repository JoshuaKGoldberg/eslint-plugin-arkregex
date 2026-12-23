# no-obscure-range

📝 Disallow character ranges that aren't obvious.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

Reports character ranges whose characters aren't obvious, such as `[A-z]`, which also includes `[`, `\\`, `]`, `^`, `_` and `` ` ``.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("[A-z]");
regex("[!-$]");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("[A-Za-z]");
regex("[0-9]");
```

## Options

- `allowed` (default: `"alphanumeric"`): Which ranges are allowed: `"alphanumeric"`, `"all"`, or an array of those and ranges such as `"α-ω"`.
