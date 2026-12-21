# prefer-regex

💼 This rule is enabled in the following configs: ✅ `recommended`, ☑️ `recommendedTypeChecked`.

🔧💡 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix) and manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

Reports regular expression literals, and calls to `RegExp()` and `new RegExp()` with patterns that are known.
arkregex's `regex()` creates the same `RegExp` objects at runtime, and infers types for what they match.

## Invalid Code

```ts
const version = /^v(\d+)$/;
```

```ts
const version = new RegExp("^v(\\d+)$");
```

## Valid Code

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d+)$");
```

Patterns that aren't known ahead of time aren't reported by default:

```ts
const matcher = new RegExp(value);
```

## Fixes

This rule only automatically fixes patterns whose uses are known not to rely on their types, as the README's [usage](../../README.md#usage) section describes.
Those include being given to the string methods `match()`, `matchAll()`, `replace()`, `replaceAll()`, `search()` and `split()`, calls to `.exec()` whose results are unused or only checked for `null`, and calls to `.test()` whose results are unused or that aren't given a variable to narrow.

Other patterns have a suggestion instead.
arkregex's `.test()` is a type predicate, so it can incorrectly narrow strings that don't match to `never`.
[`no-never-narrowing`](./no-never-narrowing.md) reports where that happens.

Some patterns don't have a fix or suggestion, such as if they:

- Contain comments
- Are built from multiple strings or from variables
- Contain escapes that are likely mistakes, such as `/\h/`, `/\p{L}/` without the `u` or `v` flag, or `new RegExp("\bword\b")`
- Are in a file without any imports or exports, as it might not be a module
- Are somewhere that the name `regex` already refers to something else

Patterns with the `i` flag or `(?i:)` and characters with cases that arkregex's types leave out, such as `ς` for `σ` or `SS` for `ß`, only have a suggestion.
So do patterns with the `u` or `v` flag where arkregex's types split emoji and other characters outside the Basic Multilingual Plane into halves: under a quantifier, as in `😀?`, or in a class it lists the characters of, as in `[😀😁]`.

Patterns that might be too complex for TypeScript to infer only have a suggestion.
These are patterns over 150 characters long, and patterns that can match or capture a great many different strings, as in `(?:mon|tue|wed|thu|fri|sat|sun)` repeated six times.
If you see `Type instantiation is excessively deep and possibly infinite`, use `regex.as()` with type arguments.

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks).
With [typed linting](https://typescript-eslint.io/getting-started/typed-linting), this rule doesn't report patterns `regex()` could take if it's off.
TypeScript 6 turns it on unless a tsconfig turns `strict` off.

## Unsupported Patterns

`regex()` doesn't accept some valid patterns, such as `/^a(?:$|,)+/`, that have a `^` or `$` in the middle.
This rule reports those with a message that suggests `regex.as()`, which takes types as type arguments instead of inferring them:

```ts
import { regex } from "arkregex";

const matcher = regex.as<`a${string}`>("^a(?:$|,)+");
```

## Options

### `checkDynamic`

Whether to also report `RegExp()` calls whose pattern or flags aren't known.
Defaults to `false`.

With `{ "checkDynamic": true }`, this is invalid:

```ts
const matcher = new RegExp(`^${prefix}`);
```

This is valid:

```ts
import { regex } from "arkregex";

const matcher = regex.as<`${typeof prefix}${string}`>(`^${prefix}`);
```

`regex.as()` only accepts strings, so use `.source` to copy another pattern: `regex.as(other.source, "g")`.

### `importSource`

Which package to import `regex` from in files that don't already import it: `"arkregex"` or `"arktype"`.
Defaults to `"arkregex"`.

Use `"arktype"` if your project only depends on `arktype`, which also exports `regex`.
This plugin supports version 3.0.2 or later of it.

## When Not To Use It

Lint rules from other plugins, such as [`eslint-plugin-regexp`](https://github.com/ota-meshi/eslint-plugin-regexp), don't check patterns given to `regex()`.
This plugin has its own versions of many of those rules, including [`no-super-linear-backtracking`](./no-super-linear-backtracking.md), which finds security issues.
If you rely on other rules for regular expressions that this plugin doesn't have, they may be more valuable to you than inferred types.
