# Spec Delta

## MODIFIED Requirements

### Requirement: Version-tracking passes release according to their published impact

A Biome version-tracking pass, and any other change, SHALL create a Changesets
release when it edits the consumer-facing published surface — any `dist/*.json`
preset, the published installer, or `README.md` — and SHALL NOT create a changeset
when it edits only dev dependencies (including the `@biomejs/biome` devDependency
range), the root `biome.json`, planning artifacts, or OpenSpec-generated tooling
assets while leaving that surface unchanged. When such a
release only advances the pinned `$schema` target to a newer stable Biome
version and makes no preset rule-list change, it SHALL be a `patch`. When the
release also changes a preset rule list — adding, removing, renaming, or
re-leveling a rule in `react-strict` or `react-balanced` — it SHALL be a
`minor`, because the diagnostics consumers receive change. When a release edits
`README.md` alone — correcting published prose or a published count with no
preset rule-list change and no advance of the pinned `$schema` target — it SHALL
be a `patch`, because `README.md` reaches consumers through the npm package page
whether or not it is named in the package's `files` list.

#### Scenario: Newer-release bump ships as a patch

- **WHEN** a pass advances the `$schema` URLs in the six `dist/*.json` presets
  (together with `biome.json` and `README.md`) to a newer stable Biome version and
  makes no change to the preset rule lists
- **THEN** a `patch` changeset is created that names the new target version

#### Scenario: Rule-list change ships as a minor

- **WHEN** a pass adds, removes, renames, or changes the severity of a rule in
  `dist/biome.react-strict.json` or `dist/biome.react-balanced.json`
- **THEN** a `minor` changeset is created that names the affected rules, even when
  the same pass also advances the `$schema` target

#### Scenario: Dev-only or no-op pass creates no changeset

- **WHEN** a pass leaves every `dist/*.json` preset, the published installer, and
  `README.md` unchanged — for example it confirms the presets already target the npm `latest` Biome release, or
  it only bumps dev dependencies or regenerates tooling assets
- **THEN** no changeset is created and no release is published

#### Scenario: Documentation-only correction ships as a patch

- **WHEN** a change edits `README.md` without changing any preset rule list and
  without advancing the pinned `$schema` target — for example correcting a
  published rule count that drifted from the presets
- **THEN** a `patch` changeset is created that names what the correction fixes

## ADDED Requirements

### Requirement: Installer changes are sized by what users see

A release that changes the installer SHALL be a `minor` when it changes what the
installer asks, accepts, writes, or installs, and a `patch` when it only corrects
behavior that did not match the `config-installer` capability. A Biome version the
installer picks up from the presets SHALL NOT count as an installer change. When a
release also changes presets, the larger of the two sizes applies.

#### Scenario: Installer feature ships as a minor

- **WHEN** a change adds an option to the installer and no preset changes
- **THEN** a `minor` changeset is created that describes the option

#### Scenario: Installer fix ships as a patch

- **WHEN** a change only makes the installer behave as already specified, and no preset
  changes
- **THEN** a `patch` changeset is created that names the corrected behavior

#### Scenario: Presets move to a new Biome release

- **WHEN** a pass advances the presets' `$schema` target, so the installer installs the
  newer Biome, and changes neither the installer's code nor a rule list
- **THEN** the release stays a `patch`
