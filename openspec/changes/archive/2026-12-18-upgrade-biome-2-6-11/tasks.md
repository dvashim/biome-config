# Tasks

## 1. Starting state

- [x] 1.1 Confirm the starting state rather than assuming it, and verify each of these:
  - `pnpm exec biome --version` reports 2.6.11;
  - `package.json` declares `"@biomejs/biome": "^2.6.11"`, and `pnpm install --frozen-lockfile` reports the lockfile up to date, so this change installs nothing (design decision 17);
  - all six `dist/*.json` presets and `biome.json` pin `schemas/2.6.6`;
  - `node scripts/check-presets.ts` prints `presets check out against Biome 2.6.6: 767 rules classified, 383 listed, 0 unaccounted`;
  - `git status --short` shows only this change's directory.

## 2. Advance the pinned target and regenerate the snapshot

- [x] 2.1 Advance the pins in one step (design decision 14, step 2):
  - `$schema` → `schemas/2.6.11` in the four hand-maintained presets and `biome.json`;
  - the seven Biome version references in `README.md`: the Requirements row as `**2.6.11+**`, the four `$schema` URLs, `**Biome 2.6.11**`, and `pnpm add -D @biomejs/biome@^2.6.11`.

  Then regenerate the `-stable` files with `pnpm sync-stable`; they are never hand-edited. Verify:
  - `git diff dist/*-stable.json` changes only `$schema`;
  - `grep -rn "2\.6\.6" README.md biome.json dist/` finds nothing;
  - `pnpm run check:sync-stable` and `pnpm run check:format` pass, and `check:format` no longer prints the "configuration schema version does not match" notice.
- [x] 2.2 Re-run `pnpm exec biome migrate` (no `--write`) in the repository and against scratch copies of the six advanced presets. Verify that it reports every file up to date, the outcome design decision 16 expects after the `$schema` rewrite it previewed.
- [x] 2.3 Run `pnpm sync-rule-metadata`, then verify:
  - it reports `888 rules at Biome 2.6.11 (installed)`;
  - the `audit/rule-metadata.json` diff against `HEAD` agrees with design decision 1: 121 added entries, all `nursery`; none removed; no category move; and exactly two changed entries, `noTailwindRawColors` and `useTailwindSortedClasses`, whose domains go from `project`, `tailwind` to `tailwind`;
  - `pnpm run check:rule-metadata` passes without fetching.

## 3. Scope: YAML, the ledger, and the new domains

- [x] 3.1 In `scripts/check-presets.ts` (design decisions 3 and 13):
  - move `yaml` from `EXCLUDED_LANGUAGES` to `IN_SCOPE_LANGUAGES`;
  - make the comment above `EXCLUDED_LANGUAGES` stop naming YAML as excluded;
  - add `convex` and `biomePlugin` to the comment's list of unnamed domains.

  Verify that `pnpm run check:types` passes, and that `grep -n "'yaml'" scripts/check-presets.ts` finds `yaml` only in `IN_SCOPE_LANGUAGES`.
- [x] 3.2 Before editing the ledger, run `node scripts/check-presets.ts` and verify that it rejects the `noEmptySource` entry as redundant, which shows that derivation now classifies the rule. Then remove the entry from `audit/rule-exclusions.json`, leaving `noRestrictedTypes` and `useConsistentUnicodeBom`. Verify:
  - the checker reports no ledger problem;
  - its only failure is coverage, and the rules awaiting classification are exactly the 108 additions design decision 2 lists (compare the names, not only the count).
- [x] 3.3 Bring `CLAUDE.md` in line with the scope (design decision 13):
  - the in-scope bullet names `yaml` among the languages;
  - the out-of-scope bullet reads "GraphQL- and Markdown-only rules, and rules that serve only Vue, Solid, Qwik, Svelte, or Astro";
  - the framework-rules list gains Convex.

  Verify that `grep -n -i "yaml" CLAUDE.md` finds no sentence that still calls YAML out of scope, and that `grep -n "Convex" CLAUDE.md` finds the framework list.

## 4. List the 108 additions and reconcile the README

- [x] 4.1 Add the 108 additions (design decision 2) under `nursery`:
  - in `dist/biome.react-strict.json`, all at `warn`;
  - in `dist/biome.react-balanced.json`, at design decision 5's provisional levels: `off` for its 19 named rules, `info` for `noUnsafeMemberAccess` and `useAtomicUpdates`, and `warn` for the rest;
  - `noDrizzleDbObjectInsideTransaction`, `noExcessiveSelectorComplexity`, and `noTailwindRestrictedClasses` as a bare `warn` in both, with no `options`.

  Run `pnpm exec biome check --write` so the `useSortedKeys` assist orders them. Verify:
  - each parent lists 491 rules, 263 of them in `nursery`;
  - balanced differs from strict in exactly 64 entries (49 `nursery`, 15 stable);
  - the level tallies match design decision 11: strict 470 / 9 / 1 / 7 / 4 and balanced 409 / 58 / 12 / 7 / 5 (warn / off / info / error / object);
  - `node scripts/check-presets.ts` reports no coverage, placement, existence, redundancy, parity, or listed-rule-scope problem, so only the README inventory fails.
- [x] 4.2 Run `pnpm sync-stable` and verify that both `-stable` files stay byte-identical to the output of 2.1, since every addition is `nursery`, and that `pnpm run check:sync-stable` passes.
- [x] 4.3 Reconcile the README (design decision 12).

  Edits the checker verifies:
  - `up to 491 explicitly configured rules`;
  - the Configurations table: `491` / `263` and `491, 64 relaxed` / `263`, with the `-stable` rows unchanged;
  - `- **nursery** (263 rules)`;
  - `**64 targeted relaxations**` and `Fifteen of the 64 relaxations`.

  Edits no matcher reads:
  - the React strict sentence's `**491 rules**`;
  - the scope sentence, which gains YAML and drops it from the omitted languages;
  - 21 `nursery` rows in the balanced table, in alphabetical position, each with its ground in one line;
  - the nursery note's list of relaxed names, which gains the 21;
  - "the forty-nine nursery relaxations" in the balanced-stable section;
  - highlights for Convex, test assertions, and YAML, plus `usePackageJsonValidLicense` and `usePackageJsonValidOs` in the Package manifests bullet. Hook names are written as calls, such as `useQuery()`.

  Verify that `node scripts/check-presets.ts` passes in full with `888 rules classified, 491 listed, 0 unaccounted`; that `grep -nE "\b383\b|\b155 rules|\b43 (targeted )?relaxations|twenty-eight|Markdown, YAML" README.md` finds no stale text; and that the note's nursery names equal the balanced table's 49 `nursery` rows.

## 5. Settle the levels with fixtures

- [x] 5.1 Build the fixture set in a scratch directory outside the repository. It extends copies of the built `react-strict` and `react-balanced` with `vcs.enabled: false`, and declares `react` 19. Run each probe of design decision 5 and record the results in a Reported / Silent table there:
  - every relaxation's "the fixture must show" column;
  - the three configuration-required rules, which must be silent at a bare `warn`;
  - the "measured before `warn` is confirmed" list: `noMixedReturns` on a `useEffect` cleanup, `noTripleSlashReference` on a generated `next-env.d.ts`, `noUnknownAtRuleDescriptor` on `@font-face`, `@property`, and Tailwind v4 blocks, `noTailwindConflictingClasses` on `cn()`, `noNewArray`, `useSetHas`, `noDynamicRequire` and `useTopLevelRequire` beside `noCommonJs`, `noOuterScopeInIsolatedFunctions`, `noCollectionBracketAccess`, `noUnsafeSqliteInterpolation` on look-alike `exec()` calls, and `useSetMethods` against Node 24;
  - the four strict overlaps, and `useCalledWith` staying silent on `.not.toHaveBeenCalled()`.

  Re-level wherever a result contradicts a ground. Verify that decision 5 has a row for every probed rule and states each re-level.
- [x] 5.2 Re-run design decision 3's YAML probe against the built presets. Verify that strict reproduces its table and that balanced reports nothing from `noYamlEmptyMapValues`. Add to the probe:
  - Compose named volumes (`volumes:` with an empty `db-data:` entry);
  - a GitHub Actions workflow with `on:`, `pull_request:`, and `workflow_dispatch:`, which balanced must not report.

  Then format an explicit empty key (`? ` then `: empty-key`) with the presets and parse the input and the output with a second YAML parser, such as the `yaml` npm package installed in its own scratch directory. Verify that design decision 3 and the YAML formatter risk record whether the meaning is preserved.
- [x] 5.3 Run the gate tests for the 33 dependency-gated additions (design decision 6) in the nine directories it lists, each feeding the rule's documented invalid form and the look-alikes in decision 6's table. Run `noTestGlobals` with `vitest` and with `jest` declared, and the `biomePlugin` rules in the plain directory. Record reach (gate defeated or enforced) and noise outside the framework in a gate table in decision 6. Re-level in balanced any rule that defeats its gate and reports code outside its framework. Verify that the gate table has a row for each of the 33, plus the two `biomePlugin` rules.
- [x] 5.4 Run the Tailwind version test for `noTailwindLegacyImportant` with `tailwindcss` 3 and with `tailwindcss` 4 declared. Record whether it reports `!flex` and `hover:!bg-red-500` under v3, and what `biome check --write` rewrites them to. If the rule skips v3, set balanced to `warn` and drop the relaxation. Otherwise keep `off`, and keep the strict hazard for the changeset. Verify that decision 6 records the outcome.
- [x] 5.5 Run the cross-file fixtures that the analysis-scope requirement demands (design decision 7's table), each beside a control the rule must report. Record each result in decision 7, along with whether the rule can be told about external names. Relax in balanced any rule that reports correct code across files and offers no such option. Verify that decision 7 has a row per rule, with each outcome.
- [x] 5.6 Time `pnpm exec biome lint` over a synthetic corpus built from the fixture sources, with and without the four `types` additions and the five `project`-domain additions, over nine alternating runs. Verify that decision 7 records the median wall times and the extra diagnostics the "on" runs carry.
- [x] 5.7 Run the 256-boundary probe of design decision 10 under the built `react-balanced`. `useTopLevelDescribe` and `useTanstackQueryQueryOptions` must be silent; `useTanstackQueryStableQueryClient`, `noPlaywrightUnsafeReferences`, and `noPathConcat` must report. If 5.1–5.6 re-level either probe rule, substitute another `off` rule past position 255. Verify that decision 10 records each result.
- [x] 5.8 Apply every re-level from 5.1–5.7, then run `pnpm exec biome check --write` and `pnpm sync-stable`. Update:
  - design decision 11 to the final counts, replacing the provisional figures;
  - `proposal.md`'s relaxation list and figures (21, 64, 87 / 2 / 19);
  - the README: the relaxation rows and totals, the nursery note and its spelled-out count, and the highlights' statement of the measured gate behaviour.

  Verify that `node scripts/check-presets.ts` passes in full, that decision 11 matches the presets' actual counts, and that the proposal, the design, and the README state the same figures.

## 6. Behaviour audit, changeset, and integration

- [x] 6.1 Measure the load matrix (design decision 10). Each preset is extended by a minimal project (`vcs.enabled: false`, one `.js` file) under `pnpm dlx @biomejs/biome@2.6.6`, `@2.6.10`, and the installed 2.6.11. Record each cell in decision 10, with exit codes, unknown-key counts, and notices. Expected: the parents fail with 106 and 8 unknown keys; the other four load under all three, with the schema-version notice before 2.6.11. Verify that decision 10 has all eighteen cells.
- [x] 6.2 Place all 283 release-note entries of 2.6.7–2.6.11 (design decision 15), using the snapshot's categories and the preset listings, and complete the decision's grouped list. That includes the Astro entries, the embedded-CSS and `fs/*` entries, and every formatter or parser change reaching files the presets process. Verify with a scratch tally that each of the 283 sits in exactly one group, "no consumer" included.
- [x] 6.3 Write `.changeset/upgrade-biome-2-6-11.md` as a `minor` with front matter `"@dvashim/biome-config": minor`, by hand rather than with `pnpm changeset`, which commits. Follow design decision 18. Verify that:
  - `pnpm changeset status` lists a minor release of `@dvashim/biome-config`;
  - the first bullet is the 2.6.11 requirement, with what the load matrix measured for the other four presets;
  - it names every relaxed rule with its ground, and the strict-only caveats;
  - it covers the YAML scope, the 15 rules left out, the counts, and decision 15's inherited changes, split as the 1.22.0 entry splits them;
  - `grep -cE "#[0-9]{4,5}" .changeset/upgrade-biome-2-6-11.md` prints 0.
- [x] 6.4 Run `pnpm exec biome check` (key order, no writes) and the full `pnpm run check`. Verify:
  - every `check:*` script passes, `check:presets` prints `888 rules classified, 491 listed, 0 unaccounted`, and `check:rule-metadata` matches 2.6.11 (installed) without fetching;
  - `node scripts/check-presets.ts` still finishes in under a second, as `CLAUDE.md` says (update `CLAUDE.md` if not);
  - `openspec validate upgrade-biome-2-6-11` reports the change valid. `--strict` fails only on the "very long" warning for the MODIFIED in-scope requirement, which the main spec already carries;
  - `pnpm install --frozen-lockfile` succeeds.
- [x] 6.5 Review `git diff --stat` and verify that it touches only the files `proposal.md`'s Impact names: the six `dist/*.json`, `biome.json`, both `audit/` files, `scripts/check-presets.ts`, `README.md`, `CLAUDE.md`, the changeset, and this change's directory. `package.json` and `pnpm-lock.yaml` must be untouched, and the `-stable` files must differ from `HEAD` only in `$schema`.

## Workflow follow-up

- Commit as `feat: target Biome 2.6.11 and add 108 nursery rules` (adjust the number if the fixtures change the listed set), and open a PR to `main`.
- Before archiving, rename the scenario "Markdown or YAML rule is excluded by its published examples" to "Markdown rule is excluded by its published examples" in both `openspec/specs/linter-rule-coverage/spec.md` and this change's delta, in one edit (design decision 3). Verify that `openspec validate upgrade-biome-2-6-11` still passes.
- After review, archive with `openspec archive upgrade-biome-2-6-11 --yes`, which syncs the two MODIFIED requirements into `openspec/specs/linter-rule-coverage/spec.md` and moves the change. Verify with `openspec validate --specs`, which should report only the existing "very long" warnings, and confirm that the main spec's clause (a) names `yaml` and that its out-of-scope requirement no longer excludes YAML.
- Candidate follow-up changes: YAML flow-collection spacing under the shared `bracketSpacing: true`, the Markdown scope, and the option review of already-listed rules (design, Non-Goals).
