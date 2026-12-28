# Proposal

## Why

Adopting a preset takes several manual steps: choose one of six, install two
packages at matching versions, and write `biome.json` by hand. The obvious
shortcut undoes the preset. `biome init` writes its own tabs, double quotes, and
`vcs.enabled: false`, and once `extends` is added to that file, those settings
override the preset without any warning.

## What Changes

- **New `init` command.** `npx @dvashim/biome-config@latest init` shows a menu of
  the six presets, installs the presets and Biome, and writes `biome.json`. In a
  project that depends on React it preselects `react-balanced`, otherwise
  `recommended`, as the README advises.
- **Shipped in this package.** The command reads its own version and the Biome
  version to install from the package it runs from, so a Biome upgrade adds
  nothing else to keep in step.
- **A minimal config.** The file holds `$schema`, `extends`, and only the settings
  the project's layout needs in order to load: `"root": false` in a monorepo
  package, and a `vcs` setting where Biome would not find an ignore file.
- **Existing configs are never merged.** The command offers to replace the file, or
  keeps it and prints the lines to add.
- **Usable without a terminal.** Options answer every question, so CI and coding
  agents can run it.
- **Optional scripts.** It offers to add the README's `check`, `fix`, and `format`
  scripts to `package.json`, and never overwrites a script that exists.
- **New `check:init`.** It runs the command for every preset and loads the result
  in the pinned Biome release.
- **Changeset rule amended.** Today only a change to `dist/*.json` or `README.md`
  may be released, so a fix to the installer could never reach users.
- **README and `CLAUDE.md`.** The README leads its installation section with the
  command, and explains that a subfolder of a Git repository also needs a `vcs`
  setting, which it does not say today.

Not included: migrating from ESLint or Prettier, editor setup, Git hooks, and an
`npm create` package.

## Capabilities

### New Capabilities

- `config-installer`: the `init` command, covering what it asks, what it installs
  and writes, how it treats existing files, and how the build verifies it.

### Modified Capabilities

- `linter-rule-coverage`: *Version-tracking passes release according to their
  published impact* counts the installer as part of the published surface. Added:
  *Installer changes are sized by what users see*.

## Impact

- **New files:** `bin/` (the command) and `scripts/check-init.ts`.
- **`package.json`:** gains `bin`, `bin` in `files`, and the `check:init` script.
  `exports` and the empty runtime dependency list do not change.
- **`tsconfig.json`:** also type-checks the JavaScript in `bin/`.
- **`scripts/`:** the code that finds the pinned Biome release moves from
  `sync-rule-metadata.ts` to `shared.ts`, because `check:init` needs it too.
- **Docs:** `README.md` and `CLAUDE.md`.
- **CI:** no workflow edit, because `pnpm run check` picks up every `check:*` script.
- **Consumers:** additive, so a `minor` release. No preset changes. The package now
  contains code that runs a package manager, which supply-chain scanners such as
  Socket may report.
