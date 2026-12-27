# Tasks

## 1. Starting state and dependency

- [x] 1.1 Confirm the starting state, and verify each of these:
  - `pnpm exec biome --version` reports 2.6.12, and so does `npm view @biomejs/biome version`. If a newer release is out, stop and extend the plan, because the audit then needs another hop;
  - the six presets, `biome.json`, and `audit/rule-metadata.json` pin 2.6.11;
  - `pnpm run check:presets` passes with 888 rules classified and 491 listed;
  - `git status --short` shows only this change's directory and, if it is still uncommitted, the unrelated pnpm edit to `package.json` and `pnpm-lock.yaml`.
- [x] 1.2 Raise the `@biomejs/biome` range in `package.json` to `^2.6.12` and run `pnpm install`. Verify that the lockfile's Biome hunk changes only the specifier, and that `pnpm install --frozen-lockfile` succeeds.
- [x] 1.3 Preview `pnpm exec biome migrate`, without `--write`, on scratch copies of the six presets and `biome.json`. Verify that design decision 3 records every proposed rewrite as adopted or declined, including what it proposes where a preset lists both `noArrayForEach` and `noForEach`.

## 2. Advance the pins and regenerate the snapshot

- [x] 2.1 Advance the pins in one step, then run `pnpm sync-stable`:
  - `$schema` to `schemas/2.6.12` in the four hand-maintained presets and `biome.json`;
  - the README's three version references, with the Requirements row as `**2.6.12**` (design decision 8).

  Verify that `git diff dist/*-stable.json` changes only `$schema`, and that `grep -rn "2\.6\.11" README.md biome.json dist/` finds nothing.
- [x] 2.2 Run `pnpm sync-rule-metadata`. Verify that it reports 903 rules at Biome 2.6.12 (installed), and that the snapshot's diff agrees with design decision 1: 16 entries added, all `nursery`; `noArrayForEach` removed; no other entry changed.

## 3. Reconcile the rule lists and the README

- [x] 3.1 In both parents, remove `noArrayForEach`, and add the 14 rules to `nursery` at design decision 5's levels as bare severity strings. Leave `noForEach` at `warn`. Run `pnpm exec biome check --write` so that the assist sorts the keys. Verify that `pnpm run check:presets` now reports only README problems, and that the counts in them match design decision 9.
- [x] 3.2 Run `pnpm sync-stable`. Verify that both `-stable` files stay byte-identical to 2.1's output, since every changed rule is `nursery`.
- [x] 3.3 Reconcile the README (design decisions 8, 9, and 10):
  - every count, and the Configurations table;
  - the relaxation table: the `noArrayForEach` row goes, and the six new rows join in alphabetical order, each with its ground;
  - the nursery highlights: a **GitHub Actions** bullet, and `noMisleadingLineBreaks` under **Easy mistakes**;
  - the "Update both packages together" paragraph.

  Verify that `pnpm run check:presets` passes in full with 903 rules classified and 504 listed; that the relaxation table has 73 rows, whose rules and levels match the entries that differ between the two parents; and that `grep -n "noArrayForEach" README.md` finds nothing.
- [x] 3.4 Run `pnpm sync-chart`. Verify that `pnpm run check:sync-chart` passes, and look at `assets/presets.svg` to confirm that its labels show the new counts and nothing overlaps.
- [x] 3.5 Correct the comment above `IN_SCOPE_LANGUAGES` in `scripts/check-presets.ts` (design decision 11). Verify that the diff touches only comment lines, and that `pnpm run check:types` passes.

## 4. Settle the levels with fixtures

- [x] 4.1 In a scratch project that declares `react` 19 and extends copies of the built strict and balanced presets, fill the gaps in design decision 5. Give each rule one form it should report and one it should not:
  - `noDuplicateLogicalOperands`: `isReady && isReady`; `getValue() && getValue()`;
  - `noMismatchedAccessorTypes`: a getter that can return `undefined` beside a setter that doesn't accept it; a setter that accepts more than the getter returns;
  - `noMismatchedArraySpreadFallback`: `[...(on ? [x] : "")]`; `[...(on ? [x] : [])]`;
  - `noMisleadingLineBreaks`: its four documented forms; the same code as the presets' formatter prints it;
  - `noDeclarationsBeforeEarlyExit`: a plain constant; a custom hook's result;
  - `useGithubActionsWorkflowName`: a workflow without a `name`; one with it;
  - `useFormMethod`: `<form action={save}>`; `method={method}`.

  Verify that decision 5 has a measured result for all 14 rules, and that balanced reports none of the six it turns off.
- [x] 4.2 Measure gates and reach (design decision 6):
  - `usePlaywrightWebFirstAssertions` on its documented form, with `@playwright/test` declared and without;
  - the three workflow rules on a workflow with the `.yaml` extension, on a composite action's `action.yml`, and on a file with a `jobs:` key outside `.github/workflows`.

  Verify that decision 6 records each result.
- [x] 4.3 Run `noArrayReverse` and `useAsyncPromiseFunction` on values whose types come from another file. Verify that neither reports correct code, and that decision 6 records whether the types resolve.
- [x] 4.4 Apply every level the fixtures changed to the presets, the README, and the chart, and update design decisions 5 and 9 and `proposal.md` to match. If none changed, record that in decision 5. Verify that `pnpm run check:presets` and `pnpm run check:sync-chart` pass.

## 5. Audit, changeset, and integration

- [x] 5.1 Measure the load matrix: each of the six built presets, extended by a minimal project, under 2.6.11 (`pnpm dlx @biomejs/biome@2.6.11`) and under 2.6.12. Under 2.6.11, strict and balanced should stop on 14 unknown keys, and the other four should load with the schema notice. Under 2.6.12, all six should load without it. Verify that the design's Migration Plan records all twelve results.
- [x] 5.2 Place all 47 entries of the 2.6.12 release notes in design decision 13's groups. Verify with a tally that each entry sits in exactly one group, "no consumer" included.
- [x] 5.3 Write `.changeset/upgrade-biome-2-6-12.md` by hand as a `minor` (design decision 14). Verify that:
  - `pnpm changeset status` lists a minor release of `@dvashim/biome-config`;
  - its first bullet is the 2.6.12 requirement;
  - it names the removed rule, every addition, and each of the six relaxations with its ground;
  - it cites no pull-request numbers.
- [x] 5.4 Run the full `pnpm run check`. Verify that every `check:*` script passes, that `check:rule-metadata` reads the installed 2.6.12 without fetching, and that `openspec validate upgrade-biome-2-6-12` reports the change valid. `--strict` fails only on the "very long" warning that the in-scope requirement already carries in the main spec.
- [x] 5.5 Review `git diff --stat` against the proposal's Impact. Verify that only those files changed, that the `-stable` files differ from `HEAD` only in `$schema`, and that the pnpm edit's hunks in `package.json` and `pnpm-lock.yaml` are separable from this change's.

## Workflow follow-up

- Commit as `feat: target Biome 2.6.12 and add 14 nursery rules`, and open a PR to `main`. The pnpm edit goes in its own commit if it is still uncommitted.
- After review, archive with `openspec archive upgrade-biome-2-6-12 --yes`, which merges both MODIFIED requirements into the main spec. Verify with `openspec validate --specs`, which should report only the existing "very long" warnings.
- Candidate follow-up changes: a check that loads every preset with the installed binary, a `peerDependencies` range on `@biomejs/biome`, and the option review of rules the presets already list (design, Non-Goals).
