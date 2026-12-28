---
"@dvashim/biome-config": minor
---

Add an `init` command that sets up a project with a preset chosen from a menu

- **Run `npx @dvashim/biome-config@latest init` in your project's folder.** It asks which preset you want, installs it with the Biome release it targets, and writes `biome.json`. It can also add `check`, `fix`, and `format` scripts to `package.json`. It shows the full plan first and changes nothing until you confirm.
- **It uses what your project already has.**
  - It suggests `react-balanced` if your project depends on React, and `recommended` otherwise.
  - It installs with your project's package manager: npm, pnpm, yarn, or bun.
  - In a monorepo package, it adds `"root": false` and reuses presets installed in a parent folder.
  - In a subfolder of a Git repository, it sets `vcs.root`, without which the presets don't load or don't follow the repository's ignore rules.
- **It says what it can't set up for you.** The plan names package configs that need `"root": false` before Biome starts, and a package's own Biome version if it doesn't match the presets. Under Yarn's Plug'n'Play, `init` stops before changing anything.
- **It never merges into an existing Biome config.** You can replace the file, or keep it and get the lines to add.
- **It works without a terminal.** `--yes`, `--preset`, `--force`, `--no-install`, and `--no-scripts` answer the questions in CI and for coding agents.
- **The README now covers two setups that don't load on their own:** a project in a subfolder of a Git repository, which needs `vcs.root`, and Yarn's Plug'n'Play, which needs `nodeLinker: node-modules`.

No preset changes, and the package still has no runtime dependencies. If you don't use `init`, nothing is different.
