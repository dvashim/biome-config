# Biome Configurations

Shared [Biome](https://biomejs.dev) configuration presets — a base recommended config plus a family of React presets (`recommended`, `strict`, `balanced`, and nursery-free `-stable` variants) that you extend in your own `biome.json`.

[![CI][ci-badge]][ci-url]
[![npm version][version-badge]][npm-url]
[![npm downloads][downloads-badge]][npm-url]
[![license][license-badge]][license-url]
[![Checked with Biome][biome-badge]][biome-url]
[![Socket Badge][socket-badge]][socket-url]

[ci-badge]: https://img.shields.io/github/actions/workflow/status/dvashim/biome-config/check.yml?logo=github&label=CI
[ci-url]: https://github.com/dvashim/biome-config/actions/workflows/check.yml
[version-badge]: https://img.shields.io/npm/v/@dvashim/biome-config.svg?logo=npm&color=07c&label=@dvashim/biome-config
[downloads-badge]: https://img.shields.io/npm/dm/@dvashim/biome-config?logo=npm&color=07c
[npm-url]: https://www.npmjs.com/package/@dvashim/biome-config
[license-badge]: https://img.shields.io/npm/l/@dvashim/biome-config?color=07c
[license-url]: https://github.com/dvashim/biome-config/blob/main/LICENSE
[biome-badge]: https://img.shields.io/badge/Checked_with-Biome-60a5fa?logo=biome&color=07c&logoColor=fff
[biome-url]: https://biomejs.dev
[socket-badge]: https://socket.dev/api/badge/npm/package/@dvashim/biome-config
[socket-url]: https://socket.dev/npm/package/@dvashim/biome-config

- **One line to adopt** — `extends` a preset and inherit the formatter, linter, and assist settings together.
- **A ladder, not a single opinion** — six presets, from Biome's own recommended baseline up to 491 explicitly configured rules.
- **React, Next.js, and React Native** — framework rules are enabled by name, so they apply without relying on domain auto-detection.
- **Nursery-free `-stable` variants** — the same rule sets minus Biome's experimental rules, for teams that want a surface that will not shift under them.
- **Plain JSON, no runtime dependencies** — the presets are published as config files; Biome is the only thing installed alongside them.
- **Dogfooded** — this repository formats and lints itself with the base preset.

## Table of Contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Configurations](#configurations)
- [Usage](#usage)
- [Defaults](#defaults)
- [Rules](#rules)
- [FAQ](#faq)
- [Versioning](#versioning)
- [Contributing](#contributing)
- [License](#license)

## Requirements

| Dependency | Version |
|---|---|
| [Biome](https://biomejs.dev) | **2.6.11+** — the release the presets target |
| Node.js | **>= 24** — declared in the package's `engines` |

Biome is not bundled, so install a compatible version yourself. The presets pin their `$schema` to `https://biomejs.dev/schemas/2.6.11/schema.json`; using that same URL in your own `biome.json` matches the presets exactly and silences editor warnings about unknown fields.

## Installation

Install the presets together with Biome as dev dependencies:

```bash
# npm
npm install -D @dvashim/biome-config @biomejs/biome

# pnpm
pnpm add -D @dvashim/biome-config @biomejs/biome

# yarn
yarn add -D @dvashim/biome-config @biomejs/biome

# bun
bun add -d @dvashim/biome-config @biomejs/biome
```

## Configurations

| Preset | `extends` path | Explicit rules | Nursery |
|--------|----------------|----------------|---------|
| [Base recommended](#base-recommended) | `@dvashim/biome-config` | Biome recommended only | — |
| [React recommended](#react-recommended) | `@dvashim/biome-config/react-recommended` | Biome recommended + React domain | — |
| [React strict](#react-strict) | `@dvashim/biome-config/react-strict` | 491 | 263 |
| [React strict-stable](#react-strict-stable) | `@dvashim/biome-config/react-strict-stable` | 228 | — |
| [React balanced](#react-balanced) | `@dvashim/biome-config/react-balanced` | 491, 68 relaxed | 263 |
| [React balanced-stable](#react-balanced-stable) | `@dvashim/biome-config/react-balanced-stable` | 228, 15 relaxed | — |

"Explicit rules" counts the entries a preset configures itself; Biome's recommended rules stay active in every preset on top of them. All six share the same [formatter, parser, VCS, and assist defaults](#defaults).

Each preset has a second export path with a slash — `@dvashim/biome-config/react/balanced` is the same file as `@dvashim/biome-config/react-balanced` — and the base config is also exported as `@dvashim/biome-config/recommended`.

_Not sure which to pick? See [Which config should I start with?](#which-config-should-i-start-with) in the FAQ._

## Usage

Add a `biome.json` to your project root and extend a preset. The `extends` path is the only line that changes between presets:

```jsonc
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "extends": ["@dvashim/biome-config"]
}
```

Then run Biome:

```bash
pnpm exec biome check          # report formatting, lint, and assist issues
pnpm exec biome check --write  # apply the safe fixes
```

Or wire it into your `package.json`:

```json
{
  "scripts": {
    "check": "biome check",
    "fix": "biome check --write",
    "format": "biome format --write"
  }
}
```

For format-on-save and inline diagnostics, install Biome's [first-party editor extension](https://biomejs.dev/guides/editors/first-party-extensions/).

> **Note:** The React presets automatically exclude build output (`files.includes: ["**", "!!**/dist"]`); the base preset sets no `files.includes`, so Biome processes all supported files by default.

## Defaults

All six configurations share the same base defaults — they differ only in `files.includes` and linter rules.

### Formatter

| Option | Value |
|--------|-------|
| attributePosition | `"auto"` |
| bracketSameLine | `false` |
| bracketSpacing | `true` |
| expand | `"auto"` |
| formatWithErrors | `false` |
| indentStyle | `"space"` |
| indentWidth | `2` |
| lineEnding | `"lf"` |
| lineWidth | `80` |
| useEditorconfig | `true` |

### JavaScript formatter

| Option | Value |
|--------|-------|
| arrowParentheses | `"always"` |
| jsxQuoteStyle | `"double"` |
| operatorLinebreak | `"before"` |
| quoteProperties | `"asNeeded"` |
| quoteStyle | `"single"` |
| semicolons | `"asNeeded"` |
| trailingCommas | `"es5"` |

<details>
<summary><strong>Parsers, files, VCS, assist, and overrides</strong></summary>

#### JavaScript

| Option | Value |
|--------|-------|
| experimentalEmbeddedSnippetsEnabled | `true` |
| globals | `[]` |
| jsxRuntime | `"transparent"` |
| parser.jsxEverywhere | `true` |
| parser.unsafeParameterDecoratorsEnabled | `false` |

#### JSON parser

| Option | Value |
|--------|-------|
| allowComments | `true` |
| allowTrailingCommas | `true` |

#### HTML

| Option | Value |
|--------|-------|
| experimentalFullSupportEnabled | `true` |

#### Markdown

| Option | Value |
|--------|-------|
| parser.frontmatter | `true` |

#### Files (React presets only)

| Option | Value |
|--------|-------|
| includes | `["**", "!!**/dist"]` |

#### VCS

| Option | Value |
|--------|-------|
| clientKind | `"git"` |
| enabled | `true` |
| defaultBranch | `"main"` |
| useIgnoreFile | `true` |

#### Assist

| Option | Value |
|--------|-------|
| actions.recommended | `true` |
| actions.source.noDuplicateClasses | `"on"` |

#### Overrides

| File pattern | Setting | Value |
|------|---------|-------|
| `**/package.json` | assist.actions.source.useSortedKeys | `"off"` |
| `**/package.json` | json.formatter.expand | `"always"` |

</details>

## Rules

### Base recommended

Enables all **recommended Biome rules** out of the box with no custom overrides. Provides sensible defaults for code quality, correctness, and best practices across JavaScript, JSX, JSON, and HTML.

---

### React recommended

Same as base recommended, plus enables the **React domain** (`"react": "recommended"`), which activates React-specific recommended rules for hooks, JSX, and component patterns.

---

### React strict

The most opinionated configuration. On top of Biome's recommended rules, it explicitly configures **491 rules** across 8 categories — every in-scope optional and nursery rule, plus deliberate overrides of recommended ones. Every non-recommended rule that applies to JavaScript/TypeScript/JSX, CSS and SCSS, HTML, JSON, YAML, or the **React, Next.js, and React Native** domains is explicitly configured. Rules exclusive to GraphQL, Markdown, or other frameworks (Vue, Solid, Qwik, Svelte, Astro) are intentionally omitted.

- **a11y** (8 rules) — Selectively disables noisy rules (`useButtonType`, `useKeyWithClickEvents`, `useSemanticElements`, `noStaticElementInteractions`, `noNoninteractiveElementToInteractiveRole`) and downgrades `useFocusableInteractive` to `info`, while keeping the rest at recommended defaults. Adds `noAmbiguousAnchorText` (promoted from nursery in Biome 2.5.0) and `noNoninteractiveElementInteractions`.

- **complexity** (22 rules) — Monitors cognitive complexity, function length, nested test suites, and logic expressions. Warns on `forEach`, implicit coercions, `void`, and useless patterns. Also prefers `Array#find` (`useArrayFind`) and flags useless returns (`noUselessReturn`), redundant default exports (`noRedundantDefaultExport`), and division-like regexes (`noDivRegex`). Biome 2.6.0 promoted `noExcessiveNestedCallbacks`, `noExcessiveSelectorClasses`, `useArraySome`, and `useRegexpTest` here from nursery.

- **correctness** (31 rules) — Ensures no undeclared variables/dependencies, proper React patterns (`noReactPropAssignments`, `noNestedComponentDefinitions`, `noChildrenProp`, `noRenderReturnValue`), React Hooks correctness (`useExhaustiveDependencies`, `useHookAtTopLevel`, `useJsxKeyInIterable`), Node.js guards (`noNodejsModules`, `noProcessGlobal`, `noGlobalDirnameFilename`), and JSON import attributes. `noUnresolvedImports` is disabled since TypeScript already performs these checks. Also flags duplicate JSX attributes (`noDuplicateAttributes`), unused `new` expressions (`noUnusedInstantiation`), restricted imports/elements (`noPrivateImports`, `noRestrictedElements`), and Next.js issues (`noNextAsyncClientComponent`, `useInlineScriptId`, `noBeforeInteractiveScriptOutsideDocument`). Biome 2.6.0 promoted the React rules `noComponentHookFactories`, `noJsxNamespace`, and `useReactAsyncServerFunction`, and the React Native rules `noReactNativeRawText` and `useReactNativePlatformComponents`, here from nursery.

- **nursery** (263 rules) — Opts into all experimental rules. Highlights include:
  - **Errors:** `noMisusedPromises`
  - **Equality:** `noNegationInEqualityCheck` (flags `!foo === bar`, which precedence parses as `(!foo) === bar` — almost always meant as `foo !== bar`)
  - **Promises:** `noFloatingPromises`, `useAwaitThenable`
  - **TypeScript:** `useExhaustiveSwitchCases`, `useExplicitReturnType`, `noMisleadingReturnType`, `noUselessTypeConversion`, `useNullishCoalescing`, `noUnsafeTypeAssertion` (bans every type assertion except `as const`; relaxed to `off` in balanced)
  - **Object/class hygiene:** `noBaseToString` (catches accidental `"[object Object]"` stringification), `noExtendNative` (bans patching built-in prototypes)
  - **Resource management:** `useDisposables` (enforces `using` for `Disposable`/`AsyncDisposable`)
  - **Arrays:** `useIncludes` (prefer `Array#includes()` over `indexOf()` — new in Biome 2.5.0)
  - **Regex:** `useRegexpExec`
  - **Styling:** `noUndeclaredClasses`, `noUnusedClasses`, `useNamedLayer` (disallows anonymous `@layer` blocks, which no later rule can append to or reorder), `noInvalidPropertyInitValue` (checks an `@property` rule's `initial-value` against its declared `syntax` — browsers silently refuse to register a custom property when it does not match), `noMissingScssInterpolation` (flags a Sass variable or function call written into a custom property without `#{}`, which the browser would receive as literal text such as `$gap`)
  - **Tailwind:** `useTailwindSortedClasses`, `useTailwindShorthandClasses` (suggests `size-4` for `w-4 h-4`), `noTailwindArbitraryValue` (flags arbitrary values such as `w-[400px]`; relaxed to `off` in balanced)
  - **React:** `useReactFunctionComponentDefinition`, `useReactCompiler` (runs React Compiler in lint mode and reports components it cannot safely compile; relaxed to `off` in balanced; like the other framework rules here, it runs whether or not `react` is a dependency, skipping files that define no component or hook)
  - **Accessibility:** `noNonScalableViewport` (flags `user-scalable=no` in a viewport meta tag — WCAG 1.4.4), `useControlLabel` (reports a `button` or `menuitem` with no accessible label, in JSX and HTML alike)
  - **TanStack Query:** `useTanstackQueryStableQueryClient` (requires the `QueryClient` to be created once, not on every render), `noTanstackQueryVoidQueryFn` (flags query functions that return no data), `noTanstackQueryRestDestructuring`, `useTanstackQueryInfiniteQueryPropertyOrder` — like the other framework rules here, they run whether or not `@tanstack/react-query` is a dependency, but they match TanStack Query's own imports and `queryFn` option, so Apollo's `useQuery()` is left alone
  - **Convex:** `noConvexQueryFilter` (flags `.filter()` on a database query), `noConvexTimeOrRandomInQueries` (flags reading the time or generating random values in a query), `useConvexAccessControl` (requires public functions to call an access control function), `noConvexWrongRuntimeImports` (keeps `"use node"` files out of the Convex runtime) — like the other framework rules here, they run whether or not `convex` is a dependency, and most match only Convex's own API, such as `ctx.db.query()` or the `convex/` folder; `useConvexArgsValidator`, `useConvexExplicitTableIds`, and `noConvexTopOfHourCrons` also match MobX's `action()`, a Koa handler's `ctx.db`, and `Deno.cron()`, so they are relaxed to `off` in balanced
  - **Test assertions:** `useExpectToHaveLength` (prefers `toHaveLength()` to comparing `.length`), `useExpectEqualityMatcher` (prefers an equality matcher to `===` inside `expect()`), `useSpyOn` (prefers `vi.spyOn()` or `jest.spyOn()` to overwriting a property with a mock), `noReturnInTest` — like the other framework rules here, they run whether or not a test runner is a dependency, so they also read `bun:test`, Playwright, and Cypress files; the opinionated ones, such as `noTestHooks` and `useTopLevelDescribe`, are relaxed to `off` in balanced
  - **YAML:** `noDuplicateMapKeys` (two keys with the same name in one map), `noYamlEmptyMapKeys`, `noYamlEmptySequenceEntries` (an empty list item), and `noYamlBooleanKeys` (a boolean such as `true` used as a key; GitHub Actions' `on:` is not one); `noYamlEmptyMapValues` is relaxed to `off` in balanced, because GitHub Actions triggers such as `pull_request:` are empty by convention
  - **Dependencies:** `noRestrictedDependencies`
  - **Package manifests:** `usePackageJsonValidEngines`, `usePackageJsonValidCpu`, `usePackageJsonValidOs`, and `usePackageJsonValidLicense` validate the `engines`, `cpu`, `os`, and `license` fields; `usePackageJsonEngines` and `usePackageJsonCpu` require the first two (relaxed in balanced)
  - **Restrictions:** `noJsRestrictedProperties` (bans specific object/property pairs — reports nothing until you configure its `entries`)
  - **Disabled:** `useExplicitType`

  > Biome 2.5.0 and 2.6.0 graduated many rules out of nursery. 2.6.0 alone promoted 48 that these presets list, the full suite of 11 Playwright rules among them, and two more now run through Biome's recommended set instead of being listed. The rules that previously lived here are now configured under their stable categories (and consequently appear in the `-stable` variants).

- **performance** (11 rules) — Warns on `await` in loops, barrel files, `delete`, namespace imports, re-export all, non-top-level regex, synchronous scripts (`noSyncScripts`), and binding props in JSX (`noJsxPropsBind`, error). Adds Next.js performance rules (`noImgElement`, `noUnwantedPolyfillio`, `useGoogleFontPreconnect`).

- **security** (5 rules) — `noSecrets`, `noScriptUrl`, React `dangerouslySetInnerHTML` guards (`noDangerouslySetInnerHtml`, `noDangerouslySetInnerHtmlWithChildren`), and `useIframeSandbox`, promoted from nursery in Biome 2.6.0.

- **style** (92 rules) — Enforces consistent syntax, naming conventions (`strictCase: true`), array shorthand syntax, `type` over `interface`, React function components, readonly class properties, `noDefaultExport`, `noMagicNumbers`, `noJsxLiterals`, and more. Now also includes rules promoted from nursery in Biome 2.5.0, such as `noIncrementDecrement`, `noMultiAssign`, `noMultilineString`, `noTernary`, `useDestructuring`, `useErrorCause`, `useGlobalThis`, and `useSpreadOverApply`. Biome 2.6.0 promoted more: the test-ordering rules `useConsistentTestIt`, `useTestHooksInOrder`, and `useTestHooksOnTop`, the regex rules `useNamedCaptureGroup` and `useUnicodeRegex`, `useDomQuerySelector`, `noInlineStyles`, `noReactNativeLiteralColors`, `useReduceTypeParameter`, and `useThisInClassMethods`. Adds `noHexColors`, `noValueAtRule`, `useNodeAssertStrict`, the configurable `noRestrictedGlobals` / `noRestrictedImports` / `noRestrictedTypes` family, and the Next.js `noHeadElement` rule.

- **suspicious** (59 rules) — Flags `var` (error), `console`, `alert`, bitwise operators, empty blocks, import cycles, evolving types, skipped tests, and deprecated imports. Now also includes rules promoted from nursery in Biome 2.5.0, such as `noShadow`, `noUnnecessaryConditions`, `noForIn`, `noEqualsToNull`, `noLeakedRender`, and `noParametersOnlyUsedInRecursion`. Biome 2.6.0 promoted the test-quality rules `useExpect`, `noConditionalExpect`, and `noIdenticalTestTitle`, the Drizzle rules `noDrizzleDeleteWithoutWhere` and `noDrizzleUpdateWithoutWhere`, `noDuplicateSelectors`, `noReactStringRefs`, `noReactNativeDeepImports`, and `noUntrustedLicenses`. Adds `noArrayIndexKey`, test-quality rules (`noFocusedTests`, `noDuplicateTestHooks`, `noExportsInTest`), `useRequiredScripts`, and Next.js document rules (`noDocumentImportInPage`, `noHeadImportInDocument`).

---

### React strict-stable

Same as React strict, but **without nursery (experimental) rules** — 228 rules across 7 categories: a11y, complexity, correctness, performance, security, style, and suspicious.

---

### React balanced

Same rule set as strict, with **68 targeted relaxations** to reduce false positives and noise in real-world projects:

| Category | Rule | Strict | Balanced | Reason |
|----------|------|--------|----------|--------|
| complexity | `noExcessiveLinesPerFunction` | warn (default) | warn (maxLines: 100) | Higher threshold |
| complexity | `noImplicitCoercions` | warn | off | Too noisy with `!!value` patterns |
| complexity | `noUselessReturn` | warn | info | Informational only |
| nursery | `noArrayForEach` | warn | off | Reports every `forEach` call; `noForEach` already reports those that ignore the index, so balanced keeps that rule alone |
| nursery | `noArrayReduce` | warn | off | Reports every `reduce()` and `reduceRight()` whose callback is more than one arithmetic, comparison, or bitwise operation, so grouping and object-building reducers too |
| nursery | `noBreakInNestedLoop` | warn | off | Reports `break` in a nested loop and in a `switch` inside a loop, asking for the inner part to move into a function |
| nursery | `noConvexTopOfHourCrons` | warn | off | Reports any `.cron()` schedule at minute 0, such as `Deno.cron()`'s, not only Convex's |
| nursery | `noDanglingUnderscore` | warn | off | Reports `_`-prefixed variables and property access such as `user._id`; the naming convention is the project's choice |
| nursery | `noDisabledAttribute` | warn | off | Reports `disabled` on form controls and buttons; by its own account an opinionated usability rule, not a WCAG requirement |
| nursery | `noExcessiveStatementsPerFunction` | warn | off | Its default of ten statements reports an ordinary hook-using component and any `describe` with more than ten tests |
| nursery | `noImmediateMutation` | warn | off | Reports filling an array, object, `Set`, or `Map` in the statement after its creation, and assigning a variable right after declaring it |
| nursery | `noMixedReturns` | warn | off | Reports a `useEffect()` callback that returns a cleanup function on only some paths |
| nursery | `noNull` | warn | off | Reports React's own `return null` and nullable state |
| nursery | `noPlaywrightNthMethods` | warn | off | Reports `.first()` and `.last()` on any object, such as Cheerio selections and Immutable lists, not only Playwright locators |
| nursery | `noSyncMethods` | warn | off | Reports React DOM's `flushSync` and every `*Sync` call in scripts and configuration files |
| nursery | `noTailwindArbitraryValue` | warn | off | Arbitrary values are a deliberate Tailwind escape hatch |
| nursery | `noTailwindLegacyImportant` | warn | off | Moves Tailwind v3's leading `!` to v4's trailing `!`, which a v3 project does not understand |
| nursery | `noTailwindLegacyUtilities` | warn | off | Outside Tailwind v4 it reports class names Tailwind once used, such as Bootstrap's `flex-grow-1`, and its safe fix rewrites them |
| nursery | `noTailwindRawColors` | warn | off | Reports every Tailwind palette color; whether to require design-system color names is the project's choice |
| nursery | `noTailwindRestyledComponents` | warn | off | Reports every Tailwind appearance utility passed to a component; how components may be restyled is a design-system choice |
| nursery | `noTestGlobals` | warn | off | Reports test APIs used as globals, which Jest provides by default and Vitest with `globals: true` |
| nursery | `noTestHooks` | warn | off | Reports every `beforeAll`, `beforeEach`, `afterEach`, and `afterAll` |
| nursery | `noUndeclaredCustomProperties` | warn | info | Resolves custom properties per file, so tokens declared in another stylesheet are reported as undefined; matches Biome's own default severity |
| nursery | `noUnsafeMemberAccess` | warn | info | Reports member access on any value typed `any`, such as the result of `JSON.parse()` |
| nursery | `noUnsafeTypeAssertion` | warn | off | Type assertions are unavoidable in generic and third-party-typed code |
| nursery | `noYamlEmptyMapValues` | warn | off | Reports GitHub Actions triggers such as `pull_request:` and `workflow_dispatch:`, which are empty by convention |
| nursery | `useAwaitInsteadOfThen` | warn | off | Reports every `.then()`, `.catch()`, and `.finally()`; promise chains are a style choice |
| nursery | `useBetterDomTraversing` | warn | info | Stylistic preference over ordinary DOM code, and its fixes are unsafe by the rule's own account |
| nursery | `useCalledWith` | warn | off | Reports every `toHaveBeenCalled()`, including where a test does not care about the arguments |
| nursery | `useCatchErrorName` | warn | off | Requires one name, `error`, for every caught error |
| nursery | `useConsistentBooleanName` | warn | off | Requires a prefix such as `is` or `has` on every boolean; naming conventions are the project's choice |
| nursery | `useConsistentBooleanProps` | warn | off | Its default `explicit` mode reports `<Foo bar />`, which `noImplicitBoolean` already reports |
| nursery | `useConsistentDefaultExportStyle` | warn | off | Prescribes how a default export is written, where balanced allows default exports |
| nursery | `useConsistentFunctionStyle` | warn | off | Its default style reports every function declaration that is not a default export, named-export components included; the style is the project's choice |
| nursery | `useConvexArgsValidator` | warn | off | Reports every `query()`, `mutation()`, and `action()` call without an `args` validator, wherever it is imported from, such as MobX's `action()` |
| nursery | `useConvexExplicitTableIds` | warn | off | Reports `get()`, `patch()`, and `delete()` with only an ID on any `ctx.db`, such as a Koa handler's database |
| nursery | `useDescribeFunctionTitle` | warn | off | Requires an imported function itself, not its name, as a suite title |
| nursery | `useEarlyContinue` | warn | off | Rewrites a loop body that ends in an `if` into an early `continue`; a style choice |
| nursery | `useExhaustiveSwitchCases` | warn (requireExplicitCase: true) | warn (default) | Accepts a `default` clause as handling the union members a switch does not list |
| nursery | `useExpectToStrictEqual` | warn | off | Reports every `toEqual()` |
| nursery | `useIteratorZip` | warn | off | Suggests `Iterator.zip()`, which Node.js 26 does not provide |
| nursery | `useLayeredStyles` | warn | off | Reports every style rule and `@import` outside a cascade layer, including in CSS Modules, with no option to exempt |
| nursery | `useLogicalProperties` | warn | off | Reports every physical property, `width` and `height` included; writing-mode support is the project's choice |
| nursery | `useLowercaseTestTitle` | warn | off | Reports the `describe('ComponentName')` convention, and its fix lowercases the component name |
| nursery | `useNextScriptForGoogleAnalytics` | warn | off | Next.js rule; reports a Google Analytics `<script>` in any React app and recommends Next.js' own component |
| nursery | `usePackageJsonCpu` | warn | off | Requires a `cpu` field, which only packages shipping native binaries declare |
| nursery | `usePackageJsonEngines` | warn | info | Requires an `engines` field, which a private app's manifest does not need |
| nursery | `useReactCompiler` | warn | off | Reports components incompatible with React Compiler, which most projects have not adopted |
| nursery | `useReactNamingConvention` | warn | info | Naming convention for context, id, and ref bindings; fires across an existing codebase on first adoption |
| nursery | `useSetHas` | warn | info | At its default `minimumItems: 0`, reports a two-item lookup array, where a `Set` gains nothing |
| nursery | `useStrictBooleanExpressions` | warn | off | Reports every truthiness check on an optional boolean or string; `noLeakedRender` still catches leaked values in JSX |
| nursery | `useTailwindStaticClassStrings` | warn | off | Reports every class string assembled from fragments, Tailwind or not, such as `'btn-' + variant` |
| nursery | `useTailwindVariablesShorthand` | warn | off | Suggests Tailwind v4's `bg-(--x)` syntax, and its safe fix rewrites `bg-[var(--x)]` to it |
| nursery | `useTanstackQueryQueryOptions` | warn | off | Requires `queryOptions()` around every query's options |
| nursery | `useTopLevelDescribe` | warn | off | Requires every test and hook inside a `describe` block |
| nursery | `useValidTestTitle` | warn | info | Reports any non-literal title, such as a string variable or `Foo.name`, as not a string, with no option to exempt it |
| performance | `noBarrelFile` | warn | off | Common pattern in libraries |
| performance | `noImgElement` | warn | off | Next.js rule; fires on any `<img>` |
| performance | `noNamespaceImport` | warn | off | Allows `import * as` |
| performance | `noReExportAll` | warn | off | Common pattern in libraries |
| style | `noContinue` | warn | info | Informational only |
| style | `noDefaultExport` | warn | off | Allows default exports |
| style | `noImplicitBoolean` | warn | info | Informational only |
| style | `noIncrementDecrement` | warn | warn (allowForLoopAfterthoughts) | Allows `i++` in for loops |
| style | `noJsxLiterals` | warn | off | Allows inline text in JSX |
| style | `noMagicNumbers` | warn | info | Informational only |
| style | `noNestedTernary` | warn | off | Allows nested ternaries |
| style | `useNamingConvention` | strictCase: true | strictCase: false | More lenient casing |

> Fifteen of the 68 relaxations live in stable categories, so those 15 apply in `react-balanced-stable` as well. The `noArrayForEach`, `noArrayReduce`, `noBreakInNestedLoop`, `noConvexTopOfHourCrons`, `noDanglingUnderscore`, `noDisabledAttribute`, `noExcessiveStatementsPerFunction`, `noImmediateMutation`, `noMixedReturns`, `noNull`, `noPlaywrightNthMethods`, `noSyncMethods`, `noTailwindArbitraryValue`, `noTailwindLegacyImportant`, `noTailwindLegacyUtilities`, `noTailwindRawColors`, `noTailwindRestyledComponents`, `noTestGlobals`, `noTestHooks`, `noUndeclaredCustomProperties`, `noUnsafeMemberAccess`, `noUnsafeTypeAssertion`, `noYamlEmptyMapValues`, `useAwaitInsteadOfThen`, `useBetterDomTraversing`, `useCalledWith`, `useCatchErrorName`, `useConsistentBooleanName`, `useConsistentBooleanProps`, `useConsistentDefaultExportStyle`, `useConsistentFunctionStyle`, `useConvexArgsValidator`, `useConvexExplicitTableIds`, `useDescribeFunctionTitle`, `useEarlyContinue`, `useExhaustiveSwitchCases`, `useExpectToStrictEqual`, `useIteratorZip`, `useLayeredStyles`, `useLogicalProperties`, `useLowercaseTestTitle`, `useNextScriptForGoogleAnalytics`, `usePackageJsonCpu`, `usePackageJsonEngines`, `useReactCompiler`, `useReactNamingConvention`, `useSetHas`, `useStrictBooleanExpressions`, `useTailwindStaticClassStrings`, `useTailwindVariablesShorthand`, `useTanstackQueryQueryOptions`, `useTopLevelDescribe`, and `useValidTestTitle` relaxations live in `nursery`, which the `-stable` variants drop entirely.

---

### React balanced-stable

Same as React balanced, but **without nursery (experimental) rules** — 228 rules, with the 15 stable-category relaxations from the table above still applied (the fifty-three nursery relaxations drop out with their category).

## FAQ

### Which config should I start with?

- **Non-React projects** — use `@dvashim/biome-config` (base recommended).
- **React projects** — start with `react-balanced` for a good trade-off between strictness and practicality. Move to `react-strict` once your codebase is clean, or `react-recommended` if you only want Biome's built-in defaults. Use the `-stable` variants if you want to avoid nursery (experimental) rules.

### What version of Biome and Node do I need?

These presets are built and tested against **Biome 2.6.11** — the version their `$schema` is pinned to (see [Requirements](#requirements)) — and require **Node.js >= 24**. Biome is not bundled, so install a compatible version yourself:

```bash
pnpm add -D @biomejs/biome@^2.6.11
```

### How do I override a rule from the preset?

Add a `linter.rules` section in your `biome.json`. Local settings merge with and take precedence over the preset:

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "extends": ["@dvashim/biome-config/react-balanced"],
  "linter": {
    "rules": {
      "style": {
        "noDefaultExport": "error"
      }
    }
  }
}
```

The [Rules](#rules) section lists each rule under its category, which is the key you need for the override.

### Why do I see Next.js diagnostics in a project that is not Next.js?

`react-strict` and `react-balanced` set no [`domains`](https://biomejs.dev/linter/domains/) key — every framework rule is enabled by name instead of by domain detection, so it applies to all your files. A few of them fire on patterns that are fine outside their framework; `noImgElement` flagging any `<img>` is the usual one.

`react-balanced` already turns the broadest ones off. To silence one yourself, override it by category:

```jsonc
{
  "extends": ["@dvashim/biome-config/react-strict"],
  "linter": {
    "rules": {
      "performance": {
        "noImgElement": "off"
      }
    }
  }
}
```

### How do I exclude additional files or directories?

The simplest approach is to add paths to your `.gitignore` — all presets enable `vcs.useIgnoreFile`, so Biome respects `.gitignore` patterns automatically.

For exclusions that should not affect Git tracking, use negated patterns in `files.includes`. The `!!` prefix force-ignores paths (prevents scanning entirely), while `!` excludes matches from results:

```jsonc
{
  "$schema": "https://biomejs.dev/schemas/2.6.11/schema.json",
  "extends": ["@dvashim/biome-config"],
  "files": {
    "includes": ["**", "!!**/generated", "!!**/coverage"]
  }
}
```

### Why does the base config not set `files.includes`?

The base recommended config intentionally omits `files.includes` so consumers control their own file scope. Biome processes all supported files by default when no `includes` is set. The React configs set `files.includes` to `["**", "!!**/dist"]` to explicitly exclude build output.

### Can I use this with TypeScript?

Yes. Biome natively supports TypeScript — no additional configuration is needed. All presets apply to `.ts` and `.tsx` files automatically.

### Can I use this in a monorepo?

Yes. Install the package at the root and reference it in each workspace's `biome.json`. Each workspace can extend a different preset and add its own overrides.

### How do I migrate from ESLint and Prettier?

Extend a preset first, then let Biome import whatever your existing setup configured on top of it:

```bash
pnpm exec biome migrate eslint --write
pnpm exec biome migrate prettier --write
```

See Biome's [migration guide](https://biomejs.dev/guides/migrate-eslint-prettier/) for the details and known gaps.

## Versioning

Releases are sized by the effect they have on the diagnostics you receive:

- **minor** — a preset's rule list changed: a rule was added, removed, renamed, or re-leveled. Expect new or different diagnostics.
- **patch** — the presets moved to a newer Biome release with no rule-list change, or documentation was corrected.

Either size can also carry changes that come from Biome itself rather than from the presets. When a release advances the Biome version the presets target, you inherit that version's formatter output, parser coverage, and rule fixes — in every preset, including `recommended`, `react-recommended`, and the `-stable` variants whose rule lists did not move. Release 1.15.0, for example, changed HTML formatting for all six.

Because a minor release can surface new warnings, pin the version if your CI treats lint output as a hard failure. The [CHANGELOG](https://github.com/dvashim/biome-config/blob/main/CHANGELOG.md) records the rules each release touched and lists what it inherits from Biome under **Inherited from Biome**.

## Contributing

Issues and pull requests are welcome. The repo uses [pnpm](https://pnpm.io) and [Changesets](https://github.com/changesets/changesets):

1. `pnpm install`
2. Edit the presets in `dist/` — they are checked in directly, so there is no build step. After changing `react-strict` or `react-balanced`, run `pnpm run sync-stable` to regenerate the `-stable` variants.
3. `biome check --write` to apply formatting and the sorted-key assist.
4. `pnpm run check` to validate formatting, package exports, `-stable` sync, and types.
5. `pnpm changeset` to record a user-facing change.

To report a security issue, see [SECURITY.md](https://github.com/dvashim/biome-config/blob/main/SECURITY.md).

## License

[MIT](LICENSE)
