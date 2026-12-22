---
description: Add a Biome linter rule to the react-strict and react-balanced presets
allowed-tools: Read, Edit, Write, Bash, Grep, Glob
---

Add a Biome linter rule to the presets, or change the severity of one they already list.

Parameters:

1. **Rule name** (required) — e.g. `useBaseline`, `noConsole`. If it is missing, ask for it and wait.
2. **Severity** (optional, default: `warn`) — one of: `warn`, `error`, `info`, `off`

Steps:

1. Look the rule up under `.rules.<name>` in `audit/rule-metadata.json`. Its `category` is where the rule goes. If the rule is not there, the pinned Biome release does not have it: say so and stop.

2. Edit `dist/biome.react-strict.json` and `dist/biome.react-balanced.json` only. The `-stable` presets are generated.
   - **Not listed yet:** add it to both, under its category. Balanced may relax it, following the conventions in `CLAUDE.md`.
   - **Already listed:** change its severity instead of adding a second entry. If balanced relaxes the rule, that is deliberate: keep the relaxation unless the user asked to change it.

3. Run `pnpm exec biome check --write` to sort the keys, then `pnpm sync-stable` and `pnpm sync-chart`.

4. Update the README: the counts, and a row with its reason in the balanced table for each relaxation. `pnpm run check:presets` names every count that is out of date.

5. Write a `minor` changeset by hand in `.changeset/`, as `CLAUDE.md` describes.

6. Run `pnpm run check`, then report which files changed.
