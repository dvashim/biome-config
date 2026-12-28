# Spec Delta

## ADDED Requirements

### Requirement: Projects that cannot load the presets are refused

Biome cannot resolve the presets under Yarn's Plug'n'Play, which has no `node_modules`.
`init` SHALL refuse a project that uses Yarn 2 or later without a `nodeLinker` setting
that creates one.

#### Scenario: Yarn 2 or later with the default linker

- **WHEN** `init` runs in a project that uses Yarn 2 or later and sets no `nodeLinker`
- **THEN** it says to set `nodeLinker: node-modules` in `.yarnrc.yml`, exits with a
  failure status, and changes nothing

#### Scenario: Yarn 2 or later with a node_modules folder

- **WHEN** the project, a parent folder, or the environment sets the linker to
  `node-modules` or `pnpm`
- **THEN** `init` proceeds

### Requirement: The plan names problems that init leaves to the user

`init` SHALL say in its plan when Biome will not run as configured for a reason outside
the files it writes, and SHALL name what to change. It SHALL NOT change those files or
packages itself.

#### Scenario: A package below the project has its own root config

- **WHEN** `init` runs in a folder whose subfolders hold a Biome config that is not marked
  as nested
- **THEN** the plan names each such config and says to add `"root": false` to it

#### Scenario: Configs that do not stop Biome

- **WHEN** a config in a subfolder has `"root": false`, extends `"//"`, or is in a folder
  the project's `.gitignore` names
- **THEN** the plan does not mention it

#### Scenario: Reused presets and another Biome version

- **WHEN** the presets are reused from a parent folder and the package uses a different
  Biome version from the one they target
- **THEN** the plan names both versions

#### Scenario: Reused presets and no Biome

- **WHEN** the presets are reused from a parent folder and no Biome is installed for the
  package
- **THEN** the plan says so and names the version to install

### Requirement: Scripts and suggested commands can find Biome

The scripts `init` adds and the command it suggests SHALL run the Biome that belongs to
the presets it configured, including when that Biome is installed in a parent folder.

#### Scenario: Yarn 2 or later reuses the root's presets

- **WHEN** `init` runs in a package of a Yarn 2 or later workspace whose root has the
  presets and Biome
- **THEN** the added scripts and the suggested command run Biome from the workspace root

#### Scenario: Biome is installed in the project

- **WHEN** `init` installs Biome in the project itself
- **THEN** the added scripts call `biome` directly
