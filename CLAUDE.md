# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

`@dvashim/biome-config` publishes six Biome configuration presets that consumers `extends` from their own `biome.json`. The JSON in `dist/` is the source: checked in, published as-is, no build step. The package also ships one command, `init`, in `bin/`. The only other code is the Node scripts in `scripts/`, which share `scripts/shared.ts` and aren't published. There are no tests: each `check:*` script is a standalone check that you can run by itself, and CI runs them all on every PR.

## Commands

- `pnpm run check`: every `check:*` script in parallel, which is everything CI runs. It takes a few seconds. This is the final gate.
- `pnpm run check:presets`: preset invariants, offline, under a second. Iterate with this one.
- `pnpm run check:init`: runs `init` against temporary projects and loads each result in the pinned Biome. Offline unless the installed Biome differs from the pinned one. Iterate with this one on `bin/`.
- `pnpm sync-stable` / `pnpm run check:sync-stable`: regenerate / verify the `-stable` presets.
- `pnpm sync-rule-metadata` / `pnpm run check:rule-metadata`: regenerate / verify `audit/rule-metadata.json`.
- `pnpm sync-chart` / `pnpm run check:sync-chart`: redraw / verify `assets/presets.svg`, the README's chart.
- `pnpm exec biome check --write`: format **and** sort keys. Run it after every `dist/*.json` edit. `check:biome` runs the same command without writing, so unsorted keys and lint errors fail `pnpm run check`.
- `pnpm run check:types`: `tsc --noEmit` over `bin/` and `scripts/`. The scripts run directly on Node ≥ 24 via type stripping, so use only erasable TypeScript syntax: no enums, namespaces, or parameter properties.
- `pnpm exec biome explain <rule>`: rule details for the **installed** binary, which may not be the pinned release (see below).

## How the pieces fit together

The four parent presets (`recommended`, `react-recommended`, `react-strict`, `react-balanced`) and the README are edited by hand. These files are generated, so never edit them directly:

| Generated file | Derived from | Regenerate with |
|---|---|---|
| `dist/biome.react-strict-stable.json`, `dist/biome.react-balanced-stable.json` | the parent preset | `pnpm sync-stable`, even for a `$schema` bump |
| `audit/rule-metadata.json` | `biome explain`, run for every rule in the release the presets pin | `pnpm sync-rule-metadata` |
| `assets/presets.svg` | all six presets and `audit/rule-metadata.json` | `pnpm sync-chart`, after the two above |
| `CHANGELOG.md` | `.changeset/*.md` | Changesets, at release |

CI byte-compares the first three rows with a fresh regeneration. `check:presets` then uses `audit/rule-metadata.json` as its reference for the presets and the README.

`sync-stable`, `sync-rule-metadata`, and `check:init` run Biome through `biomeExecutable()` in `scripts/shared.ts`. It calls the platform binary directly, because the npm wrapper starts Node on every call and the metadata sweep makes one call per rule.

## Presets

| Preset | Linter setup |
|---|---|
| `recommended` (also exported as `.`) | `"preset": "recommended"`; deliberately no `files` block, so consumers own their includes |
| `react-recommended` | the above + `"domains": { "react": "recommended" }` |
| `react-strict` | explicit opt-in rule list across 8 categories, nursery included; no `preset`, no `domains` |
| `react-balanced` | the same rule **set** as strict, with some entries relaxed (`info`, `off`, or looser options) |
| `react-strict-stable`, `react-balanced-stable` | the parent minus `linter.rules.nursery` (generated) |

Each React preset also has a slash alias (`./react/strict` = `./react-strict`) in `package.json` `exports`. Rule counts live only in the README, where `check:presets` verifies them, and in its generated chart, so don't repeat them elsewhere.

- **Shared blocks.** `$schema`, `assist`, `formatter`, `html`, `javascript`, `json`, `markdown`, `overrides`, and `vcs` are identical in all six files. **No check enforces this.** Edit all four hand-maintained presets, then run `pnpm sync-stable`.
- **Opt-in lists only.** Biome's recommended set is active under strict and balanced, so their lists hold only:
  - non-recommended rules;
  - deliberate overrides of recommended rules (a different severity, options, or `"off"`).

  A recommended stable rule at its default severity is redundant. The recommended set never enables nursery, so every nursery rule is opt-in, and the `-stable` variants come down to the recommended baseline plus the stable opt-ins.
- **Framework rules** (React, Next.js, React Native, Playwright, Tailwind, TanStack Query, Drizzle, Convex…) are listed one by one, not enabled through `domains`. Most therefore bypass Biome's dependency gate and fire in every consumer project.
- **Use `"preset": "recommended"`**, never the deprecated `recommended` field.
- **Key order** comes from the `useSortedKeys` assist with `groupByNesting`. Within a category, string-valued rules (`"warn"`) sort before object-valued ones, and the comparison is not plain lexicographic, so let the assist sort rather than sorting by hand.
- **Root `biome.json`** extends `dist/biome.recommended.json`, so editing that preset changes how this repo checks itself. It also adds the sorted-keys assist and excludes all Markdown, so Biome never rewrites `README.md`, `CHANGELOG.md`, or OpenSpec files.

## The `init` command

`npx @dvashim/biome-config@latest init` installs the presets and writes a config that extends one. Its spec is `openspec/specs/config-installer/spec.md`.

- **`bin/` is JavaScript with JSDoc types.** Node refuses to strip types under `node_modules`, so TypeScript there would need a build step. Don't add a runtime dependency either: every consumer would install it.
- **Versions are read, never written down.** The package version comes from `package.json` and the Biome version from the preset's `$schema`, so a version-tracking pass doesn't touch `bin/`.
- **A new or renamed preset needs a `MENU` entry** in `bin/init.js`. `check:init` fails without one.
- **The written config stays minimal.** Any setting in it overrides the preset, so add one only when a project's layout can't work without it.
- **The plan is the contract.** `buildPlan` decides everything, the user confirms it, and `apply` only carries it out. The install runs first, so a failure leaves no config behind.

## What `check:presets` enforces

It compares the presets and README with `audit/rule-metadata.json`, which holds each rule's category, default severity, recommended flag, domains, the domains that recommend it, and example languages **for the pinned release**. It reads repo files only: no network, no Biome binary.

- **Coverage:** every rule in the release is listed in `react-strict`, active via recommended, or out of scope.
- **Listed-rule scope:** every listed rule has an in-scope language **or** an in-scope domain.
- **Category placement and rule existence:** these catch graduated, renamed, and removed rules after a bump.
- **Redundancy, parity, and the deprecated field:** no redundant entries; strict and balanced list the same rule set, in both the parent and `-stable` pairs; no `recommended` field.
- **Pinned-target consistency:** every `$schema`, and every Biome version the README names, equals the snapshot's version.
- **README inventory:** every published rule, category, and relaxation count, and the Configurations table, must match the presets. Every backticked `no…`/`use…` name in the README must be a rule `react-strict` lists. Counts are read from specific phrases (see that section of the script), so rewording a sentence that carries a count fails the check.

Scope is defined by the constants at the top of `scripts/check-presets.ts`:

- **In scope:** js, ts, css, scss, html, json, jsonc, and yaml rules, plus the `react`, `next`, `reactNative`, `test`, and `project` domains.
- **Out of scope:** GraphQL- and Markdown-only rules, and rules that serve only Vue, Solid, Qwik, Svelte, or Astro.

A rule the metadata can't place goes in `audit/rule-exclusions.json`, which is hand-edited: each entry has a `direction` (`in`/`out`) and a reason. The check rejects redundant or contradicted entries.

When you change `scripts/check-presets.ts`, keep two properties the spec requires: it reports each problem by name instead of throwing, and it fails when a matcher finds nothing to compare.

## Conventions the checks don't enforce

- A new rule goes into **both** `react-strict` and `react-balanced` at `warn`. Balanced may relax a stylistic, noisy, or broadly firing rule to `info` or `off`. Each relaxation gets a row, with its reason, in the README's balanced table. Nothing compares those rows, or the README's Defaults tables, with the presets, so check them by hand.
- Add `options` only to override an upstream default, never to restate one.
- Rules that do nothing until the consumer configures them (`noRestricted*` and similar) are listed as a bare severity string with no `options`, at the same severity in both presets.
- Settings outside rule options keep Biome's default unless that default damages files the presets process. Don't write a default out either: `formatter.bracketSpacing: true` is the documented default, but written out it adds spaces inside YAML lists. A protective setting goes in the shared block and in the README's Defaults section; `markdown.parser.frontmatter: true` is the only one so far.
- What a rule reports (its languages, its false positives, whether a dependency gates it) is measured by running it on fixtures under the pinned release, never inferred from docs or sibling rules. Those measurements drive balanced relaxations and changeset caveats.

## Biome target vs. installed binary

The presets **target** the version in their `$schema` URLs. Dependabot routinely moves the installed `@biomejs/biome` ahead of it. This "split state" is expected, and it's what triggers a version-tracking pass. While it lasts:

- `check:rule-metadata` and `check:init` fetch the pinned release with `pnpm dlx`, so `pnpm run check` needs network access.
- `biome explain` describes the installed binary. For the pinned release, read `.rules.<name>` in `audit/rule-metadata.json`.
- Biome prints a harmless "configuration schema version does not match" notice.

## Version-tracking pass (Biome upgrade)

Plan the pass as an OpenSpec change named `upgrade-biome-<x-y-z>`. Before starting, read `openspec/specs/linter-rule-coverage/spec.md`, the authority behind most of this file. The newest `openspec/changes/archive/*-upgrade-biome-*` is the worked example. The target is npm's `latest` dist-tag, and a pass that spans several releases diffs each release in turn.

1. Bump the `@biomejs/biome` range and run `pnpm install`.
2. Preview `pnpm exec biome migrate` (no `--write`) on scratch copies of the presets and `biome.json`. Record each proposed rewrite as adopted or declined, and apply the adopted ones by hand.
3. Advance `$schema` in the four hand-maintained presets and `biome.json`, and update the README's version references. Then run `pnpm sync-stable`.
4. Run `pnpm sync-rule-metadata`. The `audit/rule-metadata.json` diff is the list of added, graduated, renamed, and removed rules. The script sweeps whichever release `dist/biome.recommended.json` pins, fetching it if it isn't installed, so pinning an intermediate release in a scratch copy gives you that release's snapshot.
5. Work through `pnpm run check:presets`:
   - list in-scope additions in both parents;
   - relocate graduated rules, keeping each preset's severity;
   - migrate renamed rules and drop removed ones;
   - add ledger entries only for rules the metadata can't place.
6. Audit what the schema diff can't show: new options on listed rules, new settings outside rule options, and behavior changes in the release notes. Formatter, parser, and recommended-rule changes reach every preset, even ones whose rule lists don't move.
7. Update the README, then run `pnpm exec biome check --write`, `pnpm sync-stable`, `pnpm sync-chart`, and `pnpm run check`. Then write the changeset.

## Changesets, commits, CI

- **Size the changeset by published impact:**
  - `minor` when a preset's rule list changes (a rule added, removed, renamed, or re-leveled), when a setting outside the rule lists changes and Biome then formats, parses, or reports any file differently, or when `init` asks, accepts, writes, or installs something different;
  - `patch` when only the `$schema` target moves, such a setting changes with no effect on any file, only `README.md` changes, or `init` is only fixed to match its spec;
  - **none** when none of `dist/*.json`, `bin/`, and `README.md` changes.
- **Write the changeset by hand** as `.changeset/<change-name>.md`, with front matter `"@dvashim/biome-config": minor`. `pnpm changeset` is interactive, and with `"commit": true` it commits on its own. The body becomes the published CHANGELOG entry, so follow the newest entry's structure. A Biome bump lists what consumers inherit under **Inherited from Biome**, which the README promises.
- **Commit messages** follow Conventional Commits: `feat: target Biome 2.6.6 and add 70 nursery rules`, `chore(openspec): archive upgrade-biome-2-6-6 and sync its spec`, `build(deps-dev): …`, `docs: …`.
- **CI:** PRs to `main` run `pnpm ci` and `pnpm run check`. On push to `main`, `release.yml` re-runs the check, and `changesets/action` opens the Version Packages PR or publishes to npm.
  - `pnpm ci` is a real pnpm command, not a typo for `npm ci`.
  - Node comes from `.node-version`, which holds the major version only. Keep it aligned with `engines`.

## OpenSpec

Non-trivial work is planned as an OpenSpec change under `openspec/changes/<name>/`, using the `spec-driven` schema: `proposal.md` → delta `specs/` → `design.md` → `tasks.md`. Archive it with the `openspec-archive-change` skill, or with `openspec archive <name> --yes` where the skill isn't installed. Either way the delta is merged into `openspec/specs/` and the change moves to `openspec/changes/archive/<date>-<name>/`.

- `openspec` is a globally installed CLI, not a devDependency.
- A `MODIFIED` requirement replaces the whole block, so repeat every existing scenario under its exact header. `openspec validate <name> --strict` reports a missing one.

There are two standing specs:

- `linter-rule-coverage`: preset contents, upgrade reconciliation, README sync, and changeset sizing.
- `dev-tooling-currency`: dev dependencies, pnpm, and the OpenSpec CLI track the latest stable release, and a major bump reconciles its integration points (for example, CI actions pinned to a major version). Its requirement to regenerate OpenSpec skills is outdated: the repo no longer carries them (removed in `8d6e2b1`).

Decisions are recorded in `design.md`; intents and ADRs are discontinued. Archives are never rewritten, so those made under the retired `intent-first` schema still carry `intent.md`, `adr.md`, and dead links. Don't copy that layout.
