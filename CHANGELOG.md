# Changelog

## [0.2.6](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.5...0.2.6) (2026-12-23)

### Bug Fixes

- report patterns with Unicode properties that refa doesn't know ([#61](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/61)) ([83719ce](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/83719ce0f427fb98cbb4591e4a3b33c001e94858)), closes [#60](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/60)

## [0.2.5](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.4...0.2.5) (2026-12-23)

### Bug Fixes

- don't change what classes match when removing letters in use-ignore-case ([#54](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/54)) ([3241975](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3241975414f9b70ca39472f17b41e93712a3f346)), closes [#53](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/53)

## [0.2.4](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.3...0.2.4) (2026-12-23)

### Bug Fixes

- don't treat optional assertions as always checked ([#49](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/49)) ([c9615c7](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/c9615c72d3831233bd78273faa5d493da05ae162)), closes [#48](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/48)
- escape what's left when removing one end of a range ([#45](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/45)) ([3e9c88e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3e9c88e160a32d6650a6e7d361f246d3b3b3bb28)), closes [#44](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/44)
- treat patterns that may have g or y as stateful in no-never-narrowing ([#52](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/52)) ([431999e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/431999ef4d3d4a80323f9cbf879b4601e9ca7e5d)), closes [#51](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/51)
- use all of Unicode for patterns with the v flag in no-super-linear-move ([#41](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/41)) ([9b79a7f](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/9b79a7f43aa1e5ffff4fb2ed7d3912d3907f611e)), closes [#40](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/40)

## [0.2.3](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.2...0.2.3) (2026-12-23)

### Bug Fixes

- account for optional groups skipping empty matches ([#33](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/33)) ([9c795c2](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/9c795c2e77edf5a35dfcc5e24d467f7100e6ce72)), closes [#32](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/32)
- check all of a lookaround before calling it useless ([#39](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/39)) ([c6e4e51](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/c6e4e51737f1c5edadde8e6b93b43a6ccf21c9f6)), closes [#38](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/38)
- don't turn classes into negated ones when removing operands ([#37](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/37)) ([368fddb](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/368fddbf0beaaaa3268ecf4254eb099d1ceaefd3)), closes [#36](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/36)
- handle merging empty character classes ([#35](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/35)) ([40a4114](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/40a4114bb048ebe23393c3129aa0c3195550335a)), closes [#34](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/34)

## [0.2.2](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.1...0.2.2) (2026-12-23)

### Bug Fixes

- analyze all patterns with the v flag ([#28](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/28)) ([3a8b828](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3a8b828c77a619c0a6f593f1ed7c5714212af0dd)), closes [#27](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/27), references [#24](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/24)
- compare what loops in patterns go back to ([#24](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/24)) ([287054d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/287054d778c69027a4e604cd8fb099c1bf582323)), closes [#23](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/23)
- don't treat characters in strings as matching by themselves ([#26](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/26)) ([0be22e6](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/0be22e6b45fded975f34fb0d2091903e476174dd)), closes [#25](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/25)
- only treat prefixes as covering alternatives that nothing comes after ([#22](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/22)) ([82d8b1d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/82d8b1da36e2eae975efbffa5741afdc903179ae)), closes [#21](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/21)

## [0.2.1](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.2.0...0.2.1) (2026-12-23)

### Bug Fixes

- don't treat callbacks as the functions that they're parameters of ([#18](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/18)) ([cd851b9](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/cd851b923c3e8d39a9840ddc2bae6a6cf608e4aa)), closes [#17](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/17)
- track uses of matches after they're copied ([#16](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/16)) ([3088169](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3088169790ec91d25489a265b9e684e2b9c7891c)), closes [#15](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/15)

## [0.2.0](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/compare/0.1.0...0.2.0) (2026-12-23)

### Features

- raise minimum ESLint version to 9.15 and remove unreachable code ([#10](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/10)) ([beded67](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/beded67e17135d0072de7d00f85dfa7ea6aa1991)), closes [#9](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/9)

## 0.1.0 (2026-12-23)

### Features

- add a strict config and more safety rules ([9003940](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/90039401d911a090bdf515c891f05c39258c321a))
- add rules for arkregex ([f2b06e9](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/f2b06e918a79a9a10af156bdce2ad3b6f36b3afa))
- add rules that check the contents of patterns ([402456a](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/402456acd55c0ac0fd3bd3c6a9df41936ba9ec02))
- add withArkregex() to have eslint-plugin-regexp check regex() patterns ([e1957fa](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/e1957fac18208e28055471265bc9786ac6c4fc0a))
- initialized repo ✨ ([a7eaaf3](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/a7eaaf3a510d6694d679c3bb411aa33d2d6c545b))
- initialized repo ✨ ([0e8956e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/0e8956ea41c1393c68986f802880b85dd063a647))

### Bug Fixes

- address findings from a first review of all rules ([af49a0b](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/af49a0b91c47f99b8e814846d2d78cae670c7346))
- address findings from a fourth review ([f502569](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/f502569f2a64696726fa9f05b924319cca6e2dd5))
- address findings from a second review ([641d4d8](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/641d4d8334efd889d5ac5d61ef0e4571100ad6c7))
- address findings from a third review ([addffc5](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/addffc5e53a63011a4007efb6df8aa2966770824))
- address the eighteenth review round's autofix findings ([7a51223](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/7a512234277cae21fa7a62b98a0cf3695666b4e2))
- address the eighteenth review round's broad findings ([1ed8068](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/1ed8068397e69c572c64eb78ec14ea6912c40901))
- address the eighth review round ([1f17d1b](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/1f17d1b6f253758ca108c7d8fe1152a1c0bea632))
- address the eleventh review round ([bc0c799](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/bc0c7992bd5abb6bf85432bd6d65eabec01b0459))
- address the fifteenth review round's autofix findings ([8fd367d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/8fd367d0a0a77cd95906de6802ce81d2fc95c36a))
- address the fifth review round ([0a8fb91](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/0a8fb910c1f6b2106600c9c32b934812fafdce2a))
- address the fourteenth review round ([5473100](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/547310019494fd507c33b333c633baee7b0b7cca))
- address the fourth review round ([78801c0](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/78801c06a9ec5fe3786263a7bb3cb8d36e659ae4))
- address the nineteenth review round's autofix findings ([3707259](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3707259817469b0f8b8c989d9ca241dd5f714cba))
- address the nineteenth review round's broad findings ([84cbe11](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/84cbe113f375de23bc579378cf8410323f0a1269))
- address the ninth review round ([783be25](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/783be2597fdbf1f382b2d619f16d31f57d7c4099))
- address the seventeenth review round's autofix findings ([bc98004](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/bc98004cf6073bea0e76daedba00521e2de9b339))
- address the seventeenth review round's broad findings ([d483e48](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/d483e48cdfece90514028e9cda5f67e9e1983189))
- address the seventh review round ([f09bb6b](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/f09bb6b13e1a1840964cb129d102213b78811db5))
- address the sixteenth review round ([2a21734](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/2a217348cce8cb1b28f50970021887280430e40e))
- address the sixth review round ([e8675d6](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/e8675d6f60ac456e9ae6d01edde968e8426da136))
- address the tenth review round ([c2ff87c](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/c2ff87c81764984b47e16bea8875aa00038b751a))
- address the third review round ([97f754d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/97f754d0278fc7c82db40e484b6596b4e1ca8ac9))
- address the thirteenth review round's autofix findings ([9e8301b](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/9e8301bfde8d55667b0e64de91870c9ca24b2acc))
- address the thirteenth review round's broad findings ([a49ee51](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/a49ee519638aa0e3d091bc4a8fdf8dc26676a584))
- address the thirtieth review round's findings ([5a6ea9d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/5a6ea9d7dbf914ae565de01f440d29faf9fa51fd))
- address the twelfth review round ([748738e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/748738eedcb4b3780257d12d348c34f28736a570))
- address the twentieth review round's findings ([1d4e125](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/1d4e125a29b65e00aba5a771aec1f4202db04e35))
- address the twenty-eighth review round's findings ([0a2239c](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/0a2239cc66fae29156e4cd4de2e292c591f5d695))
- address the twenty-fifth review round's findings ([112588d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/112588df84918a5c6dd1ff9858cad3283e4b3cf3))
- address the twenty-first review round's findings ([4b29ff5](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/4b29ff5a0648c6901ab3b6eb933519f7b91cf102))
- address the twenty-fourth review round's findings ([71d07e6](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/71d07e6a2308fb5ec14975e13151daaf65bafd49))
- address the twenty-ninth review round's broad findings ([19562bb](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/19562bbb517b8742590499f25c320351374f78b2))
- address the twenty-ninth review round's soundness findings ([723b74d](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/723b74d5a605d645afff78d4d379f0df63dc74b3))
- address the twenty-second review round's findings ([2505749](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/25057491ac45d95251157196bb134268d339b797))
- address the twenty-seventh review round's findings ([66e1194](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/66e1194b303447244498c386428cb9aed9c04754))
- address the twenty-sixth review round's findings ([1add534](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/1add5342d2521a9199513522324cb678abb34867))
- address the twenty-third review round's findings ([ba77614](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/ba776145eafe1e2f666a6f07f25eaaed1870f6b9))
- correct the newest rules after review ([2db4252](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/2db4252c4b3b408e84b30cc85bbef2fd3e48bad4))
- keep fixes correct with modifiers, escapes and type arguments ([2803f3c](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/2803f3cc031e65db1d22c99789da4dd714545596))
- keep matches in no-trivially-nested-quantifier ([19a21cc](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/19a21cc984a1d518946658216ec484bd26d4f566))
- keep what patterns match and their types when fixing ([8ef0e2c](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/8ef0e2c98cfe466db87101e0603003640d777d02))
- only change types where every use is known not to rely on them ([b0411a0](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/b0411a0a9c390d6884f620bcabd5e304826136ef))
- treat .exec() results' .input as typed by what patterns match ([#5](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/5)) ([c3fa44e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/c3fa44ecb87876084541c1037b9be4e95e19dda0)), closes [#4](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/issues/4)
- word prefer-regex's complex suggestion for every reason ([700dd5e](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/700dd5e897f82ee5384913a7992074d2cf9bb593))

### Reverts

- remove withArkregex() ([3956917](https://github.com/JoshuaKGoldberg/eslint-plugin-arkregex/commit/3956917828b8712c6b16e35112f90104ec6ef79d))
