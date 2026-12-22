#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  biomeExecutable,
  type Command,
  INSTALLED_BIOME,
  pinnedVersion,
  type RuleMetadata,
  readJson,
  readText,
  root,
  run,
  SNAPSHOT,
  type Snapshot,
} from './shared.ts'

const TARGET_SOURCE = 'dist/biome.recommended.json'

/**
 * Keys that sit beside rules without being rules, at both levels the sweep
 * reads: the schema's `Rules` definition, whose other keys are the rule
 * categories, and each category's group, whose other keys are its rules. Any
 * other key is read as a category or a rule, so a non-rule key a later schema
 * adds fails the sweep by name rather than being silently swept or skipped.
 */
const NON_RULE_KEYS = new Set(['preset', 'recommended'])

const { values: options } = parseArgs({
  options: {
    biome: { type: 'string' },
    check: { default: false, type: 'boolean' },
  },
})

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

/** The version the presets target, parsed from their pinned `$schema` URL. */
async function readTargetVersion(): Promise<string> {
  const { $schema } = await readJson<{ $schema?: string }>(TARGET_SOURCE)
  const version = pinnedVersion($schema)
  if (!version) {
    fail(`could not parse a Biome version from ${TARGET_SOURCE}: ${$schema}`)
  }
  return version
}

/**
 * What a run sweeps with, and how it was obtained, as its output reports it.
 * `packageDir` is the swept release's own package, where one is at hand.
 */
type Binary = {
  argv: Command
  source: 'override' | 'installed' | 'fetched'
  packageDir?: string | undefined
}

/**
 * Biome ships no structured rule-metadata API: `biome explain` prints prose,
 * one rule per invocation, so the snapshot can only be read from a binary of
 * the release it describes. That is the release the presets pin, never merely
 * the one installed, and it is resolved in order:
 *
 * 1. `--biome <command>`, kept for bootstrap and back-fill, e.g.
 *    `--biome "pnpm dlx @biomejs/biome@2.5.9"` — honoured only when it reports
 *    the pinned version;
 * 2. the installed binary, when it is that release, which needs no network;
 * 3. otherwise the release itself, fetched with `pnpm dlx`.
 *
 * The split state an automated bump leaves behind is therefore verified rather
 * than skipped, and a release that cannot be obtained fails the run instead of
 * letting an unverified snapshot pass.
 */
async function resolveBiome(target: string, purpose: string): Promise<Binary> {
  const installed =
    (await packageVersion(INSTALLED_BIOME)) === target
      ? INSTALLED_BIOME
      : undefined

  if (options.biome !== undefined) {
    const argv = parseCommand(options.biome)
    const version = await versionOf(
      argv,
      `could not run --biome "${options.biome}"`
    )
    if (version !== target) {
      fail(
        `--biome runs Biome ${version}, but the presets pin ${target}; `
          + `${SNAPSHOT} describes only the pinned release.`
      )
    }
    return { argv, packageDir: installed, source: 'override' }
  }

  const packageDir = installed ?? (await fetchPackage(target, purpose))
  return {
    argv: [await biomeExecutable(packageDir)],
    source: installed ? 'installed' : 'fetched',
    packageDir,
  }
}

/**
 * The `@biomejs/biome` package of `version`, fetched and cached by `pnpm dlx`.
 * `dlx` runs a command with the fetched package's `.bin` directory on its PATH,
 * and `.bin` sits beside the `@biomejs` scope, which is how the package is found.
 * The PATH can also name this repository's own `.bin`, hence the version test.
 */
async function fetchPackage(version: string, purpose: string): Promise<string> {
  const context = `could not obtain Biome ${version} to ${purpose} ${SNAPSHOT}`
  let path: string
  try {
    path = await run([
      'pnpm',
      'dlx',
      `--package=@biomejs/biome@${version}`,
      'node',
      '-p',
      'process.env.PATH',
    ])
  } catch (error) {
    fail(`${context}:\n${reason(error)}`)
  }
  for (const bin of path.trim().split(delimiter)) {
    const packageDir = join(dirname(bin), '@biomejs/biome')
    if ((await packageVersion(packageDir)) === version) return packageDir
  }
  fail(`${context}: \`pnpm dlx\` did not provide it`)
}

/** The version of the package in `packageDir`, or `undefined` when none is there. */
async function packageVersion(packageDir: string): Promise<string | undefined> {
  try {
    const text = await readFile(join(packageDir, 'package.json'), 'utf8')
    return (JSON.parse(text) as { version: string }).version
  } catch {
    return undefined
  }
}

function parseCommand(text: string): Command {
  const [command, ...args] = text.trim().split(/\s+/)
  if (!command) fail('--biome was given an empty command')
  return [command.includes('/') ? resolve(root, command) : command, ...args]
}

/** The version `argv` reports; the run fails with `context` when it cannot say. */
async function versionOf(argv: Command, context: string): Promise<string> {
  let stdout: string
  try {
    stdout = await run([...argv, '--version'])
  } catch (error) {
    fail(`${context}:\n${reason(error)}`)
  }
  const version = stdout.match(/\d+\.\d+\.\d+/)?.[0]
  if (!version) fail(`${context}: no version in "${stdout.trim()}"`)
  return version
}

/** The most telling text an `execFile` rejection carries. */
function reason(error: unknown): string {
  const { message, stderr, stdout } = error as {
    message?: string
    stderr?: string
    stdout?: string
  }
  return stderr?.trim() || stdout?.trim() || message || String(error)
}

/**
 * The rule set for `version`, from the schema inside its package, or from the
 * published copy of the same document when a `--biome` command has no package.
 */
async function readRuleNames(
  version: string,
  packageDir: string | undefined
): Promise<string[]> {
  const text = packageDir
    ? await readFile(join(packageDir, 'configuration_schema.json'), 'utf8')
    : await fetchSchema(version)
  const defs = (JSON.parse(text) as SchemaDocument).$defs
  const categories = Object.entries(defs.Rules?.properties ?? {}).filter(
    ([key]) => !NON_RULE_KEYS.has(key)
  )
  if (categories.length === 0) {
    fail(`schema ${version} declares no rule categories under $defs.Rules`)
  }
  const names: string[] = []
  const empty: string[] = []
  for (const [category, node] of categories) {
    const rules = rulesUnder(node, defs)
    if (rules.length === 0) empty.push(category)
    names.push(...rules)
  }
  if (empty.length > 0) {
    fail(
      `schema ${version} declares rule categories with no rules the sweep can `
        + `read: ${empty.join(', ')}.\nA key under $defs.Rules that is not a `
        + 'category belongs in NON_RULE_KEYS; a category is never dropped.'
    )
  }
  return names.sort()
}

/** A JSON Schema node, as far as the category walk reads one. */
type SchemaNode = {
  $ref?: string
  anyOf?: SchemaNode[]
  oneOf?: SchemaNode[]
  properties?: Record<string, SchemaNode>
}

type SchemaDocument = { $defs: Record<string, SchemaNode | undefined> }

/**
 * The rules a category's schema node leads to. The schema declares a category
 * as `a11y: { anyOf: [{ $ref: SeverityOrA11y }, { type: "null" }] }`, and
 * `SeverityOrA11y` as `anyOf: [GroupPlainConfiguration, { $ref: A11y }]`, so the
 * walk follows `$ref`, `anyOf` and `oneOf` down to the definitions that carry
 * `properties` — the category's rule group. Reading the categories this way,
 * rather than from a list kept here, is what lets a category a later release
 * introduces reach the snapshot, and so the coverage check, at all.
 */
function rulesUnder(
  node: SchemaNode | undefined,
  defs: SchemaDocument['$defs'],
  seen = new Set<string>()
): string[] {
  if (node === undefined) return []
  if (node.$ref !== undefined) {
    const name = node.$ref.replace(/^#\/\$defs\//, '')
    if (seen.has(name)) return []
    seen.add(name)
    return rulesUnder(defs[name], defs, seen)
  }
  if (node.properties !== undefined) {
    return Object.keys(node.properties).filter((key) => !NON_RULE_KEYS.has(key))
  }
  return [...(node.anyOf ?? []), ...(node.oneOf ?? [])].flatMap((branch) =>
    rulesUnder(branch, defs, seen)
  )
}

async function fetchSchema(version: string): Promise<string> {
  const url = `https://biomejs.dev/schemas/${version}/schema.json`
  const response = await fetch(url)
  if (!response.ok) fail(`could not fetch ${url}: ${response.status}`)
  return response.text()
}

/**
 * Parses one `biome explain` report. Two shapes need care:
 *
 * - `- Name:` appears both in the summary (the rule) and under `Domains` (each
 *   domain), so domain lines are only collected after the `Domains` heading.
 * - The target languages come from the fenced examples, which is the only place
 *   Biome publishes them — the configuration schema carries none, and neither
 *   does the summary. A fence reads ```` ```<lang>[,<modifier>]* ````, e.g.
 *   `graphql,expect_diagnostic` or `ts,expect_diagnostic,file=invalid.ts`. The
 *   `options` modifier marks the rule's own options block rather than a sample
 *   in the rule's language, so those fences are skipped.
 * - An example is read by the fence that opens it. A Markdown rule's example
 *   opens with a longer fence (````` ````md `````) so that it can show fenced
 *   code; the shorter fences inside are the example's content, not examples of
 *   their own. Only a fence of the same character and at least the opening
 *   length, with nothing after it, closes the example.
 */
function parseExplain(report: string): RuleMetadata | undefined {
  let category: string | undefined
  let defaultSeverity: string | undefined
  let recommended = false
  const domains: string[] = []
  const recommendedBy: string[] = []
  const languages = new Set<string>()
  let inDomains = false
  let openFence: string | undefined

  for (const raw of report.split('\n')) {
    const line = raw.trim()
    if (line === 'Domains') inDomains = true
    else if (line === 'Description' || line === 'Examples') inDomains = false

    if (line === '- This rule is recommended') recommended = true

    const severity = line.match(/^- Default severity: (.+)$/)
    if (severity?.[1]) defaultSeverity = severity[1]

    const diagnostic = line.match(/^- Diagnostic category: lint\/([^/]+)\//)
    if (diagnostic?.[1]) category = diagnostic[1]

    const domain = line.match(/^- Name: (.+)$/)
    if (inDomains && domain?.[1]) domains.push(domain[1])
    if (line === '- The rule is recommended for this domain') {
      recommendedBy.push(...domains.slice(-1))
    }

    const [, fence, info = ''] = line.match(/^(`{3,}|~{3,})(.*)$/) ?? []
    if (openFence) {
      // A fence is a run of one character, so this tests character and length.
      if (fence?.startsWith(openFence) && !info.trim()) openFence = undefined
      continue
    }
    if (!fence) continue
    openFence = fence
    const [language, ...modifiers] = info.trim().replace(/\s.*/, '').split(',')
    if (language && /^[a-z]+$/.test(language) && !modifiers.includes('options'))
      languages.add(language)
  }

  // `languages` is empty for a rule whose only fenced block is its options
  // sample — a configuration-required rule such as `noRestrictedTypes` has no
  // code example to read a language from. That is recorded rather than treated
  // as a parse failure; classifying it is the check's job, not the sweep's.
  if (!category || !defaultSeverity) return undefined
  return {
    category,
    defaultSeverity,
    recommended,
    domains: domains.sort(),
    languages: [...languages].sort(),
    ...(recommendedBy.length > 0 && { recommendedBy: recommendedBy.sort() }),
  }
}

/** Runs `fn` over `items` with a bounded number of concurrent invocations. */
async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await fn(items[index] as T)
      }
    }
  )
  await Promise.all(workers)
  return results
}

async function sweep(biome: Binary, version: string): Promise<Snapshot> {
  const names = await readRuleNames(version, biome.packageDir)
  const limit = Math.max(1, Math.min(16, availableParallelism() - 2))

  const unread: string[] = []
  const reports = await mapWithLimit(names, limit, async (name) => {
    try {
      const report = parseExplain(await run([...biome.argv, 'explain', name]))
      if (!report)
        unread.push(`${name}: its report has no category or severity`)
      return report
    } catch (error) {
      unread.push(`${name}: ${reason(error).split('\n')[0]}`)
      return undefined
    }
  })

  if (unread.length > 0) {
    fail(
      `\`biome explain\` could not describe ${unread.length} of ${names.length} `
        + `rules:\n  ${unread.slice(0, 20).join('\n  ')}`
        + (unread.length > 20 ? `\n  …and ${unread.length - 20} more` : '')
    )
  }

  const rules: Record<string, RuleMetadata> = {}
  for (const [index, name] of names.entries()) {
    rules[name] = reports[index] as RuleMetadata
  }
  return { biomeVersion: version, rules }
}

/**
 * Biome's `useSortedKeys` assist orders keys by nesting level and by a
 * comparison that is not plain lexicographic (`noConstantBinaryExpressions`
 * sorts before `noConstEnum`). Rather than reimplement it, the naive JSON is
 * piped through Biome itself, so the file this writes is by construction the
 * file `biome check` accepts. The formatter is the swept binary, not whatever
 * is installed: `--check` compares bytes, so formatting with another version
 * would report that version's formatting differences as drift.
 */
async function serialize(snapshot: Snapshot, argv: Command): Promise<string> {
  let text = `${JSON.stringify(snapshot, null, 2)}\n`
  // One `--write` pass sorts the outer level and leaves the keys it moved
  // inside each rule for the next pass, so this runs to a fixpoint.
  for (let pass = 0; pass < 5; pass++) {
    const next = await run(
      [...argv, 'check', '--write', `--stdin-file-path=${SNAPSHOT}`],
      text
    )
    if (next === text) return text
    text = next
  }
  fail(`${SNAPSHOT} did not converge after 5 \`biome check --write\` passes`)
}

const target = await readTargetVersion()
const biome = await resolveBiome(
  target,
  options.check ? 'verify' : 'regenerate'
)
const swept = `Biome ${target} (${biome.source})`

const snapshot = await sweep(biome, target)
const serialized = await serialize(snapshot, biome.argv)
const ruleCount = Object.keys(snapshot.rules).length

if (options.check) {
  if ((await readText(SNAPSHOT)) !== serialized) {
    console.error(
      `drift: ${SNAPSHOT} does not match a fresh sweep of ${swept}.`
    )
    console.error('\nRun `pnpm sync-rule-metadata` to regenerate.')
    process.exit(1)
  }
  console.log(`${SNAPSHOT} matches ${swept} — ${ruleCount} rules`)
} else {
  await writeFile(resolve(root, SNAPSHOT), serialized)
  console.log(`wrote ${SNAPSHOT} — ${ruleCount} rules at ${swept}`)
}
