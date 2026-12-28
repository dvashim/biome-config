# Design

## Context

See `proposal.md` for the motivation. All measurements ran under Biome 2.6.12, the pinned
release, on `[x, y]` and `{ k: 1 }` style fixtures.

Biome's YAML formatter has three states, and only two can be written down:

| `bracketSpacing` | List | Map |
|---|---|---|
| unset | `[x, y]` | `{ k: 1 }` |
| `true` | `[ x, y ]` | `{ k: 1 }` |
| `false` | `[x, y]` | `{k: 1}` |

`yaml.formatter.bracketSpacing` inherits the root value. The schema says so: "When neither
is set, mappings have spaces and sequences do not." In every other language the presets
format, `true` and unset give the same output.

The setting predates YAML support. When Biome 2.6 added it, the upgrade pass recorded that
"the global formatter settings apply" to YAML
(`openspec/changes/archive/2026-10-23-upgrade-biome-2-6-2/design.md`) and did not notice
that this one is not neutral there. Biome 2.6.2, 2.6.6, 2.6.10, and 2.6.11 format lists the
same way as 2.6.12.

## Goals / Non-Goals

**Goals:**

- YAML formatted with any preset matches Biome's own default.
- No other language's output changes.

**Non-Goals:**

- Removing the other shared settings that restate a default (decision 2).
- Accepting maps without spaces, such as `{k: 1}`. Biome's default reports them too.

## Decisions

### 1. Remove the root setting instead of adding a YAML one

No YAML setting gives the default style while the root says `true`:

| Alternative | Result |
|---|---|
| `yaml.formatter.bracketSpacing: false` | maps become `{k: 1}` |
| `yaml.formatter.bracketSpacing: null` | no effect; the root value still applies |
| `overrides` for `*.yaml` and `*.yml` | rejected without a run: the same `true` or `false`, so the same two styles |
| `yaml.formatter.enabled: false` | YAML is no longer formatted at all |

Removing the key is also what the standing requirement asks for, since it only restates a
default.

### 2. Only `bracketSpacing` goes

Each shared `formatter` key was removed on its own and the output compared across YAML, TS,
TSX, JSON, GraphQL, CSS, SCSS, Markdown, HTML, Vue, Svelte, and Astro samples. Biome does not
format the last four by default, so the comparison turned `html.formatter.enabled` on:

| Key | Output changes without it |
|---|---|
| `bracketSpacing` | YAML lists, in YAML files and in Markdown |
| `indentStyle` | yes, because Biome's default is tabs |
| `lineEnding`, `indentWidth` | only in a project whose `.editorconfig` sets another value |
| the other six | none seen |

The last two rows do restate defaults, but none of them causes a wrong report, and removing
`lineEnding` or `indentWidth` would let a consumer's `.editorconfig` take over. That is a
different decision with a different effect on consumers, so it stays out of this fix.

### 3. The release is a `minor`

Files that pass today can fail after the update, and the reverse. The sizing rules did not
cover this, so the delta adds a requirement that applies the existing principle, size by
what consumers see, to shared settings. Rejected: `patch`, because a patch update should not
turn a passing CI run red.

### 4. No new check

`check:presets` compares the presets with rule metadata, which says nothing about formatter
settings. A check that bans this one key would guard against one known mistake and no
other. The new scenario and the line in `CLAUDE.md` record the reason instead.

## Risks / Trade-offs

- [Projects that already ran `biome check --write` have `[ a, b ]`, which now fails] → The
  changeset says to run `biome check --write` once.
- [A consumer wants `[ a, b ]`] → `"formatter": { "bracketSpacing": true }` in their own
  `biome.json` restores it. The changeset names it.
- [A later Biome release changes its default] → The presets follow it, which is what the
  standing requirement intends. The upgrade pass already audits changed defaults.

## Migration Plan

Release as a `minor`. To roll back, put the key in the four hand-maintained presets again
and run `pnpm sync-stable`.
