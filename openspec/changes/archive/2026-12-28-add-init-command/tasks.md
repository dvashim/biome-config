# Tasks

## 1. Package and tooling setup

- [x] 1.1 Add `bin/biome-config.js` with a shebang, argument parsing, usage text, and the
  errors for an unknown command, option, or preset; add `bin` and `files` entries to
  `package.json`. Verify that no command and `--help` exit 0, an unknown option exits
  non-zero, `check:publint` passes, and `pnpm pack` lists `bin/`.
- [x] 1.2 Extend `tsconfig.json` with `bin`, `allowJs`, and `checkJs`. Verify that
  `pnpm run check:types` passes, and that it fails on a deliberate type error in `bin/`.
- [x] 1.3 Move `resolveBiome` and what it needs from `scripts/sync-rule-metadata.ts` to
  `scripts/shared.ts`, keeping `--biome` working. Verify that
  `pnpm run check:rule-metadata` passes and `audit/rule-metadata.json` is unchanged.
- [x] 1.4 Create `scripts/check-init.ts` and the `check:init` script with a helper that
  builds a temporary project holding the package, runs the command, and reports each
  problem by name. Its first case covers the exit codes from 1.1. Verify that it runs as
  part of `pnpm run check`.

## 2. Plan and config

- [x] 2.1 Read the preset list from the package's exports and the versions from
  `package.json` and `dist/`, and compare the menu with the exports in `check:init`.
  Verify that the check names a preset removed from the menu.
- [x] 2.2 Build the plan and the minimal config, and write it with `--preset`, `--yes`,
  and `--no-install`. Verify in `check:init` that all six presets load in the pinned Biome
  and that formatting a sample file follows the preset.
- [x] 2.3 Add the Git handling from design decision 5. Verify each layout in `check:init`:
  repository root, subfolder with an ignored file, subfolder with its own `.gitignore`,
  `.gitignore` only, an empty `.gitignore`, and no Git at all.
- [x] 2.4 Add nested configs from design decision 6, including reuse of presets installed
  in a parent folder. Verify in `check:init` that Biome runs from the package and from the
  root, and that a config above the repository is ignored.
- [x] 2.5 Handle existing configs: replace in place, keep, and refuse without `--force`.
  Verify in `check:init` all four file names, a folder with two configs, and that each
  refusal leaves every file unchanged.

## 3. Installation and scripts

- [x] 3.1 Choose the package manager and build its install command as in design decision 7.
  Verify in `check:init` each signal and their order, and the workspace-root options,
  without running an install.
- [x] 3.2 Run the install before writing any file, and stop if it fails. Verify in
  `check:init`, with a stand-in command that fails, that no config or scripts are written.
- [x] 3.3 Add the `check`, `fix`, and `format` scripts, with `--no-scripts` to skip them.
  Verify in `check:init` that existing scripts, other content, and tab or space
  indentation survive.

## 4. Menu

- [x] 4.1 Write the list and yes/no prompts in `bin/prompt.js` on injectable streams.
  Verify in `check:init` with simulated keys: arrows and Enter, Escape, Ctrl+C, and that
  raw mode is always switched off.
- [x] 4.2 Connect the questions, the detected preselection, and the plan confirmation, and
  refuse to run without a terminal when a question is unanswered. Verify in `check:init`
  the preselection with and without `react`, that declining changes nothing, and that a run
  without a terminal exits non-zero and names the options.

## 5. Documentation and release

- [x] 5.1 Update `README.md`: lead Installation with the command, list its options, keep
  the manual steps, say what the command runs, and revise the "Plain JSON" bullet. Verify
  with `pnpm run check:presets`, and by following the section in an empty project.
- [x] 5.2 Correct the README's Git requirement in Requirements and in "Biome couldn't find
  an ignore file": a subfolder of a repository needs `vcs.root`. Verify the documented
  snippet in a scratch project.
- [x] 5.3 Update `CLAUDE.md`: `bin/`, `check:init`, the published surface in the changeset
  rules, and the statement that the repository's only code is four scripts. Verify that
  every command it names runs.
- [x] 5.4 Write `.changeset/add-init-command.md` as a `minor`. Verify with
  `pnpm changeset status`.

## 6. Integration checks

- [x] 6.1 Run the packed tarball in scratch projects with npm, pnpm, yarn, and bun, with
  real installs, and once through the menu in a real terminal. Verify that `biome check`
  loads the config in each, and record any manager that could not be tested.
- [x] 6.2 Run `pnpm exec biome check --write` and `pnpm run check`. Verify that both pass
  and that `dist/*.json`, `audit/`, and `assets/` are unchanged.

## Workflow follow-up

- Archive the change once it is merged, which creates the `config-installer` spec and
  updates `linter-rule-coverage`.
- After the release, run `npx @dvashim/biome-config@latest init` from the registry once.
