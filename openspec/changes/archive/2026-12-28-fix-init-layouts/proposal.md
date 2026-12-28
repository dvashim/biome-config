# Proposal

## Why

A review of the new `init` command found six project layouts it handles wrongly. In two
it stops when it should work. In the other four it prints "Done." and leaves a setup in
which Biome does not start, or may not. The command has not been released yet, so this is
the moment to fix them.

## What Changes

- **pnpm without a `pnpm-workspace.yaml`:** `init` no longer passes `-w` because
  `package.json` has a `workspaces` field. pnpm rejects `-w` there.
- **A broken `package.json` above the project:** it no longer stops `init`. Only the
  project's own file has to parse.
- **Yarn 2 or later, reusing presets from a parent folder:** the scripts and the suggested
  command run Biome through the workspace root, because Yarn does not offer a package the
  executables of its parents.
- **Yarn Plug'n'Play:** `init` refuses before it changes anything and names the setting
  that makes the presets load.
- **Package configs below the project:** the plan names each one that will make Biome stop
  until it sets `"root": false`.
- **A Biome that does not match reused presets:** the plan says so, whether the package
  has another version or no Biome is installed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `config-installer`: three requirements added, for refusing Plug'n'Play, for naming
  problems `init` leaves to the user, and for scripts that can find Biome. The first two
  fixes restore behavior that is already specified.

## Impact

- `bin/init.js` and `scripts/check-init.ts`.
- `README.md`: the Yarn note says that `init` checks for Plug'n'Play.
- `.changeset/add-init-command.md`: gains a line. `init` is unreleased, so no separate
  changeset is needed.
- No preset, `CLAUDE.md`, or workflow change.
