# Design

## Context

See `proposal.md` for the motivation. The state that shapes the approach, observed
on 2026-12-27:

- **The pins lag the binary.** The presets, `biome.json`, the README, and
  `audit/rule-metadata.json` (888 rules) pin 2.6.11. The installed binary is
  2.6.12, npm's `latest`, published 2026-12-22. `package.json` still declares
  `^2.6.11`.
- **Two presets don't load on 2.6.12.** Measured with a minimal project extending
  each preset of release 1.23.1:

  | Preset | Under 2.6.12 |
  |---|---|
  | `react-strict`, `react-balanced` | exit 1, unknown key `noArrayForEach` |
  | the other four | load, with a notice that the schema version differs |

- **No check could catch it.** `check:biome` uses the root `biome.json`, which
  extends `recommended`, and `check:presets` reads the pinned release's snapshot.
  Nothing loads strict or balanced with the installed binary.
- **The working tree holds an unrelated edit:** pnpm 12.30.1 to 12.31.0, in
  `package.json` and `pnpm-lock.yaml`. This change does not own it.
- **The evidence below comes from scratch copies, never the repository:**
  - the project's own `scripts/sync-rule-metadata.ts`, run against 2.6.12;
  - the 2.6.11 and 2.6.12 configuration schemas, compared definition by definition;
  - `scripts/check-presets.ts`, run on a copy with the planned lists. Only the
    README's counts, one rule name, and its version references failed;
  - `biome explain` for all 14 additions;
  - a probe project that declares only `react` and extends strict with the 14
    additions at `warn`.

## Goals / Non-Goals

**Goals:**

- Bring the pins, the snapshot, the rule lists, and the README to 2.6.12 together,
  so that strict and balanced load on `latest` again.
- Settle each addition's level on recorded evidence, and record the outcome of every
  audit the standing requirements name, the empty ones included.

**Non-Goals:**

- **A review of options on rules the presets already list.** 2.6.12 changes none of
  them. As in the last two passes, such a review would move diagnostics
  independently of the Biome bump, so it gets its own change.
- **A check that loads every preset with the installed binary.** It would have
  failed on the bump to 2.6.12 and shown this break. It is tooling rather than
  preset content, so it gets its own change.
- **A `peerDependencies` range on `@biomejs/biome`.** It remains its own change,
  though this break strengthens the case for it.
- **The pnpm bump** in the working tree.

## Decisions

### 1. The audit is one hop

| 2.6.11 to 2.6.12 | Result |
|---|---|
| Rules | 888 to 903 |
| Added | 16, all to `nursery` |
| Removed | 1, `noArrayForEach` |
| Renamed or promoted | none |
| Other rules whose recorded properties changed | none |
| `nursery` rules | 402 to 417 |

A single hop can hide no transient rule, so the endpoint diff is the whole audit.

### 2. Fourteen additions are in scope, and two are out

| Reach | Rules |
|---|---|
| JavaScript | `noDeclarationsBeforeEarlyExit`, `noDuplicateLogicalOperands`, `noExcessiveNestedCalls`, `noMisleadingLineBreaks`, `noMismatchedArraySpreadFallback` |
| TypeScript | `noMismatchedAccessorTypes` |
| TypeScript, `types` domain | `noArrayReverse`, `useAsyncPromiseFunction` |
| JSX and HTML | `useFormMethod`, `useSvgViewBox` |
| JavaScript, `playwright` domain | `usePlaywrightWebFirstAssertions` |
| YAML, `github` domain | `useGithubActionsWorkflowJobName`, `useGithubActionsWorkflowName`, `useGithubActionsWorkflowStepName` |
| Out: `solid` and `vue` domains | `noSolidEarlyReturn`, `useVueExpose` |

The metadata places all 16, so the ledger does not change.

- `noDuplicateLogicalOperands` reports itself as recommended. The recommended set
  never activates `nursery`, so it is listed like the others.
- 2.6.11 declared the `github` domain without rules. Its first three are YAML rules,
  which clause (a) already covers through their language. The delta only adds the
  domain's name to the list of domains that clause doesn't name.
- None of the 14 needs configuration before it reports, so none is listed under the
  configuration-required convention.

### 3. `noArrayForEach` is dropped, not treated as a rename

Biome's release note removes the rule "in favor of the existing rule `noForEach`",
and says `biome migrate --write` replaces one name with the other. That reads like a
rename, and the standing requirement carries a renamed rule's severity over. Both
parents already list `noForEach` at `warn`, and balanced has `noArrayForEach` at
`off`, so following the wording would turn `noForEach` off in balanced.

That `off` never meant "allow `forEach`". The 2.6.6 pass set it because `noForEach`
already reported the same calls, so it depends on `noForEach` staying on. The entry
is dropped, `noForEach` stays as it is, and the delta records the case for later
passes.

**What strict loses.** `noArrayForEach` also reported `forEach((item, index) => …)`,
which `noForEach` allows (measured in the 2.6.6 pass, and still documented in
2.6.12). `noForEach` has one option, `allowedIdentifiers`, which exempts more calls,
so nothing brings those reports back. The changeset says so.

**A team's own entry (measured).** Under 2.6.12, a `biome.json` that names
`noArrayForEach` itself is rejected too, whatever the presets list. There
`biome migrate --write` renames the entry to `noForEach` and keeps its level, so a
team that had turned `noArrayForEach` off would lose `noForEach` with it. The
changeset tells those teams to delete the entry instead.

**The migration preview (measured).** `biome migrate` without `--write`, run on
copies of the six presets and `biome.json`, proposes the `$schema` rewrite in all
seven. In the two parents it also deletes `noArrayForEach` and leaves `noForEach` as
it is, in balanced too. So where a configuration lists both rules, Biome's own tool
drops the removed one, as this decision does. Both rewrites are adopted by hand, and
none is declined.

### 4. One release, with no hotfix first

A 1.23.2 that only dropped the rule would load on both 2.6.11 and 2.6.12, which
neither 1.23.1 nor this release does. It is still rejected:

- While the presets pin 2.6.11, the coverage check reports the unlisted rule
  (measured). An `out` entry in the ledger would silence it, and the checker would
  accept one, but the standing requirement keeps out of the ledger any rule the
  metadata already places. This one is a JavaScript rule.
- It would help only teams already on 2.6.12, and this release reaches the same
  teams. Teams still on 2.6.11 have a working 1.23.1.

The cost is that those teams wait for this pass, so it should ship promptly.

### 5. Levels

All 14 are at `warn` in strict, and balanced turns six off. Every result below is
measured, in projects that declare `react` 19 and extend the built presets. No
fixture contradicted a ground, so no level changed. Balanced reported none of the
six it turns off.

| Rule | balanced | Measured |
|---|---|---|
| `noArrayReverse` | warn | Reports `[...list].reverse()`, `list.slice().reverse()`, and a returned `list.reverse()`. Silent on `list.reverse()` as a statement. Every Node.js version the README allows has `toReversed()` |
| `noDuplicateLogicalOperands` | warn | Reports `isReady && isReady`, and a repeat inside a longer chain. Silent on `getValue() && getValue()`, and on a repeat that isn't next to the first. The one addition with a safe fix, so `biome check --write` applies it |
| `noMisleadingLineBreaks` | warn | Reports its four documented forms. Silent on lines that start with `;[` or `;(`, which is how the presets' formatter prints an intended one, and on multi-line call chains (below) |
| `noMismatchedAccessorTypes` | warn | Reports a getter that can return `undefined` beside a setter that doesn't accept it. Silent on a setter that accepts more than the getter returns |
| `noMismatchedArraySpreadFallback` | warn | Reports `[...(on ? [x] : '')]`. Silent on `[...(on ? [x] : [])]` and `[...(list ?? [])]` |
| `useGithubActionsWorkflowName` | warn | Reports a workflow without a `name`, at most once per file. Silent on named ones, this repository's included |
| `usePlaywrightWebFirstAssertions` | warn | Reports `expect(await status.isVisible()).toBe(true)`. Silent on `await expect(status).toBeVisible()`, on Playwright-shaped code that doesn't import `@playwright/test`, and on another object's `isVisible()` |
| `useSvgViewBox` | warn | Silent on `<svg {...props} />`. Reports `<svg><use href="/sprite.svg#check" /></svg>`, where the external symbol can carry the `viewBox` itself. Such an element usually sits in one icon component |
| `noDeclarationsBeforeEarlyExit` | **off** | Reports `const label = 'closed'` above `if (!data) return null`. Where a declaration sits is a style choice, as with `useEarlyContinue`. Silent on `useState`, `useRef`, `useId`, and a custom hook's result there, so it doesn't push hooks below an early return |
| `noExcessiveNestedCalls` | **off** | Reports `console.log(JSON.stringify(Object.fromEntries(Object.entries(map))))` and a Zod-style schema of ordinary depth. A schema nests as deep as its data, so no `max` fits |
| `useAsyncPromiseFunction` | **off** | Reports `(url) => fetch(url)`, `queryFn: () => fetch('/api')`, and callbacks passed to `map()`. Clashes with `useAwait` (below) |
| `useFormMethod` | **off** | Reports `<form action={save}>` and `<form onSubmit={…}>` (below). Silent on `method={method}` and on a form with spread props |
| `useGithubActionsWorkflowJobName` | **off** | GitHub shows the job ID without it, and adding a name renames the job's check (below) |
| `useGithubActionsWorkflowStepName` | **off** | 12 reports in this repository's two workflows, on steps GitHub already labels by their action or command |

**`noMisleadingLineBreaks` and the formatter.** The presets' formatter joins the lines
this rule reports: `const foo = bar` above `(1 || 2).baz()` becomes
`const foo = bar(1 || 2).baz()`. `biome check --write` formats before it reports, so
there the rule says nothing. The same command with the formatter off, `biome check`,
and `biome lint --write` all report it. An editor can show it only until the file is
formatted. The level stands, because the rule reports no correct code, and the
changeset states the limit.

**`useFormMethod` against React 19.** When `action` is a function, React sets the
method itself. If the form also has a `method`, React DOM 19.3.1 logs "Cannot
specify a encType or method for a form that specifies a function as the action".
The rule asks for exactly that attribute, so no edit satisfies both, and a team can
only suppress the report or turn the rule off.

Strict keeps `warn`, because the severity convention lists every addition at `warn`
there, and because the last pass treated `noTailwindLegacyImportant` the same way
although its fix breaks Tailwind v3. The changeset shows how to turn the rule off.
Listing it `off` in strict is the alternative. Strict does list four opt-in rules
that way (`noTernary`, `useExplicitType`, `useImportExtensions`, and
`noUnresolvedImports`), but choosing it here would need an exception to the
convention, so it is left to the maintainer.

**`useAsyncPromiseFunction` against `useAwait`.** Both presets list `useAwait` at
`warn`. A function whose body is `{ return fetch(url) }` is reported by `useAwait`
when it is `async`, and by the new rule when it is not. Only `return await fetch(url)`
satisfies both. The arrow `async (url) => fetch(url)` satisfies both as it is.
Balanced avoids the clash, and strict discloses it.

**`useGithubActionsWorkflowJobName` and required checks.** This repository's check
run is called `Release`, the job's `name`, not `release`, its ID. Adding a name
therefore changes what the check is called. GitHub requires checks by name, so a
branch rule that names the old one probably stays pending. Its documentation implies
that but does not state it, so the README and the changeset say only that the check
is renamed.

### 6. Gates and reach

- **`playwright`** is the only addition's domain that depends on a package
  (`@playwright/test`). Listing the rule by name bypasses that gate: it reports the
  documented form whether or not the project declares the package. It still needs the
  import, so a project without Playwright gets no reports.
- **`github`** names no package, so there is no gate for explicit listing to defeat:
  its rules reach every project with workflow files. They report files under
  `.github/workflows`, with either extension, `.yml` or `.yaml`. They are silent on
  composite actions (`action.yml`, in the root and under `.github/actions`), on a
  CircleCI configuration, and on a file with a `jobs:` key elsewhere.
- **`types`** names no package either. Strict already lists 27 active rules that use
  type inference, and neither addition brings an analysis engine of its own, so run
  time is not measured again.
- **Types from other files.** `noArrayReverse` and `useAsyncPromiseFunction` resolve
  types from another file of the project and from a dependency's declarations. Neither
  reports correct code: both are silent on imports that don't resolve, the first on
  another class's `reverse()`, and the second on a function that returns a number.

### 7. The option and settings audits

Every definition in the 2.6.12 schema was compared with its 2.6.11 counterpart, and
so were the root properties. Apart from the rules that came and went, nothing
differs:

- **Listed rules.** No option changed on any of the 490 rules the presets keep.
- **Settings outside the rule options.** None was added, and no default changed.
  `markdown.parser.frontmatter: true` stays, because its default is still `false`.
- **The additions.** Three take options, and all keep Biome's defaults:

| Rule | Option and default | Why it is not set |
|---|---|---|
| `noArrayReverse` | `allowExpressionStatement: true` | A bare `list.reverse()` reverses in place on purpose |
| `noExcessiveNestedCalls` | `max: 3` | Balanced turns the rule off, and strict takes Biome's limit |
| `useAsyncPromiseFunction` | `allowAny: true` | `false` would report functions that may never return a promise |

### 8. The README stops promising later releases

`2.6.11+` in the Requirements table told teams that any later release works. For
strict and balanced, 2.6.12 is the counterexample, and it can happen again, because
Biome removes `nursery` rules in patch releases.

- The row becomes `**2.6.12**`. `check:presets` reads the version with or without the
  `+`.
- The "Update both packages together" paragraph explains both directions: an older
  Biome may not have a rule yet, and a newer one may have removed it.
- "Found an unknown key" already covers both, so only its version moves.

A footnote beside the `+` was the alternative. It leaves the wrong promise in the
place teams read first.

### 9. Resulting counts

Measured by `scripts/check-presets.ts` on the scratch copy:

| | Before | After |
|---|---|---|
| Rules in each parent | 491 | 504 |
| of them `nursery` | 263 | 276 |
| Rules in each `-stable` preset | 228 | 228 |
| Balanced relaxations | 68 | 73 |
| of them `nursery`, stable | 53, 15 | 58, 15 |

Strict's levels become 483 `warn`, 9 `off`, 1 `info`, 7 `error`, and 4 with options.
Balanced's become 413, 67, 12, 7, and 5.

### 10. README edits

`check:presets` verifies the counts, the Configurations table, and every rule name.
It does not compare the relaxation table's rows with the presets, so these are
checked by hand:

- the `noArrayForEach` row goes, and six rows join in alphabetical order, each with
  its ground in one line;
- the nursery highlights gain a **GitHub Actions** bullet with the three workflow
  rules, and `noMisleadingLineBreaks` joins **Easy mistakes**.

The chart follows from the presets, so `pnpm sync-chart` redraws it.

### 11. The checker's comment

The comment above `IN_SCOPE_LANGUAGES` lists the domains the requirement doesn't
name and calls each of their rules "a js/ts rule". `github` joins that list and its
rules are YAML, so the comment says instead that each qualifies through its
language. No code changes: `yaml` is already in the set.

### 12. Order of operations

1. Confirm the starting state, raise the range, install, and preview
   `biome migrate`.
2. Advance every pin in one step, then regenerate the `-stable` files and the
   snapshot.
3. Change the rule lists, the README, the chart, and the comment together, so that
   `check:presets` passes before the fixtures run.
4. Run the fixtures. Where one changes a level, the presets, the README, and the
   chart change with it.
5. Measure the load matrix, place the release notes, write the changeset, and run
   the full check.

### 13. Inherited behaviour

The 2.6.12 notes have 47 entries. Each sits in exactly one group, placed with the
snapshot's categories and the preset listings:

| Group | Entries |
|---|---|
| Additions the presets list | 14 |
| Additions left out: `noSolidEarlyReturn`, `useVueExpose` | 2 |
| The removal of `noArrayForEach` | 1 |
| Every preset, through recommended rules | 15 |
| Every preset, through parsing, formatting, fixes, and speed | 10 |
| Strict, balanced, and both `-stable` variants, through opt-in rules | 2 |
| Strict and balanced only, through a listed `nursery` rule | 1 |
| No consumer, through these presets | 2 |

**Every preset, through recommended rules:**

- `useShorthandFunctionType`'s fix is now unsafe, so `biome check --write` stops
  applying it.
- `noDuplicateProperties` joins SCSS nested property names. It and
  `noDuplicateCustomProperties` also check mixin bodies and top-level `@include`
  blocks (two entries).
- Less correct code is reported: `noAutofocus` allows `<dialog>` and `popover`
  elements, `noUselessEscapeInString` accepts `\#{` in SCSS and `<\/script>` (two
  entries), `noInvalidDirectionInLinearGradient` skips directions it can't know, and
  `noSuspiciousSemicolonInJsx` skips `<script>` and `<style>`.
- In HTML-like files, `useHeadingContent` and `useAnchorContent` accept a `<slot>`,
  `useAnchorContent` counts a custom component with a closing tag, and
  `useIframeTitle`, `useValidAnchor`, and `useMediaCaption` skip elements with a
  spread attribute (three entries).
- In Svelte, `noUnusedVariables` and `noUnusedImports` follow block scope, `useConst`
  reads the template, and `noDuplicateAttributes` and `noGlobalAssign` each lose a
  false positive (four entries).

Two of these entries also name opt-in rules: `useControlLabel` accepts a `<slot>`
(strict and balanced), and `useIframeSandbox` skips spread attributes (those two and
the `-stable` variants).

**Every preset, through parsing, formatting, fixes, and speed.** All six presets turn
on full HTML support, so all of them get the Svelte and Astro work:

- four formatting fixes, one for `{#await}` patterns, and one for components the
  parser rejected;
- `delete (a, b)` now parses;
- fixes applied in bulk leave code under `biome-ignore` alone in Vue, Svelte, and
  Astro files and in embedded code;
- editors' range-formatting requests for HTML-like files no longer fail;
- diagnostics use less memory.

**Opt-in rules:** `noUndeclaredVariables` reports `$store` outside a Svelte
component's instance script and template, and `useNamingConvention` offers no fix for
a name the component's template uses. **The nursery rule:** `noUnusedClasses` checks
classes built with an SCSS `&` suffix.

**No consumer:** the `inlineConfig` fix, because the presets reach teams through
`extends`, which already worked, and faster TypeScript plugins, because the presets
load none.

### 14. The changeset

`minor`, written by hand as `.changeset/upgrade-biome-2-6-12.md`, because
`pnpm changeset` commits on its own. It follows the 1.23.0 entry:

1. The requirement first: strict and balanced need Biome 2.6.12, and 1.23.1 does not
   load there. It also says what the load matrix measured for the other four.
2. The removal of `noArrayForEach`: what to do with an entry of your own, and what
   strict stops reporting.
3. The 14 additions, with what teams on either preset should know, such as
   `noMisleadingLineBreaks` under `biome check --write`.
4. The six relaxations with their grounds, step names included.
5. The two caveats in strict: `useFormMethod` on function actions, and the
   `useAwait` clash.
6. The two rules left out, the counts, and the README's single Biome version.
7. **Inherited from Biome**, grouped as in decision 13.

Like earlier entries, it cites no Biome pull-request numbers.

## Risks / Trade-offs

- [Until this ships, a team that updates Biome to 2.6.12 can't run strict or
  balanced] → Ship the pass promptly. Until then, staying on Biome 2.6.11 works.
- [A later Biome patch removes another listed rule and breaks the presets again] →
  The README names one version and explains both directions. The preset load check
  in Non-Goals would catch it here first.
- [Strict asks React 19 forms for an attribute React rejects] → Balanced turns the
  rule off, and the changeset leads its strict-only caveats with it.
- [Teams that only run `biome check --write` never see `noMisleadingLineBreaks`] → The
  changeset says so. `biome check` in CI reports it only in files nobody formatted.
- [The unrelated pnpm edit lands in this change's commit] → Task 5.5 reviews the
  `package.json` and lockfile hunks before anything is committed.

## Migration Plan

Teams on strict or balanced update both packages in one step, with the command the
README gives under "Found an unknown key". Teams on the other four presets can update
either package first. Rollback is 1.23.1 together with Biome 2.6.11. The release is
1.24.0.

The load matrix, measured with a minimal project that extends each built preset:

| Preset | Under 2.6.11 | Under 2.6.12 |
|---|---|---|
| `react-strict` | exit 1, 14 unknown keys | loads |
| `react-balanced` | exit 1, 14 unknown keys | loads |
| `recommended` | loads, with the schema-version notice | loads |
| `react-recommended` | loads, with the schema-version notice | loads |
| `react-strict-stable` | loads, with the schema-version notice | loads |
| `react-balanced-stable` | loads, with the schema-version notice | loads |

The 14 unknown keys are the 14 additions. Under 2.6.12, no preset prints the notice.
