# @dvashim/biome-config

## 1.26.0

### Minor Changes

- [#261](https://github.com/dvashim/biome-config/pull/261) [`fdb660c`](https://github.com/dvashim/biome-config/commit/fdb660c3ab44c87e6baf8a9997faca445cb94976) - Stop reporting YAML lists written as `[a, b]`
  
  - **YAML now follows Biome's default style:** `[a, b]` for lists and `{ a: 1 }` for maps. All six presets set `formatter.bracketSpacing: true`, which added spaces inside lists, so `biome check` failed on lines such as `branches: [main]`. The presets no longer set it.
  - **If your YAML was already formatted with these presets, run `biome check --write` once.** Lists written as `[ a, b ]` are now reported, in YAML files and in the front matter and YAML code blocks of Markdown files.
  - **To keep `[ a, b ]`,** add `"formatter": { "bracketSpacing": true }` to your own `biome.json`.
  - **Maps without spaces, such as `{a: 1}`, are still reported,** because Biome's default puts spaces there.
  
  No other language is formatted differently, and no rule changes.

## 1.25.0

### Minor Changes

- [#259](https://github.com/dvashim/biome-config/pull/259) [`7130c54`](https://github.com/dvashim/biome-config/commit/7130c547e817e931a03fcd619984c764178b47e0) - Add an `init` command that sets up a project with a preset chosen from a menu
  
  - **Run `npx @dvashim/biome-config@latest init` in your project's folder.** It asks which preset you want, installs it with the Biome release it targets, and writes `biome.json`. It can also add `check`, `fix`, and `format` scripts to `package.json`. It shows the full plan first and changes nothing until you confirm.
  - **It uses what your project already has.**
    - It suggests `react-balanced` if your project depends on React, and `recommended` otherwise.
    - It installs with your project's package manager: npm, pnpm, yarn, or bun.
    - In a monorepo package, it adds `"root": false` and reuses presets installed in a parent folder.
    - In a subfolder of a Git repository, it sets `vcs.root`, without which the presets don't load or don't follow the repository's ignore rules.
  - **It says what it can't set up for you.** The plan names package configs that need `"root": false` before Biome starts, and a package's own Biome version if it doesn't match the presets. Under Yarn's Plug'n'Play, `init` stops before changing anything.
  - **It never merges into an existing Biome config.** You can replace the file, or keep it and get the lines to add.
  - **It works without a terminal.** `--yes`, `--preset`, `--force`, `--no-install`, and `--no-scripts` answer the questions in CI and for coding agents.
  - **The README now covers two setups that don't load on their own:** a project in a subfolder of a Git repository, which needs `vcs.root`, and Yarn's Plug'n'Play, which needs `nodeLinker: node-modules`.
  
  No preset changes, and the package still has no runtime dependencies. If you don't use `init`, nothing is different.

## 1.24.0

### Minor Changes

- [#255](https://github.com/dvashim/biome-config/pull/255) [`f108406`](https://github.com/dvashim/biome-config/commit/f108406d5854e7cf6c10626bb7f121deb50ded99) - Target Biome 2.6.12: add 14 nursery rules and drop `noArrayForEach`, which Biome removed
  
  - **`react-strict` and `react-balanced` now need Biome 2.6.12.** They list 14 rules that 2.6.11 doesn't have, so there they stop with `Found an unknown key` before checking anything. Release 1.23.1 stops the same way on 2.6.12, because it lists `noArrayForEach`. Update `@biomejs/biome` together with this package. `recommended`, `react-recommended`, and both `-stable` variants change no rule and load on either version. On 2.6.11 they print a notice that the schema version differs, which fails nothing.
  - **`noArrayForEach` is gone.** Biome removed it in favor of `noForEach`, which both presets already list at `warn`.
    - If your own `biome.json` names `noArrayForEach`, Biome 2.6.12 rejects it with the same error. Delete the entry. `biome migrate --write` renames it to `noForEach` instead and keeps its level, so an `"off"` would turn `noForEach` off too.
    - `react-strict` no longer reports `forEach` calls that use the index, such as `items.forEach((item, index) => …)`. `noForEach` allows them and has no option to report them.
  - **14 nursery rules**, all at `warn` in `react-strict`. Each was run against fixtures under 2.6.12.
    - JavaScript and TypeScript: `noDeclarationsBeforeEarlyExit`, `noDuplicateLogicalOperands`, `noExcessiveNestedCalls`, `noMisleadingLineBreaks`, `noMismatchedAccessorTypes` and `noMismatchedArraySpreadFallback`.
    - Type-aware: `noArrayReverse` and `useAsyncPromiseFunction`.
    - JSX and HTML: `useFormMethod` and `useSvgViewBox`.
    - Playwright: `usePlaywrightWebFirstAssertions`. It needs an import from `@playwright/test`, so other projects get no reports.
    - GitHub Actions: `useGithubActionsWorkflowJobName`, `useGithubActionsWorkflowName` and `useGithubActionsWorkflowStepName`. They check the files in `.github/workflows`, not composite actions.
  
    Worth knowing before you upgrade, in both presets:
    - `noMisleadingLineBreaks` reports a line that starts with `(`, `[`, a template literal, or a regular expression, and so continues the line before it. The formatter joins such lines, and `biome check --write` formats before it reports, so it never shows them. Run `biome check` without `--write` to see them.
    - `noDuplicateLogicalOperands` has a safe fix, so `biome check --write` turns `isReady && isReady` into `isReady`.
    - `noArrayReverse` allows `list.reverse()` as a statement of its own. Elsewhere, it suggests `toReversed()`.
    - `useSvgViewBox` also reports `<svg><use href="/sprite.svg#check" /></svg>`, where the sprite's symbol can carry the `viewBox` instead.
  - **6 of them are relaxed in `react-balanced`**. The other 8 stay at `warn`.
    - `noDeclarationsBeforeEarlyExit` → **off**: it reports a variable declared above an early return and used only below it. Where a declaration sits is a style choice.
    - `noExcessiveNestedCalls` → **off**: at its default `max: 3`, it reports ordinary nested schemas, such as those built with Zod.
    - `useAsyncPromiseFunction` → **off**: it reports thin wrappers such as `(url) => fetch(url)`, and it clashes with `useAwait` (see the next item).
    - `useFormMethod` → **off**: it requires an attribute that React 19 logs an error about on some forms (see the next item).
    - `useGithubActionsWorkflowJobName` → **off**: without a name, GitHub shows the job's ID. Adding one renames the job's check on pull requests.
    - `useGithubActionsWorkflowStepName` → **off**: it reports every step without a `name`, such as `uses: actions/checkout@v4`, which GitHub already labels by its action or command.
  - **Watch two rules in `react-strict`.**
    - `useFormMethod` reports `<form action={save}>`, where `save` is a function. React sets the method of such a form itself and logs an error if you add one, so no edit satisfies both. If you use form actions, turn the rule off by category: `"nursery": { "useFormMethod": "off" }`.
    - `useAsyncPromiseFunction` and `useAwait` clash on a function whose body is `{ return fetch(url) }`. The first reports it without `async`, and the second with it. `return await fetch(url)` satisfies both, and so does the arrow function `async (url) => fetch(url)`.
  - **Excluded: 2 new rules.** `noSolidEarlyReturn` serves only Solid, and `useVueExpose` only Vue.
  - **Counts.** `react-strict` and `react-balanced` go from 491 to 504 explicit rules (nursery 263 → 276), and balanced relaxations go from 68 to 73. Every change is in `nursery`, so the `-stable` variants keep their 228 rules.
  - **The README names one Biome version, 2.6.12, instead of `2.6.11+`.** Biome can remove a nursery rule in a patch release, as it did here, so a later version may not load `react-strict` or `react-balanced`.
  - **Inherited from Biome, through recommended rules, so every preset.**
    - `biome check --write` no longer applies the fix of `useShorthandFunctionType`. It is now unsafe, because turning an interface into a `type` alias breaks declaration merging.
    - More reports in SCSS: `noDuplicateProperties` and `noDuplicateCustomProperties` check mixin bodies and top-level `@include` blocks. The first also counts `border-radius` and a `radius` nested in `border` as the same property.
    - Fewer reports from:
      - `noAutofocus`, on `<dialog>` and on elements with `popover`;
      - `noUselessEscapeInString`, on `\#{` in SCSS and on `<\/script>`;
      - `noInvalidDirectionInLinearGradient`, on directions it can't know, such as `var(--top)`;
      - `noSuspiciousSemicolonInJsx`, inside `<script>` and `<style>`;
      - `noDuplicateProperties`, on repeated `composes` declarations.
    - In Vue, Svelte, and Astro files:
      - `useIframeTitle`, `useValidAnchor`, and `useMediaCaption` skip elements with a spread attribute that can supply what is missing. So does `useButtonType`, which only `recommended` and `react-recommended` leave on;
      - `useHeadingContent` and `useAnchorContent` accept a `<slot>`, and the second counts a component with a closing tag as content.
    - In Svelte files:
      - `noUnusedVariables` and `noUnusedImports` follow block scope, so they report an import that an `{#each}` name shadows. In components with legacy syntax, such as `export let`, they report nothing;
      - `useConst` reports a `let` that neither the script nor the template reassigns;
      - `noDuplicateAttributes` accepts several `on:` directives for one event, and `noGlobalAssign` accepts a name that the module script declares.
  - **Inherited from Biome, through the parser, formatter, and fixes, so every preset.**
    - Svelte and Astro, because these presets enable full HTML support: four formatting fixes, `{#await}` patterns, and valid components that used to fail to parse.
    - JavaScript: `delete (a, b)` now parses.
    - Fixes applied in bulk leave code under a `biome-ignore` comment alone, in Vue, Svelte, and Astro files and in code embedded in JavaScript and Markdown.
    - In editors, formatting a selection in an HTML, Vue, Svelte, or Astro file no longer causes an internal error.
    - Diagnostics use less memory.
  - **Inherited from Biome, through opt-in rules these presets list.**
    - `react-strict`, `react-balanced`, and both `-stable` variants:
      - `noUndeclaredVariables` reports `$store` in a Svelte `<script module>` and in `.svelte.js` and `.svelte.ts` files;
      - `useNamingConvention` offers no fix for a name that the component's template uses;
      - `useIframeSandbox` skips elements with a spread attribute in Vue, Svelte, and Astro files.
    - `react-strict` and `react-balanced` only: `noUnusedClasses` checks classes built with an SCSS `&` suffix, such as `&__element`, and `useControlLabel` accepts a `<slot>`.

## 1.23.1

### Patch Changes

- [#251](https://github.com/dvashim/biome-config/pull/251) [`1d276c9`](https://github.com/dvashim/biome-config/commit/1d276c9403e035b0830d7a83f9e9c5c94e5a7548) - Rework the README and correct its setup instructions
  
  - **Documentation only.** No preset changed, so the diagnostics you receive stay the same.
  - **Migrating from ESLint.** `biome migrate eslint` adds `"preset": "none"` to your `biome.json`, which turns off the recommended rules every preset builds on. The README now tells you to delete that line. If you followed the old steps, check your config for it.
  - **Migrating from Prettier.** `biome migrate prettier` writes every formatter option, so it overrides the preset's formatting. The README now presents it as optional.
  - **Monorepos.** A nested config needs `"root": false`. The README left it out, and Biome stops with `Found a nested root configuration` without it.
  - **Excluding files.** Your own `files.includes` replaces the preset's list, so with a React preset keep `"!!**/dist"` in it.
  - **Installing.** The commands now save exact versions, as Biome recommends. Update Biome and this package together, because the presets can fail to load in a Biome version they weren't written for.
  - **New answers.** How to make warnings fail CI, and what to do when Biome can't find an ignore file or reports an unknown key.
  - **Assist table.** It listed `actions.recommended: true`. The presets set `actions.preset: "recommended"`, the field that replaced it.
  - **Diagram.** The Configurations section now has a Sankey diagram of the rule sets that feed each preset.
  - **Easier to scan.** Long reference tables are collapsed, and the rule descriptions no longer repeat release history.

## 1.23.0

### Minor Changes

- [#245](https://github.com/dvashim/biome-config/pull/245) [`98f43d7`](https://github.com/dvashim/biome-config/commit/98f43d737bb079a82f453918455af90f3fecd51f) - Target Biome 2.6.11: add 108 nursery rules, 106 of them new in Biome 2.6.7–2.6.11, and bring YAML rules into scope
  
  - **`react-strict` and `react-balanced` now require Biome 2.6.11 or later.** They list rules that only 2.6.11 declares. Under any earlier 2.6 release they stop with `Found an unknown key` before checking anything: 8 unknown keys under 2.6.10, and 106 under 2.6.6. Upgrade `@biomejs/biome` together with this package. `recommended`, `react-recommended`, and both `-stable` variants change no rule and still load under 2.6.6–2.6.10. There they print an information notice that the configuration schema version does not match the CLI version, which fails nothing.
  - **108 nursery rules**, all at `warn` in `react-strict`. 106 are new in Biome 2.6.7–2.6.11. The other two, `noDuplicateMapKeys` and `noYamlBooleanKeys`, are older YAML rules that the new YAML scope brings in. Each was run against fixtures under 2.6.11.
    - JavaScript and TypeScript: `noAmd`, `noArrayReduce`, `noAsyncPromiseFinally`, `noBreakInNestedLoop`, `noBufferConstructor`, `noCanvasToImage`, `noCollectionBracketAccess`, `noConfusingArraySplice`, `noDisabledAttribute`, `noDuplicateIfBranches`, `noDuplicateTypeConstituents`, `noDynamicRequire`, `noImmediateMutation`, `noInvalidFetchOptions`, `noJasmineGlobals`, `noLateCurrentTargetAccess`, `noMixedReturns`, `noMutableExports`, `noNegatedComparison`, `noNewArray`, `noOuterScopeInIsolatedFunctions`, `noRedundantTypeConstituents`, `noTripleSlashReference`, `noUnsafeSqliteInterpolation`, `noUselessBind`, `noUselessFallbackInSpread`, `noUselessNestedTernary`, `noUselessParameterPropertyAssignment`, `noUselessQualifier`, `noUselessSetConstruction`, `noUselessSpread`, `useAtomicUpdates`, `useAwaitInsteadOfThen`, `useCatchErrorName`, `useConsistentBooleanName`, `useConsistentBooleanProps`, `useConsistentDefaultExportStyle`, `useConsistentExistenceIndexCheck`, `useConsistentGenericConstructors`, `useConsistentIndexedObjectStyle`, `useConsistentTupleLabels`, `useCustomErrorDefinition`, `useEarlyContinue`, `useElseIf`, `useGlobalRegexInMatchAll`, `useGlobalRegexInReplaceAll`, `useNegativeIndex`, `usePromiseParamNames`, `useRegexIgnoreCase`, `useSetHas`, `useSetMethods`, `useTopLevelRequire` and `useValidCharacterComparison`.
    - Type-aware: `noArrayDelete`, `noMisusedSpread`, `noUnsafeMemberAccess` and `noUselessDefaultAssignment`.
    - Cross-file: `noDuplicateExports`, `noUnresolvedDefaultImport`, `noUselessReExportAll` and `useValidNamespaceImports`. They skip CommonJS modules, declaration files, and imports that Biome can't resolve. On a 1,560-file corpus, these and the type-aware four together added about 3% to lint time.
    - CSS and SCSS: `noExcessiveSelectorComplexity`, `noScssDeprecatedColorFunctions`, `noScssNullComparison`, `noUnknownAtRuleDescriptor` and `useConsistentFontWeightNotation`.
    - `package.json`: `usePackageJsonValidLicense` and `usePackageJsonValidOs`.
    - YAML: `noDuplicateMapKeys`, `noYamlBooleanKeys`, `noYamlEmptyMapKeys`, `noYamlEmptyMapValues` and `noYamlEmptySequenceEntries` (see below).
    - Convex: `noConvexCollectInQuery`, `noConvexDuplicateIndexes`, `noConvexOldRegisteredFunctionSyntax`, `noConvexProcessEnv`, `noConvexQueryFilter`, `noConvexTimeOrRandomInQueries`, `noConvexTopOfHourCrons`, `noConvexWrongRuntimeImports`, `useConvexAccessControl`, `useConvexArgsValidator` and `useConvexExplicitTableIds`.
    - Test runners: `noExpectToHaveBeenCalledOnce`, `noReturnInTest`, `noTestGlobals`, `noTestHooks`, `useCalledWith`, `useDescribeFunctionTitle`, `useExpectEqualityMatcher`, `useExpectToHaveBeenCalled`, `useExpectToHaveBeenCalledTimes`, `useExpectToHaveLength`, `useExpectToStrictEqual`, `useSpyOn` and `useTopLevelDescribe`.
    - TanStack Query: `noTanstackQueryUnstableDeps`, `useTanstackQueryExhaustiveDependencies`, `useTanstackQueryMutationPropertyOrder` and `useTanstackQueryQueryOptions`.
    - Other frameworks:
      - Tailwind: `noTailwindConflictingClasses`, `noTailwindLegacyImportant` and `noTailwindRestrictedClasses`;
      - Drizzle: `noDrizzleDbObjectInsideTransaction`;
      - React: `noReactDirectStateMutation`;
      - Biome plugin code: `useBiomeKindSets` and `useBiomeTopLevelTypes`.
  
    Worth knowing before you upgrade:
    - Like the other framework rules in these presets, the new Convex, test, TanStack Query, Tailwind, Drizzle, and React rules run whether or not you depend on that framework.
    - `noDrizzleDbObjectInsideTransaction`, `noExcessiveSelectorComplexity`, and `noTailwindRestrictedClasses` report nothing until you configure them.
    - `noTestGlobals` checks Vitest's `vi` when `vitest` is declared, and Jest's `jest` otherwise.
    - `noOuterScopeInIsolatedFunctions` and `noPlaywrightUnsafeReferences` both report a `page.evaluate()` callback that closes over a module constant, in both presets.
    - In `.js` files, `noDynamicRequire` and `useTopLevelRequire` report `require()` calls that `noCommonJs` already reports. In `.cjs` files, they are the only reports.
    - `noDuplicateExports` reports a local export that overrides a name brought in by `export *`, as Biome documents.
  - **25 of them are relaxed in `react-balanced`**. The other 83 stay at `warn`.
    - `noArrayReduce` → **off**: it reports every `reduce()` whose callback does more than one arithmetic, comparison, or bitwise operation, so grouping and object-building reducers are reported too.
    - `noBreakInNestedLoop` → **off**: it reports `break` in a nested loop, and in a `switch` inside a loop.
    - `noConvexTopOfHourCrons` → **off**: it reports any `.cron()` schedule at minute 0, such as `Deno.cron()`'s, not only Convex's.
    - `noDisabledAttribute` → **off**: by its own account, it is an opinionated usability rule, not a WCAG requirement.
    - `noImmediateMutation` → **off**: it reports filling a collection in the statement after its creation, and assigning a variable right after declaring it.
    - `noMixedReturns` → **off**: it reports a `useEffect()` callback that returns a cleanup function on only some paths.
    - `noTailwindLegacyImportant` → **off**: see the next item.
    - `noTestGlobals` → **off**: it reports test APIs used as globals, which Jest provides by default and Vitest provides with `globals: true`.
    - `noTestHooks` → **off**: it reports every `beforeAll`, `beforeEach`, `afterEach`, and `afterAll`.
    - `noYamlEmptyMapValues` → **off**: GitHub Actions triggers such as `pull_request:` are empty by convention.
    - `useAwaitInsteadOfThen` → **off**: promise chains are a style choice.
    - `useCalledWith` → **off**: it reports every `toHaveBeenCalled()`, including where a test doesn't care about the arguments.
    - `useCatchErrorName` → **off**: it requires one name, `error`, for every caught error.
    - `useConsistentBooleanName` → **off**: it requires a prefix such as `is` or `has` on every boolean.
    - `useConsistentBooleanProps` → **off**: `noImplicitBoolean` already reports `<Foo bar />`.
    - `useConsistentDefaultExportStyle` → **off**: it prescribes how a default export is written, while balanced allows default exports.
    - `useConvexArgsValidator` → **off**: it reports every `query()`, `mutation()`, and `action()` call without an `args` validator, wherever it is imported from, such as MobX's `action()`.
    - `useConvexExplicitTableIds` → **off**: it reports `get()`, `patch()`, and `delete()` called with only an ID on any `ctx.db`, such as a Koa handler's database.
    - `useDescribeFunctionTitle` → **off**: it requires the imported function itself, not its name, as a suite title.
    - `useEarlyContinue` → **off**: it rewrites a loop body that ends in an `if` into an early `continue`, which is a style choice.
    - `useExpectToStrictEqual` → **off**: it reports every `toEqual()`.
    - `useTanstackQueryQueryOptions` → **off**: it requires `queryOptions()` around every query's options.
    - `useTopLevelDescribe` → **off**: it requires every test and hook inside a `describe` block.
    - `noUnsafeMemberAccess` → **info**: every untyped value, such as the result of `JSON.parse()`, is `any`.
    - `useSetHas` → **info**: at its default `minimumItems: 0`, it reports a two-item lookup array, where a `Set` gains nothing. `info` is Biome's own default for it.
  - **Watch `noTailwindLegacyImportant` in `react-strict`.** Its fix is marked safe, so `biome check --write` applies it. It rewrites `!flex` and `hover:!bg-red-500` to Tailwind v4's `flex!` and `hover:bg-red-500!`, even when `tailwindcss` 3 is declared. Tailwind v3 generates no style for the rewritten classes, so they are lost. Unless you use Tailwind v4, turn it off by category: `"nursery": { "noTailwindLegacyImportant": "off" }`.
  - **More caveats in `react-strict`**, each turned off in `react-balanced`:
    - Four pairs report the same code twice. Turn either rule of a pair off by name:
      - `useConsistentBooleanProps` and `noImplicitBoolean`, on `<Foo bar />`;
      - `noUselessNestedTernary` and `noNestedTernary`, on a nested ternary that can merge;
      - `noExpectToHaveBeenCalledOnce` and `useCalledWith`, on `toHaveBeenCalledOnce()`. `toHaveBeenCalledTimes(1)` satisfies both;
      - `useConsistentDefaultExportStyle` and `noDefaultExport`, on a default export.
    - `noYamlEmptyMapValues` reports GitHub Actions triggers such as `pull_request:`, and Compose named volumes such as `db-data:`.
    - `noMixedReturns` reports the common `useEffect()` callback that returns a cleanup function on only some paths.
    - The test rules read every test file:
      - in a project whose runner provides globals, `noTestGlobals` reports each `describe`, `it`, and `expect`;
      - `noTestGlobals` and `noTestHooks` also report Cypress specs;
      - `useTopLevelDescribe` also reports Playwright and `bun:test` files, and `useExpectToStrictEqual` reports Playwright's `toEqual()`.
    - Three Convex rules match code that has nothing to do with Convex:
      - `useConvexArgsValidator` reports MobX's `action()`;
      - `useConvexExplicitTableIds` reports `ctx.db.get(id)` in a Koa handler;
      - `noConvexTopOfHourCrons` reports `Deno.cron()` schedules at minute 0.
  - **YAML rules are now in scope.** Biome already lints and formats YAML files for every preset. Five YAML rules are listed:
    - `noDuplicateMapKeys`: two keys with the same name in one map;
    - `noYamlEmptyMapKeys`;
    - `noYamlEmptySequenceEntries`: an empty list item;
    - `noYamlBooleanKeys`: a boolean such as `true` used as a key. GitHub Actions' `on:` is not one;
    - `noYamlEmptyMapValues`, off in `react-balanced` for the reason above.
  - **Excluded: 15 new rules** (all nursery). 13 serve only Vue, `noSvelteAsyncStore` only Svelte, and `noAstroComponentDefaultExport` only Astro. These presets exclude those frameworks' rules. The new `github` domain declares no rules yet.
  - **Counts.** `react-strict` and `react-balanced` go from 383 to 491 explicit rules (nursery 155 → 263), and balanced relaxations go from 43 to 68. Every new rule is in `nursery`, so the `-stable` variants keep their 228 rules and the 15 relaxations `react-balanced-stable` applies.
  - **Inherited from Biome, through the formatter and parser, so every preset.**
    - JavaScript and TypeScript:
      - a type alias breaks across lines only when it exceeds the line width;
      - logical chains flatten in a single pass;
      - `import.defer` and `import.source` no longer crash the parser.
    - CSS and SCSS:
      - functional pseudo-class arguments in nested selectors are no longer double-indented;
      - a comment before an SCSS map entry no longer over-indents it;
      - two parser crashes are fixed.
    - Embedded CSS, because these presets enable embedded snippets:
      - styled-components templates written with `.attrs()` are now detected, so Biome formats and lints CSS it used to skip;
      - `&quot;` in an HTML `style` attribute reads as a quote.
    - HTML, because these presets enable full HTML support:
      - whitespace in static `class` values collapses, and valid `style` attributes are formatted as CSS;
      - several comment and line-break fixes;
      - `<script>` and `<style>` blocks in languages Biome doesn't support, such as Less or CoffeeScript, are left unchanged.
    - Svelte parses more syntax: `{@const}` with a type annotation, `<script generics>`, typed `{#snippet}` parameters, and `{#each}` keys.
    - Astro: comment-only expressions and a `<!doctype html>` after other top-level elements now parse.
    - Markdown:
      - list-item content indents by `indentWidth`, which is 2 in these presets;
      - about ten fixes for blockquotes, tables, emphasis, task lists, and code blocks in lists;
      - the parser no longer hangs on a quote line that holds only spaces.
    - Files:
      - `.editorconfig` sections with numeric-range globs now apply, because these presets set `useEditorconfig`;
      - ignore files are matched more faithfully, because these presets use them: `.gitignore` and `.ignore` combine, nested files take precedence, and symlinked and stdin paths match;
      - symlinks inside `node_modules` are no longer followed;
      - folder patterns in your own `formatter.includes` now exclude what they name.
    - CLI:
      - a missing path is reported as a file-system error with a specific `fs/*` category;
      - the JUnit reporter includes formatting diagnostics.
  - **Inherited from Biome, through recommended rules, so every preset.**
    - In Astro files:
      - React, React Native, and Next.js rules no longer report template expressions;
      - `noUndeclaredVariables`, the unused-variable rules, `useImportType`, `useConst`, `noVar`, `useValidAriaValues`, `useHeadingContent`, and the tabindex rules understand Astro's scopes and attributes.
    - Fewer or different reports from: `noUnreachableSuper`, `noUnknownUnit`, `noSwitchDeclarations`, `noDuplicateProperties`, `noDuplicateCustomProperties`, `noMissingVarFunction`, `noUnknownTypeSelector`, `useMathMinMax`, `noUselessThisAlias`, `noDescendingSpecificity`, `useDomNodeTextContent`, `noMisleadingCharacterClass`, `noDuplicateObjectKeys`, and `noDuplicateClassMembers`.
    - Safer fixes from: `noDistractingElements`, `useArrowFunction`, `useArrayLiterals`, `useImportType`, `useLiteralKeys`, `noUselessUndefinedInitialization`, and `useExponentiationOperator`.
    - Where the framework is detected: fixes to `noVueDuplicateKeys`, `noIdenticalTestTitle`, `noComponentHookFactories`, and `usePlaywrightValidDescribeCallback`.
    - `recommended` and `react-recommended` only: `noStaticElementInteractions` no longer reports elements that Vue renders as components. The other presets turn it off.
  - **Inherited from Biome, through opt-in rules these presets list.**
    - `react-strict`, `react-balanced`, and both `-stable` variants:
      - sharper type inference for every type-aware rule, `noUnnecessaryConditions` included: narrowing after checks, overloads, conditional types, and `Promise`'s static methods;
      - more reports from `noUselessStringConcat`, from `noDuplicateSelectors`, and from `useWhile`, which now reports `for (;;)`;
      - fewer from `noUndeclaredDependencies`, on imports resolved through TypeScript's `paths`, and from `noUnnecessaryConditions`, `noUnusedExpressions`, `noUntrustedLicenses`, `useNamedCaptureGroup`, and `useErrorCause`;
      - `useBaseline` uses newer Baseline data;
      - safer fixes from `useUnicodeRegex`, `noProcessGlobal`, `useUnifiedTypeSignatures`, `useNumberNamespace`, `noConsole`, and `useObjectSpread`;
      - `useThisInClassMethods` recognizes `this` in parameter defaults, and `useFilenamingConvention` reports an HTML, Vue, Svelte, or Astro file name once.
    - `react-strict` and `react-balanced` only:
      - fixes to `useNullishCoalescing`, `noFloatingPromises`, `noMisusedPromises`, `noUselessAssignment`, `noUnsafePlusOperands`, `noUnusedClasses`, `noUndeclaredCustomProperties`, `useTanstackQueryExhaustiveDependencies`, and `useRegexpExec`;
      - the array rules agree on which values are not arrays;
      - `noRestrictedDependencies` knows more replacements;
      - the Tailwind rules no longer make Biome scan the whole project. If you set `tailwind.stylesheet`, a missing, external, or force-ignored stylesheet is now an error.

## 1.22.0

### Minor Changes

- [#231](https://github.com/dvashim/biome-config/pull/231) [`6ef6d08`](https://github.com/dvashim/biome-config/commit/6ef6d08ebe123bdbb59f214909101564d5c3d8ca) - Target Biome 2.6.6: add 70 nursery rules from Biome 2.6.3–2.6.6, and bring SCSS rules into scope
  
  - **`react-strict` and `react-balanced` now require Biome 2.6.6 or later.** They list rules that only 2.6.6 declares, so under any earlier 2.6 release they stop with `Found an unknown key` before checking anything: 11 unknown keys under 2.6.5, 70 under 2.6.2. Upgrade `@biomejs/biome` together with this package. Avoid 2.6.5 in particular: once its `nursery` group passed 256 rules, configuring a rule near the end of the group could switch a different rule on or off (enabling `useWhileLoopCondition` enabled `noDanglingUnderscore` instead). 2.6.6 fixes that. `recommended`, `react-recommended` and both `-stable` variants change no rule and still load under 2.6.2–2.6.5. There they print an information notice that the configuration schema version does not match the CLI version, which fails nothing.
  - **70 new nursery rules**, all at `warn` in `react-strict`: `noArrayForEach`, `noArrayMethodsOnArguments`, `noArraySortForMinMax`, `noAwaitInPromiseMethods`, `noBooleanSortComparator`, `noChainedComparison`, `noConsoleSpaces`, `noConstantComparisons`, `noDanglingUnderscore`, `noDynamicDelete`, `noEagerArrayMethodsInLoops`, `noErasingOperation`, `noExcessiveNestedBlocks`, `noInvalidRemoveEventListener`, `noLateEventControl`, `noMagicArrayFlatDepth`, `noMapSpread`, `noMismatchedMapKey`, `noMissingScssInterpolation`, `noMissingThrow`, `noNegatedArrayPredicate`, `noNewRequire`, `noNull`, `noNumberArgumentOutOfRange`, `noObjectLiteralComparison`, `noObsoleteAttributes`, `noPathConcat`, `noPlaywrightNthMethods`, `noPlaywrightUnsafeReferences`, `noPseudoElementInFunctionalPseudoClass`, `noReturnArrayPush`, `noSelfNestedLayer`, `noSharedBranchCode`, `noShortTimeValues`, `noSinglePromiseInPromiseMethods`, `noSubtractionComparison`, `noSyncMethods`, `noTanstackQueryRestDestructuring`, `noTanstackQueryVoidQueryFn`, `noUninvokedArrayCallback`, `noUnnecessaryStringTrim`, `noUnreadableForOfExpression`, `noUnreadableIife`, `noUnsafeReturn`, `noUselessAwait`, `noUselessLengthCheck`, `noUselessRecursion`, `noUselessSplice`, `noUselessTypeAssertion`, `noZeroLengthUnit`, `useAccessorPairs`, `useBlockStatementOverIife`, `useConsistentLightnessNotation`, `useConsistentUnicodeBom`, `useExpectToContain`, `useIteratorZip`, `useMathAbs`, `useMathTrunc`, `useNextScriptForGoogleAnalytics`, `useObjectFromEntries`, `usePackageJsonCpu`, `usePackageJsonEngines`, `usePackageJsonValidCpu`, `usePackageJsonValidEngines`, `useReactNativeValidPlatformColors`, `useSetSize`, `useTailwindVariablesShorthand`, `useTanstackQueryInfiniteQueryPropertyOrder`, `useTanstackQueryStableQueryClient` and `useWhileLoopCondition`. Each was run against fixtures under 2.6.6. Worth knowing before you upgrade:
    - `useConsistentUnicodeBom` reports a leading byte order mark in JavaScript, TypeScript, CSS, JSON, HTML and Markdown files alike.
    - `noShortTimeValues` reports nothing until you set its `minimum`.
    - `usePackageJsonEngines` and `usePackageJsonCpu` require those fields in every `package.json`.
    - Like the other framework rules in these presets, the new Playwright, TanStack Query, Next.js, React Native, Tailwind and test rules run whether or not you depend on that framework.
  - **Ten of them are relaxed in `react-balanced`**; the other 60 stay at `warn`.
    - `noArrayForEach` → **off**: it reports every `forEach` call, and `noForEach` already reports those that ignore the index.
    - `noDanglingUnderscore` → **off**: it reports `_`-prefixed variables and property access such as `user._id`.
    - `noNull` → **off**: it reports React's own `return null` and nullable state.
    - `noPlaywrightNthMethods` → **off**: it reports `.first()` and `.last()` on any object, such as Cheerio selections and Immutable lists, not only Playwright locators.
    - `noSyncMethods` → **off**: it reports React DOM's `flushSync` and every `*Sync` call in scripts and configuration files.
    - `useIteratorZip` → **off**: it suggests `Iterator.zip()`, which Node.js 26 does not provide.
    - `useNextScriptForGoogleAnalytics` → **off**: it reports a Google Analytics `<script>` in any React app and recommends Next.js' own component.
    - `usePackageJsonCpu` → **off**: only packages that ship native binaries declare a `cpu` field.
    - `useTailwindVariablesShorthand` → **off**: see the next item.
    - `usePackageJsonEngines` → **info**: a private app's manifest needs no `engines` field.
  - **Watch `useTailwindVariablesShorthand` in `react-strict`.** Its fix is marked safe, so `biome check --write` applies it, and it rewrites `bg-[var(--brand)]` to Tailwind v4's `bg-(--brand)` even when `tailwindcss` 3 is declared. Tailwind v3 does not understand that syntax, and the style is lost. Unless you use Tailwind v4, turn it off by category: `"nursery": { "useTailwindVariablesShorthand": "off" }`.
  - **Two more caveats in `react-strict`.** `noArrayForEach` and the existing `noForEach` both report a `forEach` call that ignores its index, so each such call gets two warnings; turn either off by name. `useIteratorZip` steers code toward `Iterator.zip()`, which current Node.js releases lack, so follow it only where a polyfill runs.
  - **SCSS rules are now in scope.** Biome already lints and formats `.scss` files for every preset. `noMissingScssInterpolation`, the first rule documented only in SCSS, is listed. It reports a Sass variable or function call written into a custom property without `#{}`, which the browser would receive as literal text such as `$gap`.
  - **Excluded: 90 new rules** (all nursery). 84 serve only Vue, and 5 only Svelte (`noSvelteBindValueOnCheckableInputs`, `noSvelteIgnoredUnsubscribe`, `noSvelteInternal`, `useSvelteEventDispatcherTypes` and `useSvelteStoreInitialValue`); these presets exclude both frameworks' rules. `noYamlBooleanKeys` lints YAML, a language whose rules these presets do not cover.
  - **Counts.** `react-strict` and `react-balanced` go from 313 to 383 explicit rules (nursery 85 → 155), and balanced relaxations from 33 to 43. The `-stable` variants keep their 228 rules and the 15 relaxations `react-balanced-stable` applies, because every new rule is in `nursery`.
  - **Inherited from Biome, through the formatter and parser, so every preset.**
    - TypeScript output keeps parentheses that changed meaning or did not parse when dropped, around instantiation expressions, optional chains followed by `!` or type arguments, and `new` callees that contain `import()`.
    - Markdown formatting gets about fifteen fixes: blank lines between blocks, list and blockquote nesting, table idempotency, and wrapping inside emphasis.
    - SCSS prints comma-separated multi-value declarations one per line.
    - Biome no longer processes `pnpm-lock.yaml`.
    - `.editorconfig` sections with nested or bracketed globs now apply, because these presets set `useEditorconfig`.
    - The run summary now goes to stderr.
  - **Inherited from Biome, through recommended rules, so every preset.**
    - `noInvalidGridAreas` counts cells instead of characters, so it reports different `grid-template-areas` rows.
    - `noShorthandPropertyOverrides` recognizes more overrides.
    - `noUnknownProperty` checks SCSS nested properties by the name Sass emits.
    - Fewer reports from `useDomNodeTextContent`, `noDescendingSpecificity`, `useMathMinMax` and `useGenericFontNames`.
  - **Inherited from Biome, through opt-in rules these presets list.**
    - `react-strict`, `react-balanced` and both `-stable` variants:
      - fewer reports from `noUselessElse` (an `if` that ends with a `switch` without `default`) and from `usePlaywrightValidDescribeCallback`;
      - one diagnostic per repeated title from `noIdenticalTestTitle`;
      - `useNamingConvention`'s `typeMember` selector no longer applies to type parameters;
      - `useConsistentTestIt`'s fix no longer leaves an unused import.
    - `react-strict` and `react-balanced` only:
      - more reports from `useExhaustiveSwitchCases` and from `noMisusedPromises`, which now also checks Promise-returning callbacks passed to `find` and `every`;
      - fewer from `noBaseToString`;
      - the Tailwind class parser accepts more unknown utilities.
    - `react-strict` only, because `react-balanced` turns these off:
      - `useLogicalProperties` also reports multi-value physical shorthands and combinable logical pairs;
      - `noTailwindRawColors` gains an `allowBlackAndWhite` option whose default keeps its behaviour.

## 1.21.0

### Minor Changes

- [#223](https://github.com/dvashim/biome-config/pull/223) [`ec11282`](https://github.com/dvashim/biome-config/commit/ec11282b938681ea424806a2ad907847732e3770) - Target Biome 2.6.2: load under Biome 2.6, add 27 nursery rules, and carry the rules it promotes
  
  - **All six presets now require Biome 2.6.2 or later.** Biome 2.6 removed the `javascript.parser.gritMetavariables` setting that every preset carried, and it refuses a rule listed under a group the rule has left. Under 2.6, version 1.20.0 of this package stops with `Found an unknown key` before checking anything — and the `^2.5.15` install range the README gave already resolves to 2.6.2. This release loads under 2.6.2 and under no 2.5 release: `recommended` and `react-recommended` now carry a `markdown` setting Biome 2.5 does not know, and the other four list rules under groups 2.5 does not have them in. Upgrade `@biomejs/biome` together with this package. Biome 2.6.0 and 2.6.1 were published to npm without their platform binaries and do not run; use 2.6.2.
  - **Settings in your own configuration that stop loading under 2.6.** A promoted rule you configure under `nursery` (for example `"nursery": { "noReactStringRefs": "off" }`), `useSortedClasses` — renamed `useTailwindSortedClasses`, whose `attributes` and `functions` options moved to a top-level `tailwind` section — and `javascript.parser.gritMetavariables`. `biome migrate --write` rewrites the first two in your own `biome.json`; remove the third by hand.
  - **Inherited from Biome — new files, so every preset.** Biome 2.6 formats and lints Markdown and SCSS, formats YAML — `pnpm-lock.yaml` and CI workflow files included — and parses `.gs` (Google Apps Script) and `.htm` files, none of which 2.5.15 processed. Expect `biome check` and `biome ci` to report formatting differences in those files, and the fenced code in your Markdown to be reformatted with these presets' JavaScript settings. To keep Biome off any of them, exclude them in your own `biome.json`, for example `"files": { "includes": ["**", "!**/*.md", "!**/pnpm-lock.yaml"] }`.
  - **Markdown front matter stays intact.** Under Biome 2.6's default, `biome check --write` reads the front matter that opens a Markdown file as prose: a Changesets file's front matter becomes a `##` heading, and nested front-matter keys lose their indentation. All six presets now set `"markdown": { "parser": { "frontmatter": true } }`, which keeps front matter intact; Biome then only normalizes the quotes inside it.
  - **Inherited from Biome — promoted rules that `recommended` and `react-recommended` now run.** Biome 2.6 promoted 59 nursery rules to stable groups. Twelve of them are recommended for the React, test, Playwright, React Native and Drizzle domains, so these two presets now run them at Biome's default severity wherever the domain is on — `react-recommended` turns on `react` itself, and Biome turns the others on from your dependencies. Ten report at `error`: `noComponentHookFactories`, `noJsxNamespace`, `useReactAsyncServerFunction`, `noPlaywrightMissingAwait`, `usePlaywrightValidDescribeCallback`, `noReactNativeRawText`, `useReactNativePlatformComponents`, `noReactNativeDeepImports`, `noDrizzleDeleteWithoutWhere` and `noDrizzleUpdateWithoutWhere`; `noReactStringRefs` and `noIdenticalTestTitle` report at `warn`. `useMathMinMax` and `useDomNodeTextContent` now run in these presets too, at `warn`. The other four presets keep the twelve at `warn`.
  - **Inherited from Biome — promoted rules that every preset now runs.** Wherever your dependencies turn on the `vue` or `qwik` domain, the seven promoted Vue and Qwik rules Biome recommends now run, most at `error`, and `noDuplicateFieldDefinitionNames` now runs on GraphQL files. These presets do not list them; turn one off by category if you need to.
  - **`react-strict-stable` and `react-balanced-stable` gain 48 rules.** The promoted rules the parents list move to their new stable groups at the same `warn` level, so they now reach the `-stable` variants: all 11 Playwright rules, the Drizzle, React Native and testing rules, React's `noComponentHookFactories`, `noJsxNamespace`, `noJsxLeakedDollar`, `noReactStringRefs` and `useReactAsyncServerFunction`, and `useIframeSandbox`, `noDuplicateSelectors`, `noInlineStyles`, `useImportsFirst` and `useBaseline` among others. No rule changes level in `react-strict` or `react-balanced`.
  - **27 new nursery rules**, `warn` in `react-strict`: `noAccidentalBitwiseOperators`, `noArgumentsCallerOrCallee`, `noDoubleComparison`, `noExcessiveStatementsPerFunction`, `noInvalidThis`, `noNestedSwitch`, `noNestedTemplateLiterals`, `noObjectConstructor`, `noOctal`, `noProcessExit`, `noPromiseExecutorReturn`, `noTailwindLegacyUtilities`, `noTailwindRestyledComponents`, `noUnsafeUnaryMinus`, `noUselessAssignment`, `noUselessCall`, `noUselessDateGetTime`, `noZeroFractions`, `useBigintLiterals`, `useCapitalizedConstructors`, `useConsistentJsonFileRead`, `useLowercaseTestTitle`, `useMatchingFunctionName`, `useNamedFunction`, `useSimplifiedBooleanReturn`, `useTailwindStaticClassStrings` and `useUnaryMinus`. Each was run against fixtures under 2.6.2. Worth knowing before you upgrade: `noPromiseExecutorReturn` reports the `new Promise((resolve) => setTimeout(resolve, ms))` sleep idiom (brace the executor), `useCapitalizedConstructors` reports capitalized library calls such as `Schema.Struct({})` and `Intl.NumberFormat()` without `new`, and the Tailwind and test rules run whether or not `tailwindcss` or a test framework is declared.
  - **Five of them are turned off in `react-balanced`**; the other 22 stay at `warn`. `noExcessiveStatementsPerFunction` → **off**: its default of ten statements reports an ordinary hook-using component and any `describe` with more than ten tests. `noTailwindLegacyUtilities` → **off**: outside Tailwind v4 it reports class names Tailwind once used, such as Bootstrap's `flex-grow-1`. `noTailwindRestyledComponents` → **off**: it reports every appearance utility passed to a component, a design-system policy, the ground on which balanced already turns `noTailwindRawColors` off. `useLowercaseTestTitle` → **off**: it reports the `describe('ComponentName')` convention, and its fix lowercases the component name. `useTailwindStaticClassStrings` → **off**: it reports every class string assembled from fragments, Tailwind or not, such as `'btn-' + variant`.
  - **Watch `noTailwindLegacyUtilities` in `react-strict`.** Its fix is marked safe, so `biome check --write` applies it — and in a project that is not on Tailwind v4 it rewrites class names that only look like Tailwind's: Bootstrap's `flex-grow-1 flex-shrink-0` became `grow-1 shrink-0`. Unless you use Tailwind v4, turn it off by category: `"nursery": { "noTailwindLegacyUtilities": "off" }`.
  - **Renamed and removed entries.** `useSortedClasses` is now `useTailwindSortedClasses`, still `warn` in both parents: it follows Tailwind v4's class order, reads the top-level `tailwind` settings, and now also checks HTML-ish files. `useMathMinMax` and `useDomNodeTextContent` leave the lists, because Biome's recommended set now runs them at the same `warn`.
  - **Excluded: 23 new rules** (all nursery). Eighteen serve only Vue or Svelte, whose rules these presets exclude: `noSvelteAddEventListener`, `noSvelteClassDirective`, `noSvelteInspect`, `noSvelteObjectInTextMustaches`, `noSvelteUselessDerivedBy`, `noVueBooleanDefault`, `noVueLifecycleAfterAwait`, `noVueRequiredPropWithDefault`, `noVueRootVIf`, `noVueShadowNativeEvents`, `noVueVHtml`, `noVueVText`, `useConsistentBlockLang`, `useSvelteKitResolve`, `useSvelteReactiveClasses`, `useSvelteShorthandDirective`, `useVueConsistentEventHyphenation` and `useVueMatchingComponentFileName`. Five lint Markdown or YAML, languages whose rules these presets do not cover: `noDuplicateMapKeys`, `useConsistentHeadingLevel`, `useFencedCodeLanguage`, `useSingleTopLevelHeading` and `useTopLevelHeading`.
  - **Counts.** `react-strict` and `react-balanced` go from 288 to 313 explicit rules (nursery 108 → 85), the `-stable` variants from 180 to 228, and balanced relaxations from 28 to 33. The 15 relaxations in stable groups — the ones `react-balanced-stable` applies — are unchanged.
  - **Inherited from Biome — recommended rules, so every preset.** `noUnreachable`, `noUnreachableSuper`, `useGetterReturn`, `useIterableCallbackReturn` and `noFallthroughSwitchClause` now analyze functions that contain a `break` or `continue` inside a labeled loop, and `for (;true;)` loops count as infinite, so **expect new diagnostics**. More from `noSelfAssign` (the same property written with dot and bracket notation), `noDescendingSpecificity` (nested selectors) and `noProto`; fewer from `noConfusingVoidType` (`void | never`), `noTsIgnore` (comments that only mention `@ts-ignore`), `noIrregularWhitespace` (CSS strings), `noDuplicateFontNames` (`monospace, monospace`), and `noUnusedVariables` and `noUnusedImports` on Svelte and Vue files. The fix of `noAdjacentSpacesInRegex` no longer changes what a character class matches.
  - **Inherited from Biome — formatter and parser, so every preset.** CSS-in-JS templates with interpolations, such as styled-components and Emotion, are now formatted, because all six presets set `javascript.experimentalEmbeddedSnippetsEnabled`. A sequence expression after `return` or `throw` gains parentheses. CSS comments no longer shift indentation, comments inside spread JSX objects are no longer duplicated, Vue directive values and event handlers are now formatted, Vue's `generic` attribute parses, and Svelte and Astro templates get parser and formatter fixes.
  - **Inherited from Biome — opt-in rules listed in stable groups.** These reach `react-strict`, `react-balanced` and both `-stable` variants. `noEmptySource` now reports Markdown files that hold only blank lines and comments, and YAML documents with no content. The CSS rules these presets list now apply to `.scss` files, and `useStrictMode` to `.gs` files. More from `useArraySortCompare` (`sort()` on unannotated array literals), `noUnnecessaryConditions` and the other type-aware rules (mapped types and template literals now infer), and `noDuplicateSelectors` (nested `@container` and `@starting-style` blocks); fewer from `noUnknownAttribute` (React 19 transition handlers), `noUndeclaredVariables` (Vue `generic` parameters) and `useConsistentObjectDefinitions` (named function expressions). `useNamingConvention`'s safe fix no longer renames declarations in nested ambient namespaces, the fix of `noUselessStringConcat` now stringifies numbers correctly, and `noRestrictedElements` now covers HTML, Vue, Svelte and Astro files once you configure it.
  - **Inherited from Biome — nursery rules these presets list**, so `react-strict` and `react-balanced` only. More from `noFloatingPromises`, `noMisusedPromises`, `noUselessTypeConversion` and `useExhaustiveSwitchCases`, through the same inference work. The Tailwind class parser handles more class shapes, `useTailwindShorthandClasses` no longer suggests behavior-changing shorthands, and `useBetterDomTraversing` now offers its fix before a comment. In `react-strict` only, because `react-balanced` turns these off: `useLogicalProperties` also checks physical values and now has a fix, `useReactCompiler` analyzes files that export types, `noTailwindArbitraryValue` no longer reports arbitrary modifiers, and `noTailwindRawColors` suggests colors from your theme and scans the project.

## 1.20.0

### Minor Changes

- [#218](https://github.com/dvashim/biome-config/pull/218) [`38fc41b`](https://github.com/dvashim/biome-config/commit/38fc41b84e08b93abb69c60a5c62c89a1a9f3ca3) - Target Biome 2.5.15 and add eight nursery rules
  
  - **`react-strict` and `react-balanced` now require Biome 2.5.15 or later.** They name eight rules that Biome 2.5.14 does not know, and 2.5.14 refuses to load them: it stops with `Found an unknown key` before linting anything. Upgrade `@biomejs/biome` together with this package. The other four presets list no new rules.
  - **Inherited from Biome — configuration handling, so every preset.** Errors in a configuration file are no longer silently ignored: Biome now stops on them before running, so a configuration of your own that 2.5.14 accepted despite errors may now fail. All six presets load cleanly. A domain set to `"none"` no longer turns off rules a configuration enables explicitly, or rules shared with another enabled domain: if you silenced rules these presets list — such as `noImgElement` in a project that is not Next.js — with `"domains": { "next": "none" }`, they come back, so turn the rule off by category instead, as the README's FAQ shows. And `noTailwindArbitraryValue` loses its `attributes` and `functions` options: a configuration that sets either now fails to load with `Found an unknown key`. No preset sets them.
  - **Inherited from Biome — formatter output changes, so every preset.** Multiline Astro expressions in templates and attribute values are now indented at the column of the surrounding markup, and `biome format` formats them too. Comments around Svelte blocks are no longer duplicated, a comment at the end of a block's contents is indented with that content, and `biome check --write` no longer adds invalid parentheses around Svelte `{@const}` declarations. The HTML formatter no longer drops the space between text and an inline element it joins onto the same line. All six presets format HTML-family files via `html.experimentalFullSupportEnabled`.
  - **Inherited from Biome — parser.** HTML now reports a mismatched closing tag (`</span>` in `<p>two</span></p>`) and a stray closing tag at the top level as errors, where the formatter previously deleted everything after them; tag names now match case-insensitively. Because all six presets set `formatWithErrors: false`, such files are now reported instead of formatted. Astro frontmatter containing a regex that starts with `>` no longer swallows its closing fence. In TypeScript, `<<` followed by a later `>>>`, and `f<T> << f<T>`, now parse as TypeScript does. Typed slot props in Vue files no longer report a parse error.
  - **Inherited from Biome — recommended rules, so every preset.** `noUnusedVariables` now reports expression-bodied arrow functions that only reference themselves, such as `let h = () => h();`, so **expect new diagnostics**, and it counts types used in Vue slot-prop annotations as used. `noUnreachable` and `useGetterReturn` now treat `while` and `do…while` loops with truthy literal conditions as infinite. `noUnknownTypeSelector` (view transition names) and `noUnknownProperty` (`frame-sizing`) report less. The safe fix of `noOctalEscape` no longer changes a string's value, and the fix of `useRegexLiterals` no longer escapes an already escaped slash.
  - **Inherited from Biome — which files Biome touches and what it suppresses, so every preset.** With `vcs.useIgnoreFile`, which all six presets enable, parent-directory patterns now apply to child paths, so a re-included directory is kept while its excluded siblings are ignored. Suppression comments now work throughout HTML-ish files and in snippets embedded in JavaScript. The Astro, Svelte and Vue changes reach you whenever you have such files, even though these presets exclude those frameworks' rules.
  - **Inherited from Biome — opt-in rules listed in stable categories.** These reach `react-strict`, `react-balanced` and both `-stable` variants, but not `recommended` or `react-recommended`. Fewer diagnostics from `useSimplifiedLogicExpression` (boolean literals on the right of `||` and `&&` outside boolean contexts), `useNamingConvention` (a `namespace` inside `declare global` or an external module declaration, which its safe fix used to rename), `noUndeclaredVariables` (Vue slot props), `noFocusedTests` (chained calls such as `builder.image(url).fit("max")`, and ordinary methods named `test`, `it` or `describe`), `useForOf` (loops that update their index in the body) and `noUnnecessaryConditions` (optional chaining on `RegExp.exec()` results). `noUnnecessaryConditions` also **newly reports** through nested generic type aliases. The safe fix of `noUselessStringConcat` now escapes embedded double quotes, and `noUselessReturn` no longer offers a safe fix that produced invalid code. More accurate type inference reduces false positives across the type-aware rules.
  - **Inherited from Biome — nursery rules these presets list**, so `react-strict` and `react-balanced` only. `useReactCompiler` now runs whatever React version `package.json` declares, or none: Biome 2.5.14 ran it only when React 19 or newer was declared, so `react-strict` users on React 18, or without React in `package.json`, now get its diagnostics on files that define components or hooks. It stays `off` in `react-balanced`. `noTailwindArbitraryValue` (strict only; `off` in balanced) now uses the same Tailwind detection as `useTailwindShorthandClasses`: it newly reports `tw` tagged templates and no longer reports `classNames()` calls. Tailwind classes are now also detected in Svelte, Vue and Astro class expressions that use no merging function, which reaches `useTailwindShorthandClasses` and, in strict, `noTailwindArbitraryValue`. **New diagnostics** from `useExhaustiveSwitchCases` (values created with the mapping overload of `Array.from`), and possibly from `noRestrictedDependencies`, whose replacement data was refreshed. `useValidTestTitle` no longer mistakes ordinary method calls named `test`, `it` or `describe` for tests, and `noFloatingPromises` and `noMisusedPromises` no longer overflow the stack on generic types in files that import each other.
  - **Eight new nursery rules**, `warn` in `react-strict`: `noMeaninglessVoidOperator` (`void` applied to a call that already returns nothing), `noMisplacedListElements` (`<li>` outside `<ul>`, `<ol>` or `<menu>`, in JSX and HTML), `noReactObjectTypeAsDefaultProp` (array, object and function default props in React components, which create a new value on every render), `noSelfImport` (a module that imports itself), `noTailwindRawColors` (Tailwind palette colors such as `bg-pink-500`), `useLogicalProperties` (CSS logical properties instead of physical ones), `usePromiseRejectErrors` (Promise rejection reasons that are not `Error` objects) and `useStrictBooleanExpressions` (truthiness checks on nullable booleans, strings and numbers). Only `noMeaninglessVoidOperator` has a fix, and it is unsafe. `noReactObjectTypeAsDefaultProp` and `noTailwindRawColors` defeat their framework gates: they reported identically with and without `react` or `tailwindcss` declared.
  - **Three of them are turned off in `react-balanced`**, as established by fixtures run against 2.5.15; the other five stay at `warn`. `noTailwindRawColors` → **off**: it reports every palette color, which is Tailwind's default way to color, and whether to require design-system color names is the project's choice — the ground on which balanced already turns `noTailwindArbitraryValue` off. `useLogicalProperties` → **off**: it reports every physical property, `width` and `height` included, so effectively every stylesheet; writing-mode support is the project's choice. `useStrictBooleanExpressions` → **off**: it reports every truthiness check on an optional boolean or string, the idiomatic optional-prop test, and has no option to narrow it; in JSX, `noLeakedRender` (`error` in both presets) still reports the `count && …` zero render it would catch.
  - **Excluded: `noAstroConflictingSetDirectives`, `noSvelteExportLet` and `useSvelteKitRuneImports`** (all nursery). Their only domains are `astro` and `svelte`, which these presets exclude.
  - **Counts.** `react-strict` and `react-balanced` go from 280 to 288 explicit rules (nursery 100 → 108), and balanced relaxations from 25 to 28. Both `-stable` variants are **unchanged — the same 180 rules and 15 relaxations** — because every addition and every new relaxation is in nursery, which `-stable` strips.
  - **README correction.** The React highlights said `useReactCompiler` stays silent unless `react` is an actual dependency. Under Biome 2.5.15 that is no longer true; the highlight now says it runs like the other framework rules, skipping files that define no component or hook.

## 1.19.0

### Minor Changes

- [#213](https://github.com/dvashim/biome-config/pull/213) [`9968fce`](https://github.com/dvashim/biome-config/commit/9968fce2967fd2c296777ec8accbba38c3a6fb3e) - Target Biome 2.5.14 and add six nursery rules
  
  - **`react-strict` and `react-balanced` now require Biome 2.5.14 or later.** They name six rules and one rule option that Biome 2.5.13 does not know, and 2.5.13 refuses to load them: it stops with `Found an unknown key` before linting anything. Upgrade `@biomejs/biome` together with this package. The other four presets list no new rules.
  - **Inherited from Biome — formatter output changes, so every preset.** Multiline template-literal interpolations keep their closing brace's indentation when the source indentation is not a multiple of the tab width. Own-line comments before a binary operator now stay above it, which matters here because all six presets set `operatorLinebreak: "before"`. A leading comment that forces type arguments onto several lines now gets a newline before the closing `>`. Multiline expressions after operators such as `!` no longer gain extra parentheses or moved comments, and unary operands with leading line comments lose redundant parentheses. In HTML, which all six presets format via `html.experimentalFullSupportEnabled`: line breaks between CJK characters are preserved instead of becoming spaces; PascalCase components such as `<Body>` in Vue, Svelte and Astro files are no longer formatted as the native element; unknown elements named like SVG elements are no longer block-formatted; and `<listing>` loses its special handling. `suite()` calls are now formatted as test declarations, like `describe()`.
  - **Inherited from Biome — parser.** A TypeScript class member that combines `readonly` and `accessor`, in either order, now reports an error, as does `accessor override`; `override accessor` now parses.
  - **Inherited from Biome — recommended rules, so every preset.** `useAnchorContent` now reports anchors without accessible content in HTML, Astro, Vue and Svelte files even when they carry `aria-label`, `aria-labelledby` or `title`, matching its JSX behaviour, so **expect new diagnostics** there. `noUselessFragments` (fragments with props in Astro), `noDescendingSpecificity` (no longer compares selectors across separate cascade layers) and `noUnusedImports` (type-only imports used in computed names of declared class properties) report less.
  - **Inherited from Biome — which files and fixes Biome touches, so every preset.** With `vcs.useIgnoreFile`, which all six presets enable, files re-included by a negation pattern in a nested `.gitignore` are now linted and formatted even when that file contains `*`, so files that were silently skipped may start reporting. `check --write` and `lint --write` now apply fixes inside HTML attribute expressions, such as a Svelte `onclick={…}` handler, where they previously reported a fix and changed nothing. Suppressions targeting the whole `assist` category, such as `biome-ignore-all assist`, are now respected. In editors, `source.fixAll.biome` no longer formats a file with parse errors, because these presets set `formatWithErrors: false`. Test rules now treat `suite`, `fsuite`, `xsuite` and `test.suite` blocks like `describe`. The Vue, Svelte and Astro changes reach you whenever you have such files, even though these presets exclude those frameworks' rules.
  - **Inherited from Biome — opt-in rules listed in stable categories.** These reach `react-strict`, `react-balanced` and both `-stable` variants, but not `recommended` or `react-recommended`. `useReadonlyClassProperties` now also reports static properties that are never reassigned, so **expect new diagnostics**. The fix from `useConsistentArrowReturn` now parenthesizes returned expressions that begin with an object literal, and the fix from `useSimplifiedLogicExpression` now keeps the line breaks in multiline conditions with line comments; both previously could produce broken code. Fewer false positives from `noUselessStringConcat`, `noNoninteractiveElementInteractions` (native `<dialog>`), `noUnknownAttribute` (fullscreen handlers, `credentialless`, `maskType` with React 19.3 or later), `useUniqueElementIds` (static IDs inside SVG), `useHookAtTopLevel`, `useSingleJsDocAsterisk`, and `noUndeclaredVariables` (aliased imports in Vue single-file components).
  - **Inherited from Biome — nursery rules these presets list**, so `react-strict` and `react-balanced` only. **New diagnostics** from `useIncludes` (now also `lastIndexOf()` comparisons and `some()` with a strict-equality callback), `useExhaustiveSwitchCases` (`for…of` over a class property; literal unions derived from `(typeof values)[number]` and `keyof typeof object`) and `noFloatingPromises` (promises returned through generic method signatures, including Playwright fixtures). `useConsistentTestIt` now rewrites imports along with calls; `noUndeclaredCustomProperties` no longer hangs on stylesheets imported from JavaScript; Tailwind classes with dashed base names such as `border-bs` parse correctly; and `useTailwindShorthandClasses` and `useExhaustiveSwitchCases` each drop a false positive.
  - **Six new nursery rules**, `warn` in `react-strict`: `noJsonUnsafeValues` (JSON numbers and strings that parse differently across tools, such as integers beyond 2^53 or lone surrogates), `noObsoleteTags` (obsolete HTML elements such as `<font>` and `<center>`, in HTML and JSX), `noReturnInFinally` (a `return` inside a `Promise#finally()` callback), `useConsistentFunctionStyle` (function declarations versus function expressions), `useConsistentObjectKeys` (JSON keys in one Unicode normalization form), and `useValidTestTitle` (empty, padded or non-string test titles). `useValidTestTitle`'s safe fix trims padded titles under `biome check --write`; `useConsistentObjectKeys` has an unsafe fix.
  - **Two of them are relaxed in `react-balanced`**, as established by fixtures run against 2.5.14. `useConsistentFunctionStyle` → **off**: under its default `"expression"` style it reports every function declaration that is not a default export — helpers, hooks and named-export components alike, which is the form React's own documentation uses. Which style to follow is a project's choice; set the rule's `style` option to enforce one. `useValidTestTitle` → **info**: listing it defeats its test-framework gate (it reported identically with and without `vitest` installed), but it only matches test blocks. Inside them, it reports any non-literal title, such as a string variable or `Foo.name`, as not a string, and no option exempts that.
  - **`useExhaustiveSwitchCases` sets `requireExplicitCase: true` in `react-strict`.** Both presets also list `useDefaultSwitchClause`, which requires a `default` clause in every switch. Under Biome's default for the new option, a `default` clause makes a switch exhaustive, so on code that satisfies `useDefaultSwitchClause`, `useExhaustiveSwitchCases` could never report a missing case. With the option set, strict reports the union members a switch leaves to `default`; complete switches and switches over non-union types are unaffected. `react-balanced` keeps Biome's default, accepting a `default` that deliberately covers the remaining members.
  - **Excluded: `noSvelteAtDebugTags` and `noVueUndeclaredDirectives`** (both nursery). Their only domains are `svelte` and `vue`, which these presets exclude.
  - **Counts move asymmetrically.** `react-strict` and `react-balanced` go from 274 to 280 explicit rules (nursery 94 → 100), and balanced relaxations from 22 to 25. Both `-stable` variants are **unchanged — the same 180 rules and 15 relaxations** — because every addition and every new relaxation is in nursery, which `-stable` strips.
  - **README correction.** The React strict section said the preset adds 263 rules; it had listed 274 since the previous release. It now gives the preset total, 280, and says what that number counts: every in-scope optional and nursery rule, plus deliberate overrides of recommended ones.

## 1.18.0

### Minor Changes

- [#206](https://github.com/dvashim/biome-config/pull/206) [`12bbe7b`](https://github.com/dvashim/biome-config/commit/12bbe7b2d3889500272d30d9bab6d75b21537f4b) - Target Biome 2.5.13 and add eleven nursery rules
- [#206](https://github.com/dvashim/biome-config/pull/206) [`332f58c`](https://github.com/dvashim/biome-config/commit/332f58c) - **Config shape: `recommended` is replaced by `"preset": "recommended"`.** Biome 2.5.0 superseded the `recommended` field, and its loader reports the lint one as deprecated for removal in the next major — but it only warns about the file it loaded directly, so a preset carrying it is invisible to everyone extending it. All six presets now use `preset` under `assist.actions`, and `recommended` / `react-recommended` under `linter.rules` as well. Behaviour is unchanged: a fixture extending the preset reports the same rules before and after. If you copied either field out of a preset into your own `biome.json`, `biome migrate` will rewrite it for you.
  
  - **Inherited from Biome — type-aware rules get better, and louder.** Type inference now derives an unannotated callback parameter's type from the signature of the function it is passed to, honours explicit type arguments on calls, and stops over-resolving namespace imports and imported generics. That improves `noFloatingPromises`, `noMisusedPromises`, `noBaseToString`, `useNullishCoalescing`, `useRegexpExec`, `noUnnecessaryConditions`, `useExhaustiveSwitchCases`, `noUnsafePlusOperands`, `useAwaitThenable` and `useArrayFind` — all ten listed in `react-strict`. **Expect new diagnostics on code you have not changed**, particularly floating promises reached through a callback parameter. A Zod-scale performance regression in the same machinery is fixed.
  - **Inherited from Biome — recommended rules, so every preset.** Nine fixes reach all six presets including `recommended` and both `-stable` variants, whose rule lists this release does not touch: `noUnusedVariables` (declaration-merging groups, merged namespaces, and Unicode escapes in identifiers now resolve to the same binding), `noUnusedPrivateClassMembers` (compound assignments like `??=` count as a read; destructuring from `this`; private method overloads), `noUselessConstructor` (TypeScript constructors forwarding an argument to `super` are kept), `useAriaPropsForRole` and `useFocusableInteractive` (non-focusable `role="separator"`), `useHeadingContent` (headings rendered via `set:html` / `v-html`), `noDescendingSpecificity`, `noShorthandPropertyOverrides` (`@supports` and nested blocks), and `noDuplicateProperties` (block at-rules).
  - **Inherited from Biome — opt-in rules these presets list.** `noInferrableTypes` (tighter diagnostic range), `useExplicitLengthCheck` (no longer reports value-producing `||` fallbacks or optional chains) and `noMisplacedAssertion` (recognises `@fast-check/vitest`'s `test.prop`) are not recommended, so their fixes reach the four presets that list them — `react-strict`, `react-balanced` and both `-stable` — and not `recommended` or `react-recommended`.
  - **Inherited from Biome — formatter output changes.** `declare` now prints before accessibility modifiers (`declare private readonly x`), matching Prettier and TypeScript; comments are no longer moved next to a generic's `<`, which produced invalid TypeScript; unquoted CSS URLs beginning with `@` or `!` parse, and escaped whitespace in raw URLs survives formatting. The `useSortedAttributes` assist no longer corrupts JSX attributes when nested elements also need sorting. Formatting is up to ~50% faster, and CSS and JSON linting is faster on large files.
  - **Inherited from Biome — parsers.** Astro and Svelte fixes land in files these presets process even though their rules are excluded by design: TypeScript and JSX inside Astro attribute expressions, HTML comments and `is:raw` children in expressions, CRLF multi-line expressions, and Svelte render-tag comment duplication. Astro template suppression comments now suppress HTML lint diagnostics, which reaches consumers here because all six presets set `html.experimentalFullSupportEnabled`.
  - **Eleven new nursery rules**, `warn` in `react-strict`: `noBunModules`, `noInvalidFileInputAccept`, `noThisOutsideOfClass`, `noUnmodifiedLoopCondition`, `noUnsafeIframeSandbox`, `noXorAsExponentiation`, `useBetterDomTraversing`, `useFlatMathMinMax`, `useLayeredStyles`, `useModernMathApis`, `useReactNamingConvention`.
  - **Three of them are relaxed in `react-balanced`**, established by fixture against 2.5.13 rather than inferred. `useLayeredStyles` → **off**: it reports every style rule *and* every bare `@import` that is not inside a cascade layer — including in CSS Modules, which are scoped by design — and publishes no option to exempt them, so a project that has not adopted `@layer` gets one diagnostic per rule per file. `useReactNamingConvention` → **info**: it fired in a fixture with no React dependency present, so listing it defeats its `react@>=16` gate, and what it enforces is a naming convention on context, id and ref bindings that fires across an entire existing codebase on first adoption. `useBetterDomTraversing` → **info**: a stylistic preference over ordinary DOM code whose fixes are unsafe by the rule's own account. `info` is Biome's own default for both of the latter two.
  - **`noBunModules` stays at `warn` in both**, with a caveat worth knowing: it suppresses itself when your `package.json` declares a matching dependency, but only partially. With `bun` declared, `import … from "bun"` goes quiet while `import … from "bun:sqlite"` still reports. A Bun-runtime project will see it on correct code and should turn it off; for the client-side web projects these presets target, a `bun:*` import is a real bug.
  - **Excluded: `noSvelteAtHtmlTags`, `noVueDeprecatedScopedSlots`, `useVueBaseImport`** (all nursery). Their only domains are `svelte` and `vue`, which these presets exclude.
  - **Counts move asymmetrically.** `react-strict` and `react-balanced` go from 263 to 274 explicit rules (nursery 83 → 94), and balanced relaxations from 19 to 22. Both `-stable` variants are **unchanged — 180 rules, 15 relaxations** — because all eleven additions and all three new relaxations are nursery, which `-stable` strips.

## 1.17.0

### Minor Changes

- [#202](https://github.com/dvashim/biome-config/pull/202) [`5cdf0a9`](https://github.com/dvashim/biome-config/commit/5cdf0a92c076a56430c353387d867e98707b88c9) - Target Biome 2.5.11 and add `noUndeclaredCustomProperties`
  
  - **Inherited from Biome — TypeScript.** `noUnusedVariables` no longer reports type parameters declared by non-default function overload signatures that have an implementation. That rule is recommended and domain-free, so it is active in **every** preset here — including `recommended` and both `-stable` variants, whose rule lists this release does not touch at all. If your code uses overload signatures, this removes false positives without any config change on your side.
  - **Inherited from Biome — Vue.** Two further `noUnusedVariables` fixes: `<script setup>` bindings used by CSS `v-bind()`, and variables or imports used as custom directives, are no longer reported as unused. `noGlobalAssign` no longer reports assignments to Vue setup-script bindings. Both rules are recommended, so both reach every preset.
  - **Inherited from Biome — Astro.** `useValidAnchor` now treats the JSX shorthand `<a {href}>` as a valid `href`; adjacent elements inside an Astro expression parse as an implicit fragment instead of erroring; unclosed void elements such as `{cond && <br>}` are accepted. These presets omit Astro *rules* by design, but they lint every file Biome can parse, so a project with `.astro` files inherits all of it.
  - **New rule: `noUndeclaredCustomProperties`** (nursery) — `warn` in `react-strict`, **`info` in `react-balanced`**. It reports `var(--x)` where `--x` has no visible declaration.
  - **Why `react-balanced` relaxes it.** Resolution is per file, established by fixture against 2.5.11 rather than inferred: a property declared in `tokens.css` and used in a sibling stylesheet is reported as undefined in the same run, a `var(--x, fallback)` does not suppress it, and the rule publishes no options to declare external names. The ordinary architecture — design tokens in one stylesheet, consumed everywhere — therefore produces a diagnostic on every `var()`. Balanced drops it to `info`, which is Biome's own default severity for the rule, so it stays visible for the self-contained stylesheets it does catch typos in without being raised to a warning it cannot help you act on. In JSX only the string `style="…"` attribute fires, and that is not valid React, so Tailwind and CSS-in-JS projects see nothing from it.
  - **Excluded: `noAstroSetHtmlDirective`** (nursery). Its only domain and only example language are Astro, which these presets exclude.
  - **Counts move asymmetrically.** `react-strict` and `react-balanced` go from 262 to 263 explicit rules (nursery 82 → 83), and balanced relaxations from 18 to 19. Both `-stable` variants are **unchanged — 180 rules, 15 relaxations** — because the new rule and its relaxation are nursery, which `-stable` strips.
  - **Also inherited.** Markdown formatting is now idempotent for fenced code inside blockquotes, and markedly faster; Vue interpolation stays attached to whitespace-sensitive element boundaries; `--stdin-file-path` honours full HTML support for Astro, Svelte and Vue, which these presets enable via `html.experimentalFullSupportEnabled`; and `noFloatingPromises` and `useArraySortCompare` skip needless type inference. No diagnostics change from those.

### Patch Changes

- [#202](https://github.com/dvashim/biome-config/pull/202) [`bc75cd5`](https://github.com/dvashim/biome-config/commit/bc75cd5ec6c5fcc5585dbbd7cbefdf546d728d79) - Correct the README's published rule counts
  
  - **Documentation only.** No preset changed. `react-strict` and `react-balanced` list the same 262 rules they have listed since the two out-of-scope GraphQL rules were removed, and both `-stable` variants list the same 180. Nothing about the diagnostics you receive changes.
  - **What was wrong.** The README advertised 264 explicit rules and 182 in the `-stable` variants — the counts from before that removal. Five sites were stale: the ladder bullet in the intro and all four count cells in the Configurations table. The per-category counts and the prose totals further down were already correct, which is exactly why the discrepancy survived: the build checked those and not these.
  - **Why it could not be caught.** `check:presets` read the README through matchers shaped around per-category bullets and em-dash prose. A preset's *total* was never part of the invariant, in the check or in the standing requirement behind it, so the Configurations table's bare numeric cells had nothing looking at them.
  - **Fixed for good.** The Configurations table is now parsed structurally — count columns located by header name, each row keyed by the `extends` path it already publishes — and reconciled against the presets, along with the intro bullet. The table must also carry one row per published preset, so a new preset cannot ship undocumented. Every matcher fails when it finds nothing, so rewording the text around a count reports a missing check rather than passing silently.

## 1.16.0

### Minor Changes

- [#199](https://github.com/dvashim/biome-config/pull/199) [`86644bc`](https://github.com/dvashim/biome-config/commit/86644bc52339ea7f17ee3291840463b9bdef6bd3) - Remove two GraphQL-only rules the React presets should never have listed
  
  - **Rule:** Remove `useDeprecatedDate` from `react-strict`, `react-balanced`, and both `-stable` variants. It requires a deletion date on GraphQL's `@deprecated` directive, and it is not one of Biome's recommended rules — so removing the entry **switches it off**. If you lint `.graphql` files and want it, enable it yourself.
  - **Rule:** Remove `noDuplicateEnumValueNames` from the same four presets. It requires unique enum value names in a GraphQL schema — not TypeScript enums. It **is** recommended, so removing the entry does not disable it: it reverts to Biome's default and stays active at **`error`** where these presets were publishing `warn`. If you lint `.graphql` files, expect that diagnostic to get louder, not quieter. The presets never decided to soften it — `warn` was simply the severity every added rule receives — so this restores the upstream default rather than changing a considered position.
  - **Scope:** Both rules target GraphQL exclusively, which these presets exclude by design and the README has always said they exclude. Both entered by accident: `useDeprecatedDate` in the bulk pass that added 41 opt-in rules for Biome 2.5.1, and `noDuplicateEnumValueNames` before the config files were renamed to `.json`.
  - **Presets:** `react-strict` and `react-balanced` now enumerate **262** rules (was 264); `react-strict-stable` and `react-balanced-stable` now enumerate **180** (was 182). `recommended` and `react-recommended` are unchanged.
  - **No Biome change:** the presets still target Biome 2.5.9 and no `$schema` moves. If you do not lint GraphQL, this release changes nothing for you.

### Patch Changes

- [#199](https://github.com/dvashim/biome-config/pull/199) [`4ef2ef1`](https://github.com/dvashim/biome-config/commit/4ef2ef1a1053db645ddd38caf23710370d2b6937) - Target Biome 2.5.10
  
  - **Target:** Advance the `$schema` URL to 2.5.10 across all six dist configs, `biome.json`, and the README. The `@biomejs/biome` requirement moves to `^2.5.10`.
  - **No rule changes.** 2.5.10 adds no lint rule and renames, graduates, or removes none, and adds no option to any rule these presets list — its configuration schema is byte-identical to 2.5.9's. Every preset lists exactly the rules it listed before, so no diagnostic changes because of this release.
  - **Inherited from Biome — Astro.** Sixteen parser fixes, the bulk of the release: an expression containing only a comment no longer fails to parse (which previously stopped the whole file from being formatted), a bare `<` in text is text, `{}` renders as nothing, fragment shorthand is supported, frontmatter is no longer cut short by `</script>` inside a string or by a line beginning with a dash, `is:raw` children are treated as raw text, colon-prefixed attributes such as `:href` parse, `{` inside `<math>` stays literal, `{{` opens an object literal rather than an interpolation, `<pre>` and `<textarea>` contents are parsed as markup, template-literal attribute values work, and HTML5 unquoted attribute values containing `` ` ``, `=`, `'` or `"` are accepted. These presets omit Astro-specific *rules* by design, but they lint every file Biome can parse — so if your project has `.astro` files, this release changes how they are parsed and formatted.
  - **Inherited from Biome — Vue.** Variables and imports used only by same-name bindings such as `:disabled` or `v-bind:disabled` are no longer reported as unused. That is `noUnusedVariables` and `noUnusedImports`, which are recommended and therefore active in **every** preset here, including `recommended` and both `-stable` variants. Separately, `useStrictMode` no longer reports Vue event handlers such as `@click="count++"`.
  - **Inherited from Biome — Svelte.** Biome no longer crashes on incomplete `{let}` or `{const}` declarations.
  - **Inherited from Biome — performance.** `noFloatingPromises` skips needless type inference on call arguments of methods on non-generic `new` instances, and eight test-quality rules got faster: `useNamedCaptureGroup`, `noMisplacedAssertion`, `noSkippedTests`, `noExportsInTest`, `noDuplicateTestHooks`, `noIdenticalTestTitle`, `useTestHooksInOrder`, and `useTestHooksOnTop`. No diagnostics change.
  - **Inherited from Biome — editors.** A memory leak in the LSP server, where usage grew over long editing sessions, is fixed.

## 1.15.1

### Patch Changes

- [#195](https://github.com/dvashim/biome-config/pull/195) [`6afb9d2`](https://github.com/dvashim/biome-config/commit/6afb9d2263dbc700a46057f6bd64bb7f6b9e23d4) - Document what a release inherits from Biome, and pin the README's remaining `$schema` examples
  
  - **Versioning:** Record that either release size can carry changes that come from Biome rather than from the presets. A release that advances the Biome version the presets target hands every preset that version's formatter output, parser coverage, and rule fixes — including `recommended`, `react-recommended`, and the `-stable` variants, whose rule lists did not move. 1.15.0 is the worked example: it changed HTML formatting for all six presets.
  - **Docs:** Pin the two FAQ `biome.json` snippets to `https://biomejs.dev/schemas/2.5.9/schema.json` rather than `schemas/latest`, matching the Usage example and the Requirements section's advice to use the version the presets target.
  - **Presets:** No preset changes — no `dist/*.json` file is touched, so no diagnostics change.

## 1.15.0

### Minor Changes

- [#193](https://github.com/dvashim/biome-config/pull/193) [`253412e`](https://github.com/dvashim/biome-config/commit/253412e37989142c2728ea5cb0bb3125e69ccfaf) - Target Biome 2.5.9 and add the four new rules that are in scope
  
  - **Target:** Advance the `$schema` URL to 2.5.9 across all six dist configs, `biome.json`, and the README.
  - **Rule:** Add `noUnsafeTypeAssertion` (`warn` in strict, `off` in balanced) — disallows every TypeScript type assertion except `as const`. Balanced turns it off: measured over 443 files of real React/TypeScript library code it produced 72 diagnostics, essentially all of them assertions that bridge a gap in a third-party or generic type (d3 domain tuples, `Object.entries` results, slot forwarding, generic reducers), where `satisfies`, type predicates, and assertion functions do not apply.
  - **Rule:** Add `useControlLabel` (`warn` in strict and balanced) — reports a `button` or `menuitem` with no accessible label, in JSX and HTML alike. A label from text content, `aria-label`, `aria-labelledby`, or `title` satisfies it, and anything it cannot resolve statically is assumed to provide one.
  - **Rule:** Add `useNamedLayer` (`warn` in strict and balanced) — disallows anonymous CSS cascade layers. An anonymous layer takes a slot in the cascade that no later rule can append to or reorder.
  - **Rule:** Add `useTailwindShorthandClasses` (`warn` in strict and balanced) — suggests a single shorter utility for functionally equivalent pairs, such as `size-4` for `w-4 h-4`.
  - **Omitted:** `useAstroClientOnlyDirectiveValue`, the fifth rule 2.5.9 adds, is excluded — its only domain is `astro`, and these presets exclude rules exclusive to non-React frameworks. 2.5.9 is the release that introduces Biome's `astro` domain.
  - **Scope:** These are the only rules 2.5.9 adds. None were renamed, graduated out of nursery, or removed, and the release adds no formatter, assist, or `files` option, and no option on any rule the presets already list.
  - **Stable variants:** All four additions are nursery, so `react-strict-stable` and `react-balanced-stable` are unchanged apart from their `$schema` line.
  - **Gating:** Like most framework rules these presets enable by name, `useTailwindShorthandClasses` ignores its dependency gate — it reports the same with and without `tailwindcss` in your `package.json`. It stays quiet for projects that do not use Tailwind anyway, because it only matches strings that already read as Tailwind utility classes.
  - **Inherited from Biome:** The HTML formatter changed in six ways, so **every** preset — including `recommended`, `react-recommended`, and both `-stable` variants, whose rule lists do not move — can format HTML differently than on 2.5.8. Blank lines between comment groups and after elements with trailing spaces are preserved; whitespace handling is fixed for `marquee`, `noscript`, `video`, `audio`, and `object`; text wrapping accounts for the width of an adjacent closing tag; a wrap no longer inserts rendered whitespace between an element and touching text; and a parent wraps when it starts or ends with a block-like child such as `source`, `track`, or `param`.
  - **Inherited from Biome:** The Tailwind parser now understands container-query variants (`@sm:`, `@max-lg:`, `@min-[400px]:`), child and descendant variants (`*:`, `**:`), the legacy leading `!` important marker, combinators and modifiers in arbitrary variants, and modifiers on bare utilities. Classes the 2.5.8 parser could not read now parse, so `useSortedClasses` can order them differently.
  - **Inherited from Biome:** The CSS parser now recovers at declaration boundaries after a bogus declaration, and accepts Tailwind container-query names in `@variant` such as `@xl`, which previously raised a parse error and a spurious `noUnknownAtRules` diagnostic.
  - **Inherited from Biome:** Several fixes make rules these presets activate report less, and need nothing from you — `noComponentHookFactories` only reports a `use`-prefixed variable when a function is assigned directly, `useExpect` recognizes Vitest Browser Mode `expect.element()`, `useJsxKeyInIterable` no longer reports Astro files, `noSvgWithoutTitle` accepts the `aria-hidden` boolean shorthand, and `useGenericFontNames` accepts the `math` generic family.

## 1.14.0

### Minor Changes

- [#191](https://github.com/dvashim/biome-config/pull/191) [`c8d4dd6`](https://github.com/dvashim/biome-config/commit/c8d4dd63a591adfc382c145c160ff17605c776ad) - Target Biome 2.5.8 and add the two new rules that are in scope
  
  - **Target:** Advance the `$schema` URL to 2.5.8 across all six dist configs, `biome.json`, and the README.
  - **Rule:** Add `noInvalidPropertyInitValue` (`warn` in strict and balanced) — checks that a CSS `@property` rule's `initial-value` matches the format its `syntax` declares. Browsers silently refuse to register a custom property whose `initial-value` does not match, so this catches an otherwise invisible failure.
  - **Rule:** Add `useReactCompiler` (`warn` in strict, `off` in balanced) — runs React Compiler in lint mode and reports components and hooks it cannot safely compile. Balanced turns it off because the rule reports code that is correct today, flagging only its incompatibility with an architecture most projects have not adopted.
  - **Omitted:** `noSvelteLegacyConst`, the third rule 2.5.8 adds, is excluded — its only domain is `svelte`, and these presets exclude rules exclusive to non-React frameworks.
  - **Scope:** These are the only rules 2.5.8 adds. None were renamed, graduated out of nursery, or removed, and the release adds no formatter, assist, or `files` option, and no option on any rule the presets already list.
  - **Stable variants:** Both additions are nursery, so `react-strict-stable` and `react-balanced-stable` are unchanged apart from their `$schema` line.
  - **Gating:** Unlike the other framework rules these presets enable by name, `useReactCompiler` re-checks for its dependency at runtime. Without `react` in your `package.json` it reports nothing and costs nothing. On React sources it added roughly 16% to lint time on a 60-file benchmark.
  - **Inherited from Biome:** HTML `style` attribute values are now parsed as CSS, and every CSS lint rule applies inside them — projects with HTML files may see new diagnostics inside `style="..."`.
  - **Inherited from Biome:** `useSortedClasses` now orders variants under `sort_v4`, so `biome check --write` can reorder Tailwind classes differently than on 2.5.7, producing a one-time diff.
  - **Inherited from Biome:** Three fixes make existing rules report less and need nothing from you — `useAwait` no longer reports async functions containing an `await using`, `noUselessUndefined` no longer reports `return undefined` under a non-`undefined` return type annotation, and `noUndeclaredVariables` no longer reports Vue template globals.

## 1.13.1

### Patch Changes

- [#188](https://github.com/dvashim/biome-config/pull/188) [`9b9fdfe`](https://github.com/dvashim/biome-config/commit/9b9fdfeb60477628f82fd805d173f6aca273cbca) - Update release tooling and development dependencies
  
  - **Tooling:** Bump Changesets to v3 and upgrade `changesets/action` to the v2 major it requires, restoring git tag and GitHub release creation on publish
  - **Tooling:** Point the Changesets config `$schema` at `@changesets/config@4.0.0`
  - **Tooling:** Bump pnpm to 11.21.0 and refresh development dependencies
  - **Docs:** Remove an obsolete CI troubleshooting note from the contributor guide

## 1.13.0

### Minor Changes

- [#182](https://github.com/dvashim/biome-config/pull/182) [`feb59f6`](https://github.com/dvashim/biome-config/commit/feb59f617dcdf69d44f43b3206efe8ae0e6e6de1) - Bump Biome from 2.5.6 to 2.5.7. Update the `$schema` URL across all six dist configs, `biome.json`, and the README. Add the three new nursery rules to `react-strict` and `react-balanced`:

  - `noExtendNative` (`warn` in both) — reports extending the prototype of a built-in, whether by direct assignment (`Array.prototype.times = …`) or through `Object.defineProperty`, since the added property leaks into every value of that type.
  - `noNonScalableViewport` (`warn` in both) — reports `<meta name="viewport" content="…user-scalable=no">`, which blocks zoom and fails WCAG 1.4.4. Biome's own default severity is `error`; the presets list it at `warn` so upgrading cannot turn a passing build red on a rule you never opted into.
  - `noTailwindArbitraryValue` (`warn` in `react-strict`, `off` in `react-balanced`) — reports Tailwind arbitrary values such as `w-[400px]`, `text-[[#555](https://github.com/dvashim/biome-config/issues/555)]`, and `[color:red]` in class attributes, configured utility functions, and tagged templates. Arbitrary values are a deliberate escape hatch in real Tailwind codebases, so balanced ships it off. It is the first balanced relaxation that lives in `nursery`, so unlike the other 15 it does not carry into `react-balanced-stable`.

  These are the only rules Biome 2.5.7 adds — none were renamed, graduated out of nursery, or removed — and the release introduces no new formatter, assist, or `files` options. It does add `ignoreIfStatements` to `useNullishCoalescing`, along with new default behavior: Biome now reports `if` statements that only assign to a nullish variable (`if (!a) { a = b }`) as candidates for `??=`. Both presets keep their bare `"warn"` entry and inherit that default, so upgrading Biome can surface new diagnostics there — set `ignoreIfStatements: true` to opt out.

  `react-strict` and `react-balanced` now enumerate 258 rules each (76 nursery); the `-stable` variants are unchanged apart from the `$schema` bump, since nursery rules are stripped from them.

## 1.12.0

### Minor Changes

- [#180](https://github.com/dvashim/biome-config/pull/180) [`6b0409b`](https://github.com/dvashim/biome-config/commit/6b0409b00293873def77956881c8eafed869e389) - Bump Biome from 2.5.5 to 2.5.6. Update the `$schema` URL across all six dist configs, `biome.json`, and the README. Add one new nursery rule to `react-strict` and `react-balanced`:

  - `noJsRestrictedProperties` — bans access to specific object/property pairs, and reports them in object destructuring too. It requires explicit configuration and emits nothing until you supply its `entries`, so it ships at `warn` with no options, matching the existing `noRestrictedGlobals` / `noRestrictedImports` / `noRestrictedTypes` family. Configure it to ban project-specific property access, e.g. `require.ensure` or `__defineGetter__`.

  It is the only rule Biome 2.5.6 adds — none were renamed, graduated out of nursery, or removed — and the release introduces no new formatter, assist, or `files` options. `react-strict` and `react-balanced` now enumerate 255 rules each; the `-stable` variants are unchanged apart from the `$schema` bump, since nursery rules are stripped from them.

## 1.11.1

### Patch Changes

- [#176](https://github.com/dvashim/biome-config/pull/176) [`9cb6a31`](https://github.com/dvashim/biome-config/commit/9cb6a318505d762d35a6cf6191ae2ccadbe3637e) - Documentation only — no preset rule or setting changed.

  Restructure the README around the questions a consumer actually arrives with: a promoted **Requirements** section, install commands for npm/pnpm/yarn/bun, and a **Usage** section that now shows how to _run_ Biome (`biome check`, `--write`, `package.json` scripts, editor extension) rather than stopping at the `extends` line. The **Configurations** table gains explicit rule counts per preset and documents the previously unlisted `react/<level>` slash export paths.

  Corrections and additions:

  - The strict preset is described as **254 rules** (was "~250"), and its scope now names JSON alongside JS/TS/JSX, CSS, and HTML.
  - The **a11y** bullet carries its rule count (8), matching every other category.
  - The balanced relaxation table gains a **Category** column — the key needed to override a rule — and is sorted by category.
  - The defaults tables now document `javascript.globals` and the `javascript.parser` options, and the JSON table is labelled as parser options. Reference tables beyond the formatter settings moved into a collapsible block.
  - New FAQ entries: why Next.js diagnostics appear in non-Next.js projects (framework rules are enabled by name, not by domain detection) and how to migrate from ESLint/Prettier.
  - New **Versioning** section stating what makes a release minor (a rule-list change) versus patch, with a link to the changelog.

## 1.11.0

### Minor Changes

- [#173](https://github.com/dvashim/biome-config/pull/173) [`5146bca`](https://github.com/dvashim/biome-config/commit/5146bca5afc67ad1369d2e7ce14fac6aa2b6abb5) - Bump Biome from 2.5.4 to 2.5.5. Update the `$schema` URL across all six dist configs, `biome.json`, and the README. Add one new nursery rule to `react-strict` and `react-balanced`:

  - `noNegationInEqualityCheck` — flags a negated operand on the left of a strict equality check (`!foo === bar`). Operator precedence evaluates that as `(!foo) === bar`, which is almost always a mistake for `foo !== bar`. The rule ships an unsafe fix that flips the operator.

  It is the only rule Biome 2.5.5 adds — none were renamed, graduated out of nursery, or removed. `react-strict` and `react-balanced` now enumerate 254 rules each; the `-stable` variants are unchanged apart from the `$schema` bump, since nursery rules are stripped from them.

## 1.10.3

### Patch Changes

- [#169](https://github.com/dvashim/biome-config/pull/169) [`ece8655`](https://github.com/dvashim/biome-config/commit/ece86555f1b0276137a4a12dacfc93dec8e834a0) - Update the presets to target Biome 2.5.4: bump the `$schema` URL in all six dist configs (and `biome.json`) and the documented version in the README (2.5.3 → 2.5.4). No rule changes — 2.5.4 is a bug-fix/formatter patch that adds no new lint rules and renames, graduates, or removes none. Its rule-adjacent fixes touch rules the presets already cover (`noLabelWithoutControl`, `noCommentText`) or enhance an already-enabled one (`useSortedClasses`), so the strict/balanced rule lists and the `-stable` variants are unchanged.

## 1.10.2

### Patch Changes

- [#163](https://github.com/dvashim/biome-config/pull/163) [`77d0663`](https://github.com/dvashim/biome-config/commit/77d0663f5b37232db7a57a1b222185a21367ee64) - Update the presets to target Biome 2.5.3: bump the `$schema` URL in all six dist configs (2.5.1 → 2.5.3) and the documented version requirement in the README. No rule changes — 2.5.2 and 2.5.3 are bug-fix releases; the only new rule (`noSvelteUnnecessaryStateWrap`, nursery) is Svelte-specific and out of scope for these presets.

## 1.10.1

### Patch Changes

- [#159](https://github.com/dvashim/biome-config/pull/159) [`d43d12b`](https://github.com/dvashim/biome-config/commit/d43d12bfb3b41a289d1d368238ae00e93904dfbb) - Internal release-tooling cleanup — no changes to the published config presets.

## 1.10.0

### Minor Changes

- [#154](https://github.com/dvashim/biome-config/pull/154) [`66b3c40`](https://github.com/dvashim/biome-config/commit/66b3c406c0fca9ae58438f3e345c2ea378432862) - Upgrade presets to Biome 2.5.1 and expand opt-in rule coverage. Requires Biome 2.5.1 or newer.

  - Bump the dist `$schema` to 2.5.1. Relocate the 32 rules that graduated out of `nursery` into their stable categories (severity preserved per preset), rename `noMultiStr`→`noMultilineString`, `useFind`→`useArrayFind`, `useSpread`→`useSpreadOverApply`, and drop the removed `noFloatingClasses`.
  - Add 41 in-scope opt-in rules to `react-strict` and `react-balanced` at `warn`, including Next.js and React Native domain rules — e.g. `useExhaustiveDependencies`, `useHookAtTopLevel`, `useJsxKeyInIterable`, `noDangerouslySetInnerHtml`, `noImgElement`, `noReactNativeRawText`. `react-balanced` disables `noImgElement` (it fires on any `<img>`).
  - Drop `noDuplicateEnumValues` and `noProto`: they graduated into recommended-stable slots and are now active via `recommended: true`.
  - The added `noRestricted*` rules are inert until you supply options.

  Each preset now enumerates 253 rules; the `-stable` variants are regenerated without nursery.

## 1.9.1

### Patch Changes

- [#144](https://github.com/dvashim/biome-config/pull/144) [`8000f06`](https://github.com/dvashim/biome-config/commit/8000f0681418a8c7ef480245797f41c6bc305dec) - Upgrade to Biome 2.4.16 and improve the README

  - **Config:** Sync the `$schema` URL in all presets to 2.4.16. Biome 2.4.16 is a patch release that adds no new lint rules, so the rule sets are unchanged.
  - **Docs:** Restructure the README — add a description, table of contents, install requirements, and Contributing/License sections; consolidate the six usage examples into one canonical example plus a linked preset table; add a "What version of Biome and Node do I need?" FAQ entry; and correct the a11y rule description.

## 1.9.0

### Minor Changes

- [#138](https://github.com/dvashim/biome-config/pull/138) [`5c7a07f`](https://github.com/dvashim/biome-config/commit/5c7a07fb5d78a2ac00fbd3a06cd7502460c7f148) - Bump Biome from 2.4.14 to 2.4.15. Update `$schema` URLs across all configs, `biome.json`, and README. Add three new nursery rules to `react-strict` and `react-balanced` configs:

  - `noBaseToString` — flag stringification sites that fall back to Object's default `"[object Object]"` formatting (e.g. `` `${obj}` ``, `String(obj)`, `obj + ""`) so the issue surfaces at the cast site instead of in logs/UI.
  - `useTestHooksInOrder` — enforce that Jest/Vitest lifecycle hooks (`beforeAll`, `beforeEach`, `afterEach`, `afterAll`) are declared in the order they execute, making setup and teardown easier to reason about.
  - `useThisInClassMethods` — flag instance methods, getters, setters, and function-valued instance fields that don't use `this`; based on ESLint's `class-methods-use-this`.

  The four Vue-only rules from 2.4.15 (`useVueNextTickPromise`, `noVueVOnNumberValues`, `useVueValidVFor`, `noVueImportCompilerMacros`) are intentionally omitted — this package targets React.

  **Tooling (maintainer-only, no consumer impact):**

  - Add `scripts/sync-stable.mjs` plus `pnpm sync-stable` and `pnpm check:sync-stable` package scripts. The `-stable` variants of `react-strict` and `react-balanced` are now auto-derived from their parent configs (parent minus the `nursery` section); the `check:sync-stable` script runs as part of `pnpm check` and fails CI on drift, so manual edits to `-stable` files no longer compile cleanly without a corresponding parent edit.
  - Disable the "Thanks @user!" attribution line in generated CHANGELOG entries via `disableThanks: true` in `.changeset/config.json`.

## 1.8.0

### Minor Changes

- [#132](https://github.com/dvashim/biome-config/pull/132) [`20b1fea`](https://github.com/dvashim/biome-config/commit/20b1fea9d660fc4c2375509dc18818d295840f9d) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump Biome from 2.4.13 to 2.4.14. Update `$schema` URLs across all configs, `biome.json`, and README. Add four new nursery rules to `react-strict` and `react-balanced` configs:

  - `noExcessiveNestedCallbacks` — disallow callbacks nested deeper than the configured maximum, reducing hard-to-follow "callback hell" patterns.
  - `noReactStringRefs` — disallow legacy React string refs (`ref="hello"`, `this.refs.hello`) and template-literal refs (`` ref={`hello`} ``); prefer callback refs, `createRef()`, or `useRef()` since string refs are deprecated.
  - `useMathMinMax` — prefer `Math.min()` / `Math.max()` over equivalent ternary comparisons (e.g. `a < b ? a : b` → `Math.min(a, b)`) for readability.
  - `useTestHooksOnTop` — flag lifecycle hooks (`beforeEach`, `beforeAll`, `afterEach`, `afterAll`) that appear after test cases in the same block; ensures hooks are defined before any test for clearer setup ordering.

## 1.7.0

### Minor Changes

- [#123](https://github.com/dvashim/biome-config/pull/123) [`0dec233`](https://github.com/dvashim/biome-config/commit/0dec2334d755c22103d39e505850a207503a4fa3) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump Biome from 2.4.12 to 2.4.13. Update `$schema` URLs across all configs, `biome.json`, and README. Add six new nursery rules to `react-strict` and `react-balanced` configs:

  - `noJsxLeakedDollar` — flag text nodes with a trailing `$` before a JSX expression (e.g. `<div>Hello ${user.name}</div>`), a common leftover when a template literal is converted to JSX.
  - `noLoopFunc` — warn when a function declared inside a loop captures outer variables that can change across iterations (classic closure-over-loop-variable bug).
  - `noUnnecessaryTemplateExpression` — flag template literals whose contents are only string literal expressions (e.g. `` `${"hello"}` `` → `"hello"`, `` `${"a"}${"b"}` `` → `"ab"`).
  - `useDomNodeTextContent` — prefer `textContent` over `innerText` for DOM node access; `textContent` is cheaper and does not trigger layout reflow.
  - `useDomQuerySelector` — prefer `querySelector()` / `querySelectorAll()` over `getElementById()`, `getElementsByClassName()`, and similar legacy DOM methods for a single consistent query API.
  - `useRegexpTest` — enforce `RegExp.prototype.test()` over `String.prototype.match()` / `RegExp.prototype.exec()` in boolean contexts; `test()` returns a boolean directly and avoids allocating a match-result array.

  Four React Native-only rules from 2.4.13 (`noReactNativeDeepImports`, `noReactNativeLiteralColors`, `noReactNativeRawText`, `useReactNativePlatformComponents`) are intentionally omitted — this package targets React for the web.

## 1.6.0

### Minor Changes

- [#117](https://github.com/dvashim/biome-config/pull/117) [`d93241a`](https://github.com/dvashim/biome-config/commit/d93241a7bb20d65dd9ae16cf32fb861b59ddd036) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add stable config variants and upgrade Biome to 2.4.12

  - **New configs:** Add `react-strict-stable` and `react-balanced-stable` presets — same as their parent configs but without nursery (experimental) rules
  - **Upgrade:** Bump Biome from 2.4.11 to 2.4.12
  - **New rules:** Add 9 new nursery rules to strict and balanced configs

## 1.5.13

### Patch Changes

- [#111](https://github.com/dvashim/biome-config/pull/111) [`e3a91db`](https://github.com/dvashim/biome-config/commit/e3a91db8d8a638b590ac35a4bf6af3fff4a63d16) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump Biome from 2.4.10 to 2.4.11. Update `$schema` URLs across all configs, `biome.json`, and README. Add five new nursery rules to `react-strict` and `react-balanced` configs: `useConsistentTestIt`, `useExplicitReturnType`, `noMisleadingReturnType`, `useDisposables`, `noUselessTypeConversion`.

## 1.5.12

### Patch Changes

- [#108](https://github.com/dvashim/biome-config/pull/108) [`8cd8f09`](https://github.com/dvashim/biome-config/commit/8cd8f09984748d17fa2962493a34bcca59bdf7f6) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Fix package.json overrides to match all monorepo files using `**/package.json` glob pattern

## 1.5.11

### Patch Changes

- [#106](https://github.com/dvashim/biome-config/pull/106) [`bfe6ac2`](https://github.com/dvashim/biome-config/commit/bfe6ac2d12c7e8a07e6cf509074980d0de31df39) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add socket.dev badge and switch shields.io badges to default style

## 1.5.10

### Patch Changes

- [#104](https://github.com/dvashim/biome-config/pull/104) [`c2a3705`](https://github.com/dvashim/biome-config/commit/c2a3705757fcc350dfd2e843ff959ef10b5a528f) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Remove comments from dist config files and rename from .jsonc to .json

  - **Refactor:** Remove all `// MARK:` comments from dist config files
  - **Refactor:** Rename dist config files from `.jsonc` to `.json`
  - **Docs:** Update CLAUDE.md to reflect comment removal and file rename

## 1.5.9

### Patch Changes

- [#99](https://github.com/dvashim/biome-config/pull/99) [`2112b19`](https://github.com/dvashim/biome-config/commit/2112b19fcbcae12fc0cc032a263deb6fe4d0a553) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump Biome from 2.4.9 to 2.4.10. Update `$schema` URLs across all configs, `biome.json`, and README. Add two new nursery rules to `react-strict` and `react-balanced` configs: `noImpliedEval`, `noUnsafePlusOperands`.

## 1.5.8

### Patch Changes

- [#96](https://github.com/dvashim/biome-config/pull/96) [`394b02f`](https://github.com/dvashim/biome-config/commit/394b02f723bdd495763f4cc3a14c3803e202c3ba) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Improve supply chain security posture

  - **Metadata:** Add explicit homepage and bugs fields to package.json
  - **CI:** Add harden-runner to check and release workflows
  - **CI:** Add OpenSSF Scorecard workflow

## 1.5.7

### Patch Changes

- [#94](https://github.com/dvashim/biome-config/pull/94) [`83766fc`](https://github.com/dvashim/biome-config/commit/83766fc30bd4dc9176351ccd59671c69afbd36fe) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Simplify CI check and release workflows

## 1.5.6

### Patch Changes

- [#92](https://github.com/dvashim/biome-config/pull/92) [`e371f3e`](https://github.com/dvashim/biome-config/commit/e371f3e2981e710a0c8474fdfd44b9fce258747e) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Improve README documentation and clean up base config

  - **Docs:** Restructure README badges using reference-style links for cleaner diffs; add CI status badge (pointing to `check.yml` workflow) and MIT license badge; reorder badges to follow convention (CI, version, downloads, license, tooling)
  - **Docs:** Add `files.includes` details to each React config example comment; add FAQ section covering config selection, rule overrides, file exclusions, TypeScript support, and monorepo usage
  - **Refactor:** Remove redundant `files.includes: ["**"]` from base recommended config (`dist/biome.recommended.jsonc`) and root `biome.json` — Biome processes all supported files by default when no `includes` is set

## 1.5.5

### Patch Changes

- [#88](https://github.com/dvashim/biome-config/pull/88) [`3a39d07`](https://github.com/dvashim/biome-config/commit/3a39d07119b04b73188bd7ee0c811cd1e49cd8a2) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add Dependabot for automated npm and GitHub Actions dependency updates

## 1.5.4

### Patch Changes

- [#85](https://github.com/dvashim/biome-config/pull/85) [`028fef3`](https://github.com/dvashim/biome-config/commit/028fef3c76738e115e866b9bc06ec95601180f49) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Switch to npm Trusted Publishing and env-based provenance

## 1.5.3

### Patch Changes

- [#83](https://github.com/dvashim/biome-config/pull/83) [`ef190bb`](https://github.com/dvashim/biome-config/commit/ef190bbfd2842e3b7805160695a460f0cc258c8d) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump version to validate the new publishing setup

## 1.5.2

### Patch Changes

- [#79](https://github.com/dvashim/biome-config/pull/79) [`fc1d8e1`](https://github.com/dvashim/biome-config/commit/fc1d8e1c9219520b9c62d1a5acbe0d090d9d14da) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Disable `useSortedKeys` assist for `package.json` in all dist configs

## 1.5.1

### Patch Changes

- [#76](https://github.com/dvashim/biome-config/pull/76) [`c034990`](https://github.com/dvashim/biome-config/commit/c0349901270271dc6267569ee80a1089cc94e925) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Upgrade `pnpm/action-setup` from v4 to v5 and skip check workflow on direct pushes to main

## 1.5.0

### Minor Changes

- [#74](https://github.com/dvashim/biome-config/pull/74) [`d11e1ec`](https://github.com/dvashim/biome-config/commit/d11e1ec20b969d3da1913f637e0bf7e62e3d0ec1) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Upgrade Biome to 2.4.9 and add new nursery rules

  - **Dependencies:** Upgrade `@biomejs/biome` from 2.4.8 to 2.4.9 and `validate-package-exports` from 0.22.0 to 0.23.0
  - **Rules:** Add 3 new nursery rules to strict and balanced configs:
    - `noDuplicateSelectors` (warn) — prevent duplicate CSS selectors
    - `noInlineStyles` (warn) — discourage inline styles in JSX
    - `noUntrustedLicenses` (warn) — flag dependencies with untrusted licenses
  - **Config:** Update `biome.json` to expand `files.includes` from `["**/dist"]` to `["**"]` so Biome processes all project files, and add an override to disable `useSortedKeys` for `package.json` (which uses conventional, non-alphabetical key order)
  - **Schema:** Update `$schema` URL to 2.4.9 across all four dist config files, `biome.json`, and `README.md`

## 1.4.0

### Minor Changes

- [#72](https://github.com/dvashim/biome-config/pull/72) [`92cd704`](https://github.com/dvashim/biome-config/commit/92cd7043bdbbfbdcf63ae3b31e656b4dddbad15b) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add package.json expanded formatting override to all config presets

## 1.3.4

### Patch Changes

- [#70](https://github.com/dvashim/biome-config/pull/70) [`0c624fc`](https://github.com/dvashim/biome-config/commit/0c624fc6f2151936991dd4b6fb5fe6465e8c914d) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to 2.4.8 and apply minor fixes

  - **Deps:** Update `@biomejs/biome` to v2.4.8 and `validate-package-exports` to v0.22.0
  - **Rules:** Add `noDrizzleDeleteWithoutWhere` and `noDrizzleUpdateWithoutWhere` nursery rules
  - **Fix:** Enable VCS integration (`"enabled": true`) in all dist configs
  - **Docs:** Update schema URLs, rule counts, and add Drizzle rules to README

## 1.3.3

### Patch Changes

- [#68](https://github.com/dvashim/biome-config/pull/68) [`be47398`](https://github.com/dvashim/biome-config/commit/be473987b9c415fcaabd6af72f15d9bc47ed5ed3) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to v2.4.7 and add new nursery linter rules

  - **Deps:** Update `@biomejs/biome` to v2.4.7 and `validate-package-exports` to v0.21.0
  - **Rules:** Add `noEmptyObjectKeys`, `noTopLevelLiterals`, `useBaseline`, and `useImportsFirst` nursery rules to strict and balanced configs
  - **Tooling:** Add `/add-rule` slash command for inserting Biome linter rules into dist config files

## 1.3.2

### Patch Changes

- [#66](https://github.com/dvashim/biome-config/pull/66) [`c08283d`](https://github.com/dvashim/biome-config/commit/c08283d7708f05b85564855b55e1ff97b6efb97e) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome version to 2.4.6

  - Update `@biomejs/biome` dependency and schema URLs to 2.4.6
  - **CI:** Fix dangerous `cancel-in-progress` on release workflow, add explicit permissions, gate release on checks, add npm provenance
  - **CI:** Add `.node-version` file and use `node-version-file` in workflows
  - **Config:** Fix changeset access mismatch (`restricted` → `public`)

## 1.3.1

### Patch Changes

- [#64](https://github.com/dvashim/biome-config/pull/64) [`9f6acc3`](https://github.com/dvashim/biome-config/commit/9f6acc311e860f9d1f3d7cd3779fcb9b998b7fe9) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Disable `noUnresolvedImports` rule in react-strict and react-balanced configs since TypeScript already performs these checks

## 1.3.0

### Minor Changes

- [#62](https://github.com/dvashim/biome-config/pull/62) [`f194b15`](https://github.com/dvashim/biome-config/commit/f194b155148cbadfc6b92c354a27f170688a53da) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - ## Upgrade Biome to v2.4.5 and migrate config files to JSONC

  ### Biome version

  - Upgraded `@biomejs/biome` from `^2.4.4` to `^2.4.5`
  - Updated schema URL to `2.4.5` in all config files

  ### Config format migration

  - Renamed all dist config files from `.json` to `.jsonc`
  - Added `// MARK:` section comments throughout all config files for navigation
  - Updated package exports to reference `.jsonc` files

  ### New nursery rules (react-strict and react-balanced)

  - `useArraySome`
  - `useNamedCaptureGroup`
  - `useNullishCoalescing`
  - `useUnicodeRegex`

  ### Documentation

  - Updated README with revised Defaults and Rules sections
  - Added strict-vs-balanced comparison table

## 1.2.1

### Patch Changes

- [#60](https://github.com/dvashim/biome-config/pull/60) [`f760e69`](https://github.com/dvashim/biome-config/commit/f760e6986f11da997bd78acde2e962cd1946b313) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to the latest version (currently 2.4.4)

  - add nursery rules to the react strict/balanced configuration
    - ✔ lint/nursery/noConditionalExpect
    - ✔ lint/nursery/noPlaywrightElementHandle
    - ✔ lint/nursery/noPlaywrightEval
    - ✔ lint/nursery/noPlaywrightForceOption
    - ✔ lint/nursery/noPlaywrightMissingAwait
    - ✔ lint/nursery/noPlaywrightNetworkidle
    - ✔ lint/nursery/noPlaywrightPagePause
    - ✔ lint/nursery/noPlaywrightUselessAwait
    - ✔ lint/nursery/noPlaywrightWaitForNavigation
    - ✔ lint/nursery/noPlaywrightWaitForSelector
    - ✔ lint/nursery/noPlaywrightWaitForTimeout
    - ✔ lint/nursery/useExpect
    - ✔ lint/nursery/usePlaywrightValidDescribeCallback

## 1.2.0

### Minor Changes

- [#58](https://github.com/dvashim/biome-config/pull/58) [`714931b`](https://github.com/dvashim/biome-config/commit/714931b44a49ff6ab2ed50bd48b3d0b7bf7fe818) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to the latest version (currently 2.4.0)

  - json: apply useSortedKeys with groupByNesting

  - assist/source/noDuplicateClasses = true
  - javascript.experimentalEmbeddedSnippetsEnabled = on

  - promote nursery rules to stable groups, making them production-ready

## 1.1.13

### Patch Changes

- [#56](https://github.com/dvashim/biome-config/pull/56) [`c5c5a79`](https://github.com/dvashim/biome-config/commit/c5c5a79b2dc2d055deeb1f699e2b338fde1f9442) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to the latest version (currently 2.3.15)

  React strict configuration:

  - add rule [lint/nursery/noNestedPromises](https://biomejs.dev/linter/rules/no-nested-promises/) `warn`
  - add rule [lint/nursery/noUselessReturn](https://biomejs.dev/linter/rules/no-useless-return/) `warn`

## 1.1.12

### Patch Changes

- [#54](https://github.com/dvashim/biome-config/pull/54) [`8e8082e`](https://github.com/dvashim/biome-config/commit/8e8082e7ac02ba90ce395c9337489219c06f0c22) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Bump version

## 1.1.11

### Patch Changes

- [#49](https://github.com/dvashim/biome-config/pull/49) [`8c9fbe5`](https://github.com/dvashim/biome-config/commit/8c9fbe5676668e662cd6e852d8fd9f2e6f6dd0c5) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update react-balanced config - set noExcessiveLinesPerFunction.maxLines = 100

## 1.1.10

### Patch Changes

- [#45](https://github.com/dvashim/biome-config/pull/45) [`3c3e9db`](https://github.com/dvashim/biome-config/commit/3c3e9db35f525841825e4afd0b6541984e777700) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add workflow job dependency

## 1.1.9

### Patch Changes

- [#43](https://github.com/dvashim/biome-config/pull/43) [`52efeb2`](https://github.com/dvashim/biome-config/commit/52efeb27a387649b3bf9d73848eec1a716506bfe) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update workflow job names

## 1.1.8

### Patch Changes

- [`c324fd6`](https://github.com/dvashim/biome-config/commit/c324fd67e14c7b9ea271e7cbfd6b7d4b3d9482ee) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update Biome to v2.3.14, overhaul some rules, improve readme

## 1.1.7

### Patch Changes

- [#40](https://github.com/dvashim/biome-config/pull/40) [`be687a6`](https://github.com/dvashim/biome-config/commit/be687a628e89fb2c05486e3028ee88dbb45ac0b6) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Add new nursery rules for react domain, add balanced config

## 1.1.6

### Patch Changes

- [#38](https://github.com/dvashim/biome-config/pull/38) [`aa1b589`](https://github.com/dvashim/biome-config/commit/aa1b589d62ea9012fdb63a076adcdb07cca2e533) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update biome version

## 1.1.5

### Patch Changes

- [#36](https://github.com/dvashim/biome-config/pull/36) [`711429b`](https://github.com/dvashim/biome-config/commit/711429b90ca3532367c401cc9ab216d6041227c3) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Minor readme improvements

## 1.1.4

### Patch Changes

- [#34](https://github.com/dvashim/biome-config/pull/34) [`451bc25`](https://github.com/dvashim/biome-config/commit/451bc25e1dfd7b376610648b1c914f3d79fe737e) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Minor readme improvements

## 1.1.3

### Patch Changes

- [#32](https://github.com/dvashim/biome-config/pull/32) [`642618f`](https://github.com/dvashim/biome-config/commit/642618fd03b84175e6dcb7025796b450dbc74ea9) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Minor readme improvements

## 1.1.2

### Patch Changes

- [#30](https://github.com/dvashim/biome-config/pull/30) [`f3d8bc4`](https://github.com/dvashim/biome-config/commit/f3d8bc49ad73fb14b8637c99d007ea5134312cbd) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Fix readme typo

## 1.1.1

### Patch Changes

- [#28](https://github.com/dvashim/biome-config/pull/28) [`2fbe8c8`](https://github.com/dvashim/biome-config/commit/2fbe8c8250411a87ea37ceb506eeff7e5e2700f5) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Minor readme improvements

## 1.1.0

### Minor Changes

- [#26](https://github.com/dvashim/biome-config/pull/26) [`d9503f8`](https://github.com/dvashim/biome-config/commit/d9503f83cc0668e75c00a1b4ae16f063db63e5de) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Improve readme, update exports

## 1.0.9

### Patch Changes

- [#24](https://github.com/dvashim/biome-config/pull/24) [`d4522f4`](https://github.com/dvashim/biome-config/commit/d4522f498e410d1874ba4e1d7656fc70a99a4c5a) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Reorganise files, add testing, update ci/cd

## 1.0.8

### Patch Changes

- [#21](https://github.com/dvashim/biome-config/pull/21) [`e85cfd3`](https://github.com/dvashim/biome-config/commit/e85cfd363ae32f727f9da3ad134f7afbc01dffe2) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Update JSON expanding (set to auto)

## 1.0.7

### Patch Changes

- [#19](https://github.com/dvashim/biome-config/pull/19) [`6cfee2d`](https://github.com/dvashim/biome-config/commit/6cfee2d7252268143d668a5cf8bbf7e50c95b68b) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Finalize publishing (2)

## 1.0.6

### Patch Changes

- [#17](https://github.com/dvashim/biome-config/pull/17) [`2398ba6`](https://github.com/dvashim/biome-config/commit/2398ba669dd116c5adecc732cd5a9023de5ace30) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Finalize publishing (2)

## 1.0.5

### Patch Changes

- [`4b42e8a`](https://github.com/dvashim/biome-config/commit/4b42e8ab81815b1e76418df032c984303e7ba307) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Finalize publishing

## 1.0.4

### Patch Changes

- [#13](https://github.com/dvashim/biome-config/pull/13) [`3be32ce`](https://github.com/dvashim/biome-config/commit/3be32ce70e7d42105269e5b2b56aff7321b80162) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Optimize workflow

## 1.0.3

### Patch Changes

- [#11](https://github.com/dvashim/biome-config/pull/11) [`4e1e33a`](https://github.com/dvashim/biome-config/commit/4e1e33afa4381a36b6637868a0c76f7c56c79ffa) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Implement publishing

## 1.0.2

### Patch Changes

- [#9](https://github.com/dvashim/biome-config/pull/9) [`be19e6d`](https://github.com/dvashim/biome-config/commit/be19e6df357b29c82c8c991f5de27b2fe886aa41) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - optimize github workflow

## 1.0.1

### Patch Changes

- [#5](https://github.com/dvashim/biome-config/pull/5) [`445ee17`](https://github.com/dvashim/biome-config/commit/445ee17478ab2b66d4a05a38be29be1a4b70fe58) Thanks [@aleksei-reznichenko](https://github.com/aleksei-reznichenko)! - Implement changeset workflows
