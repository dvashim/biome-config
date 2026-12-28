# @dvashim/biome-config

[![CI][ci-badge]][ci-url]
[![npm version][version-badge]][npm-url]
[![npm downloads][downloads-badge]][npm-url]
[![license][license-badge]][license-url]
[![Checked with Biome][biome-badge]][biome-url]
[![Socket security score][socket-badge]][socket-url]

Shared [Biome](https://biomejs.dev) presets that you extend in your own `biome.json`: a recommended base, plus React presets from lenient to strict.

- **One line to adopt.** Extend a preset to get formatter, linter, and assist settings together.
- **Pick your strictness.** Six presets, from Biome's own recommended rules up to 504 explicitly configured rules.
- **React, Next.js, and React Native.** Framework rules are enabled by name, so they don't depend on Biome detecting the framework.
- **Experimental rules are optional.** The `-stable` presets leave out Biome's nursery rules.
- **Plain JSON presets.** No build step and no runtime dependencies. The package's only code is the optional [`init` command](#installation).

## Table of contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [Configurations](#configurations)
- [Defaults](#defaults)
- [Rules](#rules)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [Versioning](#versioning)
- [Contributing](#contributing)
- [License](#license)

## Requirements

| Dependency | Version |
|---|---|
| [Biome](https://biomejs.dev) | **2.6.12** |
| Node.js | **>= 24** |

The presets turn on Biome's Git integration, so your project's folder also has to be the root of a Git repository or contain a `.gitignore` file. [Otherwise](#biome-couldnt-find-an-ignore-file) Biome stops with an error, unless you add one setting. The `init` command below adds it for you.

## Installation

Run this in your project's folder and pick a preset from the menu:

```bash
npx @dvashim/biome-config@latest init
```

`pnpm dlx`, `bunx`, and `yarn dlx` (Yarn 2 or later) work in place of `npx`. The command:

- installs the presets and the Biome release they target, with the package manager your project uses;
- writes a `biome.json` that extends the preset, and adapts it to a monorepo package or a subfolder of a Git repository;
- offers to add `check`, `fix`, and `format` scripts to your `package.json`.

It shows the full plan and changes nothing until you confirm. The install command in that plan is the only command it runs. If you already have a Biome config, you choose whether to replace it or keep it.

| Option | Effect |
|---|---|
| `--preset <name>` | Uses this preset without asking, for example `react-balanced` |
| `-y`, `--yes` | Accepts every default, including the preset that fits your project |
| `--force` | Replaces an existing Biome config |
| `--no-install` | Writes the config without installing the packages |
| `--no-scripts` | Leaves the scripts in `package.json` alone |

In CI, or from a coding agent, nobody can answer the questions, so pass the options instead:

```bash
npx @dvashim/biome-config@latest init --yes --preset react-balanced
```

Some package managers hold back versions that are only hours old. If the install fails for that reason right after a release, run the command again a day later.

### Manual installation

Install the presets together with Biome, which is not bundled:

```bash
# npm
npm install -D -E @dvashim/biome-config @biomejs/biome

# pnpm
pnpm add -D -E @dvashim/biome-config @biomejs/biome

# yarn
yarn add -D -E @dvashim/biome-config @biomejs/biome

# bun
bun add -D -E @dvashim/biome-config @biomejs/biome
```

With Yarn 2 or later, set `nodeLinker: node-modules` in `.yarnrc.yml`. Biome can't find the presets under Yarn's default Plug'n'Play, so `init` stops if this setting is missing.

`-E` saves exact versions, as [Biome recommends](https://biomejs.dev/internals/versioning/), because even its patch releases can change lint and formatting results.

**Update both packages together.** The presets list rules by name, so they can [fail to load](#found-an-unknown-key) in any other Biome version: an older one may not have a rule yet, and a newer one may have removed it.

## Usage

If you didn't use `init`, create a `biome.json` in your project root and extend a preset:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.12/schema.json",
  "extends": ["@dvashim/biome-config"]
}
```

In a React project, extend `@dvashim/biome-config/react-balanced` instead. [Configurations](#configurations) compares all the presets.

Don't add `extends` to the file that `biome init` creates. That file sets tabs and double quotes and turns the Git integration off, and your own settings override the preset's.

Then run Biome:

```bash
pnpm exec biome check          # report formatting, lint, and assist issues
pnpm exec biome check --write  # fix what can be fixed safely
```

With npm, yarn, or bun, replace `pnpm exec biome` with `npx biome`, `yarn biome`, or `bunx biome`.

You can also add scripts to your `package.json`:

```json
{
  "scripts": {
    "check": "biome check",
    "fix": "biome check --write",
    "format": "biome format --write"
  }
}
```

### Continuous integration

```bash
pnpm exec biome ci --error-on-warnings
```

`biome ci` runs the same checks and never writes files. The rules that strict and balanced add are mostly warnings, which don't fail a run on their own. `--error-on-warnings` makes them fail it, so leave the flag out if only errors should. Biome's [CI recipes](https://biomejs.dev/recipes/continuous-integration/) have ready-made workflows.

### Editor

For format-on-save and inline diagnostics, install Biome's [first-party editor extension](https://biomejs.dev/guides/editors/first-party-extensions/).

## Configurations

- **Without React:** use `@dvashim/biome-config`.
- **With React:** start with `react-balanced`. Move to `react-strict` once your code passes, or to `react-recommended` if you only want Biome's own recommended rules.
- **Without experimental rules:** use the `-stable` variant of strict or balanced.

![Sankey diagram of where each preset's rules come from. Biome's recommended rules flow into all six presets, and the React rules into every React preset. Optional rules flow into the strict and balanced presets and their -stable variants. Nursery rules flow only into react-balanced and react-strict.](https://raw.githubusercontent.com/dvashim/biome-config/main/assets/presets.svg)

**Recommended** and **React** are the rules that Biome itself recommends, in general and for React. **Optional** rules are stable but off by default in Biome, and **nursery** rules are experimental.

| Preset | `extends` path | Explicit rules | Nursery |
|--------|----------------|----------------|---------|
| [Base recommended](#base-recommended) | `@dvashim/biome-config` | Biome recommended only | — |
| [React recommended](#react-recommended) | `@dvashim/biome-config/react-recommended` | Biome recommended + React domain | — |
| [React strict](#react-strict) | `@dvashim/biome-config/react-strict` | 504 | 276 |
| [React strict-stable](#react-strict-stable) | `@dvashim/biome-config/react-strict-stable` | 228 | — |
| [React balanced](#react-balanced) | `@dvashim/biome-config/react-balanced` | 504, 73 relaxed | 276 |
| [React balanced-stable](#react-balanced-stable) | `@dvashim/biome-config/react-balanced-stable` | 228, 15 relaxed | — |

"Explicit rules" counts the entries a preset configures itself, including the rules it turns off. Biome's recommended rules stay active in every preset on top of them. All six presets share the same [defaults](#defaults) and apply to JavaScript and TypeScript alike.

Each React preset also has a path with a slash: `@dvashim/biome-config/react/balanced` is the same file as `@dvashim/biome-config/react-balanced`. The base preset is also available as `@dvashim/biome-config/recommended`.

## Defaults

All six presets share these settings. They differ only in `files.includes` and linter rules.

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
| actions.preset | `"recommended"` |
| actions.source.noDuplicateClasses | `"on"` |

#### Overrides

| File pattern | Setting | Value |
|------|---------|-------|
| `**/package.json` | assist.actions.source.useSortedKeys | `"off"` |
| `**/package.json` | json.formatter.expand | `"always"` |

</details>

## Rules

To look up a single rule, run `pnpm exec biome explain <rule>` or search [Biome's rule list](https://biomejs.dev/linter/rules/).

### Base recommended

All of Biome's recommended rules, with no overrides. They cover JavaScript, TypeScript, JSX, CSS, GraphQL, JSON, and HTML.

### React recommended

The base preset plus Biome's React [domain](https://biomejs.dev/linter/domains/) (`"react": "recommended"`), which turns on its recommended rules for hooks, JSX, and components. Biome does the same by itself when `react` is in your `package.json`. With this preset, those rules are on either way.

### React strict

The most opinionated preset. On top of Biome's recommended rules, it explicitly configures **504 rules** across 8 categories: every optional and nursery rule that applies to JavaScript, TypeScript, JSX, CSS, SCSS, HTML, JSON, YAML, or the React, Next.js, and React Native domains, plus deliberate overrides of recommended rules. Rules that serve only GraphQL, Markdown, or other frameworks (Vue, Solid, Qwik, Svelte, Astro) are left out.

Framework rules run whether or not your project uses the framework. Most match only that framework's own API, and `react-balanced` turns off the broadest of the others.

When Biome moves a nursery rule to a stable category, the presets move it too, so it then applies in the `-stable` presets as well.

<details>
<summary><strong>What each category covers</strong></summary>

- **a11y** (8 rules): Turns off five noisy recommended rules (`useButtonType`, `useKeyWithClickEvents`, `useSemanticElements`, `noStaticElementInteractions`, `noNoninteractiveElementToInteractiveRole`) and lowers `useFocusableInteractive` to `info`. Sets `noAmbiguousAnchorText` and `noNoninteractiveElementInteractions` to `warn`.
- **complexity** (22 rules): Cognitive complexity, function length, parameter count, and deep nesting in callbacks and test suites. Also `forEach`, implicit coercions, `void`, division-like regexes (`noDivRegex`), and redundant code (`noUselessReturn`, `noRedundantDefaultExport`). Prefers `Array#find` (`useArrayFind`).
- **correctness** (31 rules): React components and Hooks (`noNestedComponentDefinitions`, `noReactPropAssignments`, `useExhaustiveDependencies`, `useHookAtTopLevel`, `useJsxKeyInIterable`), undeclared variables and dependencies, Node.js modules and globals (`noNodejsModules`, `noProcessGlobal`, `noGlobalDirnameFilename`), JSON import attributes, and mistakes in Next.js (`noNextAsyncClientComponent`, `useInlineScriptId`, `noBeforeInteractiveScriptOutsideDocument`) and React Native (`noReactNativeRawText`, `useReactNativePlatformComponents`). `noUnresolvedImports` is off because TypeScript already performs that check, and `useImportExtensions` is off too.
- **nursery** (276 rules): Every experimental rule in scope. Highlights:
  - **Promises:** `noFloatingPromises`, `noMisusedPromises` (error), `useAwaitThenable`
  - **TypeScript:** `useExhaustiveSwitchCases`, `useExplicitReturnType`, `noMisleadingReturnType`, `noUselessTypeConversion`, `useNullishCoalescing`, `noUnsafeTypeAssertion` (bans every type assertion except `as const`)
  - **Easy mistakes:** `noNegationInEqualityCheck` (`!foo === bar` means `(!foo) === bar`), `noBaseToString` (accidental `"[object Object]"` strings), `noExtendNative` (patching built-in prototypes), `noMisleadingLineBreaks` (a line that starts with `(` or `[` and continues the one before it)
  - **Modern JavaScript:** `useDisposables` (`using` for disposable resources), `useIncludes` (`includes()` over `indexOf()`), `useRegexpExec`
  - **CSS and SCSS:** `noUndeclaredClasses`, `noUnusedClasses`, `useNamedLayer` (no anonymous `@layer` blocks), `noInvalidPropertyInitValue` (an `@property` whose `initial-value` doesn't match its `syntax`), `noMissingScssInterpolation` (a Sass variable in a custom property without `#{}`)
  - **Tailwind:** `useTailwindSortedClasses`, `useTailwindShorthandClasses` (`size-4` for `w-4 h-4`), `noTailwindArbitraryValue` (values such as `w-[400px]`)
  - **React:** `useReactFunctionComponentDefinition`, `useReactCompiler` (components that React Compiler can't safely compile)
  - **Accessibility:** `noNonScalableViewport` (`user-scalable=no`), `useControlLabel` (buttons and menu items without an accessible label)
  - **TanStack Query:** `useTanstackQueryStableQueryClient`, `noTanstackQueryVoidQueryFn`, `noTanstackQueryRestDestructuring`, `useTanstackQueryInfiniteQueryPropertyOrder`
  - **Convex:** `noConvexQueryFilter`, `noConvexTimeOrRandomInQueries`, `useConvexAccessControl`, `noConvexWrongRuntimeImports`
  - **Tests:** `useExpectToHaveLength`, `useExpectEqualityMatcher`, `useSpyOn`, `noReturnInTest`, which also read `bun:test`, Playwright, and Cypress files
  - **YAML:** `noDuplicateMapKeys`, `noYamlEmptyMapKeys`, `noYamlEmptySequenceEntries`, `noYamlBooleanKeys`
  - **GitHub Actions:** `useGithubActionsWorkflowName`, `useGithubActionsWorkflowJobName`, and `useGithubActionsWorkflowStepName` require a name for workflows, jobs, and steps
  - **`package.json`:** `usePackageJsonValidEngines`, `usePackageJsonValidCpu`, `usePackageJsonValidOs`, and `usePackageJsonValidLicense` check those fields; `usePackageJsonEngines` and `usePackageJsonCpu` require them
  - **Restrictions:** `noRestrictedDependencies` (packages with a better alternative), and `noJsRestrictedProperties`, which reports nothing until you configure its `entries`
  - **Off:** `useExplicitType`
- **performance** (11 rules): `await` in loops, barrel files, `delete`, namespace imports, `export *`, regexes outside the top level, synchronous scripts (`noSyncScripts`), and functions created in JSX props (`noJsxPropsBind`, error). Includes the Next.js rules `noImgElement`, `noUnwantedPolyfillio`, and `useGoogleFontPreconnect`.
- **security** (5 rules): `noSecrets`, `noScriptUrl`, `useIframeSandbox`, and two guards for React's `dangerouslySetInnerHTML` (`noDangerouslySetInnerHtml`, `noDangerouslySetInnerHtmlWithChildren`).
- **style** (92 rules): Naming conventions (`strictCase: true`), shorthand array types, `type` over `interface`, function components, read-only class properties, destructuring (`useDestructuring`), error causes (`useErrorCause`), and the order of test hooks (`useTestHooksInOrder`, `useTestHooksOnTop`). Also `noDefaultExport`, `noMagicNumbers`, `noJsxLiterals`, `noHexColors`, the configurable `noRestrictedGlobals`, `noRestrictedImports`, and `noRestrictedTypes`, and the Next.js rule `noHeadElement`. `noTernary` is off.
- **suspicious** (59 rules): `var` (error), `console`, `alert`, bitwise operators, empty blocks, import cycles, evolving types, deprecated imports, shadowed names (`noShadow`), and unnecessary conditions (`noUnnecessaryConditions`). For tests: `noFocusedTests`, `noSkippedTests`, `noConditionalExpect`, and `noIdenticalTestTitle`. For frameworks: `noLeakedRender` (error) and `noArrayIndexKey` in React, `noDocumentImportInPage` and `noHeadImportInDocument` in Next.js, and `noDrizzleDeleteWithoutWhere` and `noDrizzleUpdateWithoutWhere` in Drizzle.

</details>

### React strict-stable

Same as React strict, but **without nursery (experimental) rules** — 228 rules across 7 categories: a11y, complexity, correctness, performance, security, style, and suspicious.

### React balanced

Same rule set as strict, with **73 targeted relaxations** to reduce false positives and noise in real-world projects. Of the 73 relaxations, 15 live in stable categories, so they apply in `react-balanced-stable` as well. The other 58 live in `nursery`, which the `-stable` variants drop entirely.

<details>
<summary><strong>Every relaxation, with the reason</strong></summary>

| Category | Rule | Strict | Balanced | Reason |
|----------|------|--------|----------|--------|
| complexity | `noExcessiveLinesPerFunction` | warn (default) | warn (maxLines: 100) | Higher threshold |
| complexity | `noImplicitCoercions` | warn | off | Too noisy with `!!value` patterns |
| complexity | `noUselessReturn` | warn | info | Informational only |
| nursery | `noArrayReduce` | warn | off | Reports every `reduce()` and `reduceRight()` whose callback is more than one arithmetic, comparison, or bitwise operation, so grouping and object-building reducers too |
| nursery | `noBreakInNestedLoop` | warn | off | Reports `break` in a nested loop and in a `switch` inside a loop, asking for the inner part to move into a function |
| nursery | `noConvexTopOfHourCrons` | warn | off | Reports any `.cron()` schedule at minute 0, such as `Deno.cron()`'s, not only Convex's |
| nursery | `noDanglingUnderscore` | warn | off | Reports `_`-prefixed variables and property access such as `user._id`; the naming convention is the project's choice |
| nursery | `noDeclarationsBeforeEarlyExit` | warn | off | Reports a variable declared above an early return and used only below it; where a declaration sits is a style choice |
| nursery | `noDisabledAttribute` | warn | off | Reports `disabled` on form controls and buttons; by its own account an opinionated usability rule, not a WCAG requirement |
| nursery | `noExcessiveNestedCalls` | warn | off | At its default `max: 3`, reports ordinary nested schemas, such as those built with Zod |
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
| nursery | `useAsyncPromiseFunction` | warn | off | Reports functions that return a promise without being `async`, thin wrappers and callbacks included; clashes with `useAwait`, which reports `async` functions that don't use `await` |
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
| nursery | `useFormMethod` | warn | off | Requires a `method` on forms, but when `action` is a function, React sets the method itself and logs an error if the form has one |
| nursery | `useGithubActionsWorkflowJobName` | warn | off | Without a name, GitHub shows the job's ID; adding one renames the job's check on pull requests |
| nursery | `useGithubActionsWorkflowStepName` | warn | off | Reports every step without a `name`, such as `uses: actions/checkout@v4`, which GitHub already labels by its action or command |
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

</details>

### React balanced-stable

Same as React balanced, but **without nursery (experimental) rules** — 228 rules, with the 15 stable-category relaxations from the table above.

## FAQ

### How do I override a rule?

Set it in your own `biome.json`, under the rule's category. Your settings merge with the preset and take precedence over it:

```json
{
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

To find a rule's category, run `pnpm exec biome explain noDefaultExport`, which prints `lint/style/noDefaultExport`.

### Why do I see Next.js diagnostics in a project that is not Next.js?

`react-strict` and `react-balanced` enable framework rules by name instead of through Biome's [domains](https://biomejs.dev/linter/domains/), so those rules apply to all your files. A few report code that is fine outside their framework: `noImgElement`, for example, reports every `<img>`.

`react-balanced` already turns the broadest ones off. To turn one off yourself, override it by category:

```json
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

### How do I exclude files or directories?

Add them to your `.gitignore`, which every preset tells Biome to follow. To exclude files that Git tracks, list them in `files.includes`:

```json
{
  "extends": ["@dvashim/biome-config/react-balanced"],
  "files": {
    "includes": ["**", "!!**/dist", "!!**/generated"]
  }
}
```

Your list replaces the preset's, so with a React preset keep `"!!**/dist"`, which excludes build output. The base preset sets no `files.includes`, so Biome processes every file it supports.

A leading `!!` also keeps Biome from indexing the files. A single `!` only skips formatting and linting them.

### How do I use the presets in a monorepo?

Install the presets once, at the root, and give the root its own `biome.json`. Each package can then extend a different preset, as long as its `biome.json` says that it isn't the root:

```json
{
  "root": false,
  "extends": ["@dvashim/biome-config/react-balanced"]
}
```

Without `"root": false`, Biome stops with `Found a nested root configuration`. A package configured this way doesn't inherit the root's settings. To build on them instead, use `"extends": "//"`. Biome's [guide to big projects](https://biomejs.dev/guides/big-projects/) covers both.

### How do I migrate from ESLint and Prettier?

Extend a preset first, then import your ESLint rules:

```bash
pnpm exec biome migrate eslint --write
```

**Then delete the `"preset": "none"` line** that this adds under `linter.rules`. It turns off Biome's recommended rules, which every preset builds on.

If you want to keep your Prettier formatting, import that too. The command writes every formatter option, so it overrides the preset's formatting:

```bash
pnpm exec biome migrate prettier --write
```

Biome's [migration guide](https://biomejs.dev/guides/migrate-eslint-prettier/) has the details and known gaps.

## Troubleshooting

### Biome couldn't find an ignore file

The presets turn on Biome's Git integration, which looks for ignore rules in the folder of your `biome.json`.

If that folder is inside a Git repository but isn't its root, point Biome at the root:

```json
{
  "extends": ["@dvashim/biome-config"],
  "vcs": {
    "root": ".."
  }
}
```

Do this even if the folder has its own `.gitignore`. Biome then starts without the setting, but it doesn't follow the repository's ignore rules.

If there is no Git repository, run `git init`, add a `.gitignore` that isn't empty, or turn the integration off:

```json
{
  "extends": ["@dvashim/biome-config"],
  "vcs": {
    "enabled": false
  }
}
```

### Found an unknown key

Your Biome version doesn't have a rule or setting that the preset names. Install the latest presets with the Biome release they target:

```bash
pnpm add -D -E @dvashim/biome-config@latest @biomejs/biome@2.6.12
```

## Versioning

Releases are sized by their effect on the diagnostics you receive:

- **minor:** a preset's rule list changed. A rule was added, removed, renamed, or re-leveled, so expect new or different diagnostics.
- **patch:** the presets moved to a newer Biome release with no rule-list change, or documentation was corrected.

When a release moves to a newer Biome version, you also inherit that version's formatter output, parser coverage, and rule fixes. This applies to every preset, including those whose rule lists did not change.

A minor release can bring new warnings, so pin the version if your CI fails on them. The [changelog](https://github.com/dvashim/biome-config/blob/main/CHANGELOG.md) names the rules each release touched and lists what it brings from Biome under **Inherited from Biome**.

## Contributing

Issues and pull requests are welcome. The repo uses [pnpm](https://pnpm.io) and [Changesets](https://github.com/changesets/changesets):

1. `pnpm install`
2. Edit the presets in `dist/`. They are checked in directly, so there is no build step. After changing `react-strict` or `react-balanced`, run `pnpm sync-stable` to regenerate the `-stable` variants. Then run `pnpm sync-chart` to redraw the chart.
3. `pnpm exec biome check --write` to apply formatting and sort keys.
4. `pnpm run check` to run everything CI runs.
5. `pnpm changeset` to record a user-facing change. It also commits the changeset.

To report a security issue, see the [security policy](https://github.com/dvashim/biome-config/blob/main/SECURITY.md).

## License

[MIT](https://github.com/dvashim/biome-config/blob/main/LICENSE)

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
