# Spec Delta

## MODIFIED Requirements

### Requirement: The presets keep Biome's default for a setting unless that default damages files

The presets SHALL leave a setting outside the rule options at Biome's default
unless that default damages files the presets have Biome process under the
workflow the README documents. They SHALL NOT set one to restate its default or to
tune output to taste. A setting adopted to protect files SHALL be set identically
in all six presets and SHALL be named in the README's Defaults section.

#### Scenario: New setting's default is harmless

- **WHEN** a release adds a setting whose default damages no file the presets have
  Biome process
- **THEN** no preset sets it, and the presets inherit Biome's default, including
  any later change to it

#### Scenario: New setting's default damages files

- **WHEN** a release adds a setting whose default damages files under the README's
  workflow — for example `biome check --write` turning Markdown front matter into
  a heading
- **THEN** all six presets set the protective value in the block they share, and
  the README's Defaults section names it

#### Scenario: Biome's default comes to match a protective setting

- **WHEN** a release changes a setting's default to the value the presets set to
  protect files
- **THEN** the setting is removed from all six presets and from the README's
  Defaults section

#### Scenario: Setting preferred for style is not adopted

- **WHEN** a setting's default is harmless but differs from a maintainer's taste
- **THEN** no preset sets it

#### Scenario: Writing out the documented default changes the output

- **WHEN** a setting's documented default, written out, makes Biome format a file
  differently than it does with the setting unset — for example
  `formatter.bracketSpacing: true`, which adds spaces inside YAML lists
- **THEN** no preset sets it, and the README's Defaults section does not list it

## ADDED Requirements

### Requirement: Shared setting changes are sized by their effect on consumers' files

A release that adds, removes, or changes a preset setting outside the rule lists SHALL
be a `minor` when Biome then formats, parses, or reports any file differently, and a
`patch` when it does not. The `$schema` target SHALL NOT count as such a setting. When a
release also makes changes sized by another requirement, the largest size applies.

#### Scenario: Setting change alters formatting

- **WHEN** a change removes a setting from the presets and some files that passed
  `biome check` now fail it, or the reverse
- **THEN** a `minor` changeset is created that names the setting, the files affected, and
  what consumers have to run

#### Scenario: Setting change alters nothing

- **WHEN** a change removes a setting whose value matches what Biome does without it, for
  every language the presets format
- **THEN** a `patch` changeset is created that names the setting
