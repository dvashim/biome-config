# Design

## Context

See `proposal.md` for motivation. The package is JSON published as-is, with no build
step and no runtime dependencies, and its only code is the TypeScript in `scripts/`,
which is not published.

These facts were measured on 2026-12-28 with Biome 2.6.12, Node 26.15.1, pnpm 12.31.0,
and TypeScript 7.1.2:

| Setup | Result |
|---|---|
| A `.ts` entry point under `node_modules` | Node refuses it: `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` |
| JavaScript with JSDoc types under `checkJs` | `tsc` reports type errors |
| `biome init` output with `extends` added | Tabs and double quotes, so the preset is overridden |
| `$schema` and `extends` only | The preset's formatting applies |
| No `.git`, no `.gitignore`, or an empty `.gitignore` | Biome stops: it finds no ignore file |
| Root of a Git repository or worktree, no `.gitignore` | Loads |
| Subfolder of a Git repository, no `.gitignore` of its own | Biome stops: it finds no ignore file |
| The same subfolder with `"vcs": { "root": ".." }` beside `extends` | Loads, and the repository's ignore rules apply |
| A subfolder with its own `.gitignore`, no `vcs.root` | Loads, but the repository's ignore rules do not apply |
| The same subfolder with `vcs.root` set | Both sets of ignore rules apply |
| Nested config with `"root": false` in a repository | Loads from the package and from the root |
| `biome.json`, `biome.jsonc`, `.biome.json`, `.biome.jsonc` | Biome reads all four |
| `pnpm add` at a workspace root, with and without `-w` | Both succeed on pnpm 12 |
| `init` through `npx`, `pnpm dlx`, `yarn dlx`, and `bunx`, with the package served from a local registry | Each installs with its own manager, and the config loads |
| yarn 4.19.0 installing a preset version released a day earlier | yarn refuses: the version is quarantined |
| yarn 4.19.0 in its default Plug'n'Play mode | Biome cannot resolve the preset in `extends` |

## Goals / Non-Goals

**Goals:**

- A Biome version-tracking pass needs no installer edit.
- The logic that decides what to write is separate from the terminal and the file
  system, so the check can exercise it directly.

**Non-Goals:**

- A general prompt library. The command needs one list and one yes/no question.
- Editing JSONC. Nothing here parses or rewrites a config that already exists.
- Yarn Plug'n'Play, which has no `node_modules` for `extends` to resolve from. Biome
  cannot load the presets there however they are installed, so the README asks for
  `nodeLinker: node-modules`.

## Decisions

### 1. The command ships in `@dvashim/biome-config`

`npx @dvashim/biome-config@latest init` runs the package's only `bin` entry. It reads
its version from its own `package.json` and the Biome version from the `$schema` in its
own `dist/`, so both are right by construction.

*Alternative: `@dvashim/create-biome-config`*, which gives `npm create
@dvashim/biome-config`. It would need its version kept in step with every preset
release and would turn the repository into a workspace. Changesets then tags releases
`name@version` instead of `v<version>`, and `release.yml` looks for the latter to decide
whether a version is out. A thin wrapper can still be added later.

### 2. Plain JavaScript with JSDoc types, in `bin/`

Node does not strip types under `node_modules`, so published TypeScript would need a
build step. `tsconfig.json` gains `bin` in `include`, plus `allowJs` and `checkJs`, so
`check:types` covers it as strictly as `scripts/`.

- `bin/biome-config.js`: the entry point, which parses arguments with `util.parseArgs`.
- `bin/init.js`: gathers facts about the project, builds a plan, and applies it.
- `bin/prompt.js`: the list and the yes/no question.

### 3. Prompts use `node:readline`

`@clack/prompts` would put itself and its dependencies into every consumer's
`node_modules` for a command most run once. `readline.emitKeypressEvents` in raw mode is
enough for arrow keys, Enter, Escape, and Ctrl+C. The prompts take their input and
output streams as arguments, so the check can feed them keypresses without a terminal.
Raw mode is switched off in a `finally`, so a cancelled run leaves the terminal usable.

### 4. Gather, plan, confirm, apply

A pure function turns the project's facts and the user's answers into a plan: config
text, install command, scripts, and notes. The confirmation screen prints that plan, and
applying it runs in this order:

1. install the packages;
2. write the config;
3. add the scripts, re-reading `package.json` because the install has changed it.

Installing first means that a failure leaves no config pointing at missing presets.

### 5. Git handling follows what Biome looks for

Checked in this order:

1. The package gets a nested config: no `vcs` setting.
2. The folder is itself the root of a repository or worktree: no `vcs` setting.
3. A parent folder is the repository's root: `"vcs": { "root": "<relative path>" }`, even
   when the folder has its own `.gitignore`. The config would load without it, but Biome
   would then skip the repository's rules.
4. There is no repository, and the folder has a non-empty `.gitignore`: no `vcs` setting.
5. Otherwise: offer `"vcs": { "enabled": false }`.

*Alternative for 3: turn Git off.* Rejected, because Biome would then check build output
and other ignored files.

### 6. The search for parent configs stops at the repository

A parent config counts only up to the Git root, or up to the workspace root where there
is no Git. A stray config in a home folder must not turn a standalone project into a
nested one.

### 7. Package manager: the project's own signals first

The order is `packageManager`, then the nearest lockfile up to the repository root, then
`npm_config_user_agent`, then npm. The launcher comes third because `npx` is often run in
a pnpm or yarn project.

| Manager | Command |
|---|---|
| npm | `npm install -D -E …` |
| pnpm | `pnpm add -D -E …`, plus `-w` beside a `pnpm-workspace.yaml` |
| yarn | `yarn add -D -E …`, plus `-W` for yarn 1 at a workspace root |
| bun | `bun add -D -E …` |

On Windows these are `.cmd` files, which Node only starts through a shell. Every argument
is a fixed string or a version read from this package, so no user input reaches it.

### 8. `check:init` uses the pinned Biome release

For each preset exported by `package.json`, the check creates a temporary Git repository,
copies in `package.json`, `dist/`, and `bin/` as the installed package, runs the command
with `--yes --no-install`, and runs Biome on a small source file. It also covers the layouts
in decision 5, the four config names, the refusals, and the prompts. The menu is compared
with the exports, counting an alias as the preset it points to.

Dependabot moves the installed Biome ahead of the presets, and a newer release may have
dropped a rule they name. The check therefore uses `resolveBiome`, which moves from
`sync-rule-metadata.ts` to `shared.ts`: the installed binary when it is the pinned
release, otherwise a fetched one. It needs the network only in that second case.

### 9. No command prints the usage

`npx @dvashim/biome-config` alone changes nothing, which leaves room for other commands.

## Risks / Trade-offs

- [`npx biome-config` runs an unrelated package of that name on npm] → The README and the
  usage text always show the scoped name with `@latest`, which also avoids a stale `npx`
  cache.
- [Package managers can hold back new releases. After installing a day-old version,
  pnpm 12 added a `minimumReleaseAgeExclude` entry to `pnpm-workspace.yaml` on its own, in
  single quotes that `biome check` then reports. yarn 4 refused the version] → The install
  output is shown as it is, a failed install writes nothing and prints the command to run
  later, and the README says why this happens.
- [Supply-chain scanners may report that the package runs commands] → It has no install
  scripts, and it runs only the command shown in the confirmed plan. The README says so.
- [Replacing a config discards the user's settings] → Replacing is never the default, and
  `--yes` refuses without `--force`.
- [Our own prompts may misbehave in an unusual terminal] → Every question has an option.
- [The command cannot be tried from npm before its first release] → It was run from a
  packed tarball and from a local registry, which cover the published file list and the
  `bin` entry.
- [Starting the package manager on Windows is untested, because CI and development run on
  Linux and macOS] → A failed start is reported like any failed install, and
  `--no-install` avoids it.

## Migration Plan

The change is additive and ships as a `minor`. To roll back, release a version without
`bin`: the configs it wrote are ordinary files and keep working.
