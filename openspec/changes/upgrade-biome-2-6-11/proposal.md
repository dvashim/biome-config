# Proposal

## Why

The presets target Biome 2.6.6 while npm `latest` is 2.6.11. The five releases in
between add 121 nursery rules, and none reaches a team until the presets list it.
The scope rule that leaves YAML out no longer matches what Biome does: under these
presets Biome 2.6 already formats and lints every consumer's YAML files, and the
2.6.6 pass rejected the same exclusion for SCSS, because it "would withhold a
correctness rule for files the presets already process."

## What Changes

- **Target Biome 2.6.11.** Advance the `$schema` URL in all six `dist/*.json`
  presets and in `biome.json`, and the seven Biome version references in
  `README.md`. The declared `@biomejs/biome` range is already `^2.6.11` (commit
  `1f7812d`), so `package.json` and `pnpm-lock.yaml` do not change.
- **BREAKING for teams on Biome 2.6.6–2.6.10: `react-strict` and `react-balanced`
  now need Biome 2.6.11 or later.** They list eight rules that only 2.6.11
  declares, so they stop loading under any earlier 2.6 release. The other four
  presets change only their `$schema` target. The release is still a `minor`
  under the standing sizing rule, and its changeset leads with the requirement.
- **Regenerate the rule catalogue** (`audit/rule-metadata.json`) against 2.6.11:
  767 → 888 rules. The per-hop audit (2.6.6 → 2.6.7 → 2.6.8 → 2.6.9 → 2.6.10 →
  2.6.11) finds 24, 25, 28, 36, and 8 rules added, all to `nursery`. No rule is
  removed, renamed, or promoted in any hop, and no rule is transient. One existing
  property changes: four Tailwind rules drop the `project` domain in 2.6.10.
- **Bring YAML into scope.** Clause (a) of the standing scope gains `yaml`, and
  the out-of-scope requirement stops excluding it. `scripts/check-presets.ts`
  moves `yaml` from `EXCLUDED_LANGUAGES` to `IN_SCOPE_LANGUAGES`. The
  `noEmptySource` ledger entry existed only because the rule's examples are YAML,
  so it becomes redundant and is removed. Five YAML rules come in:
  `noDuplicateMapKeys` and `noYamlBooleanKeys`, left out by the 2.6.2 and 2.6.6
  passes, and the three that 2.6.8 adds.
- **Enable 108 rules** in `nursery`: the 103 additions in scope before this
  change, and the five YAML rules. All are at `warn` in `react-strict`.
  `react-balanced` relaxes 25. The planning pass proposed 21 from the rules'
  documentation, and the fixtures settled every level, moving six:
  - `off`: `noArrayReduce`, `noBreakInNestedLoop`, `noConvexTopOfHourCrons`,
    `noDisabledAttribute`, `noImmediateMutation`, `noMixedReturns`,
    `noTailwindLegacyImportant`, `noTestGlobals`, `noTestHooks`,
    `noYamlEmptyMapValues`, `useAwaitInsteadOfThen`, `useCalledWith`,
    `useCatchErrorName`, `useConsistentBooleanName`, `useConsistentBooleanProps`,
    `useConsistentDefaultExportStyle`, `useConvexArgsValidator`,
    `useConvexExplicitTableIds`, `useDescribeFunctionTitle`, `useEarlyContinue`,
    `useExpectToStrictEqual`, `useTanstackQueryQueryOptions`, and
    `useTopLevelDescribe`;
  - `info`: `noUnsafeMemberAccess` and `useSetHas`.

  The fixtures added `noMixedReturns`, `useSetHas`, and the three Convex rules,
  and returned `useAtomicUpdates` to `warn` (design decisions 5 and 6).

  `noDrizzleDbObjectInsideTransaction`, `noExcessiveSelectorComplexity`, and
  `noTailwindRestrictedClasses` report nothing until a consumer configures them,
  so they are listed as configuration-required rules.
- **List the rules of two new domains**: `convex` (11 rules) and `biomePlugin` (2).
  They are JavaScript and TypeScript rules, so the standing disjunction puts them
  in scope. Clause (a) names both among the domains it does not list, as the 2.6.6
  pass did for `tanstackQuery`. The third new domain, `github`, declares no rules.
- **Leave out the other 15 additions**: 13 Vue-only, 1 Svelte-only, and 1
  Astro-only rule, all excluded by their domains.
- **Record the option and settings audits.** No option changed on any of the 383
  listed rules. The only new settings are the three domains, and no default
  changed, so `markdown.parser.frontmatter: true` stays. The 108 additions keep
  Biome's option defaults.
- **Reconcile the README:**
  - the version references and the Requirements row (`2.6.11+`);
  - every count: 383 → 491 configured, nursery 155 → 263, and relaxations 43 → 68.
    The stable subset stays 15, and the `-stable` presets still list 228;
  - the relaxation rows and the nursery note;
  - the scope sentence, which gains YAML and drops it from the omitted languages;
  - highlights for the rule families new to the presets: Convex, test assertions,
    YAML, and the `package.json` `license` and `os` fields.
- **Correct `CLAUDE.md` and the checker's comments** where 2.6.11 and the YAML
  scope make them untrue: the scope lines, the framework-rule list, and the
  unnamed-domain list.
- **Release a `minor`.** Its changeset leads with the 2.6.11 requirement, then
  covers the YAML scope, the additions with their levels and grounds, the
  strict-only caveats, the rules left out, the counts, and the behaviour changes
  these releases bring to presets whose rule lists do not move.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `linter-rule-coverage`:
  - **In-scope non-recommended rules are explicitly enabled** adds `yaml` to the
    languages that qualify a rule, says why YAML is named, names `convex` and
    `biomePlugin` among the domains clause (a) does not list, and gains a scenario
    for a rule documented only in YAML.
  - **Out-of-scope rules are excluded** no longer excludes YAML. Derivation from a
    rule's published examples excludes GraphQL and Markdown rules only.

## Impact

- `dist/biome.react-strict.json`, `dist/biome.react-balanced.json`: 108 additions
  and the `$schema` target.
- `dist/biome.recommended.json`, `dist/biome.react-recommended.json`: `$schema`.
- `dist/biome.react-strict-stable.json`, `dist/biome.react-balanced-stable.json`:
  regenerated by `pnpm sync-stable`, which changes only `$schema`.
- `biome.json`: `$schema`.
- `audit/rule-metadata.json`: regenerated. `audit/rule-exclusions.json`: the
  `noEmptySource` entry is removed, leaving two.
- `scripts/check-presets.ts`: `EXCLUDED_LANGUAGES`, `IN_SCOPE_LANGUAGES`, and
  their comments.
- `openspec/specs/linter-rule-coverage/spec.md`: updated from the delta on
  archive.
- `README.md`, `CLAUDE.md`, `.changeset/upgrade-biome-2-6-11.md`: as above.
- Not touched: `package.json` and `pnpm-lock.yaml`.
- **Teams on `react-strict`** receive 108 rules, including double reports where
  an addition overlaps a listed rule: `useConsistentBooleanProps` with
  `noImplicitBoolean`, `noUselessNestedTernary` with `noNestedTernary`,
  `useConsistentDefaultExportStyle` with `noDefaultExport`, and
  `noExpectToHaveBeenCalledOnce` with `useCalledWith`.
- **Teams on `react-balanced`** receive 83 at `warn` and 2 at `info`; the other
  23 are listed `off`.
- **Teams on every preset** inherit the 2.6.7–2.6.11 changes to listed and
  recommended rules, and to the formatter's TypeScript, Markdown, HTML, and CSS
  output.
