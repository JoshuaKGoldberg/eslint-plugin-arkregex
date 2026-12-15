<h1 align="center">eslint-plugin-arkregex</h1>

<p align="center">
	ESLint plugin for arkregex, the type-safe wrapper around RegExp.
	⛵
</p>

<p align="center">
	<!-- prettier-ignore-start -->
	<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
	<a href="#contributors" target="_blank"><img alt="👪 All Contributors: 1" src="https://img.shields.io/badge/%F0%9F%91%AA_all_contributors-1-21bb42.svg" /></a>
<!-- ALL-CONTRIBUTORS-BADGE:END -->
	<!-- prettier-ignore-end -->
	<a href="https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/blob/main/.github/CODE_OF_CONDUCT.md" target="_blank"><img alt="🤝 Code of Conduct: Kept" src="https://img.shields.io/badge/%F0%9F%A4%9D_code_of_conduct-kept-21bb42" /></a>
	<a href="https://codecov.io/gh/JoshuaKGoldberg/eslint-plugin-arkregex" target="_blank"><img alt="🧪 Coverage" src="https://img.shields.io/codecov/c/github/JoshuaKGoldberg/eslint-plugin-arkregex?label=%F0%9F%A7%AA%20coverage" /></a>
	<a href="https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/blob/main/LICENSE.md" target="_blank"><img alt="📝 License: MIT" src="https://img.shields.io/badge/%F0%9F%93%9D_license-MIT-21bb42.svg" /></a>
	<a href="http://npmjs.com/package/eslint-plugin-arkregex" target="_blank"><img alt="📦 npm version" src="https://img.shields.io/npm/v/eslint-plugin-arkregex?color=21bb42&label=%F0%9F%93%A6%20npm" /></a>
	<img alt="💪 TypeScript: Strict" src="https://img.shields.io/badge/%F0%9F%92%AA_typescript-strict-21bb42.svg" />
</p>

## What?

[arkregex](https://arktype.io/docs/blog/arkregex) is a replacement for `new RegExp()` that infers types for what patterns match:

```ts
import { regex } from "arkregex";

const version = regex("^v(\\d)$");

const major = version.exec("v1")?.[1];
//    ^? `${number}` | undefined
```

This plugin provides lint rules that help you move to it, and that catch mistakes its types don't.

## Why?

arkregex's types report many mistakes in patterns by themselves.
There are a few that they can't, or that they cause:

- `regex("\bword\b")` type checks, but matches backspaces instead of word boundaries
- `if (!pattern.test(value))` can narrow `value` to `never`
- `regex.as()` type arguments aren't checked against the pattern

## Usage

Add this plugin to the list of plugins in your [ESLint configuration file](https://eslint.org/docs/latest/use/configure/configuration-files):

```shell
npm i eslint-plugin-arkregex -D
```

```ts
import arkregex from "eslint-plugin-arkregex";
import { defineConfig } from "eslint/config";

export default defineConfig([
	// (other plugins)
	arkregex.configs.recommended, // 👈
]);
```

Some rules need [typed linting](https://typescript-eslint.io/getting-started/typed-linting).
If you have that set up, use `recommendedTypeChecked` instead to enable all rules:

```ts
import arkregex from "eslint-plugin-arkregex";
import { defineConfig } from "eslint/config";

export default defineConfig([
	// (other plugins)
	{
		extends: [arkregex.configs.recommendedTypeChecked], // 👈
		files: ["**/*.ts"],
	},
]);
```

> This plugin requires ESLint >=9 and Node.js `^22.13.0 || ^24.11.0 || >=26.0.0`.
> `defineConfig` requires ESLint >=9.22.

It supports `regex` from `arkregex` 0.0.18 or later, and from `arktype` 3.0.2 or later.

### `eslint-plugin-regexp`

[`eslint-plugin-regexp`](https://ota-meshi.github.io/eslint-plugin-regexp) finds many mistakes in regular expressions, including ones that are [vulnerable to denial of service attacks](https://ota-meshi.github.io/eslint-plugin-regexp/rules/no-super-linear-backtracking.html).
By itself, it only checks native regular expressions, not patterns given to `regex()`.

If you use it, wrap it in `withArkregex()` to have its rules check both:

```ts
import arkregex, { withArkregex } from "eslint-plugin-arkregex";
import * as regexp from "eslint-plugin-regexp";
import { defineConfig } from "eslint/config";

export default defineConfig([
	// (other plugins)
	arkregex.configs.recommended,
	withArkregex(regexp).configs["flat/recommended"], // 👈
]);
```

Its rules keep their names and options.
If you add the plugin to `plugins` yourself, use `withArkregex(regexp)` there too.

- `regexp/no-invalid-regexp` and `regexp/no-missing-g-flag` still only check native regular expressions, as this plugin has [`no-invalid-regex`](docs/rules/no-invalid-regex.md) and [`no-missing-g-flag`](docs/rules/no-missing-g-flag.md)
- Patterns in `regex.as()` calls with types for groups or flags are reported but not automatically fixed, as fixes don't update types
- Some fixes can result in patterns that `regex()` has type errors for, such as changing `(?=$)` to a `$` in the middle of a pattern, or adding a `v` flag

### Rules

These are all set to `"error"` in the configs they're enabled in:

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
✅ Set in the `recommended` configuration.\
☑️ Set in the `recommendedTypeChecked` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).\
💡 Manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).\
💭 Requires [type information](https://typescript-eslint.io/linting/typed-linting).

| Name                                                             | Description                                                                                           | 💼    | 🔧  | 💡  | 💭  |
| :--------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- | :---- | :-- | :-- | :-- |
| [no-invalid-regex](docs/rules/no-invalid-regex.md)               | Disallow invalid patterns and flags in `regex()` and `regex.as()`.                                    | ✅ ☑️ |     |     |     |
| [no-missing-g-flag](docs/rules/no-missing-g-flag.md)             | Disallow passing patterns without the `g` flag to `matchAll()` and `replaceAll()`.                    | ✅ ☑️ |     |     |     |
| [no-never-narrowing](docs/rules/no-never-narrowing.md)           | Disallow `.test()` narrowing strings that don't match to `never`.                                     | ☑️    |     | 💡  | 💭  |
| [no-runtime-infer](docs/rules/no-runtime-infer.md)               | Disallow using the type-only `infer` properties of patterns as values.                                | ☑️    |     |     | 💭  |
| [no-unescaped-boundaries](docs/rules/no-unescaped-boundaries.md) | Disallow `\b` string escapes, which are backspaces, where `\\b` word boundaries were likely intended. | ✅ ☑️ |     | 💡  |     |
| [no-untyped-as](docs/rules/no-untyped-as.md)                     | Disallow `regex.as()` without type arguments on patterns that `regex()` can infer.                    | ✅ ☑️ |     | 💡  |     |
| [no-widening-annotations](docs/rules/no-widening-annotations.md) | Disallow type annotations that discard the types arkregex infers.                                     | ✅ ☑️ |     | 💡  |     |
| [prefer-exec](docs/rules/prefer-exec.md)                         | Prefer `.exec()`, which arkregex types, over a string's `.match()`.                                   | ☑️    |     | 💡  | 💭  |
| [prefer-regex](docs/rules/prefer-regex.md)                       | Prefer arkregex's `regex()` over native regular expressions.                                          | ✅ ☑️ | 🔧  | 💡  |     |
| [valid-as-types](docs/rules/valid-as-types.md)                   | Enforce that the type arguments of `regex.as()` match its pattern and flags.                          | ✅ ☑️ |     |     |     |

<!-- end auto-generated rules list -->

## Development

See [`.github/CONTRIBUTING.md`](./.github/CONTRIBUTING.md), then [`.github/DEVELOPMENT.md`](./.github/DEVELOPMENT.md).
Thanks! ⛵

## Contributors

<!-- spellchecker: disable -->
<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="http://www.joshuakgoldberg.com"><img src="https://avatars.githubusercontent.com/u/3335181?v=4&size=100" width="100px" height="100px" alt="Josh Goldberg"/><br /><sub><b>Josh Goldberg</b></sub></a><br /><a href="https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commits?author=JoshuaKGoldberg" title="Code">💻</a> <a href="#content-JoshuaKGoldberg" title="Content">🖋</a> <a href="https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commits?author=JoshuaKGoldberg" title="Documentation">📖</a> <a href="#ideas-JoshuaKGoldberg" title="Ideas, Planning, & Feedback">🤔</a> <a href="#infra-JoshuaKGoldberg" title="Infrastructure (Hosting, Build-Tools, etc)">🚇</a> <a href="#maintenance-JoshuaKGoldberg" title="Maintenance">🚧</a> <a href="#projectManagement-JoshuaKGoldberg" title="Project Management">📆</a> <a href="#tool-JoshuaKGoldberg" title="Tools">🔧</a></td>
    </tr>
  </tbody>
</table>

<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->
<!-- spellchecker: enable -->

> 💝 This package was templated with [`create-typescript-app`](https://github.com/JoshuaKGoldberg/create-typescript-app) using the [Bingo framework](https://create.bingo).
