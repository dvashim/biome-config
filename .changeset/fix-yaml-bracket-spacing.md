---
"@dvashim/biome-config": minor
---

Stop reporting YAML lists written as `[a, b]`

- **YAML now follows Biome's default style:** `[a, b]` for lists and `{ a: 1 }` for maps. All six presets set `formatter.bracketSpacing: true`, which added spaces inside lists, so `biome check` failed on lines such as `branches: [main]`. The presets no longer set it.
- **If your YAML was already formatted with these presets, run `biome check --write` once.** Lists written as `[ a, b ]` are now reported, in YAML files and in the front matter and YAML code blocks of Markdown files.
- **To keep `[ a, b ]`,** add `"formatter": { "bracketSpacing": true }` to your own `biome.json`.
- **Maps without spaces, such as `{a: 1}`, are still reported,** because Biome's default puts spaces there.

No other language is formatted differently, and no rule changes.
