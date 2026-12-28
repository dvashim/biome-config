# Tasks

## 1. Layouts that should work

- [x] 1.1 Pass `-w` only beside a `pnpm-workspace.yaml`, and `-W` only with a `workspaces`
  field. Verify with a `check:init` case that fails before the fix.
- [x] 1.2 Ignore a parent folder's `package.json` that does not parse. Verify with a
  `check:init` case that fails before the fix, and that the project's own broken file is
  still refused.
- [x] 1.3 Run Biome through the workspace root in scripts and in the suggested command when
  Yarn 2 or later reuses the root's presets. Verify with a `check:init` case that fails
  before the fix, and with a real Yarn 4 workspace.

## 2. Layouts to refuse or explain

- [x] 2.1 Refuse Yarn Plug'n'Play, reading the linker as in design decision 2. Verify with a
  `check:init` case for the refusal and for each place the linker can be set.
- [x] 2.2 Name subfolder configs that will stop Biome. Verify with a `check:init` case that
  Biome stops at exactly the configs that are named.
- [x] 2.3 Name a Biome that differs from the reused presets' version, or is missing. Verify
  with a `check:init` case for both, and that a matching Biome gets no note.

## 3. Documentation and integration

- [x] 3.1 Update the README's Yarn note and `.changeset/add-init-command.md`. Verify with
  `pnpm run check:presets` and `pnpm changeset status`.
- [x] 3.2 Run `pnpm exec biome check --write` and `pnpm run check`. Verify that both pass
  and that `dist/*.json`, `audit/`, and `assets/` are unchanged.
