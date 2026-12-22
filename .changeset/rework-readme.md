---
"@dvashim/biome-config": patch
---

Rework the README and correct its setup instructions

- **Documentation only.** No preset changed, so the diagnostics you receive stay the same.
- **Migrating from ESLint.** `biome migrate eslint` adds `"preset": "none"` to your `biome.json`, which turns off the recommended rules every preset builds on. The README now tells you to delete that line. If you followed the old steps, check your config for it.
- **Migrating from Prettier.** `biome migrate prettier` writes every formatter option, so it overrides the preset's formatting. The README now presents it as optional.
- **Monorepos.** A nested config needs `"root": false`. The README left it out, and Biome stops with `Found a nested root configuration` without it.
- **Excluding files.** Your own `files.includes` replaces the preset's list, so with a React preset keep `"!!**/dist"` in it.
- **Installing.** The commands now save exact versions, as Biome recommends. Update Biome and this package together, because the presets can fail to load in a Biome version they weren't written for.
- **New answers.** How to make warnings fail CI, and what to do when Biome can't find an ignore file or reports an unknown key.
- **Assist table.** It listed `actions.recommended: true`. The presets set `actions.preset: "recommended"`, the field that replaced it.
- **Diagram.** The Configurations section now has a Sankey diagram of the rule sets that feed each preset.
- **Easier to scan.** Long reference tables are collapsed, and the rule descriptions no longer repeat release history.
