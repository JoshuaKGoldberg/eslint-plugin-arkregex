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
- `regex("^(?:a+)+$")` can take exponential time to not match a string
- Parts of patterns can have no effect, or never match

Other plugins that lint regular expressions don't check the patterns given to `regex()`.
So this one includes its own versions of the rules from [eslint-plugin-regexp](https://github.com/ota-meshi/eslint-plugin-regexp) that make sense for arkregex.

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

The configs don't set a parser or which files they apply to.
To lint TypeScript files, include a parser for them, such as [typescript-eslint](https://typescript-eslint.io/getting-started)'s configs.

arkregex's types need TypeScript's [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks), which `strict` turns on.

Some rules need [typed linting](https://typescript-eslint.io/getting-started/typed-linting).
If you have that set up, use `recommendedTypeChecked` instead:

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

There's also a `stylistic` config, for rules that enforce the simplest or shortest way of writing patterns.
It can be used together with either of the others:

```ts
import arkregex from "eslint-plugin-arkregex";
import { defineConfig } from "eslint/config";

export default defineConfig([
	// (other plugins)
	arkregex.configs.recommended, // 👈
	arkregex.configs.stylistic, // 👈
]);
```

Lastly, a `strict` config has rules for safety that also report code that's often fine, such as patterns that are slow only for very long strings.
It's added in the same way as `stylistic`, with `arkregex.configs.strict`.

> This plugin requires ESLint >=9 and Node.js `^22.13.0 || ^24.11.0 || >=26.0.0`.
> `defineConfig` requires ESLint >=9.22.

It supports `regex` from `arkregex` 0.0.18 or later, and from `arktype` 3.0.2 or later.

Rules for patterns check the ones they can read statically, such as string literals and `const` strings.
They skip patterns whose flags they can't read, such as a `flags` parameter, since flags can change how a pattern is parsed and what it matches.

Fixes keep code that type-checks doing so.
Changing flags changes a regex's type, and some changes to patterns do too, as `[^\D]` to `\d` does.
Fixes only make those changes where every use of the regex is known not to rely on its type: reading members `RegExp` has such as `.source`, passing it to a string method such as `.replace()`, or not using it at all.
Calling `.exec()` on it is known not to as well where its result is unused or only checked for `null`, and so is calling `.test()` where its result is unused or it isn't given a variable to narrow.
Where what it matches doesn't change, the variables `.test()` narrows can be used too, along with what `.exec()` matches as a whole, and its groups where only the flags change.
With typed linting, passing it to a parameter that takes any `RegExp`, as Vitest's `toMatch()` does, is known not to rely on its type, and without it, any method named as a string method is taken to be one.
It can be held in `const`s and `let`s that aren't exported or assigned again, and in `#private` fields, that are only used in those ways.
Anywhere else, such as where it's exported, annotated, assigned, returned or stored in an object or a TypeScript `private` field, these fixes aren't made, though they're still reported.

With typed linting and [`strictNullChecks`](https://www.typescriptlang.org/tsconfig/#strictNullChecks) off, fixes don't add classes that arkregex rejects without it, and rules don't advise them.

### Rules

These are all set to `"error"` in the configs they're enabled in:

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
✅ Set in the `recommended` configuration.\
☑️ Set in the `recommendedTypeChecked` configuration.\
🔒 Set in the `strict` configuration.\
🎨 Set in the `stylistic` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).\
💡 Manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).\
💭 Requires [type information](https://typescript-eslint.io/linting/typed-linting).

| Name                                                                                       | Description                                                                                           | 💼    | 🔧  | 💡  | 💭  |
| :----------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- | :---- | :-- | :-- | :-- |
| [confusing-quantifier](docs/rules/confusing-quantifier.md)                                 | Disallow quantifiers that need a match, but whose element can be empty.                               | ✅ ☑️ |     |     |     |
| [match-any](docs/rules/match-any.md)                                                       | Enforce one way of writing a class that matches any character.                                        | 🎨    | 🔧  |     |     |
| [negation](docs/rules/negation.md)                                                         | Enforce negated escapes, such as `\D`, over negated classes.                                          | 🎨    | 🔧  |     |     |
| [no-as](docs/rules/no-as.md)                                                               | Disallow `regex.as()`, whose types aren't inferred from its pattern.                                  | 🔒    |     |     |     |
| [no-contradiction-with-assertion](docs/rules/no-contradiction-with-assertion.md)           | Disallow elements that contradict an assertion next to them.                                          | ✅ ☑️ |     | 💡  |     |
| [no-control-character](docs/rules/no-control-character.md)                                 | Disallow control characters that don't have their own escape.                                         | ✅ ☑️ |     | 💡  |     |
| [no-dupe-characters-character-class](docs/rules/no-dupe-characters-character-class.md)     | Disallow duplicate characters in character classes.                                                   | ✅ ☑️ | 🔧  |     |     |
| [no-dupe-disjunctions](docs/rules/no-dupe-disjunctions.md)                                 | Disallow alternatives that overlap with or duplicate other alternatives.                              | ✅ ☑️ |     | 💡  |     |
| [no-empty-alternative](docs/rules/no-empty-alternative.md)                                 | Disallow alternatives without elements.                                                               | ✅ ☑️ |     | 💡  |     |
| [no-empty-capturing-group](docs/rules/no-empty-capturing-group.md)                         | Disallow capturing groups that only capture empty strings.                                            | ✅ ☑️ |     |     |     |
| [no-empty-character-class](docs/rules/no-empty-character-class.md)                         | Disallow character classes that can't match anything.                                                 | ✅ ☑️ |     |     |     |
| [no-empty-group](docs/rules/no-empty-group.md)                                             | Disallow empty groups.                                                                                | ✅ ☑️ |     |     |     |
| [no-empty-lookarounds-assertion](docs/rules/no-empty-lookarounds-assertion.md)             | Disallow empty lookaheads and lookbehinds.                                                            | ✅ ☑️ |     |     |     |
| [no-empty-string-literal](docs/rules/no-empty-string-literal.md)                           | Disallow empty string literals in character classes.                                                  | ✅ ☑️ |     |     |     |
| [no-escape-backspace](docs/rules/no-escape-backspace.md)                                   | Disallow `[\b]`, which matches backspaces.                                                            | ✅ ☑️ |     | 💡  |     |
| [no-extra-lookaround-assertions](docs/rules/no-extra-lookaround-assertions.md)             | Disallow lookarounds that are unnecessarily nested.                                                   | 🎨    | 🔧  |     |     |
| [no-invalid-regex](docs/rules/no-invalid-regex.md)                                         | Disallow invalid patterns and flags in `regex()` and `regex.as()`.                                    | ✅ ☑️ |     |     |     |
| [no-invisible-character](docs/rules/no-invisible-character.md)                             | Disallow invisible characters that aren't escaped.                                                    | ✅ ☑️ | 🔧  |     |     |
| [no-lazy-ends](docs/rules/no-lazy-ends.md)                                                 | Disallow lazy quantifiers at the end of a pattern.                                                    | ✅ ☑️ |     | 💡  |     |
| [no-legacy-features](docs/rules/no-legacy-features.md)                                     | Disallow `.compile()` and static `RegExp` properties such as `RegExp.$1`.                             | ✅ ☑️ |     |     |     |
| [no-misleading-capturing-group](docs/rules/no-misleading-capturing-group.md)               | Disallow capturing groups that don't capture what they seem to.                                       | ✅ ☑️ |     | 💡  |     |
| [no-misleading-unicode-character](docs/rules/no-misleading-unicode-character.md)           | Disallow multi-code-point characters in character classes and quantifiers.                            | ✅ ☑️ |     | 💡  |     |
| [no-missing-g-flag](docs/rules/no-missing-g-flag.md)                                       | Disallow passing patterns without the `g` flag to `matchAll()` and `replaceAll()`.                    | ✅ ☑️ |     |     |     |
| [no-never-narrowing](docs/rules/no-never-narrowing.md)                                     | Disallow `.test()` narrowing strings that don't match to `never`.                                     | ☑️    |     | 💡  | 💭  |
| [no-obscure-range](docs/rules/no-obscure-range.md)                                         | Disallow character ranges that aren't obvious.                                                        | ✅ ☑️ |     |     |     |
| [no-optional-assertion](docs/rules/no-optional-assertion.md)                               | Disallow assertions that don't have to match.                                                         | ✅ ☑️ |     |     |     |
| [no-potentially-useless-backreference](docs/rules/no-potentially-useless-backreference.md) | Disallow backreferences to groups that might not have matched.                                        | ✅ ☑️ |     |     |     |
| [no-regex-spaces](docs/rules/no-regex-spaces.md)                                           | Disallow multiple spaces next to each other.                                                          | ✅ ☑️ | 🔧  |     |     |
| [no-runtime-infer](docs/rules/no-runtime-infer.md)                                         | Disallow using the type-only `infer` properties of patterns as values.                                | ☑️    |     |     | 💭  |
| [no-super-linear-backtracking](docs/rules/no-super-linear-backtracking.md)                 | Disallow quantifiers that can be exploited to cause exponential or polynomial backtracking.           | ✅ ☑️ |     | 💡  |     |
| [no-super-linear-move](docs/rules/no-super-linear-move.md)                                 | Disallow quantifiers that cause quadratic time while looking for where a match starts.                | 🔒    |     |     |     |
| [no-trivially-nested-assertion](docs/rules/no-trivially-nested-assertion.md)               | Disallow lookarounds that only contain another assertion.                                             | 🎨    | 🔧  |     |     |
| [no-trivially-nested-quantifier](docs/rules/no-trivially-nested-quantifier.md)             | Disallow nested quantifiers that can be written as one.                                               | 🎨    | 🔧  |     |     |
| [no-unescaped-boundaries](docs/rules/no-unescaped-boundaries.md)                           | Disallow `\b` string escapes, which are backspaces, where `\\b` word boundaries were likely intended. | ✅ ☑️ |     | 💡  |     |
| [no-untyped-as](docs/rules/no-untyped-as.md)                                               | Disallow `regex.as()` without type arguments on patterns that `regex()` can infer.                    | ✅ ☑️ |     | 💡  |     |
| [no-unused-capturing-group](docs/rules/no-unused-capturing-group.md)                       | Disallow capturing groups that are never used.                                                        | ✅ ☑️ |     | 💡  |     |
| [no-useless-assertions](docs/rules/no-useless-assertions.md)                               | Disallow assertions that always or never match.                                                       | ✅ ☑️ |     | 💡  |     |
| [no-useless-backreference](docs/rules/no-useless-backreference.md)                         | Disallow backreferences that always match the empty string.                                           | ✅ ☑️ |     |     |     |
| [no-useless-character-class](docs/rules/no-useless-character-class.md)                     | Disallow character classes with only one character.                                                   | 🎨    | 🔧  |     |     |
| [no-useless-dollar-replacements](docs/rules/no-useless-dollar-replacements.md)             | Disallow `$` replacements that refer to missing groups.                                               | ✅ ☑️ |     |     |     |
| [no-useless-escape](docs/rules/no-useless-escape.md)                                       | Disallow escapes that have no effect.                                                                 | 🎨    | 🔧  |     |     |
| [no-useless-flag](docs/rules/no-useless-flag.md)                                           | Disallow flags that have no effect.                                                                   | ✅ ☑️ | 🔧  |     |     |
| [no-useless-lazy](docs/rules/no-useless-lazy.md)                                           | Disallow lazy quantifiers where being lazy has no effect.                                             | 🎨    | 🔧  |     |     |
| [no-useless-non-capturing-group](docs/rules/no-useless-non-capturing-group.md)             | Disallow non-capturing groups that have no effect.                                                    | 🎨    | 🔧  |     |     |
| [no-useless-quantifier](docs/rules/no-useless-quantifier.md)                               | Disallow quantifiers that can be removed.                                                             | 🎨    | 🔧  | 💡  |     |
| [no-useless-range](docs/rules/no-useless-range.md)                                         | Disallow character ranges that match one or two characters.                                           | 🎨    | 🔧  |     |     |
| [no-useless-set-operand](docs/rules/no-useless-set-operand.md)                             | Disallow operands that have no effect in character class set operations.                              | 🎨    | 🔧  |     |     |
| [no-useless-string-literal](docs/rules/no-useless-string-literal.md)                       | Disallow single characters in `\q{}`.                                                                 | 🎨    | 🔧  |     |     |
| [no-useless-two-nums-quantifier](docs/rules/no-useless-two-nums-quantifier.md)             | Prefer `{n}` over `{n,n}`.                                                                            | 🎨    | 🔧  |     |     |
| [no-widening-annotations](docs/rules/no-widening-annotations.md)                           | Disallow type annotations that discard the types arkregex infers.                                     | ✅ ☑️ |     | 💡  |     |
| [no-zero-quantifier](docs/rules/no-zero-quantifier.md)                                     | Disallow quantifiers with a maximum of zero.                                                          | ✅ ☑️ |     | 💡  |     |
| [optimal-lookaround-quantifier](docs/rules/optimal-lookaround-quantifier.md)               | Disallow quantifiers at the edge of lookarounds that match more than they need to.                    | 🎨    |     | 💡  |     |
| [optimal-quantifier-concatenation](docs/rules/optimal-quantifier-concatenation.md)         | Enforce that quantifiers next to each other don't overlap.                                            | 🎨    |     | 💡  |     |
| [prefer-character-class](docs/rules/prefer-character-class.md)                             | Prefer character classes over alternatives of single characters.                                      | 🎨    | 🔧  |     |     |
| [prefer-d](docs/rules/prefer-d.md)                                                         | Prefer `\d` over `[0-9]`.                                                                             | 🎨    | 🔧  |     |     |
| [prefer-exec](docs/rules/prefer-exec.md)                                                   | Prefer `.exec()`, which arkregex types, over a string's `.match()`.                                   | ☑️    |     | 💡  | 💭  |
| [prefer-plus-quantifier](docs/rules/prefer-plus-quantifier.md)                             | Prefer `+` over `{1,}`.                                                                               | 🎨    | 🔧  |     |     |
| [prefer-predefined-assertion](docs/rules/prefer-predefined-assertion.md)                   | Prefer `\b`, `\B`, `^` and `$` over equivalent lookarounds.                                           | 🎨    | 🔧  |     |     |
| [prefer-question-quantifier](docs/rules/prefer-question-quantifier.md)                     | Prefer `?` over `{0,1}` and empty alternatives.                                                       | 🎨    | 🔧  |     |     |
| [prefer-regex](docs/rules/prefer-regex.md)                                                 | Prefer arkregex's `regex()` over native regular expressions.                                          | ✅ ☑️ | 🔧  | 💡  |     |
| [prefer-set-operation](docs/rules/prefer-set-operation.md)                                 | Prefer character class set operations over lookarounds.                                               | 🎨    |     | 💡  |     |
| [prefer-star-quantifier](docs/rules/prefer-star-quantifier.md)                             | Prefer `*` over `{0,}`.                                                                               | 🎨    | 🔧  |     |     |
| [prefer-w](docs/rules/prefer-w.md)                                                         | Prefer `\w` over equivalent character classes.                                                        | 🎨    | 🔧  |     |     |
| [require-unicode-regexp](docs/rules/require-unicode-regexp.md)                             | Enforce the `u` or `v` flag, so that emoji and other characters aren't split in half.                 | 🔒    | 🔧  |     |     |
| [simplify-set-operations](docs/rules/simplify-set-operations.md)                           | Enforce that character class set operations are written in the simplest way.                          | 🎨    | 🔧  |     |     |
| [sort-flags](docs/rules/sort-flags.md)                                                     | Enforce that flags are in alphabetical order.                                                         | 🎨    | 🔧  |     |     |
| [strict](docs/rules/strict.md)                                                             | Disallow syntax that's only allowed for backwards compatibility.                                      | 🔒    | 🔧  | 💡  |     |
| [use-ignore-case](docs/rules/use-ignore-case.md)                                           | Prefer the `i` flag over listing both cases of letters.                                               | 🎨    | 🔧  |     |     |
| [valid-as-types](docs/rules/valid-as-types.md)                                             | Enforce that the type arguments of `regex.as()` match its pattern and flags.                          | ✅ ☑️ |     |     |     |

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
