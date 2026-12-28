# Proposal

## Why

Every preset makes `biome check` fail on YAML files that write lists the usual way, such
as `branches: [main]`. The presets set `formatter.bracketSpacing: true`, which looks like
Biome's default but is not the same as leaving it unset: in YAML, the explicit value adds
spaces inside lists. A project cannot undo this from its own config without also losing
the spaces inside maps.

## What Changes

- **`formatter.bracketSpacing` leaves all six presets.** YAML lists are then formatted as
  `[a, b]` and maps as `{ a: 1 }`, which is Biome's default. The same applies to YAML in
  Markdown front matter and code blocks. Other languages keep their output.
- **The README's Defaults section no longer lists the setting.**
- **The rule against restating a default gets a scenario for this case**, where writing the
  default out changes the result.
- **Changes to a shared setting get a release size.** The sizing rules cover rule lists,
  the `$schema` target, the README, and the installer, but not a setting such as this one.
- **Projects that already reformatted their YAML see the reverse report once.** Lists
  written as `[ a, b ]` fail `biome check` until `biome check --write` runs. The changeset
  says so.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `linter-rule-coverage`: the requirement that presets keep Biome's defaults gains a
  scenario, and a new requirement sizes releases that change a shared setting.

## Impact

- `dist/*.json`: the four hand-maintained presets, and the two `-stable` variants through
  `pnpm sync-stable`.
- `README.md`: one row of the Formatter defaults table.
- `CLAUDE.md`: the changeset sizes and the note on settings outside rule options.
- `.changeset/fix-yaml-bracket-spacing.md`: a `minor`.
- No rule list, `$schema` target, `bin/`, `scripts/`, or `audit/` change.
