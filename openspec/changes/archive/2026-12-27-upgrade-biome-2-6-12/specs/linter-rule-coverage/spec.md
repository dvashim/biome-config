# Spec Delta

## MODIFIED Requirements

### Requirement: In-scope non-recommended rules are explicitly enabled

The `react-strict` and `react-balanced` presets SHALL explicitly enable every Biome linter rule that both (a) targets `js`, `ts`, `css`, `scss`, `html`, `json`, `jsonc`, or `yaml`, or belongs to the React, Next.js, React Native, `test`, or `project` domains, and (b) is not part of Biome's default `recommended` set of stable rules. Nursery rules are treated as in scope because `recommended: true` does not activate them.

Clause (a) is a **disjunction** and SHALL be evaluated as one: a rule qualifies
through its target language *or* through its domains. The domains named there are
not an exhaustive list of the domains the presets may carry — Biome declares
others, including `types`, `playwright`, `drizzle`, `tailwind`, `tanstackQuery`,
`turborepo`, `convex`, `biomePlugin`, and `github` — so a rule belonging only to
an unnamed domain is in scope whenever its target language qualifies, and SHALL
NOT be treated as out of scope on the strength of its domain alone.

SCSS is named in clause (a) in its own right. Biome tags SCSS examples separately
from CSS, so naming CSS alone would leave a rule documented only in SCSS neither in
scope nor excluded. Biome lints and formats `.scss` files for every consumer of the
presets, so such a rule SHALL be classified like a CSS rule.

YAML is named in clause (a) because Biome formats and lints `.yaml` and `.yml`
files for every consumer of the presets — workflow definitions and container and
workspace configuration among them — whatever framework the consumer uses.
Excluding YAML would withhold correctness rules, such as those reporting a
duplicate or empty map key, for files the presets already process. A rule
documented only in YAML SHALL therefore be classified like a rule in any other
language clause (a) names.

#### Scenario: Absent in-scope opt-in rule is added

- **WHEN** a Biome rule is in scope and is not enabled by `recommended: true`
- **THEN** it appears in both `dist/biome.react-strict.json` and `dist/biome.react-balanced.json` with an explicit severity

#### Scenario: Audit finds no in-scope gap

- **WHEN** the presets are diffed against the Biome rule set filtered to scope
- **THEN** no in-scope, non-recommended rule is missing from the explicit list

#### Scenario: Rule in an unnamed domain qualifies through its language

- **WHEN** a rule belongs only to a domain clause (a) does not name, and targets
  one of the languages clause (a) does name
- **THEN** it is in scope, and a scope check SHALL NOT flag it on the basis that
  its domain is unnamed

#### Scenario: Rule documented only in SCSS is in scope

- **WHEN** a non-recommended rule publishes examples only in SCSS and declares no
  domain
- **THEN** both presets list it with an explicit severity, and neither the
  coverage check nor the listed-rule scope check reports it

#### Scenario: Rule documented only in YAML is in scope

- **WHEN** a non-recommended rule publishes examples only in YAML and declares no
  domain
- **THEN** both presets list it with an explicit severity, and neither the
  coverage check nor the listed-rule scope check reports it

### Requirement: Renamed or removed rules are migrated on upgrade

When a Biome upgrade renames a listed rule, the presets SHALL replace the old name with the new name while preserving the assigned severity and options. When an upgrade removes a listed rule with no replacement, the presets SHALL drop it.

When an upgrade removes a listed rule in favour of another rule the presets already
list, the presets SHALL drop the removed entry and SHALL leave the other rule's
severity and options unchanged.

#### Scenario: Rule renamed across versions

- **WHEN** a listed rule was renamed in the target Biome version (e.g. `noMultiStr` → `noMultilineString`)
- **THEN** the preset lists the new name at the same severity the old name had

#### Scenario: Rule removed without replacement

- **WHEN** a listed rule no longer exists in the target version and has no successor
- **THEN** it is removed from both presets

#### Scenario: Rule removed in favour of one already listed

- **WHEN** a listed rule no longer exists in the target version, and Biome points
  its users to another rule the presets already list (e.g. `noArrayForEach`,
  removed in favour of `noForEach`)
- **THEN** its entry is removed from both presets, and the other rule keeps the
  severity and options each preset already gives it, even where the removed rule's
  severity was different
