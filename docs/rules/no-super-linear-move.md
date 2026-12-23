# no-super-linear-move

📝 Disallow quantifiers that cause quadratic time while looking for where a match starts.

💼 This rule is enabled in the 🔒 `strict` config.

<!-- end auto-generated rule header -->

Reports quantifiers that make a pattern take quadratic time to find out that it doesn't match.
That happens because the pattern is tried again from each position in the string, and the quantifier scans the rest of the string each time.
For example, the pattern `\s+$` is slow for a string with many spaces in the middle.

If others can choose the string and it can be long, they can use that to slow down your program.
[`no-super-linear-backtracking`](./no-super-linear-backtracking.md) reports quantifiers that are slow at a single position, which is often much worse.

This rule is in the `strict` config because many common patterns are quadratic, and that doesn't matter for strings that can't be long.
To fix a report, limit the length of the string, start the pattern with `^`, or use string methods such as `trimEnd()`.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("\\s+$").test(value);
regex("a.*b").test(value);
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("^\\s+").test(value);
regex("^a.*b").test(value);
```

## Options

- `ignorePartial` (default: `true`): Whether to ignore patterns that may only be used as part of another.
- `ignoreSticky` (default: `true`): Whether to ignore patterns with the `y` flag, which only match at one position.
- `report` (default: `"certain"`): Use `"potential"` to also report quantifiers that might only be slow depending on how their pattern is used.
