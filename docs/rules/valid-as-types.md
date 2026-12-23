# valid-as-types

📝 Enforce that the type arguments of `regex.as()` match its pattern and flags.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

<!-- end auto-generated rule header -->

TypeScript doesn't check that the type arguments given to `regex.as()` are correct for its pattern.
If they aren't, results such as `.exec()`'s will have incorrect types.

This rule reports type arguments with:

- `captures` that don't have the same length as the pattern's capturing groups
- `flags` that aren't the pattern's flags
- `names` that aren't the pattern's named groups

Types that are written elsewhere, such as `regex.as<string, Context>()`, aren't checked.
Neither are the types of strings, such as whether a group could match `"a"`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex.as<`v${number}`>("^v(\\d+)$");
```

```ts
import { regex } from "arkregex";

regex.as<`v${number}`, { captures: [`${number}`]; names: { minor: string } }>(
	"^v(?<major>\\d+)$",
);
```

```ts
import { regex } from "arkregex";

regex.as<"a" | "A">("^a$", "i");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex.as<`v${number}`, { captures: [`${number}`] }>("^v(\\d+)$");
```

```ts
import { regex } from "arkregex";

regex.as<
	`v${number}`,
	{ captures: [`${number}`]; names: { major: `${number}` } }
>("^v(?<major>\\d+)$");
```

```ts
import { regex } from "arkregex";

regex.as<"a" | "A", { flags: "i" }>("^a$", "i");
```
