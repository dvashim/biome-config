# Design

## Context

See `proposal.md` for the six layouts. All six were reproduced on 2026-12-28. These facts,
measured the same day with Biome 2.6.12, shape the fixes:

| Setup | Result |
|---|---|
| `pnpm add -w` with a `workspaces` field and no `pnpm-workspace.yaml` | `ERR_PNPM_NOT_IN_WORKSPACE` |
| Yarn 4 package without its own Biome: `yarn biome`, or a script that calls `biome` | Not found |
| The same package: `yarn run -T biome`, on Yarn 3.8.7 and 4.19.0 | Runs the root's Biome |
| `yarn run -T` on Yarn 2.4.3 | Accepted |
| bun and Yarn 1 packages without their own Biome | Both find the root's Biome |
| Yarn 4 with `nodeLinker: pnpm` | The presets load |
| Subfolder config that extends `"//"`, without `root` | Biome accepts it as nested |
| Subfolder config in a gitignored folder | Biome does not read it |
| Package config with `"root": false` added beside `vcs.root` | Loads from the root |

## Goals / Non-Goals

**Goals:**

- `init` never prints "Done." for a setup it can tell will not work without saying so.

**Non-Goals:**

- Editing configs or packages other than the project's own.
- Comparing version ranges. An exact mismatch is reported, not resolved.

## Decisions

### 1. Two separate workspace signals

`-w` depends on `pnpm-workspace.yaml` alone, and Yarn 1's `-W` on the `workspaces` field
alone. Either still marks a workspace root when `init` looks for parent folders.

### 2. Plug'n'Play is refused, not noted

No config makes the presets load there, so writing one only helps after the linker
changes. The linker is read the way Yarn finds it: `YARN_NODE_LINKER`, then `.yarnrc.yml`
from the project's folder upwards, then the one in the home folder. A lockfile identifies
the Yarn generation where `packageManager` does not. When neither does, `init` proceeds.

*Alternative: a note.* Rejected, because "Done." would still be wrong.

### 3. Configs below the project are found by walking the folders

The walk skips `node_modules`, folders whose name starts with a dot, and plain folder
names listed in the project's `.gitignore`. That covers build output without
reimplementing Git's patterns. A pattern it does not understand can cost a superfluous
note, never a wrong change.

*Alternative: `git ls-files`.* It follows every pattern, but the README promises that the
install command is the only command `init` runs.

### 4. `yarn run -T` only where it is needed

Scripts keep calling `biome` unless the presets are reused under Yarn 2 or later. `-T`
runs the executable from the workspace root, which is where the reused presets are.

## Risks / Trade-offs

- [The walk could be slow in a very large repository] → It reads folder entries only and
  skips the folders that are usually largest.
- [A range such as `^2.6.0` that resolves to the right version is reported as different]
  → The installed version is compared where there is one. The note asks for a check and
  changes nothing.
