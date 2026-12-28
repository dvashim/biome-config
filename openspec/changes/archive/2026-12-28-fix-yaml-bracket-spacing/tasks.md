# Tasks

## 1. Presets

- [x] 1.1 Before editing, format one fixture per language (YAML, TS, TSX, JSON, GraphQL,
  CSS, SCSS, HTML, and Markdown with YAML front matter and a YAML code block) with each of
  the six presets and keep the output. Verify that `biome check` reports `a: [x, y]` under
  all six.
- [x] 1.2 Remove `formatter.bracketSpacing` from the four hand-maintained presets, then run
  `pnpm exec biome check --write` and `pnpm sync-stable`. Verify with a parsed-JSON
  comparison against `HEAD` that this key is the only difference in all six files.
- [x] 1.3 Format the fixtures again. Verify that a YAML file holding `a: [x, y]` and
  `b: { k: 1 }` passes `biome check` under all six presets, and that the only output that
  changed is YAML lists, in the YAML and Markdown fixtures.
- [x] 1.4 Verify the changeset's opt-out: with `"formatter": { "bracketSpacing": true }` in
  a project's own `biome.json`, lists are formatted as `[ x, y ]`.

## 2. Documentation and release

- [x] 2.1 Remove the `bracketSpacing` row from the README's Formatter defaults table.
  Verify that the table's remaining rows match the presets' `formatter` block, and that
  `pnpm run check:presets` passes.
- [x] 2.2 Update `CLAUDE.md`: the note on settings outside rule options says that writing
  out a documented default can change the output, with `bracketSpacing` in YAML as the
  example, and the changeset sizes cover shared settings. Verify both against the spec
  delta.
- [x] 2.3 Write `.changeset/fix-yaml-bracket-spacing.md` by hand as a `minor`. It names the
  setting, the files affected, the one-time `biome check --write`, and the opt-out. Verify
  with `pnpm changeset status`.

## 3. Integration

- [x] 3.1 Run `pnpm run check` and `openspec validate fix-yaml-bracket-spacing --strict`.
  Verify that both pass and that `bin/`, `scripts/`, `audit/`, and `assets/` are unchanged.
