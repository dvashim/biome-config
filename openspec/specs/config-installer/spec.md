# config-installer Specification

## Purpose

Lets a project adopt one of the published presets with a single command that
chooses the preset, installs matching versions, and writes a config that loads.

## Requirements

### Requirement: The package provides an init command

The package SHALL provide an `init` command that runs through npm, pnpm, yarn, or
bun without the package being installed first. Providing it SHALL NOT add a runtime
dependency for projects that only extend a preset.

#### Scenario: Run in a project that has no presets yet

- **WHEN** a user runs `npx @dvashim/biome-config@latest init` in a project folder
- **THEN** the command starts and asks which preset to use

#### Scenario: Presets installed without the command

- **WHEN** a project installs the package only to extend a preset
- **THEN** no further package is installed on its behalf

#### Scenario: No command given

- **WHEN** the executable runs without a command, or with `--help`
- **THEN** it prints its usage, exits successfully, and changes nothing

#### Scenario: Unknown command, option, or preset

- **WHEN** the executable receives a command, option, or preset name it does not know
- **THEN** it names the unknown value, exits with a failure status, and changes nothing

#### Scenario: Folder without a package.json

- **WHEN** `init` runs in a folder that has no `package.json`
- **THEN** it says to run it from the project's folder, exits with a failure status,
  and changes nothing

### Requirement: The menu offers every published preset

`init` SHALL offer every preset the package publishes, once each, with a short
description. It SHALL preselect `react-balanced` when the project's `package.json`
lists `react` as a dependency of any kind, and `recommended` otherwise.

#### Scenario: React project

- **WHEN** `init` runs in a project whose `package.json` lists `react`
- **THEN** `react-balanced` is preselected and every other preset can still be chosen

#### Scenario: Project without React

- **WHEN** `init` runs in a project whose `package.json` does not list `react`
- **THEN** `recommended` is preselected

#### Scenario: A preset is published but not offered

- **WHEN** `package.json` exports a preset that the menu does not offer, or the menu
  offers one that is not exported
- **THEN** the repository's checks fail and name the preset

### Requirement: Nothing changes before the user confirms the plan

`init` SHALL show every file it will write and every command it will run before it
makes any change, and SHALL proceed only once the user confirms.

#### Scenario: User confirms

- **WHEN** the user confirms the plan
- **THEN** `init` makes the listed changes and no others

#### Scenario: User declines or cancels

- **WHEN** the user declines the plan, or presses Ctrl+C or Escape at any question
- **THEN** `init` exits with a failure status, the project is unchanged, and the
  terminal is left in its normal state

### Requirement: Every question can be answered by an option

`init` SHALL accept `--preset <name>`, `--yes` to accept every default, `--force` to
replace an existing config, `--no-install`, and `--no-scripts`. It SHALL NOT wait for
input when it is not attached to a terminal.

#### Scenario: Fully specified run

- **WHEN** `init --preset react-strict --yes` runs without a terminal
- **THEN** it completes without asking anything and extends `react-strict`

#### Scenario: Defaults accepted without naming a preset

- **WHEN** `init --yes` runs without `--preset`
- **THEN** it uses the preset it would have preselected and names it in its output

#### Scenario: A question has no answer and there is no terminal

- **WHEN** `init` runs without a terminal and without `--yes`
- **THEN** it names the options that would answer its questions, exits with a failure
  status, and changes nothing

### Requirement: The written config holds only what the project needs

The config `init` writes SHALL contain `$schema`, `extends` with the chosen preset,
and only the settings the project's layout requires for that config to load and to follow
the repository's ignore rules. It SHALL NOT contain any other setting, because a setting
in the project's file overrides the preset.

#### Scenario: Ordinary project

- **WHEN** `init` runs at the root of a Git repository with no other Biome config
- **THEN** `biome.json` contains `$schema` and `extends` and nothing else

#### Scenario: Preset formatting is in effect

- **WHEN** a file is formatted with the config `init` wrote
- **THEN** the result follows the preset's formatter settings

### Requirement: The config accounts for where Git ignore rules are

The presets make Biome stop when it finds no ignore file for the project folder.
`init` SHALL detect this and add the `vcs` setting that lets the config load. It
SHALL keep Git's ignore rules in effect whenever the project is inside a Git
repository.

#### Scenario: Project in a subfolder of a Git repository

- **WHEN** a parent folder is the root of the Git repository, whether or not the project
  folder has its own `.gitignore`
- **THEN** the config sets `vcs.root` to that folder, and Biome skips the files that
  either the repository or the project ignores

#### Scenario: No Git repository and no .gitignore

- **WHEN** neither the project folder nor any parent belongs to a Git repository, and
  the folder has no `.gitignore` or an empty one
- **THEN** `init` offers to set `vcs.enabled` to `false`, and `--yes` accepts it

#### Scenario: User keeps the Git integration on

- **WHEN** the user declines to turn the Git integration off
- **THEN** the config carries no `vcs` setting, and `init` says that Biome will stop
  with an error until the folder has a Git repository or a `.gitignore`

### Requirement: Packages in a monorepo get a nested config

`init` SHALL add `"root": false` when a parent folder within the same repository holds
a Biome config. It SHALL reuse the presets installed in a parent folder instead of
installing them again.

#### Scenario: Parent folder has a config

- **WHEN** `init` runs in a package and a parent folder in the repository has a Biome
  config
- **THEN** the written config contains `"root": false`, and running Biome from the
  repository root reports no nested root configuration

#### Scenario: Presets are installed at the repository root

- **WHEN** the presets already resolve from a parent folder's `node_modules`
- **THEN** `init` installs nothing, and `$schema` names the Biome version those
  installed presets target

#### Scenario: Config outside the repository

- **WHEN** the only other Biome config is in a folder above the repository
- **THEN** `init` ignores it and writes no `root` setting

### Requirement: The presets and Biome are installed at matching versions

`init` SHALL install, as exact development dependencies, the version of the package it
runs from and the Biome version that package's presets target.

#### Scenario: Install in a new project

- **WHEN** `init` installs the packages
- **THEN** `package.json` lists `@dvashim/biome-config` and `@biomejs/biome` under
  `devDependencies` at exact versions, and the installed Biome loads the chosen preset

#### Scenario: Another Biome version is already installed

- **WHEN** the project lists a different `@biomejs/biome` version
- **THEN** the plan shows the change from the current version to the new one

#### Scenario: Installation fails

- **WHEN** the package manager exits with a failure status
- **THEN** `init` writes no config and no scripts, prints the command that failed, and
  exits with a failure status

#### Scenario: Installation is skipped

- **WHEN** `--no-install` is given
- **THEN** `init` runs no package manager, writes the config, and prints the install
  command

### Requirement: The project's own package manager is used

`init` SHALL install with the package manager the project uses. It SHALL take this
from the `packageManager` field, then from the nearest lockfile in the repository, then
from the package manager that launched it, and SHALL use npm when none of these tells.

#### Scenario: Launched with npx in a pnpm project

- **WHEN** a project with a `pnpm-lock.yaml` runs the command through `npx`
- **THEN** the packages are installed with pnpm

#### Scenario: Workspace root

- **WHEN** `init` runs at the root of a workspace whose package manager requires an
  explicit option to add a dependency there
- **THEN** the install command includes that option and succeeds

### Requirement: An existing config is replaced whole or left alone

When the project folder already holds a Biome config under any file name Biome reads,
`init` SHALL offer to replace it or to keep it, and SHALL NOT merge settings into it.
Replacing SHALL reuse the existing file name.

#### Scenario: User replaces the config

- **WHEN** the project has a `biome.jsonc` and the user chooses to replace it
- **THEN** `biome.jsonc` holds the new config and no second config file is created

#### Scenario: User keeps the config

- **WHEN** the user chooses to keep the existing config
- **THEN** the file is unchanged, and `init` prints the `$schema` and `extends` lines
  to add and says that settings already in the file override the preset

#### Scenario: Existing config without a terminal

- **WHEN** `init --yes` runs without `--force` in a project that has a config
- **THEN** it exits with a failure status, names the file and `--force`, and changes
  nothing

#### Scenario: Several configs in one folder

- **WHEN** the project folder holds more than one Biome config
- **THEN** `init` names them all, exits with a failure status, and changes nothing

### Requirement: Scripts are offered and never overwritten

`init` SHALL offer to add `check`, `fix`, and `format` scripts to `package.json`. It
SHALL leave an existing script of the same name as it is, and SHALL preserve the
file's other content and its indentation.

#### Scenario: Project without these scripts

- **WHEN** the user accepts the scripts
- **THEN** `package.json` gains `check`, `fix`, and `format`, and nothing else in the
  file changes apart from the installed packages

#### Scenario: A script name is taken

- **WHEN** `package.json` already has a `check` script
- **THEN** that script is unchanged, the missing ones are added, and `init` says which
  one it skipped

#### Scenario: Scripts are declined

- **WHEN** the user declines the scripts or passes `--no-scripts`
- **THEN** `init` adds none

### Requirement: The build verifies the command for every preset

The repository's checks SHALL run `init` for every published preset and SHALL fail,
naming the preset, when Biome cannot load the config it wrote. They SHALL use the Biome
release the presets target, whichever version is installed.

#### Scenario: A preset's config does not load

- **WHEN** the config written for a preset makes Biome report a configuration error
- **THEN** the check fails, naming the preset and quoting Biome's error

#### Scenario: Installed Biome is ahead of the presets

- **WHEN** the repository's installed `@biomejs/biome` is newer than the version the
  presets target
- **THEN** the check runs against the targeted release and its result does not depend
  on the installed one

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
