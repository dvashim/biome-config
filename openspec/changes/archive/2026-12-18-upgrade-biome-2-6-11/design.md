# Design

## Context

See `proposal.md` — Why and What Changes. The current state that shapes the
approach, all observed on 2026-12-13:

- **Two versions are in play.**
  - The presets, `biome.json`, the README, and `audit/rule-metadata.json` (767 rules)
    pin **2.6.6**.
  - `package.json` declares `^2.6.11` (commit `1f7812d`), and the installed binary
    is **2.6.11**, which is also npm `latest`, published 2026-12-12.
  - In this split state, `check:rule-metadata` verifies against a fetched 2.6.6,
    and `check:presets` passes: 767 rules classified, 383 listed, 0 unaccounted.
- **The working tree is clean** at `5a4016a`, apart from this change's directory.
- **The evidence below came from scratch copies, never the repository.**
  - The project's own `scripts/sync-rule-metadata.ts` swept npm installs of 2.6.7,
    2.6.8, 2.6.9, and 2.6.10 through `--biome`, and the installed 2.6.11: 791, 816,
    844, 880, and 888 rules, 20–29 s each.
  - Each release's configuration schema was compared with the previous release's
    for options and settings (decisions 8 and 9).
  - A repository copy pinned to 2.6.11 was checked by `scripts/check-presets.ts`.
    The only failure was 103 rules awaiting classification: every in-scope
    addition except the YAML ones, which the copy still excluded.
  - `biome explain` for all 108 additions under 2.6.11 gave each rule's
    description, fix kind, options, and domain gate.
  - The five releases' notes hold 283 entries: 55, 51, 68, 82, and 27.
  - Fixtures ran in scratch directories against the 2.6.11 binary: the YAML probe
    (decision 3), the formatter's YAML spacing (Non-Goals), and `biome migrate`
    (decision 16).
- **The presets already process YAML.** Under 2.6.11, a scratch project extending
  `react-strict` gets `noEmptySource`'s report on an empty `.yaml` file, and
  `biome format` rewrites `'Check'` to `"Check"` and `[main]` to `[ main ]`. This
  change adds rules for files Biome already handles; it does not start handling
  them.
- **`nursery` keeps growing past 256 rules:** 281 in 2.6.6, then 305, 330, 358,
  394, and 402 in 2.6.11 (decision 10).

## Goals / Non-Goals

**Goals:**

- Bring the pinned target and the snapshot to 2.6.11, where the declared range and
  the installed binary already are, so that every check reads 2.6.11 from the
  installed binary without fetching anything.
- Make YAML a covered language in the spec, the checker, and the ledger in one
  change, so that what the checker enforces is what the spec says.
- Settle each addition's level on recorded evidence, and record what 2.6.7–2.6.11
  change in rules and output the presets already activate.
- Record the outcome of every audit the standing requirements name, the empty ones
  included.

**Non-Goals:**

- **Revisiting the Markdown exclusion.** 2.6.11 has five rules documented only in
  Markdown, all `nursery`. One, `useConsistentUnicodeBom`, is already listed
  through the ledger. The other four check headings and code-fence languages:
  `useConsistentHeadingLevel`, `useFencedCodeLanguage`, `useSingleTopLevelHeading`,
  and `useTopLevelHeading`. Whether documentation style belongs in these presets is
  a different question from YAML's correctness rules, so it gets its own change.
- **YAML flow-collection spacing.** The shared `formatter` block sets
  `bracketSpacing: true`, and Biome applies the global value to YAML. Measured
  under 2.6.11 on `[main]` and `{a: 1}`:

  | Configuration | Sequence | Map |
  |---|---|---|
  | nothing set (Biome's YAML default) | `[main]` | `{ a: 1 }` |
  | `formatter.bracketSpacing: true` (the presets) | `[ main ]` | `{ a: 1 }` |
  | `formatter.bracketSpacing: false` | `[main]` | `{a: 1}` |
  | global `true` with `yaml.formatter.bracketSpacing: false` | `[main]` | `{a: 1}` |

  Only leaving the global unset reproduces Biome's YAML default. The behaviour
  predates this change and reaches every preset's consumers through the formatter,
  so it is a settings decision for its own change, not part of a rule-list pass.
- **A review of options on rules the presets already list.** As in the 2.6.6 pass,
  it would move diagnostics independently of the Biome bump, so it gets its own
  change and release.
- **Option blocks for the additions.** All 108 land as bare severity strings
  (decision 8), unless a fixture shows a default that reports correct code.
- **Fix-applicability overrides**, for example demoting `noTailwindLegacyImportant`'s
  fix. No preset sets fix applicability; the 2.6.2 and 2.6.6 passes declined the
  same surface.
- **A `peerDependencies` floor on `@biomejs/biome`.** It remains its own change.
- **Rewording the out-of-scope requirement's derivation paragraph.** It says the
  framework-domain exclusion "SHALL extend automatically to any framework-only
  domain a later Biome release introduces", while the checker's `EXCLUDED_DOMAINS`
  is a fixed set, so a new framework's domain is reported for classification
  instead. All three domains this range adds are decided explicitly (decision 4),
  so the gap changes no outcome here, and the delta carries that paragraph
  unchanged.
- **README highlights for every addition.** The highlights are curated. Only the
  four families new to the presets get an entry (decision 12).

## Decisions

### 1. The audit is five hops, and every hop adds rules

| Hop | Published | Added (in scope / YAML / Vue / Svelte / Astro) | Removed | Moved | Option changes | Other settings | `nursery` |
|---|---|---|---|---|---|---|---|
| 2.6.6 → 2.6.7 | 11-11 | 24 (22 / 0 / 1 / 1 / 0) | 0 | 0 | 0 | none | 281 → 305 |
| 2.6.7 → 2.6.8 | 11-15 | 25 (15 / 3 / 7 / 0 / 0) | 0 | 0 | 0 | none | 305 → 330 |
| 2.6.8 → 2.6.9 | 11-24 | 28 (25 / 0 / 2 / 0 / 1) | 0 | 0 | 0 | domains `biomePlugin`, `convex` | 330 → 358 |
| 2.6.9 → 2.6.10 | 12-03 | 36 (33 / 0 / 3 / 0 / 0) | 0 | 0 | 0 | none | 358 → 394 |
| 2.6.10 → 2.6.11 | 12-12 | 8 (8 / 0 / 0 / 0 / 0) | 0 | 0 | 0 | domain `github` | 394 → 402 |

"In scope" counts the additions that were in scope before this change. The YAML
column holds the ones this change brings in.

- **Method.** Each release's snapshot came from the project's own sweep (Context).
  Consecutive snapshots were diffed rule by rule: additions, removals, category
  moves, and changes to default severity, recommended status, domains, and
  languages. The configuration schemas were diffed for options and settings on
  fully resolved fragments, as in the 2.6.2 and 2.6.6 passes, and changed
  descriptions were recorded separately (decision 9).
- **No transient rule.** No hop removes or moves a rule, so the union of the hops
  (121) is the endpoint diff, and that agreement is the per-hop check's recorded
  outcome.
- **One property of existing rules changes.** In 2.6.10, four Tailwind rules leave
  the `project` domain, because the Tailwind rules stop making Biome scan the whole
  project (release note #13608):
  - `noTailwindRawColors` and `useTailwindSortedClasses`, already listed;
  - `noTailwindRestrictedClasses` and `noTailwindConflictingClasses`, added in
    2.6.8 and 2.6.9.

  Scope does not move, because their languages qualify them. No existing rule
  changes category, default severity, or recommended status.

### 2. Scope: 108 additions in, 15 out

| Bucket | Count | Rules |
|---|---|---|
| Domainless, JavaScript examples | 39 | listed below |
| Domainless, JavaScript and TypeScript | 4 | `noUselessSetConstruction`, `useConsistentBooleanName`, `useElseIf`, `useSetMethods` |
| Domainless, TypeScript | 8 | `noDuplicateTypeConstituents`, `noRedundantTypeConstituents`, `noTripleSlashReference`, `noUselessParameterPropertyAssignment`, `noUselessQualifier`, `useConsistentGenericConstructors`, `useConsistentIndexedObjectStyle`, `useConsistentTupleLabels` |
| Domainless, JSX | 2 | `noDisabledAttribute`, `useConsistentBooleanProps` |
| Dependency-gated domains | 33 | `test` 13, `convex` 11, `tanstackQuery` 4, `tailwind` 3, `drizzle` 1, `react` 1, listed below |
| `types` | 4 | `noArrayDelete`, `noMisusedSpread`, `noUnsafeMemberAccess`, `noUselessDefaultAssignment` |
| `project` | 4 | `noDuplicateExports`, `noUnresolvedDefaultImport`, `noUselessReExportAll`, `useValidNamespaceImports` |
| `biomePlugin` | 2 | `useBiomeKindSets`, `useBiomeTopLevelTypes` (decision 4) |
| CSS | 3 | `noExcessiveSelectorComplexity`, `noUnknownAtRuleDescriptor`, `useConsistentFontWeightNotation` |
| SCSS | 2 | `noScssDeprecatedColorFunctions`, `noScssNullComparison` |
| `package.json` | 2 | `usePackageJsonValidLicense`, `usePackageJsonValidOs` |
| YAML | 5 | `noDuplicateMapKeys` and `noYamlBooleanKeys`, both older than 2.6.6; `noYamlEmptyMapKeys`, `noYamlEmptyMapValues`, `noYamlEmptySequenceEntries` (decision 3) |
| **Out**: Vue-only domain | 13 | excluded by their domains, with no ledger entry |
| **Out**: Svelte-only domain | 1 | `noSvelteAsyncStore` |
| **Out**: Astro-only domain | 1 | `noAstroComponentDefaultExport` |

**Domainless, JavaScript examples (39):** `noAmd`, `noArrayReduce`,
`noAsyncPromiseFinally`, `noBreakInNestedLoop`, `noBufferConstructor`,
`noCanvasToImage`, `noCollectionBracketAccess`, `noConfusingArraySplice`,
`noDuplicateIfBranches`, `noDynamicRequire`, `noImmediateMutation`,
`noInvalidFetchOptions`, `noJasmineGlobals`, `noLateCurrentTargetAccess`,
`noMixedReturns`, `noMutableExports`, `noNegatedComparison`, `noNewArray`,
`noOuterScopeInIsolatedFunctions`, `noUnsafeSqliteInterpolation`, `noUselessBind`,
`noUselessFallbackInSpread`, `noUselessNestedTernary`, `noUselessSpread`,
`useAtomicUpdates`, `useAwaitInsteadOfThen`, `useCatchErrorName`,
`useConsistentDefaultExportStyle`, `useConsistentExistenceIndexCheck`,
`useCustomErrorDefinition`, `useEarlyContinue`, `useGlobalRegexInMatchAll`,
`useGlobalRegexInReplaceAll`, `useNegativeIndex`, `usePromiseParamNames`,
`useRegexIgnoreCase`, `useSetHas`, `useTopLevelRequire`, `useValidCharacterComparison`.

**Dependency-gated domains (33):**

- `test` (13): `noExpectToHaveBeenCalledOnce`, `noReturnInTest`, `noTestGlobals`,
  `noTestHooks`, `useCalledWith`, `useDescribeFunctionTitle`,
  `useExpectEqualityMatcher`, `useExpectToHaveBeenCalled`,
  `useExpectToHaveBeenCalledTimes`, `useExpectToHaveLength`, `useExpectToStrictEqual`,
  `useSpyOn`, `useTopLevelDescribe`;
- `convex` (11): `noConvexCollectInQuery`, `noConvexDuplicateIndexes`,
  `noConvexOldRegisteredFunctionSyntax`, `noConvexProcessEnv`, `noConvexQueryFilter`,
  `noConvexTimeOrRandomInQueries`, `noConvexTopOfHourCrons`,
  `noConvexWrongRuntimeImports` (also `project`), `useConvexAccessControl`,
  `useConvexArgsValidator`, `useConvexExplicitTableIds`;
- `tanstackQuery` (4): `noTanstackQueryUnstableDeps`,
  `useTanstackQueryExhaustiveDependencies`, `useTanstackQueryMutationPropertyOrder`,
  `useTanstackQueryQueryOptions`;
- `tailwind` (3): `noTailwindConflictingClasses`, `noTailwindLegacyImportant`,
  `noTailwindRestrictedClasses`;
- `drizzle` (1): `noDrizzleDbObjectInsideTransaction`;
- `react` (1): `noReactDirectStateMutation`.

Notes:

- **Recommended status changes nothing.** All 108 are `nursery`. 24 report
  themselves as recommended, but the recommended set never activates `nursery`, so
  none is redundant. The redundancy, graduation, rename, and removal requirements
  have nothing to act on.
- **Default severities** are 50 `info`, 39 `warn`, and 19 `error`. Following the
  convention, strict lists all of them at `warn`.
- **No ledger entry is needed.** Every addition publishes examples, and the
  metadata places each one. The ledger loses an entry instead (decision 3).
- **Dependency-based suppression has nothing to act on.** None of the 75 additions
  outside a dependency-gated domain documents suppression based on declared
  dependencies (scanned in each one's `biome explain` output). Inside a gated
  domain, `noTestGlobals` checks Vitest's globals when `vitest` is a dependency and
  Jest's otherwise (decision 6).

### 3. YAML enters the scope through the spec, the checker, and the ledger

- **The gap.** `EXCLUDED_LANGUAGES` holds `yaml`, and the out-of-scope requirement
  excludes a rule whose examples are all YAML. Biome 2.6 lints and formats `.yaml`
  and `.yml` for every consumer anyway (Context), so the exclusion withholds rules,
  not processing.
- **The change lands in three places at once:**
  - **The delta.** Clause (a) gains `yaml`, a paragraph saying why, and a scenario
    for a rule documented only in YAML. The out-of-scope requirement excludes
    GraphQL and Markdown only.
  - **The checker.** `yaml` moves from `EXCLUDED_LANGUAGES` to
    `IN_SCOPE_LANGUAGES`, and the comment above them stops naming YAML as excluded.
  - **The ledger.** The `noEmptySource` entry goes, leaving two. It records
    direction `in` for a rule whose only examples are YAML. With `yaml` in scope,
    derivation classifies the rule, and the spec holds the ledger to "no entry for
    a rule that derivation already classifies"; the checker rejects such an entry as
    redundant. The rule stays listed at `warn` in both presets.
- **What the five rules report.** In a scratch project extending `react-strict`,
  with the five at `warn` (measured, 2.6.11):

  | Rule | Reported | Silent |
  |---|---|---|
  | `noDuplicateMapKeys` | a duplicated `NODE_ENV` key | — |
  | `noYamlEmptySequenceEntries` | a bare `-` item | — |
  | `noYamlEmptyMapKeys` | an explicit `? ` key with no content | — |
  | `noYamlBooleanKeys` | `true:` as a key | `yes:`, `no:`, and `on:`, so a GitHub Actions `on:` block is left alone |
  | `noYamlEmptyMapValues` | a Compose service's empty `image:`; GitHub Actions' `pull_request:` and `workflow_dispatch:` triggers, which are empty by convention | — |

- **Re-run against the built presets (task 5.2).** Strict reproduces every row
  above. It also reports Compose's named volumes (`db-data:` and `cache:` under
  `volumes:`) through `noYamlEmptyMapValues`. Balanced reports only the four
  defects: the duplicated key, the empty list item, the empty key, and `true:`. A
  GitHub Actions workflow with `on:`, `pull_request:`, `workflow_dispatch:`, and
  `branches: [main]` gets no diagnostic under balanced.
- **The formatter and explicit empty keys (task 5.2).** Under the presets,
  `biome format` rewrites `? ` followed by `: empty-key` into a bare `: empty-key`
  line. The `yaml` package (2.9.1) parses the input and the output to the same
  mapping, `{null: "empty-key", other: "value"}`, with no errors: YAML 1.2 allows
  an empty implicit key. The meaning is preserved, so the changeset has nothing to
  disclose.
- **Why YAML is in.** The argument the 2.6.6 pass made for SCSS applies unchanged:
  Biome already processes the files, and the rules catch defects nothing else does.
  A duplicated key is invalid YAML that some loaders reject and others resolve by
  keeping one of the values.
- **Rejected:**
  - keeping YAML excluded, which withholds correctness rules for files the presets
    already process: the reason the 2.6.6 pass gave for not excluding SCSS;
  - ledger entries for the five. The metadata classifies them, the spec forbids
    entries for rules derivation classifies, and every later YAML rule would need
    one;
  - listing only the correctness pair. The coverage requirement lists every
    in-scope rule; levels, not omission, handle noise.
- **Analysis scope does not apply:** each rule reads one file.
- **The repository's own YAML** (workflows, Dependabot, OpenSpec metadata) is
  checked under `recommended`. That set activates no `nursery` rule, and
  `noEmptySource` is not recommended, so none of the six YAML-documented rules runs
  on it.
- **The scenario title.** OpenSpec 2.4.0 (measured in scratch) forces the
  out-of-scope requirement's scenario "Markdown or YAML rule is excluded by its
  published examples" to keep that title in the delta:
  - `openspec validate` and `openspec archive` both reject a MODIFIED block that
    omits a scenario the current spec has, and the delta format has no scenario
    rename;
  - REMOVED plus ADDED for the same requirement is rejected ("Requirement present
    in both ADDED and REMOVED").

  The delta therefore keeps the old title over a Markdown-only body. Immediately
  before archiving, one edit renames the scenario to "Markdown rule is excluded by
  its published examples" in both the main spec and the delta, so the archive
  merges cleanly and the main spec ends with an accurate title.

  Rejected:
  - keeping the stale title permanently, since it names YAML in a requirement that
    no longer excludes it;
  - a follow-up change for one title.

### 4. The new domains: `convex` and `biomePlugin` in, `github` empty

- **`convex`: 11 rules, gated on `convex@>=1.0.0`.**
  - Their examples are JavaScript and TypeScript, so the disjunction puts them in
    scope.
  - Convex is a backend whose client runs inside React apps, the position Drizzle
    and TanStack Query hold. It is not an alternative component framework like the
    excluded `vue`, `solid`, `qwik`, `svelte`, and `astro`.
  - The delta names `convex` among clause (a)'s unnamed domains, as the 2.6.6 pass
    did for `tanstackQuery`.
  - `noConvexWrongRuntimeImports` also belongs to `project`, an in-scope domain,
    and depends on other files (decision 7).
  - None of the 11 reports itself as recommended.
- **`biomePlugin`: 2 rules, no dependency gate.**
  - `useBiomeKindSets` and `useBiomeTopLevelTypes` check code written against
    Biome's JS plugin API: kind sets from `nodeKinds()` and `tokenKinds()` in
    `@biomejs/runtime/plugin`.
  - They are in scope by the same disjunction, and the delta names the domain in
    clause (a) too.
  - Neither reports itself as recommended. Their trigger is the plugin API, so a
    project that writes no plugin should see nothing. Decision 6 checks this.
- **`github`.** 2.6.11's schema declares it, but it has no rules, so there is
  nothing to classify. Later rules that target workflow files are YAML rules, which
  this change's scope admits for leveling; rules in any other covered language
  qualify anyway.
- **No `linter.domains` setting** for any of the three. Strict and balanced set no
  domains, and `react-recommended` keeps only `react`.

### 5. Levels: provisional, settled by fixtures

**Where the levels start.** All 108 are at `warn` in `react-strict`.
`react-balanced` relaxes 21, chosen from each rule's documentation by the criteria
earlier passes used: stylistic or opinionated rules, broadly firing rules, and rules
that duplicate one the presets list. Documentation is only the starting point. The
fixture tasks confirm or overturn each level before the changeset repeats it, and a
fixture result that contradicts a ground reverses that level. The fixtures moved six
levels (below, and decision 6), so balanced ends with 25 relaxations among the
additions (decision 11).

| Rule | strict | balanced | Documented ground | The fixture must show |
|---|---|---|---|---|
| `noArrayReduce` | warn | **off** | Bans every `reduce()` and `reduceRight()` whose callback is more than one arithmetic, comparison, or bitwise operation (corrected by task 5.1: the plan said plain sums were included) | a sum and a grouping, both reported |
| `noBreakInNestedLoop` | warn | **off** | Bans `break` in a nested loop and in a `switch` inside a loop, asking for the inner part to move into a function | a `switch` with `break` inside a `for`, reported |
| `noDisabledAttribute` | warn | **off** | "An opinionated usability rule, not a … (WCAG) requirement": reports `disabled` on form controls and buttons | `<button disabled>`, reported |
| `noImmediateMutation` | warn | **off** | Reports adding to an array, object, `Set`, or `Map` in the statement after its creation, and assigning a variable right after declaring it | `const a = []; a.push(x)` and `let x; x = 1`, reported |
| `noTailwindLegacyImportant` | warn | **off** | Moves Tailwind v3's leading `!` to v4's trailing `!`, which a v3 project does not understand | the fix's output under `tailwindcss` 3 (decision 6) |
| `noTestGlobals` | warn | **off** | Reports test APIs used as globals, which Jest provides by default and Vitest with `globals: true` | `describe` and `it` without imports, reported |
| `noTestHooks` | warn | **off** | Bans `beforeAll`, `beforeEach`, `afterEach`, `afterAll`, and the `before`/`after` hooks of `node:test` and Mocha | a `beforeEach`, reported |
| `noYamlEmptyMapValues` | warn | **off** | Reports GitHub Actions' empty triggers (measured, decision 3) | Compose's named volumes, likewise |
| `useAwaitInsteadOfThen` | warn | **off** | Requires `await` instead of every `.then()`, `.catch()`, and `.finally()` | a `.catch()` on a fire-and-forget promise, reported |
| `useCalledWith` | warn | **off** | Requires `toHaveBeenCalledWith()` over `toHaveBeenCalled()`, including where the arguments are not the point | `toHaveBeenCalled()` reported; `.not.toHaveBeenCalled()` silent |
| `useCatchErrorName` | warn | **off** | One name for every caught error, `error` by default | `catch (e)` and `catch (err)`, reported |
| `useConsistentBooleanName` | warn | **off** | Requires a prefix such as `is` or `has` on booleans and reserves those prefixes for them. Balanced already loosens `useNamingConvention` | `const ready = true`, reported |
| `useConsistentBooleanProps` | warn | **off** | Its default `explicit` mode reports `<Foo bar />`, as `noImplicitBoolean` does, which balanced keeps at `info` | the same JSX reported by both under strict |
| `useConsistentDefaultExportStyle` | warn | **off** | Prescribes the form of a default export. Balanced turns `noDefaultExport` off rather than prescribing one | `function F() {}` then `export default F`, reported |
| `useDescribeFunctionTitle` | warn | **off** | Requires the imported function itself as a suite title | `describe('parse', …)` for an imported `parse`, reported |
| `useEarlyContinue` | warn | **off** | Rewrites a loop body that ends in an `if` into an early `continue` | reported at the default `maximumStatements: 1` |
| `useExpectToStrictEqual` | warn | **off** | Requires `toStrictEqual()` instead of every `toEqual()` | `toEqual({ a: 1 })`, reported |
| `useTanstackQueryQueryOptions` | warn | **off** | Requires `queryOptions()` around every query's options | an inline `useQuery({ queryKey, queryFn })`, reported |
| `useTopLevelDescribe` | warn | **off** | Requires every test and hook inside a `describe` | a top-level `test()`, reported |
| `noUnsafeMemberAccess` | warn | **info** | Reports member access on a value typed `any`. That catches real unsoundness, but every untyped value, such as `JSON.parse` output, is `any` | `JSON.parse(text).id` reported; behaviour on an unresolvable import (decision 7) |
| `useAtomicUpdates` | warn | **info** | Reports an assignment computed from a value read before an `await` or `yield` | whether a local accumulator across an `await` is reported: if not, `warn` |

**Configuration-required.** Three additions report nothing until a consumer
configures them, so the standing requirement lists them at a bare `warn` in both
presets, and the probe confirms each is silent:

- `noDrizzleDbObjectInsideTransaction`: `drizzleObjectName` has no default;
- `noExcessiveSelectorComplexity`: "does nothing until at least one option is set";
- `noTailwindRestrictedClasses`: `classes` and `variants` default to empty.

**Measured before `warn` is confirmed in balanced.** Each of these may become a
relaxation:

- look-alike triggers outside each gated domain's framework (decision 6);
- correct code reported through cross-file analysis (decision 7);
- rules that may report idiomatic code:
  - `noMixedReturns` on a `useEffect` callback that returns early with no value and
    otherwise returns a cleanup function;
  - `noTripleSlashReference` on Next.js' generated `next-env.d.ts`;
  - `noUnknownAtRuleDescriptor` on `@font-face` metric overrides, on `@property`,
    and on Tailwind v4's `@theme` and `@utility` blocks;
  - `noTailwindConflictingClasses` on `cn("px-2", active && "px-4")`, where
    tailwind-merge resolves the conflict by design;
  - `noNewArray` on `new Array(n).fill(0)`, and `useSetHas` at its default
    `minimumItems: 0` on a two-item lookup;
  - `noDynamicRequire` and `useTopLevelRequire` beside the listed `noCommonJs`,
    which already reports every `require()` in both presets, so balanced could get
    two or three diagnostics for one call;
  - `noOuterScopeInIsolatedFunctions` and `noCollectionBracketAccess` on their
    documented triggers;
  - `noUnsafeSqliteInterpolation` on a template literal passed to `RegExp#exec()`
    or `child_process.exec()`;
  - `useSetMethods`, whose suggestions need `Set.prototype.union()` and its
    siblings: checked against Node 24, as `useIteratorZip` was in 2.6.6.

**In strict,** overlaps stand, because strict is opt-in-maximal, and the changeset
names them:

- `useConsistentBooleanProps` and `noImplicitBoolean` both report `<Foo bar />`;
- `noUselessNestedTernary` and `noNestedTernary` both report a mergeable nested
  ternary;
- `noExpectToHaveBeenCalledOnce` and `useCalledWith` both report
  `toHaveBeenCalledOnce()`. `toHaveBeenCalledTimes(1)` satisfies both;
- `useConsistentDefaultExportStyle` reports the form of a default export that
  `noDefaultExport` reports outright.

`useCalledWith` documents that it ignores assertions that use `.not`, so it does not
contradict `useExpectToHaveBeenCalled`, which asks for `not.toHaveBeenCalled()`
over `toHaveBeenCalledTimes(0)`. The fixture confirms that.

**What the probe showed (task 5.1).** A scratch project with `react` 19 declared
extended copies of the built `react-strict` and `react-balanced` (`vcs.enabled:
false`). The "Reported" column is strict. Every rule relaxed to `off` was silent
under balanced, and every rule kept at `warn` reported the same lines under both.

| Rule | Reported | Silent |
|---|---|---|
| `noArrayReduce` | a grouping reducer; `(found, x) => found \|\| x`; a spread accumulator | `(a, b) => a + b`: the rule allows a callback that returns a single arithmetic, comparison, or bitwise operation, as documented |
| `noBreakInNestedLoop` | `break` in an inner `for`; `break` in a `switch` inside a `for` | — |
| `noDisabledAttribute` | `disabled={busy}` and a bare `disabled` on `<button>` | — |
| `noImmediateMutation` | `list.push(x)` after `const list = []`; `y = x * 2` after `let y`; `m.set()` after `new Map()` | — |
| `noTestGlobals` | every `describe`, `it`, `beforeEach`, `test`, and `expect` in a test file without imports: 13 diagnostics in 17 lines | — |
| `noTestHooks` | `beforeEach` | — |
| `useAwaitInsteadOfThen` | `fetch(u).then(…)`; `task().catch(() => {})` | — |
| `useCalledWith` | `toHaveBeenCalled()`; `toHaveBeenCalledOnce()`, beside `noExpectToHaveBeenCalledOnce` | `.not.toHaveBeenCalled()`; `toHaveBeenCalledTimes(1)` |
| `useCatchErrorName` | `catch (e)`; `catch (err)` | `catch (error)` |
| `useConsistentBooleanName` | `const ready = true`; `const visible = flag > 0`; functions that return a boolean under a name with no prefix, such as `check()` | `isReady` |
| `useConsistentBooleanProps` | `<Switch checked />`, `<button disabled>`, `<input readOnly />`, each also reported by `noImplicitBoolean` | — |
| `useConsistentDefaultExportStyle` | `export default F;` after `function F() {}`, beside `noDefaultExport` | `export default function G() {}` |
| `useDescribeFunctionTitle` | `describe('parse', …)` for an imported `parse` | — |
| `useEarlyContinue` | a loop body that ends in a two-statement `if` | — |
| `useExpectToStrictEqual` | `toEqual({ a: 1 })` | — |
| `useTanstackQueryQueryOptions` | an inline `useQuery({ queryKey, queryFn })` | `useQuery(todosQuery)` built with `queryOptions()` |
| `useTopLevelDescribe` | a top-level `test()` | — |
| `noUnsafeMemberAccess` | `JSON.parse(text).id` | the unresolvable import is task 5.5's |
| `useAtomicUpdates` | `shared = shared + (await get())` on a module-level variable | `total += await size(u)` on a local accumulator in a loop |
| `noDrizzleDbObjectInsideTransaction`, `noExcessiveSelectorComplexity`, `noTailwindRestrictedClasses` | — | `db.execute()` inside `db.transaction()`; a nine-part selector; `bg-red-500`: all three are inert until configured |
| `noMixedReturns` | `return;` beside `return x`; a `useEffect` callback that returns early, then returns a cleanup function; the same callback with the cleanup inside `if (enabled) { … }` and no early return, because falling off the end counts as returning nothing | — |
| `noTripleSlashReference` | `/// <reference path="./.next/types/routes.d.ts" />` | Next.js' generated `next-env.d.ts`: two `types` references and an `import` |
| `noUnknownAtRuleDescriptor` | `font-colour` in `@font-face` | `font-display`, `ascent-override`, `descent-override`, `line-gap-override`, `size-adjust`, and `unicode-range`; `@property`'s `syntax`, `inherits`, and `initial-value` |
| `noTailwindConflictingClasses` | `className="… px-2 px-4 …"` | `cn('px-2', active && 'px-4')` |
| `noNewArray` | `new Array(n).fill(0)` | — |
| `useSetHas` | `const allowed = ['a', 'b']`, used only with `includes()` | — |
| `noDynamicRequire`, `useTopLevelRequire` | `require(process.env.PLUGIN)`; `require('node:fs')` inside a function: beside `noCommonJs` in a `.js` file, and alone in a `.cjs` file, which `noCommonJs` skips | a static top-level `require()` |
| `noOuterScopeInIsolatedFunctions` | `page.evaluate(() => …)` closing over a module constant, beside `noPlaywrightUnsafeReferences`, in both presets | — |
| `noCollectionBracketAccess` | `cache[k]` on a `new Map()` | `lookup[k]` on an object; `map[k]` on an object named `map` |
| `noUnsafeSqliteInterpolation` | `` db.exec(`SELECT … ${id}`) `` on `node:sqlite` | `` /a/.exec(`${s}`) ``; `` child_process.exec(`ls ${dir}`) `` |
| `useSetMethods` | `new Set([...a, ...b])` and `[...a].filter((v) => b.has(v))` on values known to be Sets | the same code on parameters of unknown type |
| `noUselessNestedTernary` | `a ? x : b ? x : y`, beside `noNestedTernary` under strict, alone under balanced | — |

Tailwind v4's `@theme` and `@utility` blocks are parse errors under the presets,
because they leave `css.parser.tailwindDirectives` at its default. No rule sees
them, so they settle nothing for `noUnknownAtRuleDescriptor`. Node 24.24 and 26.15
both provide all seven `Set` methods `useSetMethods` suggests.

**Re-levels from the probe**, applied in task 5.8:

- `noMixedReturns`: balanced **off**. It reports the standard `useEffect` callback
  that returns a cleanup function on only some paths, however the other path is
  written. The rule's own documentation points TypeScript projects to
  `noImplicitReturns` for the type-aware check. Strict keeps it, and the changeset
  names the effect pattern.
- `useSetHas`: balanced **info**. At its default `minimumItems: 0` it reports a
  two-item lookup array, where a `Set` gains nothing. `info` is Biome's own default
  severity for it.
- `useAtomicUpdates`: balanced **warn**, no longer a relaxation. It is silent on a
  local accumulator and reports shared state, which is the race it describes.
- The `noArrayReduce` ground is corrected, and its level stands: it reports
  object-building and logical reducers, which is a style preference, and allows
  single-operation callbacks.

**Kept at `warn` in balanced despite a first hint:**

- `usePromiseParamNames` is a naming rule, but its documentation gives a
  correctness reason, swapped `resolve` and `reject`, and Biome marks it
  recommended.
- `noNewArray` reports its documented target only.
- `noDynamicRequire` and `useTopLevelRequire` report what `noCommonJs` does not:
  an unanalyzable module path and a lazy load. In a `.cjs` file, where CommonJS is
  deliberate, they are the only reports.
- `noOuterScopeInIsolatedFunctions` reports a closure that throws at run time. It
  also covers workers, `chrome.scripting.executeScript()`, and `@isolated`
  functions, which `noPlaywrightUnsafeReferences` does not. On a `page.evaluate()`
  closure, both rules report in both presets, and the changeset names this.

### 6. Gate tests

The standing gating requirement covers the 33 additions in dependency-gated
domains. The 2.6.6 pass measured that explicit listing defeats every gate, so these
rules run in every consumer project of the parents, and noise turns on what each
trigger matches outside its framework.

The same sources run in nine directories, each extending the built `react-strict`:

- no dependencies;
- `react` 19 alone;
- `react` 19 plus, respectively: `convex`, `vitest`, `jest`,
  `@tanstack/react-query`, `tailwindcss` 3, `tailwindcss` 4, and `drizzle-orm`.

| Domain | Gate | Look-alikes in the sources |
|---|---|---|
| `convex` (11) | `convex@>=1.0.0` | `.collect()` and `.filter()` on non-Convex objects; a `query({ handler })` imported from a local module, holding `Date.now()` and `process.env`; `process.env` in an ordinary module; a folder named `convex/` with no dependency; a cron schedule outside Convex |
| `test` (13) | `jest>=26`, `mocha>=8`, `ava>=2`, or `vitest>=1` | `node:test` and `bun:test` files; Playwright's `test` and `expect`; Cypress specs, which use Mocha's globals |
| `tanstackQuery` (4) | `@tanstack/react-query>=4` and the other adapters | Apollo's and urql's `useQuery()`; a `useQuery()` from a local module |
| `tailwind` (3) | `tailwindcss>=4.0.0` | v3 classes such as `!flex` and `hover:!bg-red-500` under `tailwindcss` 3, through `biome check --write` |
| `drizzle` (1) | `drizzle-orm>=0.9.0` | none: the rule is inert without `drizzleObjectName` |
| `react` (1) | `react>=16` | a `this.state` mutation in a class that is not a React component |

- **The rule, as in 2.6.6:** a rule that defeats its gate and reports code outside
  its framework is relaxed in balanced. A rule whose trigger is specific to its
  framework keeps `warn`.
- **`noTestGlobals`** runs with `vitest` and with `jest` declared, because the
  declared dependency decides whose globals it checks.
- **Ungated domains.** The `biomePlugin`, `types`, and `project` additions run in
  the plain directory, since they have no gate and their trigger alone decides.

**What the gate run showed (task 5.3).**

- **Reach.** Every one of the 33 reports the same lines in all nine directories,
  so explicit listing defeats every gate, as in 2.6.6. The one exception is
  `noTestGlobals`. Its reach doesn't change, but with `vitest` declared it reports
  `vi.*` instead of `jest.*`.
- **Documented examples.** Every documented invalid form fires. The two inert
  exceptions are `noTailwindRestrictedClasses` and
  `noDrizzleDbObjectInsideTransaction`, which stay silent at a bare `warn` in every
  directory.
- **More look-alikes than planned.** The Convex sources gained MobX's `action()`,
  Solid Router's `query()` and `action()`, tRPC procedures, a Koa handler using
  `ctx.db`, node-cron, the `cron` package, and `Deno.cron()`. Three Convex triggers
  turned out to be generic names.
- **The line drawn.** A rule is relaxed when real code from another library trips
  it. It keeps `warn` when only a deliberate copy of its framework's API does, such
  as a local `defineTable().index()` chain or a `ctx.db.query().collect()` call.

| Rule | Reach | Docs fire | Outside the framework | Balanced |
|---|---|---|---|---|
| `noConvexCollectInQuery` | defeated | 2/2 | `ctx.db.query().collect()` outside a Convex function, the API's own shape; silent on `store.query().collect()` | `warn` |
| `noConvexDuplicateIndexes` | defeated | 2/2 | only a local `defineTable()` chained with `.index()` | `warn` |
| `noConvexOldRegisteredFunctionSyntax` | defeated | 2/2 | `query()`, `mutation()`, and `action()` imported from a local module; silent on MobX's and Solid Router's | `warn` |
| `noConvexProcessEnv` | defeated | 2/2 | silent on `process.env` outside a `convex/` folder | `warn` |
| `noConvexQueryFilter` | defeated | 2/2 | silent on array `.filter()` and `store.query().filter()` | `warn` |
| `noConvexTimeOrRandomInQueries` | defeated | 3/3 | a local `query()` reading `Date.now()`; silent on Solid Router's `query()` and tRPC's `.query()` | `warn` |
| `noConvexTopOfHourCrons` | defeated | 3/3 | **`Deno.cron()` at minute 0**, and any `crons` object; silent on node-cron and `cron` | **`off`** (re-level) |
| `noConvexWrongRuntimeImports` | defeated | 1/1 | none here; cross-file, decision 7 | `warn` |
| `useConvexAccessControl` | defeated | 2/2 | none: it checks only functions imported from `_generated/server` (documented) | `warn` |
| `useConvexArgsValidator` | defeated | 4/4 | **MobX's `action()`** (silent on `action('name', fn)`), Solid Router's `action()`, and local `query()`, `mutation()`, and `action()`, wherever they are imported from; silent on tRPC | **`off`** (re-level) |
| `useConvexExplicitTableIds` | defeated | 5/5 | **`ctx.db.get()`, `.patch()`, and `.delete()` in a Koa handler**; silent on `db.get()` and `kv.get()` | **`off`** (re-level) |
| `noExpectToHaveBeenCalledOnce` | defeated | 2/2 | none | `warn` |
| `noReturnInTest` | defeated | 3/3 | none | `warn` |
| `noTestGlobals` | defeated; `vitest` switches `jest.*` for `vi.*` | 2/2 | Cypress's `describe`, `it`, and `beforeEach`; every globals-style test file | `off` (provisional, kept) |
| `noTestHooks` | defeated | 2/2 | Cypress's `beforeEach`; `node:test` hooks, as documented | `off` (provisional, kept) |
| `useCalledWith` | defeated | 3/3 | `bun:test`'s `toHaveBeenCalled()`, where its advice holds | `off` (provisional, kept) |
| `useDescribeFunctionTitle` | defeated | 2/2 | none | `off` (provisional, kept) |
| `useExpectEqualityMatcher` | defeated | 3/3 | none | `warn` |
| `useExpectToHaveBeenCalled` | defeated | 3/3 | none | `warn` |
| `useExpectToHaveBeenCalledTimes` | defeated | 2/2 | none | `warn` |
| `useExpectToHaveLength` | defeated | 3/3 | `bun:test`'s `expect(x.length).toBe()`, where Bun's `toHaveLength()` applies | `warn` |
| `useExpectToStrictEqual` | defeated | 3/3 | Playwright's `toEqual()` | `off` (provisional, kept) |
| `useSpyOn` | defeated | 3/3 | none | `warn` |
| `useTopLevelDescribe` | defeated | 2/2 | Playwright's and `bun:test`'s top-level `test()` | `off` (provisional, kept) |
| `noTanstackQueryUnstableDeps` | defeated | 2/2 | silent on Apollo's and urql's `useQuery()` | `warn` |
| `useTanstackQueryExhaustiveDependencies` | defeated | 2/2 | a local `useQuery()` taking `queryKey` and `queryFn`, TanStack's own shape; silent on Apollo and urql | `warn` |
| `useTanstackQueryMutationPropertyOrder` | defeated | 2/2 | none: it checks only a `useMutation` imported from TanStack Query (documented) | `warn` |
| `useTanstackQueryQueryOptions` | defeated | 4/4 | silent on Apollo, urql, and the local `useQuery()` | `off` (provisional, kept) |
| `noTailwindConflictingClasses` | defeated | 2/2 | silent on Bootstrap's `p-2 p-md-4` | `warn` |
| `noTailwindLegacyImportant` | defeated, `tailwindcss` 3 included | 2/2 | `!flex` with no Tailwind dependency | `off` (task 5.4) |
| `noTailwindRestrictedClasses` | inert | 0/5 | none | bare `warn`, configuration-required |
| `noDrizzleDbObjectInsideTransaction` | inert | 0/1 | none | bare `warn`, configuration-required |
| `noReactDirectStateMutation` | defeated | 2/2 | silent on `this.state` mutations in a plain class and a custom element | `warn` |
| `useBiomeKindSets` | ungated | 4/4 | silent on `node.kind` string comparisons and the TypeScript compiler API's `ts.SyntaxKind` | `warn` |
| `useBiomeTopLevelTypes` | ungated | 2/2 | silent on the same sources | `warn` |

- **Re-levels from this task.** `useConvexArgsValidator`,
  `useConvexExplicitTableIds`, and `noConvexTopOfHourCrons` go from `warn` to
  `off` in balanced. Each reports code that has nothing to do with Convex, and each
  ground names the real-world case.
- **Already relaxed.** The test rules that report Cypress, Playwright, and `bun:test`
  files were already `off` provisionally, so nothing more moves.
  `useExpectToHaveLength` reports `bun:test`, but Bun supports the matcher it
  suggests, so it keeps `warn`.
- **For the changeset.** Strict keeps all three Convex rules at `warn`, so its
  caveats name MobX's `action()`, Koa's `ctx.db`, and `Deno.cron()`.
- **Noise outside the gated rules.** The run's totals differ between directories
  only because of `noUndeclaredDependencies`, whose count follows the declared
  dependencies.

**The Tailwind version test (task 5.4).** `noTailwindLegacyImportant` was run
with `tailwindcss` 3.4.17 declared and with 4.1 declared, under both presets.

- **It doesn't skip v3.** Under strict, the rule reports `!flex`,
  `hover:!bg-red-500`, `md:!px-4`, and `!-m-4` the same way with either version
  declared. Its fix is marked safe, so `biome check --write` applies it with no
  prompt. The result is `flex!`, `hover:bg-red-500!`, `md:px-4!`, and `-m-4!`.
- **Balanced (`off`) leaves the file unchanged** under both versions.
- **What v3 makes of the rewrite.** Tailwind 3.4.17's own compiler, installed in a
  scratch directory, emits `.\!flex { display: flex !important }` and an
  `!important` hover rule for the leading forms. It emits no rule for
  `hover:bg-red-500!`. For `flex!` it emits only a plain `.flex`, which the class
  `flex!` doesn't match. So in a v3 project, the safe fix silently removes those
  styles.
- **Outcome.** Balanced keeps `off`, and the strict hazard goes into the changeset.

### 7. Cross-file and correct-code fixtures

The analysis-scope requirement covers rules whose reports depend on another file.
Each runs with its definitions elsewhere in the project, beside a control it must
report:

| Rule | Must stay silent on | Must report |
|---|---|---|
| `noUnresolvedDefaultImport` | a default import of: a local ESM module with a default export; a CommonJS `module.exports =` module; a package typed with `export =`, such as `react` under `@types/react`; `node:fs`; a JSON file; an unresolvable package; a package whose default comes through `exports` conditions | a local ESM module with no default export |
| `useValidNamespaceImports` | names the imported module exports, including through `export *` | a name the module does not export |
| `noDuplicateExports` | the same name re-exported through an index file once | a name exported twice |
| `noUselessReExportAll` | `export *` from a module with named exports | `export *` from a module with only a default export |
| `noConvexWrongRuntimeImports` | a `"use node"` file importing a Convex-runtime file | a Convex-runtime file importing a `"use node"` file |
| `noArrayDelete`, `noMisusedSpread`, `noUselessDefaultAssignment`, `noUnsafeMemberAccess` | values typed by imported, resolvable modules; an import from an unresolvable package must not count as `any` | their documented patterns |

A rule that reports correct code because a definition lives in another file, and
offers no option to declare it, is relaxed in balanced, as the standing requirement
says. Strict keeps it, and the changeset names it.

**What the cross-file run showed (task 5.5).** The fixture project declares
`react` 19.3.1 and `@types/react` 19.3.3, which is typed with `export =`. It adds
three hand-built packages under `node_modules`:

- `cond-pkg`, whose `import` and `default` conditions lead to an ESM default export;
- `cond-named`, whose `import` entry has named exports only;
- `types-cond`, which has a `types` condition.

| Rule | Silent, as required | Reported | Told about external names? | Outcome |
|---|---|---|---|---|
| `noUnresolvedDefaultImport` | every case in the table: a local ESM default (`.js`, and extensionless from `.ts`), `legacy.cjs`, `react`, `node:fs`, a JSON import, an unresolvable package, `cond-pkg`, `types-cond`, and `export { default } from` | the control; and a module whose only export is `export * from` a module with a default, correctly, since `export *` drops the default | no option needed: it skips CommonJS, declaration files, and anything it can't resolve. It was also silent on `cond-named`, so it doesn't check package entries | `warn` |
| `useValidNamespaceImports` | own names, names through `export *`, a nested `export * as`; `react` and `node:fs` namespaces; a barrel doing `export *` from `react` or from an unresolvable package; `<Components.Button />` through `export { default as Button }` | `utils.c` and `utils.helpers.zz` | no option needed: it skips CommonJS and `export =` modules, and barrels that re-export them | `warn` |
| `noDuplicateExports` | a name re-exported once through an index; `export *` plus an explicit re-export of the same binding; TypeScript declaration merging, a type and a value of the same name, overloads, and a function merged with a namespace | the control; two `export *` that both bring `shared`; and **`export *` plus a local export of a name the star also brings**, which is one of the rule's documented invalid examples (the star's binding is silently lost) | no option; the shadowing report is by design, not a scope failure | `warn` |
| `noUselessReExportAll` | `export *` from a module with named exports, from `react`, from a `.cjs` module, from a type-only `.ts` module, and from an unresolvable package | the control | no option needed: unresolvable and CommonJS sources are skipped | `warn` |
| `noConvexWrongRuntimeImports` | a `"use node"` file importing a runtime file; a runtime file's `import type` from a `"use node"` file | the control | n/a: both files are local | `warn` |
| `noArrayDelete`, `noMisusedSpread`, `noUselessDefaultAssignment` | correct use of values imported from a resolvable `.ts` module (`splice()`, spreading a plain object, `split('')`, a default-less callback) | every documented pattern applied to the imported values: `delete list[1]`, spreading a `string`, a `Promise`, and a `Map`, and a default on a non-optional property and callback parameter | n/a: an unresolvable import isn't treated as `any` | `warn` |
| `noUnsafeMemberAccess` | members of an import from an unresolvable package, named or namespace; `React.useState` under `export =`; a `useState()` result; a local JS default; a `.cjs` default; a JSON default | the control, `JSON.parse()`'s result | n/a, as above | `info` (provisional, kept) |

- **No re-level.** No rule reports correct code because a definition lives in
  another file.
- **The one behaviour worth naming.** `noDuplicateExports` reports a barrel that
  overrides a name it re-exports with `export *`, by documented design, in both
  parents. The changeset can mention it, but it is not a relaxation ground.

**Cost.** As in 2.6.6: a synthetic corpus under the built `react-strict`, with
`biome lint` timed alternately with these additions on and off: the four `types`
additions, and the five in the `project` domain (`noConvexWrongRuntimeImports`
included). The parents already list `types` and `project` rules, so what matters is
the added time on top of engines that already run.

**What the timing showed (task 5.6).**

- **The corpus.** 1,560 files: 40 self-contained copies of the cross-file
  fixture's `src/` and `convex/` folders, with relative imports intact. It runs
  under the built `react-strict`, beside the fixture's `node_modules`, with `react`,
  `@tanstack/react-query`, and `@types/react` declared.
- **The method.** The repository's `node_modules/.bin/biome` (the binary
  `pnpm exec biome` runs) is invoked directly, so pnpm's start-up doesn't add
  noise. Nine alternating rounds compare four configurations: all nine additions
  on; all off; the four `types` additions off; the five `project` additions off.
  Diagnostic printing is suppressed (`--max-diagnostics=0`).
- **The extra diagnostics.** The "on" runs report exactly 680 more, which are the
  nine rules' own: 17 per copy, each the fixture's expected report. Per rule:
  `noUnresolvedDefaultImport` 120, `noDuplicateExports` 120, `noMisusedSpread` 120,
  `useValidNamespaceImports` 80, `noUselessDefaultAssignment` 80, and 40 each for
  `noUselessReExportAll`, `noConvexWrongRuntimeImports`, `noArrayDelete`, and
  `noUnsafeMemberAccess`.

| Configuration | Median wall time | Biome's own timing |
|---|---|---|
| all nine on | 419 ms | 290 ms |
| all nine off | 406 ms | 278 ms |
| `types` four off | 408 ms | 281 ms |
| `project` five off | 420 ms | 289 ms |

- **Cost.** The nine additions cost 13 ms, 3% of wall time, about as much as the
  runs vary between themselves. The `types` four account for nearly all of it;
  turning the `project` five off saves nothing measurable.
- **Printing costs more than analysis.** A first pass printed every diagnostic
  (`--max-diagnostics=none`), with medians of 1,483 ms on and 1,202 ms off. That
  281 ms gap is the output of the 680 extra diagnostics, not analysis.
- **Who pays.** Every consumer of the parents, since neither `types` nor `project`
  is dependency-gated. What they pay is the diagnostics, not the time.

### 8. The option audit

- **Listed rules.** No option changes on any of the 383 listed rules, in any hop.
  The schema walk was validated on rules with known options, such as
  `useExhaustiveDependencies`, `noExcessiveCognitiveComplexity`, and
  `useNamingConvention`.
- **The additions.** 22 take options, and all keep their defaults:

| Rule | Options and defaults | Outcome |
|---|---|---|
| `noBreakInNestedLoop` | `checkContinue: false` | not set; balanced off |
| `noDrizzleDbObjectInsideTransaction` | `drizzleObjectName`: none, so inert | not set: configuration-required |
| `noDuplicateTypeConstituents` | `ignoreIntersections: false`, `ignoreUnions: false` | not set |
| `noDynamicRequire` | `checkDynamicImports: false` | not set |
| `noExcessiveSelectorComplexity` | `max…` and `disallow…` limits, all unset, so inert | not set: configuration-required |
| `noTailwindRestrictedClasses` | `classes: {}`, `variants: {}`, `message`, `use`; inert | not set: configuration-required |
| `noTripleSlashReference` | `lib: "always"`, `path: "never"`, `types: "preferImport"` | not set; `next-env.d.ts` decides whether `path` matters (decision 5) |
| `noUnknownAtRuleDescriptor` | `allow: []` | not set |
| `useCatchErrorName` | `name: "error"`, `ignore: []` | not set; balanced off |
| `useConsistentBooleanName` | `prefixes: {}`, which adds to the built-in prefixes; `ignore: []` | not set; balanced off |
| `useConsistentBooleanProps` | `mode: "explicit"` | not set; balanced off |
| `useConsistentDefaultExportStyle` | `functions: "inline"`, `classes: "inline"` | not set; balanced off |
| `useConsistentFontWeightNotation` | `notation: "numeric"`, `ignoreRelative: false` | not set |
| `useConsistentGenericConstructors` | `style: "constructor"` | not set |
| `useConsistentIndexedObjectStyle` | `style: "record"` | not set |
| `useConvexAccessControl` | `functions: []`; `prefixes`: `assert`, `can`, `check`, `ensure`, `has`, `require` | not set |
| `useConvexArgsValidator` | `ignoreUnusedArguments: false` | not set |
| `useEarlyContinue` | `maximumStatements: 1` | not set; balanced off |
| `usePromiseParamNames` | `resolve: "resolve"`, `reject: "reject"` | not set |
| `useSetHas` | `minimumItems: 0` | not set; the probe decides (decision 5) |
| `useTanstackQueryExhaustiveDependencies` | `ignoredVariables: []`, `ignoredTypes: []` | not set |
| `useTopLevelDescribe` | `maxTopLevelDescribes`: no limit | not set; balanced off |

The other 86 additions take no options (schema).

### 9. Settings outside the rules

- **New: three domain values.** `biomePlugin` and `convex` arrive in 2.6.9, and
  `github` in 2.6.11. None is set (decision 4). Consumers of `recommended` and
  `react-recommended` get nothing new either. Biome enables a domain's recommended
  rules when it detects the domain's dependency, but none of the 13 `convex` and
  `biomePlugin` rules reports itself as recommended, and `github` has no rules.
- **Changed descriptions, no changed defaults:**
  - `assist.actions.source.useSortedProperties` goes from "Sort CSS properties and
    nested rules" to "Sort CSS properties". The presets'
    `assist.actions.preset: "recommended"` does not enable it (measured in 2.6.6).
  - `tailwind.stylesheet`: Biome now reads only that stylesheet and the files it
    imports, and reports an error if the stylesheet is missing, outside the
    project, or force-ignored (#13608). The presets do not set it, but consumers
    who do get the new error (decision 15).
- **Protective settings stay.** The 2.6.11 schema still describes
  `markdown.parser.frontmatter` as defaulting to `false`, so the presets' `true`
  stays. The root configuration properties are unchanged.

### 10. The 2.6.11 floor, the load matrix, and the 256 boundary

- **The floor.** The parents list eight rules first declared in 2.6.11, so they
  stop loading on any earlier release. Expected: 8 unknown keys under 2.6.10, and
  106 under 2.6.6, which is every addition except the two YAML rules 2.6.6 already
  declares.
- **The other four presets** gain no rule key. Under earlier 2.6 releases they are
  expected to load, with the informational "configuration schema version does not
  match" notice, as in 2.6.6's matrix.
- **Measured in tasks:** each preset under 2.6.6, 2.6.10, and 2.6.11, extended by a
  minimal project (`vcs.enabled: false`, one `.js` file). The changeset reports
  the result beside the parents' requirement.
- **The README's Requirements row says `2.6.11+`.**

**Measured (task 6.1).** Each final preset was extended by a minimal project
(`vcs.enabled: false`, one `.js` file) and run through `biome lint .`. The 2.6.6
and 2.6.10 runs used npm installs of those releases in their own scratch
directories. The 2.6.11 run used the repository's installed binary.

| | 2.6.6 | 2.6.10 | 2.6.11 |
|---|---|---|---|
| `react-strict` | exit 1: 106 `Found an unknown key` errors | exit 1: 8 unknown keys | load, exit 0, no notice |
| `react-balanced` | exit 1: 106 unknown keys | exit 1: 8 unknown keys | load, exit 0, no notice |
| `recommended` | load, exit 0, with the notice | load, exit 0, with the notice | load, exit 0, no notice |
| `react-recommended` | load, exit 0, with the notice | load, exit 0, with the notice | load, exit 0, no notice |
| `react-strict-stable` | load, exit 0, with the notice | load, exit 0, with the notice | load, exit 0, no notice |
| `react-balanced-stable` | load, exit 0, with the notice | load, exit 0, with the notice | load, exit 0, no notice |

- **The 106 under 2.6.6** are exactly the 108 additions minus `noDuplicateMapKeys`
  and `noYamlBooleanKeys`, which 2.6.6 already declares. Nothing else is unknown.
- **The 8 under 2.6.10** are exactly the rules first declared in 2.6.11:
  `noUnknownAtRuleDescriptor`, `noUnsafeMemberAccess`, `useAwaitInsteadOfThen`,
  `useConsistentGenericConstructors`, `usePackageJsonValidOs`,
  `usePromiseParamNames`, `useRegexIgnoreCase`, and `useSetHas`.
- **Where it fails.** Every failing cell stops while loading the configuration,
  before any file is checked. Every loading cell checks both files.
- **The notice** is the informational "configuration schema version does not match"
  message, which fails nothing. It appears wherever the CLI is older than the
  preset's `$schema`.
- **So** the four other presets keep working on 2.6.6–2.6.10, and the changeset
  says so beside the parents' requirement.
- **The 256 boundary.**
  - 2.6.5 stored a rule's position within its group in a `u8` (biome#12954, fixed
    in 2.6.6 by #12986). With 402 `nursery` rules, positions up to 401 must survive.
  - Biome orders a group by rule name, as the 2.6.5 aliasing showed. That puts
    12 of the 25 new relaxations past position 255, from `useCatchErrorName` (257)
    to `useTopLevelDescribe` (348), beside 15 existing balanced relaxations.
  - A regression would misapply configuration without any error. A probe under the
    built `react-balanced` therefore confirms that `useTopLevelDescribe` and
    `useTanstackQueryQueryOptions` (348 and 346, both `off`) are silent, that their
    neighbour `useTanstackQueryStableQueryClient` (347, `warn`) reports, and that
    `noPlaywrightUnsafeReferences` and `noPathConcat` (92 and 90, exactly 256
    positions lower, both `warn`) still report.

**What the boundary probe showed (task 5.7).**

- **The positions are confirmed.** They are counted from 0 over the 402 `nursery`
  names of the 2.6.11 snapshot, in sorted order. `useTopLevelDescribe` is 348 and
  aliases `noPlaywrightUnsafeReferences` at 92. `useTanstackQueryQueryOptions` is
  346 and aliases `noPathConcat` at 90. `useTanstackQueryStableQueryClient` is 347.
- **Neither `off` probe rule was re-levelled** by tasks 5.1–5.6, so no substitute
  was needed.
- **The fixtures.** Each rule's documented invalid examples, extracted from
  `biome explain` for 2.6.11, run in one project under the built `react-balanced`
  (byte-identical to `dist/` at the time) and under `react-strict` for contrast.

| Rule | Position | Balanced level | Balanced reports | Strict reports |
|---|---|---|---|---|
| `useTopLevelDescribe` | 348 | `off` | 0 (silent) | 2 |
| `useTanstackQueryQueryOptions` | 346 | `off` | 0 (silent) | 4 |
| `useTanstackQueryStableQueryClient` | 347 | `warn` | 2 of 2 | 2 |
| `noPlaywrightUnsafeReferences` | 92 | `warn` | 2 of 2 | 2 |
| `noPathConcat` | 90 | `warn` | 5 of 5 | 5 |

- **Positions past 255 are configured as written**, with no aliasing in either
  direction. The final balanced preset has 27 relaxations past position 255, 12 new
  and 15 existing, from `useCatchErrorName` (257) to `useValidTestTitle` (354). The
  two probed here stand for the mechanism all 27 rely on.

### 11. Resulting counts

| | today | after |
|---|---|---|
| `react-strict` / `react-balanced` listed | 383 | **491** |
| … `nursery` | 155 | **263** |
| … a11y / complexity / correctness / performance / security / style / suspicious | 8 / 22 / 31 / 11 / 5 / 92 / 59 | unchanged |
| `-stable` variants listed | 228 | 228 |
| balanced relaxations | 43 | **68** |
| … in stable categories, reaching `react-balanced-stable` | 15 | 15 |
| … in `nursery` | 28 | **53** |
| strict levels: warn / off / info / error / object | 362 / 9 / 1 / 7 / 4 | **470** / 9 / 1 / 7 / 4 |
| balanced levels: warn / off / info / error / object | 322 / 39 / 10 / 7 / 5 | **405** / **62** / **12** / 7 / 5 |
| rules in the snapshot | 767 | **888** |
| ledger entries | 3 | **2** |

Of the 108 additions, balanced lists 83 at `warn`, 2 at `info`, and 23 `off`, so 25
are relaxations. These are the final figures (task 5.8). Tasks 5.1–5.7 moved six of
the provisional levels:

- to `off`: `noMixedReturns` (decision 5), and `noConvexTopOfHourCrons`,
  `useConvexArgsValidator`, and `useConvexExplicitTableIds` (decision 6);
- to `info`: `useSetHas` (decision 5);
- back to `warn`: `useAtomicUpdates` (decision 5).

The provisional plan had 64 relaxations, 49 in `nursery`, and balanced levels of
409 / 58 / 12. `check:presets` holds the README to the presets.

### 12. README edits, inside the matchers' constraints

**Edits the matchers check:**

- The seven version references: the Requirements row as `**2.6.11+**`, the four
  `$schema` URLs, `**Biome 2.6.11**`, and `@biomejs/biome@^2.6.11`.
- `up to 383 explicitly configured rules` → 491.
- The Configurations table:
  - React strict: `491` / `263`;
  - React balanced: `491, 68 relaxed` / `263`;
  - the `-stable` rows are unchanged.
- `- **nursery** (155 rules)` → 263.
- `**43 targeted relaxations**` → 68, and `Fifteen of the 43 relaxations` → 68.
  `those 15 apply in` and `with the 15 stable-category relaxations` stay.

**Edits no matcher reads, so they are made by hand and checked by grep:**

- the React strict sentence's `**383 rules**` → `**491 rules**`;
- the scope sentence, which reads "…CSS and SCSS, HTML, JSON, YAML, or the …
  domains" and then "Rules exclusive to GraphQL, Markdown, or other frameworks …";
- 25 `nursery` rows in the balanced table, in alphabetical position, each giving
  its ground from decisions 5 and 6 in one line. A matcher reads only the backticked names, which
  must be rules `react-strict` lists;
- the nursery note's list of `nursery` relaxations, which gains the 25;
- "the twenty-eight nursery relaxations" in the balanced-stable section →
  "fifty-three".

**Highlights**, for the four families new to the presets:

- a Convex bullet, whose text states the gate result decision 6 measures;
- a test-assertion bullet (`useExpectToHaveLength`, `useExpectEqualityMatcher`,
  `useSpyOn`, `noReturnInTest`, and others), with its gate result;
- a YAML bullet: `noDuplicateMapKeys`, `noYamlEmptyMapKeys`,
  `noYamlEmptySequenceEntries`, `noYamlBooleanKeys`, and `noYamlEmptyMapValues`
  relaxed in balanced;
- `usePackageJsonValidLicense` and `usePackageJsonValidOs`, added to the existing
  Package manifests bullet.

**Constraints, as in earlier passes:**

- A hook name in backticks, such as Convex's or TanStack's `useQuery`, reads to the
  rule-name matcher as a rule `react-strict` does not list, so prose writes it as a
  call: `useQuery()`.
- No number directly after an em dash, except the `-stable` totals the
  `— (\d+) rules` matcher reads.
- `up to N explicitly configured rules` stays unique.
- No bolded version other than the target.

### 13. `CLAUDE.md` and the checker's comments

**`CLAUDE.md`:**

- The in-scope bullet reads "js, ts, css, scss, html, json, jsonc, and yaml rules".
- The out-of-scope bullet reads "GraphQL- and Markdown-only rules, and rules that
  serve only Vue, Solid, Qwik, Svelte, or Astro".
- The framework-rules list gains Convex.
- "`pnpm run check:presets` … under a second" is re-measured at 888 rules.

**In `scripts/check-presets.ts`,** the comment above `EXCLUDED_LANGUAGES` stops
naming YAML, and the comment above `IN_SCOPE_LANGUAGES` adds `convex` and
`biomePlugin` to its list of unnamed domains.

### 14. Order of operations

1. **Confirm the starting state.** The installed binary is 2.6.11 and the range
   `^2.6.11`, so there is nothing to install.
2. **Advance every pin in one step:** `$schema` in the four hand-maintained
   presets and `biome.json`, and the README's version references. Then run
   `pnpm sync-stable`.
3. **Regenerate the snapshot.** `pnpm sync-rule-metadata` sweeps the installed
   2.6.11 with no fetch and records 888 rules. Its diff against `HEAD` must agree
   with decision 1: 121 added entries, all `nursery`, none removed or moved, and
   `project` gone from the domains of the two listed Tailwind rules. The other two
   Tailwind rules are among the additions.
4. **Teach the checker the YAML scope:** move `yaml`, remove the `noEmptySource`
   ledger entry, and update the comments. `check:presets` then reports only the
   108 rules awaiting classification: the README still matches the unchanged lists.
5. **List the 108 at decision 5's levels** in both parents.
   - `pnpm exec biome check --write` orders the new entries under the
     `useSortedKeys` assist.
   - `pnpm sync-stable` changes nothing beyond step 2, since every addition is
     `nursery`.
   - `check:presets` then reports only the README.
6. **Run the fixtures** of decisions 3, 5, 6, 7, and 10 against the built presets,
   re-level wherever the evidence requires, and run `pnpm sync-stable` again.
7. **Finish:** the README, `CLAUDE.md`, the migration re-check, the load matrix,
   the changeset, `pnpm exec biome check`, and the full `pnpm run check`.
8. **Before archiving,** rename the scenario title (decision 3), then archive.

### 15. Inherited behaviour, grouped by the consumers it reaches

The 2.6.7–2.6.11 release notes have 283 entries. Task 6.2 placed each in exactly
one group, using:

- the snapshot's category and recommended flag;
- `biome explain`'s "recommended for this domain";
- the preset listings.

An entry that names several rules goes to the widest group any of them reaches. A
`nursery` rule never counts as recommended, because the recommended set doesn't
enable `nursery`. The scratch tally counts each entry once:

| Group | Entries |
|---|---|
| All six presets | 79 |
| `react-strict`, `react-balanced`, and both `-stable` variants | 27 |
| `react-strict` and `react-balanced`: the additions | 105 |
| `react-strict` and `react-balanced`: other listed `nursery` rules | 20 |
| `recommended` and `react-recommended` only | 1 |
| No consumer of this package | 51 |
| **Total** | **283** |

No entry reaches strict alone. A strict-only change would need a listed rule that
balanced turns `off`, and none of the touched rules is one.

**All six presets (79):**

- *JavaScript and TypeScript (3):*
  - logical chains flatten on the first pass (#12550);
  - a type alias breaks only when it exceeds `lineWidth` (#13602);
  - no parser panic on `import.defer` or `import.source` (#13180).
- *CSS and SCSS (4):*
  - functional pseudo-class arguments are no longer double-indented (#13289);
  - a comment before an SCSS map entry no longer over-indents its group (#13073);
  - the parser no longer panics on `composes: 1px;` (#13033) or on a stray `)` in
    an `@layer` prelude (#13575).
- *Embedded CSS (2)*, active because the presets set
  `javascript.experimentalEmbeddedSnippetsEnabled: true` and HTML full support:
  - styled-components templates written with `.attrs()` are now detected, so Biome
    formats and lints CSS it used to skip (#12968);
  - character references such as `&quot;` in HTML and SVG `style` attributes now
    read as quotes (#13014).
- *HTML (8)*, active because the presets set
  `html.experimentalFullSupportEnabled: true`:
  - whitespace in static `class` values collapses, and `style` attributes are
    formatted as CSS (#13015);
  - a comment that ends an opening tag's line prints once, and comments after
    Svelte block delimiters are kept (#13181, two entries);
  - a word after an inline element stays on its line (#13094);
  - no line break between siblings that touch, nor after a Svelte block or tag
    (#13301, #13375);
  - unsupported `<script>` and `<style>` content is left unchanged (#13016);
  - no parser panic on a doubled CDATA marker (#13262).
- *Svelte (4):* `{@const}` with type annotations (#13021), `<script generics>`
  (#13057), `{#snippet}` type parameters (#13345), and `{#each}` keys (#13418) now
  parse and format.
- *Astro (9):*
  - parser fixes for comment-only expression children (#13085) and for
    `<!doctype html>` after top-level elements (#13001);
  - JavaScript analysis resolves bindings through Astro scopes (#13008);
  - React, React Native, and Next.js rules no longer report Astro template
    expressions (#13018). This reaches the parents' listed React and Next.js rules
    too;
  - recommended rules learn Astro's scopes and attributes:
    - `useImportType`, `useConst`, and the listed `noVar` (#13010);
    - `useValidAriaValues` (#13012);
    - `noUndeclaredVariables` and the unused-binding rules (#13009);
    - `useHeadingContent` (#13218);
    - `useFocusableInteractive` and the tabindex rules, the latter also in
      `solid-js` projects (#13483).
- *Markdown (14):*
  - list-item content indents by `indentWidth`, which is 2 in the presets (#13372);
  - ten more formatter fixes, to blockquotes, tables, link text, task lists,
    emphasis, HTML comments, lazy continuation lines, and fenced code in list items
    (#12999, #13035, #13048 with four entries, #13269, #13497, #13498, #13499);
  - three parser fixes, including a hang on space-only quote lines (#13083,
    #13495, #13496).
- *Files, configuration, and suppressions (8):*
  - `.editorconfig` numeric-range globs (#12937). They reach the formatter because
    the presets set `useEditorconfig: true`;
  - VCS ignore matching, under the presets' `vcs.useIgnoreFile: true` (#13343).
    It covers external, symlinked, and stdin paths, combined `.gitignore` and
    `.ignore` files, and nested precedence;
  - a project inside a directory the scanner ignores by default is now indexed
    (#13571);
  - symlinks inside `node_modules` are no longer followed, a regression fix
    (#13597);
  - no crash on a dependency whose `exports` names its own package (#12960);
  - caret ranges `^0.0.0` and `^0.0` in `package.json` resolve correctly (#13514);
  - folder patterns in `formatter.includes` and the other `includes` settings
    (#13668). These are consumers' own settings;
  - no suppression-parser panic on non-ASCII whitespace (#13281).
- *CLI (3):*
  - a missing path is reported as a file-system error under a specific `fs/*`
    category, without the `INTERNAL` tag (#13055);
  - fix previews group nearby edits (#11372);
  - the JUnit reporter includes formatting diagnostics (#12865).
- *Recommended rules (20):*
  - fewer or different reports from: `noUnreachableSuper` (#12596), `noUnknownUnit`
    (#12805), `noSwitchDeclarations` (#12997), `noDuplicateProperties`,
    `noDuplicateCustomProperties`, and `noMissingVarFunction` (#12967, two
    entries), `noUnknownTypeSelector` (#13097, #12945), `useMathMinMax` (#12840),
    `noUselessThisAlias` (#13162), `noDescendingSpecificity` (#12419),
    `useDomNodeTextContent` (#13652), `noMisleadingCharacterClass` (#13568), and
    `noDuplicateObjectKeys` with `noDuplicateClassMembers` (#13569);
  - safer fixes from: `noDistractingElements` (#13130), `useArrowFunction`
    (#13131), `useArrayLiterals` (#13520), `useImportType` (#13522),
    `useLiteralKeys` (#13559), `noUselessUndefinedInitialization` (#13502), and
    `useExponentiationOperator` (#13614).
- *Domain-recommended rules (4).* These run in every preset where their framework
  is detected, and React's run in `react-recommended` regardless:
  - `noVueDuplicateKeys` checks what `setup()` returns (#13152);
  - `noIdenticalTestTitle` detects `describe` blocks better (#13103). The same
    entry reaches the listed `useTestHooksOnTop`, `useTestHooksInOrder`, and
    `useValidTestTitle`;
  - `noComponentHookFactories` (#12681);
  - `usePlaywrightValidDescribeCallback` (#12635).

**`react-strict`, `react-balanced`, and both `-stable` variants (27)**, through
listed stable rules:

- *Type inference (5)*, which reaches every listed `types` rule, including the
  stable `noUnnecessaryConditions`, `useArrayFind`, `useArraySortCompare`, and
  `useConsistentEnumValueType`:
  - narrowing of unwritten locals and parameters (#12145);
  - overload selection (#13123);
  - conditional types (#12059);
  - primitive-and-literal intersections (#12059);
  - `Promise` statics and executor callbacks (#13485).
- *Rules (22):* `noUndeclaredDependencies` (#13056), `useUnicodeRegex` (#12050,
  #13568), `noUselessStringConcat` (#12928), `useWhile` (#12788),
  `useThisInClassMethods` (#13098), `useFilenamingConvention` (#13011),
  `noDuplicateSelectors` (#12419), `useBaseline`'s data (#13356, #13521, #13657),
  `noUnnecessaryConditions` (#13367), `noProcessGlobal` (#13528, two entries),
  `noUntrustedLicenses` (#13491), `noUnusedExpressions` (#13160),
  `useNamedCaptureGroup` (#13565), `useUnifiedTypeSignatures` (#13560),
  `useNumberNamespace` (#13506), `noConsole` (#13567), `useErrorCause` (#12587),
  and `useObjectSpread` (#13725).

**`react-strict` and `react-balanced`**, through listed `nursery` rules:

- **The additions (105 entries).** There is one entry for each of 105 of the 106
  new rules (decision 5). `noReactDirectStateMutation` (#13034) arrived in 2.6.7
  without a changeset entry, so the notes have no line for it.
- **Other rules (20):**
  - `useNullishCoalescing` (#12549, #12551, #12548, #13405);
  - `noFloatingPromises` (#13184, #13484), and `noMisusedPromises` at `error`
    (#13484);
  - `noUselessAssignment` (#12596);
  - `noUndeclaredClasses` no longer appears to hang (#12951);
  - `noUnsafePlusOperands` (#12059);
  - `noUnusedClasses` on SCSS partials (#12960);
  - the array rules' shared notion of what isn't an array (#13139);
  - `noUndeclaredCustomProperties` and Astro's `define:vars` (#13007);
  - `useTanstackQueryExhaustiveDependencies` (#13501);
  - `noRestrictedDependencies`'s replacement data (#13656);
  - `useRegexpExec` (#13598, #13576);
  - the Tailwind rules:
    - diagnostic locations on unquoted object keys (#12845);
    - arbitrary values that call `--` functions (#13540);
    - no whole-project scan (#13608), which reaches `useTailwindSortedClasses`
      in both presets and `noTailwindRawColors` in strict only. #13608 also turns
      a missing, external, or force-ignored `tailwind.stylesheet` into an error,
      which reaches only consumers who set it.

**`recommended` and `react-recommended` only (1):** `noStaticElementInteractions`
no longer reports elements that Vue renders as components (#13610). It is
recommended, and strict and balanced list it `off`.

No rule changes recommended status or default severity, and the new domains
activate nothing (decision 9).

**No consumer of this package (51):**

- the 15 excluded additions: 14 Vue and Svelte rules, and
  `noAstroComponentDefaultExport` (#13013);
- fixes to unlisted Vue `nursery` rules (#13152, two entries; #13151);
- `noUnresolvedImports`, which strict and balanced list `off` and no preset
  otherwise enables (#12917, #13054);
- plugins, since no preset configures one (7): the JavaScript plugin API (#12952,
  #13066, #13195), plugin errors and suppressions (#12955, #12602 with two
  entries), and GritQL matching (#13022);
- assist actions the presets don't enable: `useSortedProperties` (#12621), and the
  `useSortedKeys` and `useSortedSelectionSet` editor source actions (#13065);
- the editor and the daemon (4): range formatting with full HTML support disabled,
  which the presets enable (#13343); untitled VS Code documents (#13343);
  format-on-type for Markdown and YAML (#13689); indexing after a configuration
  reload (#13692);
- `biome migrate` (4): #13273, #13595, #13596, #13600;
- `biome rage` (1): #13726;
- performance only (13): #12932, #13136, #12935, #13344, #13342, #13193, #12962,
  #12941, #13431, #13420, #13468, #13618, #13678.

### 16. Configuration migrations, previewed

**Measured:** `biome migrate`, run with the installed 2.6.11 and without `--write`,
against copies of the seven 2.6.6-pinned files (the six presets and the root
`biome.json`). For all seven it proposes exactly one rewrite, `$schema` `2.6.6` →
`2.6.11`, and nothing else.

**Adopted:** step 2 of decision 14 makes the same rewrite by hand in the four
hand-maintained presets and `biome.json`, and through `pnpm sync-stable` in the
`-stable` files. Nothing was declined. After step 2, migrate must report every file
up to date.

### 17. The dependency range is already current

The standing requirement advances "the declared dependency range" with the target.
Commit `1f7812d` already set `^2.6.11`, together with the lockfile. This change
therefore owns no `package.json` or `pnpm-lock.yaml` hunk, and
`pnpm install --frozen-lockfile`, which CI runs as `pnpm ci`, is unaffected.

### 18. The changeset

`minor`, written by hand as `.changeset/upgrade-biome-2-6-11.md` with front matter
`"@dvashim/biome-config": minor`, because `pnpm changeset` commits on its own. It
follows the 1.22.0 entry's structure:

1. It leads with the requirement: **`react-strict` and `react-balanced` need Biome
   2.6.11 or later.** It also says what the load matrix measured for the other four.
2. The YAML scope: what the five rules catch, and why `noYamlEmptyMapValues` is off
   in balanced.
3. The additions by reach, with their levels.
4. The 25 relaxations and their grounds, as the fixtures leave them.
5. The strict-only caveats:
   - the four overlaps;
   - `noYamlEmptyMapValues` on workflow triggers;
   - the test rules in projects whose runner provides globals;
   - `noTailwindLegacyImportant`'s fix under Tailwind v3, if the version test shows
     it;
   - whatever else the gate and cross-file tests turn up.
6. The 15 rules left out, and why.
7. The counts.
8. Decision 15's inherited changes, split as the 1.22.0 entry splits them: "through
   the formatter and parser, so every preset", "through recommended rules", and
   "through opt-in rules these presets list", by preset group.

Like the 1.20.0 through 1.22.0 entries, it cites no Biome pull-request numbers.

### 19. Standing requirements, mapped

- Tracking `latest`, with the range and the snapshot: decisions 1, 14, and 17.
- The per-hop audit: decision 1.
- Graduation, rename, removal, and redundancy (nothing to act on): decision 2.
- Scope derived from metadata, with the ledger: decisions 2, 3, and 4, and the
  delta.
- The severity convention, configuration-required rules, gating, analysis scope,
  and cost: decisions 5, 6, and 7.
- New rule options: decision 8.
- New settings outside rule options: decision 9.
- The behaviour audit, excluded languages and frameworks included: decision 15.
- README inventory: decisions 11 and 12.
- Release sizing: decision 18.

## Risks / Trade-offs

- [A team on Biome 2.6.6–2.6.10 upgrades the package, and the parents stop loading
  on unknown keys] → The changeset and the README lead with the requirement, and
  the load matrix measures both directions.
- [108 rules in one release make a large consumer diff] → Each level rests on a
  recorded ground, balanced relaxes the opinionated ones, and the changeset groups
  the rules by reach.
- [Explicit listing defeats the gates of 33 rules, so Convex, test, TanStack Query,
  Tailwind, Drizzle, and React rules run in every project] → The gate tests feed
  look-alike code to each, and a rule that fires outside its framework is relaxed
  in balanced.
- [`noUnresolvedDefaultImport` reports correct interop imports] → The cross-file
  fixtures cover CommonJS, `export =`, Node built-ins, JSON, and `exports`
  conditions. Under the analysis-scope requirement such a rule is relaxed in
  balanced, and strict discloses it.
- [The `types` and `project` additions add run time] → It is measured on a
  synthetic corpus and disclosed if it is material.
- [`noTailwindLegacyImportant`'s fix rewrites Tailwind v3 classes under strict's
  `biome check --write`] → Balanced turns the rule off, and the changeset names the
  hazard. Fix applicability is not overridden (Non-Goals).
- [YAML conventions trip the new rules: GitHub Actions' empty triggers, Compose's
  named volumes] → `noYamlEmptyMapValues` is off in balanced, and strict discloses
  it.
- [Biome's YAML formatter turned an explicit empty key (`? ` then `: empty-key`)
  into a bare `: empty-key` line in the probe] → This is existing formatter
  behaviour that reaches every preset. `noYamlEmptyMapKeys` reports such keys
  before formatting matters. Measured (task 5.2): the `yaml` package parses the
  input and the output to the same mapping, so the meaning is preserved. A YAML 1.1
  loader that rejects empty implicit keys was not available to test.
- [Admitting YAML admits every later YAML-only rule, the `github` domain's
  included] → That is intended. Coverage reports each one for leveling, as for
  every other covered language.
- [The pre-archive rename is skipped or half-done] → If it is skipped, the archive
  succeeds and keeps the stale title. If only one file is renamed, the archive
  aborts with "current spec contains scenario(s) not present in the modified
  block" (measured in scratch), so the main spec never ends up half-merged.
- [Fixtures overturn provisional levels] → The counts are recomputed, and
  `check:presets` holds the README to the presets.
- [The release-notes audit spans 283 entries] → Each entry is placed by the
  snapshot's category and the preset listings, and grouped by reach.

## Migration Plan

Teams on `react-strict` or `react-balanced` upgrade Biome to 2.6.11 together with
the package (`pnpm add -D @biomejs/biome@^2.6.11`). Teams on the other four presets
follow the README's `2.6.11+`, and the changeset reports what the load matrix
measured for older 2.6 releases. A team that wants the previous rule lists stays on
1.22.0. Rollback is a package revert, because the presets are data files with no
build step. The release is 1.23.0.
