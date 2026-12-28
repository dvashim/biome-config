# linter-rule-coverage Specification

## Purpose
TBD - created by archiving change add-missing-optin-rules. Update Purpose after archive.

## Requirements

### Requirement: In-scope non-recommended rules are explicitly enabled

The `react-strict` and `react-balanced` presets SHALL explicitly enable every Biome linter rule that both (a) targets `js`, `ts`, `css`, `scss`, `html`, `json`, `jsonc`, or `yaml`, or belongs to the React, Next.js, React Native, `test`, or `project` domains, and (b) is not part of Biome's default `recommended` set of stable rules. Nursery rules are treated as in scope because `recommended: true` does not activate them.

Clause (a) is a **disjunction** and SHALL be evaluated as one: a rule qualifies
through its target language *or* through its domains. The domains named there are
not an exhaustive list of the domains the presets may carry — Biome declares
others, including `types`, `playwright`, `drizzle`, `tailwind`, `tanstackQuery`,
`turborepo`, `convex`, `biomePlugin`, and `github` — so a rule belonging only to
an unnamed domain is in scope whenever its target language qualifies, and SHALL
NOT be treated as out of scope on the strength of its domain alone.

SCSS is named in clause (a) in its own right. Biome tags SCSS examples separately
from CSS, so naming CSS alone would leave a rule documented only in SCSS neither in
scope nor excluded. Biome lints and formats `.scss` files for every consumer of the
presets, so such a rule SHALL be classified like a CSS rule.

YAML is named in clause (a) because Biome formats and lints `.yaml` and `.yml`
files for every consumer of the presets — workflow definitions and container and
workspace configuration among them — whatever framework the consumer uses.
Excluding YAML would withhold correctness rules, such as those reporting a
duplicate or empty map key, for files the presets already process. A rule
documented only in YAML SHALL therefore be classified like a rule in any other
language clause (a) names.

#### Scenario: Absent in-scope opt-in rule is added

- **WHEN** a Biome rule is in scope and is not enabled by `recommended: true`
- **THEN** it appears in both `dist/biome.react-strict.json` and `dist/biome.react-balanced.json` with an explicit severity

#### Scenario: Audit finds no in-scope gap

- **WHEN** the presets are diffed against the Biome rule set filtered to scope
- **THEN** no in-scope, non-recommended rule is missing from the explicit list

#### Scenario: Rule in an unnamed domain qualifies through its language

- **WHEN** a rule belongs only to a domain clause (a) does not name, and targets
  one of the languages clause (a) does name
- **THEN** it is in scope, and a scope check SHALL NOT flag it on the basis that
  its domain is unnamed

#### Scenario: Rule documented only in SCSS is in scope

- **WHEN** a non-recommended rule publishes examples only in SCSS and declares no
  domain
- **THEN** both presets list it with an explicit severity, and neither the
  coverage check nor the listed-rule scope check reports it

#### Scenario: Rule documented only in YAML is in scope

- **WHEN** a non-recommended rule publishes examples only in YAML and declares no
  domain
- **THEN** both presets list it with an explicit severity, and neither the
  coverage check nor the listed-rule scope check reports it

### Requirement: Framework rules are enabled by explicit listing

Because the presets do not declare a `domains` key, rules belonging to any
dependency-gated Biome domain — React Native, Next.js, Playwright, Drizzle,
Tailwind, and any domain Biome adds later — SHALL be activated by listing each
rule individually in `linter.rules`, not via Biome domain auto-detection. For most
such rules this defeats the dependency gate, and the presets SHALL acknowledge
that the rule then fires for every consumer, including those that do not use the
framework the domain gates on. This SHALL NOT be assumed universal: a rule may
additionally gate itself on its dependency at runtime, so that explicit listing
does not make it run for consumers lacking that dependency. `react-balanced` SHALL
relax a listed rule when it is broadly firing for the consumers who do receive it
— whether the noise comes from outside the framework (a rule that flags every
`<img>`) or from inside it, by flagging a practice the framework itself sanctions.

#### Scenario: React Native rule with no Biome domain is enabled

- **WHEN** a React Native rule has no corresponding Biome domain
- **THEN** it is enabled by an explicit `linter.rules` entry rather than a domain setting

#### Scenario: Dependency-gated domain rule is enabled unconditionally

- **WHEN** a rule belongs to a domain Biome activates only on detecting a
  dependency (e.g. `tailwind` on `tailwindcss`) and the rule does not itself
  re-check for that dependency
- **THEN** the presets list the rule explicitly, so it applies regardless of the
  consumer's dependencies, and the pass evaluates the resulting noise for
  consumers who do not use that framework

#### Scenario: Broadly-firing framework rule is relaxed in balanced

- **WHEN** a listed framework rule fires on patterns common outside its framework
  (e.g. `noImgElement` on any `<img>`)
- **THEN** `react-balanced` lists it at a relaxed severity (`info` or `off`)
  while `react-strict` keeps it at `warn`

#### Scenario: Rule that flags a sanctioned in-framework practice is relaxed in balanced

- **WHEN** a listed domain rule reports a pattern the framework itself offers as
  a supported escape hatch, so it fires repeatedly in real projects that use the
  framework correctly (e.g. Tailwind arbitrary values)
- **THEN** `react-balanced` lists it at a relaxed severity (`info` or `off`)
  while `react-strict` keeps it at `warn`

### Requirement: Redundant recommended rules are not enumerated

The presets SHALL NOT list a recommended **stable** rule at its Biome default severity, because such a rule is already active through `recommended: true`.

#### Scenario: Recommended-stable-at-default is omitted

- **WHEN** a recommended stable rule would be listed at its Biome default severity with no options
- **THEN** the entry is removed from the explicit rule list and the rule remains active via `recommended: true`

### Requirement: Deliberate overrides of recommended rules are preserved

The presets MAY list a recommended rule when the intent is to override Biome's default — disabling it (`off`), changing its severity, or supplying options. Such entries SHALL be retained even though the rule is recommended.

#### Scenario: Disabled recommended rule is kept

- **WHEN** a recommended rule is listed as `off` or at a non-default severity or with options
- **THEN** the entry remains in the preset because removing it would change behavior

### Requirement: Out-of-scope rules are excluded

The presets SHALL NOT enumerate GraphQL or Markdown language rules, nor rules
whose only applicable domain is `vue`, `solid`, `qwik`, `svelte`, or `astro`.

Both exclusions SHALL be derived from the target release's own rule metadata
rather than from a maintained list. A rule's domains are published directly, so
the framework-domain exclusion SHALL follow from them and SHALL extend
automatically to any framework-only domain a later Biome release introduces. A
rule's target language is published only in its documented examples, each of
which names the language it is written in; the language exclusion SHALL be
derived from those, treating a rule as excluded by its language when every example
it publishes is written in GraphQL or Markdown.

An example SHALL be read by the fence that opens it. A fence of four or more
backticks can wrap shorter fences — a Markdown rule's example does whenever it
shows a fenced code block — and the wrapped fences are the example's content, not
examples of their own: the language the example publishes is the one its opening
fence names.

Derivation SHALL NOT be assumed total. A rule that publishes no example in any
language — a configuration-required rule whose only documented block is its own
options sample — cannot be classified this way, and neither can a rule whose
examples show only part of what it checks, such as one documented solely in an
excluded language that also reports in a language the presets cover. Any rule the
metadata cannot place SHALL be recorded in a ledger naming the rule, the reason,
and a **direction** — whether the rule is in scope or out of it. The direction is
required because a rule the metadata cannot classify may be correctly *listed*
rather than correctly absent, and a ledger that can only record exclusions cannot
say so. The ledger SHALL be the only sanctioned way to account for such a rule in
either direction, so that an unrecorded one is reported as awaiting
classification rather than being silently absent or silently present, and it
SHALL hold no entry for a rule that derivation already classifies.

Excluding a framework's rules SHALL NOT be read as excluding its files, and
excluding a language's rules SHALL NOT be read as excluding files written in it.
The presets lint every file the installed Biome can parse, so a consumer with
files of an excluded framework or language still receives the parser and
formatter behaviour Biome applies to them, and the reports of any listed rule that
also covers that language. A pass SHALL therefore disclose upstream work on an
excluded framework or language when it reaches those files, rather than treating
the exclusion from the rule lists as a reason to omit it.

#### Scenario: Non-React framework rule is excluded

- **WHEN** a rule's only domain is `vue`/`solid`/`qwik`/`svelte`/`astro`, or the
  rule is GraphQL-only
- **THEN** it is absent from both presets

#### Scenario: Framework-only domain exclusion is derived from metadata

- **WHEN** a Biome release introduces a domain for a framework the presets do not
  target, and adds rules whose only domain is that one
- **THEN** those rules are excluded on the strength of their published domains,
  without an entry being added to the exclusion ledger

#### Scenario: GraphQL exclusion is derived from the rule's published examples

- **WHEN** every example a rule publishes is written in GraphQL
- **THEN** it is excluded as a GraphQL language rule on the strength of those
  examples, without an entry being added to the exclusion ledger

#### Scenario: Rule the metadata cannot classify is recorded in the ledger

- **WHEN** a rule publishes no example in any language, so neither its domains
  nor its examples place it in or out of scope
- **THEN** it is named in the ledger together with its direction and the reason,
  rather than being assumed either way

#### Scenario: Unrecorded out-of-scope rule is reported, not assumed

- **WHEN** a Biome release adds a rule that is neither listed in the presets, nor
  active via `recommended: true`, nor excludable from its domains or its example
  languages, and no ledger entry names it
- **THEN** it is reported as awaiting classification, so the decision to exclude
  it is made deliberately and recorded

#### Scenario: Ledger records a listed rule as in scope

- **WHEN** a rule the metadata cannot classify is one the presets list
  deliberately, because it targets a language the presets cover even though it
  publishes no example to prove it
- **THEN** its ledger entry records the direction *in scope*, and the rule stays
  listed rather than being reported as a rule that does not belong

#### Scenario: Excluded framework's parser work still reaches consumers

- **WHEN** a Biome release's changes are concentrated in the parser or formatter
  for a framework whose rules the presets exclude, and the presets process files
  of that framework
- **THEN** the pass records that those changes reach consumers who have such
  files, and the release notes the change publishes say so

#### Scenario: Markdown rule is excluded by its published examples

- **WHEN** every example a rule publishes is written in Markdown
- **THEN** it is absent from both presets, excluded on the strength of those
  examples without an entry being added to the exclusion ledger

#### Scenario: Example wrapped in a longer fence is read by its opening fence

- **WHEN** a rule publishes an example opened by a fence of four or more
  backticks that contains shorter fences, such as a Markdown document showing a
  fenced JavaScript block
- **THEN** the language recorded for that example is the one the opening fence
  names, and the fences inside it add no language of their own

#### Scenario: Listed rule documented only in an excluded language stays listed

- **WHEN** a rule the presets list publishes examples only in an excluded
  language, while it also reports in a language the presets cover
- **THEN** the ledger records it as in scope with that reason, and the rule stays
  listed rather than being reported as a rule that does not belong

#### Scenario: Excluded language's files still reach consumers

- **WHEN** a Biome release starts formatting or linting files of a language whose
  rules the presets exclude
- **THEN** the pass records that the change reaches every consumer with such
  files, and the release notes the change publishes say so

### Requirement: Stable variants exclude nursery rules

The `react-strict-stable` and `react-balanced-stable` presets SHALL be mechanically derived from their parents with all nursery rules removed, via `scripts/sync-stable.ts`, and SHALL NOT be edited by hand.

#### Scenario: Stable variants stay in sync

- **WHEN** `pnpm sync-stable` runs after the parent presets change
- **THEN** each `-stable` file equals its parent minus the nursery category, and `pnpm check` reports no drift

### Requirement: Graduated nursery rules retain their severity on relocation

When Biome reclassifies a rule that the presets list under `nursery` into another (stable) category, the presets SHALL move the rule entry into the new category while preserving the exact severity and options the preset had assigned, evaluated independently for `react-strict` and `react-balanced`. A relocated rule SHALL NOT be reset to Biome's default severity.

#### Scenario: Nursery rule graduates to a stable category

- **WHEN** a Biome release moves a listed rule out of `nursery` into another category
- **THEN** the rule is relocated to that category in each preset at the same severity it previously held under `nursery`

#### Scenario: Relaxed balanced severity survives relocation

- **WHEN** the relocated rule had been relaxed in `react-balanced` (e.g. `off` or `info`)
- **THEN** the relocated entry in `react-balanced` keeps that relaxed severity rather than reverting to `react-strict`'s level or Biome's default

### Requirement: Renamed or removed rules are migrated on upgrade

When a Biome upgrade renames a listed rule, the presets SHALL replace the old name with the new name while preserving the assigned severity and options. When an upgrade removes a listed rule with no replacement, the presets SHALL drop it.

When an upgrade removes a listed rule in favour of another rule the presets already
list, the presets SHALL drop the removed entry and SHALL leave the other rule's
severity and options unchanged.

#### Scenario: Rule renamed across versions

- **WHEN** a listed rule was renamed in the target Biome version (e.g. `noMultiStr` → `noMultilineString`)
- **THEN** the preset lists the new name at the same severity the old name had

#### Scenario: Rule removed without replacement

- **WHEN** a listed rule no longer exists in the target version and has no successor
- **THEN** it is removed from both presets

#### Scenario: Rule removed in favour of one already listed

- **WHEN** a listed rule no longer exists in the target version, and Biome points
  its users to another rule the presets already list (e.g. `noArrayForEach`,
  removed in favour of `noForEach`)
- **THEN** its entry is removed from both presets, and the other rule keeps the
  severity and options each preset already gives it, even where the removed rule's
  severity was different

### Requirement: Severity convention for added rules

Added rules SHALL default to `warn` in `react-strict`. `react-balanced` SHALL relax purely stylistic, high-noise, or broadly-firing framework additions to `info` or `off`, consistent with the existing balanced relaxations.

#### Scenario: Added rule follows the house convention

- **WHEN** a rule is added to the presets
- **THEN** `react-strict` lists it at `warn` and `react-balanced` lists it at `warn` or a relaxed level

### Requirement: Presets track the latest stable Biome release

The presets SHALL target the latest stable `@biomejs/biome` release.
Reconciliation SHALL compare the version pinned in the presets' `$schema` URLs
against the npm `latest` dist-tag — not the version of the locally installed
binary — because an automated devDependency bump can advance the installed
version without touching the presets. When the pinned target already equals
`latest`, the `$schema` URLs and the `@biomejs/biome` dependency range are left
unchanged and only the rule lists are reconciled. When the pinned target lags
`latest`, the `$schema` URLs and the declared dependency range are advanced and
the rule set is re-derived, whether or not the installed binary has already
moved.

A pass that advances the target SHALL also regenerate the rule-metadata snapshot
against the new version. The snapshot is defined as describing the release the
presets target, so leaving it behind would make it describe a version the presets
no longer claim. The snapshot check verifies it against the pinned target on
every run, whatever version is installed, so a change that advances the target
without regenerating the snapshot fails that check.

#### Scenario: Already on latest

- **WHEN** the version pinned in the presets' `$schema` URLs equals the npm
  `latest` dist-tag
- **THEN** no `$schema` or dependency bump is made and the rule reconciliation
  proceeds against that version

#### Scenario: Newer release available

- **WHEN** a stable Biome release newer than the pinned `$schema` target exists
- **THEN** the `$schema` URLs (six dist files, `biome.json`, `README.md`) and the
  `@biomejs/biome` dependency are bumped, and the rule set is re-derived against
  the new version

#### Scenario: Installed binary is ahead of the pinned target

- **WHEN** an automated devDependency bump has already moved the installed Biome
  version to the npm `latest` dist-tag while the presets' `$schema` URLs still pin
  an older version
- **THEN** the pass treats the presets as lagging rather than as already current,
  and advances the `$schema` URLs and the declared `@biomejs/biome` range to that
  version before re-deriving the rule set against it

#### Scenario: Advancing the target regenerates the rule metadata

- **WHEN** a pass advances the pinned Biome target to a newer release
- **THEN** the rule-metadata snapshot is regenerated against that release in the
  same change, so the version it records agrees with every file that pins the
  target

#### Scenario: Target advances with no rule-metadata movement

- **WHEN** the new release declares the same rules with the same categories,
  severities, recommended statuses, domains, and example languages as the one it
  replaces
- **THEN** the regenerated snapshot differs only in the version it records, and
  that empty diff is recorded as the audit result rather than taken as evidence
  the audit was skipped

### Requirement: Version-tracking passes release according to their published impact

A Biome version-tracking pass, and any other change, SHALL create a Changesets
release when it edits the consumer-facing published surface — any `dist/*.json`
preset, the published installer, or `README.md` — and SHALL NOT create a changeset
when it edits only dev dependencies (including the `@biomejs/biome` devDependency
range), the root `biome.json`, planning artifacts, or OpenSpec-generated tooling
assets while leaving that surface unchanged. When such a
release only advances the pinned `$schema` target to a newer stable Biome
version and makes no preset rule-list change, it SHALL be a `patch`. When the
release also changes a preset rule list — adding, removing, renaming, or
re-leveling a rule in `react-strict` or `react-balanced` — it SHALL be a
`minor`, because the diagnostics consumers receive change. When a release edits
`README.md` alone — correcting published prose or a published count with no
preset rule-list change and no advance of the pinned `$schema` target — it SHALL
be a `patch`, because `README.md` reaches consumers through the npm package page
whether or not it is named in the package's `files` list.

#### Scenario: Newer-release bump ships as a patch

- **WHEN** a pass advances the `$schema` URLs in the six `dist/*.json` presets
  (together with `biome.json` and `README.md`) to a newer stable Biome version and
  makes no change to the preset rule lists
- **THEN** a `patch` changeset is created that names the new target version

#### Scenario: Rule-list change ships as a minor

- **WHEN** a pass adds, removes, renames, or changes the severity of a rule in
  `dist/biome.react-strict.json` or `dist/biome.react-balanced.json`
- **THEN** a `minor` changeset is created that names the affected rules, even when
  the same pass also advances the `$schema` target

#### Scenario: Dev-only or no-op pass creates no changeset

- **WHEN** a pass leaves every `dist/*.json` preset, the published installer, and
  `README.md` unchanged — for example it confirms the presets already target the npm `latest` Biome release, or
  it only bumps dev dependencies or regenerates tooling assets
- **THEN** no changeset is created and no release is published

#### Scenario: Documentation-only correction ships as a patch

- **WHEN** a change edits `README.md` without changing any preset rule list and
  without advancing the pinned `$schema` target — for example correcting a
  published rule count that drifted from the presets
- **THEN** a `patch` changeset is created that names what the correction fixes

### Requirement: README rule inventory matches the presets

The README's per-category rule counts SHALL equal the number of rules the
`react-strict` preset lists in that category, and every rule named in a README
category description or highlights list SHALL exist in that preset. Every
**preset total** the README publishes — in the Configurations table's count
columns and in the prose that introduces the ladder — SHALL equal the number of
rules that preset lists, and the Configurations table SHALL carry one row per
published preset, so a preset cannot ship undocumented. A change that alters a
preset rule list SHALL update the affected counts, totals, and any now-stale rule
names in the same change.

Per-category counts SHALL NOT be treated as evidence for a total: they are
published in a different place, in a different shape, and a change that
reconciles one can leave the other stale. A published count SHALL be reconciled
against the presets wherever it appears, not only where it is convenient to
match.

#### Scenario: Rule-list change updates the category count

- **WHEN** a change adds or removes a rule in a category whose README entry
  publishes a rule count (e.g. `nursery (71 rules)`)
- **THEN** that count is updated in the same change to match the number of rules
  the category holds in `dist/biome.react-strict.json`

#### Scenario: Highlights name only rules the preset lists

- **WHEN** the README names a rule in a category description or highlights list
- **THEN** that rule is present in `dist/biome.react-strict.json` under that
  category, and a rule that was renamed or removed upstream is renamed or dropped
  from the README in the same change that reconciles the preset

#### Scenario: Published preset total is reconciled

- **WHEN** a change alters the number of rules a preset lists and the README
  publishes that preset's total
- **THEN** every published total for that preset is updated in the same change,
  in the Configurations table and in the ladder prose alike

#### Scenario: Configurations table covers every published preset

- **WHEN** the package publishes a preset that the Configurations table has no row
  for, or the table carries a row for a preset the package does not publish
- **THEN** the check fails and names the preset

#### Scenario: Retired prose matcher fails rather than passing silently

- **WHEN** README prose that a published count was read from is reworded so the
  check's matcher finds nothing
- **THEN** the check fails reporting that it has no count to check, rather than
  passing because it found no mismatch

### Requirement: Rules requiring configuration are listed without options

A rule that emits no diagnostics until the consumer supplies options — the
`noRestricted*` family and any future rule whose entry list is project-specific —
SHALL still be listed in `react-strict` and `react-balanced` at a bare severity
string with no `options` block. Listing it keeps the rule discoverable and lets a
consumer activate it by supplying only its options, while the presets decline to
impose a restriction policy of their own. The presets SHALL NOT ship default
entries for such a rule.

#### Scenario: Configuration-required rule is added

- **WHEN** an in-scope rule reports nothing until the consumer supplies an options
  entry list
- **THEN** both presets list it at a bare severity string with no `options` key

#### Scenario: Inert rule keeps the same severity in balanced

- **WHEN** such a rule is added and reports nothing under the presets' own
  configuration
- **THEN** `react-balanced` lists it at the same severity as `react-strict`,
  because a rule that is silent by default is neither high-noise nor
  broadly-firing

### Requirement: New rule options are adopted only to override an upstream default

A version-tracking pass SHALL audit the target Biome release for new
configuration options on rules the presets already list, in addition to auditing
new rules, and SHALL record the outcome for each option found. The presets SHALL
add an `options` block to an already-listed rule only when the preset's intent
differs from the option's upstream default. When the default matches the preset's
intent, the entry SHALL remain a bare severity string, so the presets keep
inheriting Biome's default — including any later change to it — rather than
freezing a value that merely restates it.

#### Scenario: New option's default matches the preset's intent

- **WHEN** a Biome release adds an option to a rule the presets already list and
  the option's default behavior is what the presets want
- **THEN** the rule entry stays a bare severity string with no `options` key, and
  the pass records that the option was audited and deliberately not set

#### Scenario: New option's default conflicts with a preset's intent

- **WHEN** the new option's default produces behavior a preset does not want
- **THEN** that preset — `react-strict`, `react-balanced`, or both, decided
  independently — lists the rule with an explicit `options` block setting only
  that option, and the now object-valued entry is placed after the category's
  string-valued entries

#### Scenario: Upstream behavior change is inherited, not masked

- **WHEN** a new option accompanies a change to what the rule reports by default
- **THEN** the presets inherit the new default and the change is recorded as
  consumer-visible impact of the Biome bump, rather than being suppressed by
  setting the option

### Requirement: Balanced relaxations may live in nursery

`react-balanced` SHALL apply the severity convention to nursery rules on the same
terms as stable ones, relaxing a nursery addition to `info` or `off` when it is
purely stylistic, high-noise, or broadly firing. Such a relaxation SHALL NOT
reach `react-balanced-stable`, because the `-stable` variants are derived by
stripping nursery. The README SHALL therefore report the count of balanced
relaxations separately from the subset that applies to `react-balanced-stable`,
and SHALL NOT assert that every relaxation lives in a stable category once one
does not.

#### Scenario: Nursery rule is relaxed in balanced

- **WHEN** a nursery rule meets the balanced relaxation criteria
- **THEN** `react-balanced` lists it at `info` or `off` while `react-strict`
  keeps it at `warn`, and both `-stable` variants are unaffected because
  `pnpm sync-stable` strips the category the relaxation lives in

#### Scenario: README distinguishes the two relaxation counts

- **WHEN** at least one balanced relaxation lives in `nursery`
- **THEN** the README's `react-balanced` entry reports the total relaxation
  count, its `react-balanced-stable` entry reports only the stable-category
  subset, and no README statement claims all relaxations carry into the
  `-stable` variant

### Requirement: A listed domain rule's gating behavior is established empirically

A pass that adds a rule belonging to a dependency-gated domain SHALL determine, by
observation rather than inference, whether explicit listing actually causes the
rule to run for a consumer without the gating dependency. The pass SHALL run the
rule against a fixture with the dependency absent and a fixture with it present,
and SHALL record which behavior was observed. The result determines which
consumers receive the rule's diagnostics, and therefore both whether a
`react-balanced` relaxation is warranted and whose runs pay for the rule — so it
SHALL NOT be assumed from how other rules in the same domain behave. Establishing
that a rule reaches every consumer SHALL NOT by itself decide the relaxation:
reach and noise are separate findings, because a rule whose trigger pattern is
itself framework-specific can reach a consumer without matching anything there.
The pass SHALL therefore measure what a gate-defeating rule actually reports for
consumers outside the framework before concluding that a relaxation is warranted.

#### Scenario: Listed domain rule ignores the dependency gate

- **WHEN** a listed domain rule is run against a project lacking the dependency
  its domain gates on, and it still reports
- **THEN** the pass records that the rule reaches every consumer, and assesses its
  noise for consumers who do not use that framework

#### Scenario: Listed domain rule enforces its own dependency gate

- **WHEN** a listed domain rule reports nothing for a project lacking its gating
  dependency but reports for one that has it
- **THEN** the pass records that explicit listing did not defeat the gate, and
  scopes both the noise assessment and any relaxation decision to consumers who
  have that dependency

#### Scenario: Gate-defeating rule matches nothing outside its framework

- **WHEN** a listed domain rule defeats its dependency gate, but its trigger
  pattern is specific to the framework's own syntax (e.g. Tailwind utility class
  names), and it is measured against real projects that lack the framework
- **THEN** the pass records that the rule reaches every consumer while reporting
  nothing for those outside the framework, and `react-balanced` lists it at the
  same severity as `react-strict`, because a rule that is silent for the consumers
  it over-reaches is neither high-noise nor broadly-firing

#### Scenario: Cost is attributed to the consumers who actually run the rule

- **WHEN** a rule embeds a whole-program analysis engine rather than a syntactic
  pattern match
- **THEN** the pass measures its added run time against the population the gating
  result says will actually execute it, and records that measurement rather than
  asserting the cost is universal

### Requirement: Upstream behavior changes are audited from the release notes

A version-tracking pass SHALL audit the target Biome release's notes for changes
to behavior the presets already activate — what an already-listed or
already-recommended rule reports, what the formatter emits for a language the
presets configure, and what the parsers accept — in addition to auditing new rules
and new options. A configuration-schema diff cannot detect these changes, so the
audit SHALL NOT be treated as covered by the schema comparison. Any such change
that alters output for a consumer who makes no configuration change SHALL be
recorded in the change and named in the changeset alongside the rule-list change,
so a release does not present itself as only a rule-list change while altering the
output of presets whose rule lists did not move.

#### Scenario: Formatter output changes for a configured language

- **WHEN** the target release changes what the formatter emits for a language the
  presets configure, such as HTML
- **THEN** the pass records the change and the changeset names it, including for
  the `recommended`, `react-recommended`, and `-stable` presets whose rule lists
  the same release leaves unchanged

#### Scenario: Parser accepts syntax it previously rejected

- **WHEN** the target release widens what a parser accepts, so a rule the presets
  list can now analyze input it previously failed on
- **THEN** the pass records which listed rules change what they see, rather than
  concluding from the unchanged schema that the rules are unaffected

#### Scenario: Already-active rule reports fewer diagnostics

- **WHEN** the target release fixes a false positive in a rule the presets list or
  that is active through `recommended: true`
- **THEN** the pass records the change as inherited and takes no action, because
  the presets track upstream behavior rather than pinning it

#### Scenario: Release notes report no behavior change

- **WHEN** the release notes describe no change to an already-active rule, a
  configured formatter, or a parser
- **THEN** the pass records that the audit ran and found nothing, so the absence
  is distinguishable from the audit having been skipped

### Requirement: Mechanically decidable preset invariants are enforced by the build

The conditions the presets must satisfy that are decidable from the target
Biome release's own rule metadata SHALL be verified by an automated check that
runs as part of `pnpm run check`, and that check SHALL fail on drift. A
version-tracking pass SHALL NOT be the only thing that establishes them, because
a condition re-derived by hand once per pass is unverified between passes.

The set of preset files the checks cover SHALL be derived from the package's own
export map rather than maintained as a second list beside it, so that a preset the
package publishes is covered by construction and cannot be omitted by an
oversight. Where a path must still be named by hand — because a check refers to
one preset specifically — that name SHALL be verified against the derived set. A
preset the checks cannot resolve SHALL be reported as a named failure, never
allowed to abort the run: a check that dies on an unexpected input reports
nothing about the inputs it had already read.

The metadata SHALL describe the Biome release the presets **target** — the
version pinned in their `$schema` URLs — and SHALL cover, for every rule that
release declares, its category, recommended status, domains, default
severity, and the languages of its published examples. The check SHALL NOT be
keyed to the version of the locally installed binary: an automated devDependency
bump routinely moves the installed version ahead of the pinned target, and the
standing requirement already treats that split state as the trigger for a
version-tracking pass rather than as a defect.

The enforced invariants SHALL be:

- **Coverage** — every rule the target release declares is accounted for as one of:
  listed in `react-strict`; recommended, domain-free, and outside `nursery`, and so
  already active via `recommended: true`; belonging only to an excluded framework
  domain; targeting only an excluded language; or named in the exclusion ledger. A
  `nursery` rule SHALL NOT be accounted for as active through the recommended set
  even when the release reports it as recommended, because that set never
  activates `nursery`. Counting it as active would let a release's new rule go
  unlisted, reaching no consumer, while the check reports it accounted for.
- **Category placement** — every rule a preset lists is listed under the category
  the target release reports for it.
- **Rule existence** — every rule a preset lists still exists in the target
  release.
- **Redundancy** — no preset lists a rule that is recommended, domain-free,
  outside `nursery`, and at its Biome default severity with no options.
- **Preset parity** — `react-strict` and `react-balanced` list identical rule
  sets, differing only in severity and options.
- **README inventory** — the README's per-category counts equal what `react-strict`
  lists in each category, every rule the README names exists in that preset, the
  balanced relaxation table's published totals reconcile against the presets, and
  every published **preset total** — the Configurations table's count columns and
  the ladder prose — equals what that preset lists, with one table row per
  published preset. A matcher that reads a published count SHALL fail when it
  matches nothing, so rewording the text around a count cannot silently retire
  its check.
- **Listed-rule scope** — every rule a preset lists is in scope: it targets a
  language the presets cover, or belongs to an in-scope domain, or the ledger
  records it as in scope. This runs opposite to **Coverage**, which a listed rule
  satisfies merely by being listed and so cannot detect a rule that does not
  belong.
- **Pinned-target consistency** — the version the rule metadata describes, the
  version pinned in the `$schema` URL of every `dist/*.json` preset and of the
  root `biome.json`, and every Biome version reference in `README.md` all name the
  same release.

#### Scenario: Unclassifiable rule fails the check

- **WHEN** the target Biome release contains a rule that is neither listed in
  `react-strict`, nor recommended-with-no-domain outside `nursery`, nor
  framework-domain-only, nor excluded-language-only, nor named in the exclusion
  ledger
- **THEN** the check fails and names the rules awaiting classification, so a
  coverage gap surfaces at build time rather than at the next version-tracking pass

#### Scenario: Graduated rule is detected by category mismatch

- **WHEN** a Biome release moves a listed rule out of `nursery` into a stable
  category and the presets still list it under `nursery`
- **THEN** the check fails and reports the category the release assigns to it

#### Scenario: Renamed or removed rule is detected

- **WHEN** a preset lists a rule the target Biome release does not recognize
- **THEN** the check fails and names that rule

#### Scenario: Redundant recommended entry is detected

- **WHEN** a preset lists a stable rule that is recommended, has no domain, and
  carries the release's default severity with no options
- **THEN** the check fails, because the entry is already implied by
  `recommended: true`

#### Scenario: Nursery rule reported as recommended is not redundant

- **WHEN** a rule the release reports as recommended belongs to `nursery` and a
  preset lists it
- **THEN** the check treats the entry as required rather than redundant, because
  `recommended: true` does not activate nursery rules

#### Scenario: Unlisted nursery rule reported as recommended is awaiting classification

- **WHEN** the target release declares a `nursery` rule that it reports as
  recommended and that has no domain, no preset lists it, neither its domains nor
  its example languages exclude it, and no ledger entry names it
- **THEN** the check fails and names it as awaiting classification, rather than
  counting it as already active via `recommended: true`

#### Scenario: Preset rule sets diverge

- **WHEN** a rule is present in `react-strict` but absent from `react-balanced`,
  or the reverse
- **THEN** the check fails, because the two presets differ only in severity and
  options

#### Scenario: README inventory falls out of step

- **WHEN** a preset rule list changes without the README's per-category counts,
  published preset totals, named rules, or relaxation totals being updated to
  match
- **THEN** the check fails and reports the mismatch

#### Scenario: Version bump is applied to only some of the pinned files

- **WHEN** a pass advances the pinned Biome target but leaves at least one
  `dist/*.json` preset, the root `biome.json`, or a `README.md` version reference
  naming the previous version
- **THEN** the check fails and names the files that disagree

#### Scenario: Listed rule does not belong

- **WHEN** a preset lists a rule whose every published example is in an excluded
  language, or whose every domain is an excluded framework domain, and no ledger
  entry records it as in scope
- **THEN** the check fails and names that rule

#### Scenario: Published preset is covered without being listed again

- **WHEN** the package's export map gains a preset
- **THEN** the checks cover it without any separate list of preset paths being
  edited, because that list is derived from the export map

#### Scenario: Hand-written preset path no longer resolves

- **WHEN** a check names a preset path directly and no published preset has that
  path — for example after a preset is renamed
- **THEN** the check fails naming that path, rather than silently checking nothing

#### Scenario: Unresolvable preset is reported, not thrown

- **WHEN** a check reaches a preset path it cannot resolve to a loaded preset
- **THEN** it records a named problem and continues, so the run still reports
  every other problem it found

### Requirement: A rule's analysis scope is established empirically

A rule whose diagnostics depend on resolving a definition — a CSS custom
property, a class name, a token, an import — SHALL have the **scope** of that
resolution established empirically before it is leveled in the presets, by
running the rule against a fixture whose definition and use sit in different
files. The result SHALL be recorded, because it is not derivable from the rule's
category, its domains, or its documentation: a rule may resolve across a project,
across a file, or not at all, and the description rarely says which.

A rule that reports **correct** code because the definition it cannot find lives
in another file SHALL be treated as broadly firing for the purposes of the
balanced relaxation, regardless of its domain, and SHALL be relaxed in
`react-balanced` to `info` or `off`. This is a distinct ground from the stylistic
and framework-breadth criteria: those relax a rule that fires accurately on code
some projects accept, whereas this one relaxes a rule that fires on code no
project should have to change.

Whether the rule publishes an **option** to declare externally-defined names SHALL
be checked and recorded as part of the same finding. A rule that can be told about
its environment is configurable rather than broadly firing, and SHALL NOT be
relaxed on this ground alone; a rule with no such option offers the consumer no
recourse short of disabling it.

A fallback syntax SHALL NOT be assumed to suppress the diagnostic. Where a
language provides one — `var(--x, fallback)` and its equivalents — whether the
rule honours it SHALL be established by the same fixture rather than inferred
from the language's semantics.

#### Scenario: Cross-file resolution is tested before leveling

- **WHEN** a pass adds a rule that reports a name it cannot resolve to a
  definition
- **THEN** the pass runs it against a fixture whose definition and use are in
  different files, and records whether the diagnostic fires

#### Scenario: Rule that cannot resolve across files is relaxed in balanced

- **WHEN** such a rule reports a use whose definition exists in another file of
  the same project, and the rule publishes no option to declare that definition
- **THEN** `react-strict` lists it at `warn` and `react-balanced` lists it at
  `info` or `off`, on the ground that it fires on correct code

#### Scenario: Configurable rule is not relaxed on this ground

- **WHEN** such a rule publishes an option that lets the consumer declare
  externally-defined names
- **THEN** the analysis-scope finding alone does not justify a balanced
  relaxation, and the rule is leveled on the ordinary criteria

#### Scenario: Fallback syntax is tested rather than assumed

- **WHEN** the language offers a fallback form for an unresolved name
- **THEN** the pass establishes by fixture whether the rule treats the fallback
  as satisfying the reference, and does not assume it does

### Requirement: A rule's dependency-based suppression is verified across its full trigger surface

A rule MAY suppress its own diagnostics on the strength of the consumer's
declared dependencies while belonging to **no** Biome domain. Such a rule is not
reached by the domain reasoning the presets apply to dependency-gated domains: it
carries no domain to gate on, so listing it explicitly neither defeats nor
preserves a gate, and whether it reports for a given consumer is decided by that
consumer's `package.json` alone.

When a pass levels a rule that behaves this way, the suppression SHALL be
established empirically against **every trigger form the rule documents**, not
against one representative form. A suppression that covers one form and not
another changes which consumers actually receive the diagnostics, and testing a
single form can report a gate as total when it is partial. The result SHALL be
recorded with the severity decision, because a partial suppression is invisible
in the rule's category, its domains, and its description alike.

The severity decision SHALL be made on the **unsuppressed** surface — the trigger
forms that still report once the consumer has declared the dependencies the rule
recognises — rather than on the assumption that declaring them silences the rule.

#### Scenario: Domainless rule suppresses itself from declared dependencies

- **WHEN** a rule belongs to no domain yet stops reporting once the consumer
  declares a matching dependency
- **THEN** the pass records that its audience is decided by the consumer's
  declared dependencies, rather than treating the rule as reporting for every
  consumer because it carries no domain

#### Scenario: Partial suppression is found by testing every documented form

- **WHEN** such a rule documents more than one trigger form — for example a bare
  module specifier and a namespaced submodule specifier — and the declared
  dependency suppresses only some of them
- **THEN** the pass tests each documented form, records which remain reported,
  and does not conclude from one suppressed form that the rule is silenced

#### Scenario: Severity is decided on what still reports

- **WHEN** a rule's suppression leaves some documented trigger forms still
  reporting for consumers who have declared the dependency
- **THEN** the balanced relaxation is judged against those remaining forms, and a
  decision to keep the rule at `warn` records why the surface that still reports
  is acceptable for the presets' audience

### Requirement: A pass spanning several releases diffs each release in turn

When a version-tracking pass advances the pinned target across **more than one**
Biome release, the rule-set audit SHALL diff each release against its immediate
predecessor, rather than diffing only the release the presets leave against the
release they arrive at. The union of the per-hop results SHALL be the audit.

An endpoint-to-endpoint diff is not sufficient evidence. A rule that is added in
an intermediate release and then renamed or removed before the target nets out to
nothing across the endpoints, so it is absent from such a diff entirely — neither
reported as added nor reported as removed — and a pass reading only the endpoints
cannot tell that case apart from a release that introduced nothing. The same
applies to a rule that changes category in an intermediate release and changes
back.

Finding that no rule was transient SHALL be recorded as the outcome of the
per-hop check, and SHALL NOT be treated as a reason to omit the check on a later
pass. Multi-release gaps are the normal consequence of a skipped pass or of an
automated dependency bump moving the installed binary ahead of the presets.

#### Scenario: Two releases are audited as two hops

- **WHEN** a pass advances the pinned target across two Biome releases
- **THEN** the audit diffs the first release against the pinned target and the
  second against the first, and reports the union of both results

#### Scenario: Transient rule is caught by the per-hop diff

- **WHEN** a rule is added in an intermediate release and removed or renamed
  before the target release
- **THEN** the per-hop diff reports it in the hop that added it and in the hop
  that removed it, so the pass accounts for it deliberately rather than never
  seeing it

#### Scenario: No transient rule is itself the recorded result

- **WHEN** the union of the per-hop diffs equals the endpoint-to-endpoint diff
- **THEN** the pass records that agreement as the check's outcome, rather than
  citing it as grounds for diffing only the endpoints next time

### Requirement: The rule-metadata snapshot is verified against the release it describes

The rule-metadata snapshot SHALL be verified against the Biome release it
describes — the version pinned in the presets' `$schema` URLs — on every run of
`pnpm run check`, whatever version of Biome is installed. When the installed
binary is that release, the check SHALL read the release from it. When it is not,
the check SHALL obtain the pinned release for the comparison rather than skipping
it. The verification SHALL NOT go inert while the installed binary and the pinned
target disagree. That split state is the normal trigger for a version-tracking
pass, and it is also the state in which a snapshot that names a release without
describing it would otherwise pass every invariant that reads the snapshot.

A check that cannot obtain the pinned release — because it is unreachable, or
because that version was never published — SHALL fail and state that the snapshot
could not be verified against it. It SHALL NOT report the snapshot as verified or
the comparison as skipped. Regeneration SHALL describe the same release the check
verifies against: it SHALL read the pinned target whatever version is installed,
and SHALL NOT write any other version's rules into the snapshot.

The snapshot SHALL cover every rule category the release's own configuration
schema declares, derived from that schema rather than from a list maintained
beside it, so that a category a later release introduces is covered by
construction. A declared category from which no rules can be read SHALL fail the
regeneration and the check, naming the category. It SHALL NOT be passed over.

#### Scenario: Versions agree

- **WHEN** the installed binary is the release the presets pin
- **THEN** the check verifies the snapshot against the installed binary without
  obtaining any other release, and needs no network access

#### Scenario: Snapshot is verified while the installed binary is ahead

- **WHEN** an automated devDependency bump has moved the installed Biome past the
  pinned target, and the snapshot correctly describes the pinned release
- **THEN** the check verifies the snapshot against the pinned release and passes,
  rather than reporting the comparison as skipped

#### Scenario: Relabelled snapshot fails verification

- **WHEN** every file that pins the target, and the version the snapshot records,
  name a published release whose rules the snapshot does not describe — for
  example, the pins were advanced and the snapshot's version relabelled without it
  being regenerated
- **THEN** the check fails reporting drift against that release, whatever version
  is installed

#### Scenario: Pinned release cannot be obtained

- **WHEN** the check needs a release other than the installed one and cannot
  obtain it, because there is no network access or the pinned version was never
  published
- **THEN** the check fails and names the release it could not verify against

#### Scenario: Regeneration reads the pinned target

- **WHEN** the snapshot is regenerated while the installed binary is a different
  release from the pinned target
- **THEN** the regenerated snapshot describes the pinned target and records its
  version

#### Scenario: Release declares a rule category not seen before

- **WHEN** the target release's configuration schema declares a rule category
  that no earlier release declared
- **THEN** the regenerated snapshot includes that category's rules, so the
  Coverage invariant evaluates them like any other rule

#### Scenario: Declared category yields no rules

- **WHEN** a category the configuration schema declares resolves to no group of
  rules that can be read
- **THEN** regeneration and the check both fail naming that category, rather than
  producing or accepting a snapshot without its rules

### Requirement: Settings outside the rule options are audited on upgrade

A version-tracking pass SHALL audit every configuration setting the target Biome
release adds outside the rule options, and every such setting whose default it
changes — top-level sections, parser, formatter, and assist settings, and new
domains — and SHALL record the outcome for each. A pass that finds none SHALL
record that the audit ran.

#### Scenario: Release adds a setting

- **WHEN** the target release's configuration schema declares a setting outside
  the rule options that the previous target did not
- **THEN** the pass records the setting, its default, and whether the presets set
  it

#### Scenario: Release changes a setting's default

- **WHEN** the target release changes the default of a setting outside the rule
  options
- **THEN** the pass records the change, and records whether any preset sets that
  setting

#### Scenario: Release adds no setting

- **WHEN** the target release adds no setting outside the rule options and changes
  no default
- **THEN** the pass records that the audit ran and found none, so the absence is
  distinguishable from the audit having been skipped

### Requirement: The presets keep Biome's default for a setting unless that default damages files

The presets SHALL leave a setting outside the rule options at Biome's default
unless that default damages files the presets have Biome process under the
workflow the README documents. They SHALL NOT set one to restate its default or to
tune output to taste. A setting adopted to protect files SHALL be set identically
in all six presets and SHALL be named in the README's Defaults section.

#### Scenario: New setting's default is harmless

- **WHEN** a release adds a setting whose default damages no file the presets have
  Biome process
- **THEN** no preset sets it, and the presets inherit Biome's default, including
  any later change to it

#### Scenario: New setting's default damages files

- **WHEN** a release adds a setting whose default damages files under the README's
  workflow — for example `biome check --write` turning Markdown front matter into
  a heading
- **THEN** all six presets set the protective value in the block they share, and
  the README's Defaults section names it

#### Scenario: Biome's default comes to match a protective setting

- **WHEN** a release changes a setting's default to the value the presets set to
  protect files
- **THEN** the setting is removed from all six presets and from the README's
  Defaults section

#### Scenario: Setting preferred for style is not adopted

- **WHEN** a setting's default is harmless but differs from a maintainer's taste
- **THEN** no preset sets it

#### Scenario: Writing out the documented default changes the output

- **WHEN** a setting's documented default, written out, makes Biome format a file
  differently than it does with the setting unset — for example
  `formatter.bracketSpacing: true`, which adds spaces inside YAML lists
- **THEN** no preset sets it, and the README's Defaults section does not list it

### Requirement: Installer changes are sized by what users see

A release that changes the installer SHALL be a `minor` when it changes what the
installer asks, accepts, writes, or installs, and a `patch` when it only corrects
behavior that did not match the `config-installer` capability. A Biome version the
installer picks up from the presets SHALL NOT count as an installer change. When a
release also changes presets, the larger of the two sizes applies.

#### Scenario: Installer feature ships as a minor

- **WHEN** a change adds an option to the installer and no preset changes
- **THEN** a `minor` changeset is created that describes the option

#### Scenario: Installer fix ships as a patch

- **WHEN** a change only makes the installer behave as already specified, and no preset
  changes
- **THEN** a `patch` changeset is created that names the corrected behavior

#### Scenario: Presets move to a new Biome release

- **WHEN** a pass advances the presets' `$schema` target, so the installer installs the
  newer Biome, and changes neither the installer's code nor a rule list
- **THEN** the release stays a `patch`

### Requirement: Shared setting changes are sized by their effect on consumers' files

A release that adds, removes, or changes a preset setting outside the rule lists SHALL
be a `minor` when Biome then formats, parses, or reports any file differently, and a
`patch` when it does not. The `$schema` target SHALL NOT count as such a setting. When a
release also makes changes sized by another requirement, the largest size applies.

#### Scenario: Setting change alters formatting

- **WHEN** a change removes a setting from the presets and some files that passed
  `biome check` now fail it, or the reverse
- **THEN** a `minor` changeset is created that names the setting, the files affected, and
  what consumers have to run

#### Scenario: Setting change alters nothing

- **WHEN** a change removes a setting whose value matches what Biome does without it, for
  every language the presets format
- **THEN** a `patch` changeset is created that names the setting
