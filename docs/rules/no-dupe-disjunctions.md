# no-dupe-disjunctions

📝 Disallow alternatives that overlap with or duplicate other alternatives.

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Alternatives that are already covered by an earlier one can never match, and are often typos.
Alternatives that overlap inside of a quantifier can cause exponential backtracking.

## Invalid Code

```ts
import { regex } from "arkregex";

regex("a|a");
regex("(?:a|ab|a)");
regex("^(?:a|a)+$");
```

## Valid Code

```ts
import { regex } from "arkregex";

regex("a|b");
regex("(?:a|ab)$");
```

## Options

- `report` (default: `"trivial"`): Which kinds of overlaps to report:
  - `"trivial"`: alternatives that have no effect, or that partially have no effect
  - `"interesting"`: also ones that are covered by a later alternative, as in `Foo|\\w+`
  - `"all"`: all overlaps
- `reportExponentialBacktracking` (default: `"potential"`): Whether to report overlaps that the `report` option excludes, if they cause exponential backtracking: `"none"`, `"certain"`, or `"potential"`.
- `reportUnreachable` (default: `"certain"`): Use `"potential"` to also report alternatives that can't be reached in patterns that may only be used as part of another.
