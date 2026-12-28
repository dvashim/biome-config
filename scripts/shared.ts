import { execFile } from 'node:child_process'
import { readFile, realpath } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { delimiter, dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'

/** The repository root, which every path the scripts name is relative to. */
export const root = resolve(import.meta.dirname, '..')

export const SNAPSHOT = 'audit/rule-metadata.json'

/** Where the version the presets target is read from. */
const TARGET_SOURCE = 'dist/biome.recommended.json'

/** The installed `@biomejs/biome` package. */
export const INSTALLED_BIOME = resolve(root, 'node_modules/@biomejs/biome')

export type RuleMetadata = {
  category: string
  defaultSeverity: string
  recommended: boolean
  domains: string[]
  languages: string[]
  /** The domains that turn the rule on when set to `recommended`, if any do. */
  recommendedBy?: string[]
}

export type Snapshot = {
  biomeVersion: string
  rules: Record<string, RuleMetadata>
}

export type RuleValue = string | { level?: string; options?: unknown }
export type Preset = {
  $schema?: string
  assist?: { actions?: Record<string, unknown> }
  linter?: {
    domains?: Record<string, string>
    rules?: Record<string, unknown>
  }
}

export type Entry = { rule: string; category: string; value: RuleValue }

/** The recommended set never activates nursery, whatever `biome explain` reports. */
export const NURSERY = 'nursery'

export type Command = [command: string, ...args: string[]]

const execFileAsync = promisify(execFile)

export function readText(path: string): Promise<string> {
  return readFile(resolve(root, path), 'utf8')
}

export async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readText(path)) as T
}

/** Flattens `linter.rules` into entries, skipping `domains` and `preset`. */
export function entriesOf(preset: Preset): Entry[] {
  const out: Entry[] = []
  for (const [category, value] of Object.entries(preset.linter?.rules ?? {})) {
    if (category === 'domains' || typeof value !== 'object' || value === null) {
      continue
    }
    for (const [rule, setting] of Object.entries(
      value as Record<string, RuleValue>
    )) {
      out.push({ rule, category, value: setting })
    }
  }
  return out
}

export function levelOf(value: RuleValue): string | undefined {
  return typeof value === 'string' ? value : value.level
}

/**
 * Whether the recommended set activates the rule: recommended, domain-free, and
 * outside `nursery`. `biome explain` reports some nursery rules as recommended
 * — 11 of 119 in 2.5.14 — but the recommended set never activates nursery. Every
 * check and the chart ask this one question, so they share one answer: when
 * Coverage asked it without the category, three of the six rules 2.5.14 added
 * would have passed unlisted, active in no preset.
 */
export function activeViaRecommended(meta: RuleMetadata): boolean {
  return (
    meta.recommended && meta.domains.length === 0 && meta.category !== NURSERY
  )
}

/** The Biome version a `$schema` URL pins. */
export function pinnedVersion(schema: string | undefined): string | undefined {
  return schema?.match(/schemas\/([^/]+)\/schema\.json/)?.[1]
}

/** Runs a command from the repository root, with `input` on its stdin if given. */
export async function run(
  [command, ...args]: Command,
  input?: string
): Promise<string> {
  const running = execFileAsync(command, args, {
    cwd: root,
    maxBuffer: 32 * 1024 * 1024,
  })
  if (input !== undefined) {
    // A command that fails before reading its input breaks the pipe. Its exit
    // status and stderr are the error to report, and `running` rejects with them.
    running.child.stdin?.on('error', () => {})
    running.child.stdin?.end(input)
  }
  return (await running).stdout
}

/**
 * The executable of a `@biomejs/biome` package: its platform binary, or the
 * package's own `bin/biome` where no platform binary runs. That script starts
 * Node only to spawn the platform binary, which makes a call about five times
 * slower, and a sweep makes one call per rule.
 */
export async function biomeExecutable(packageDir: string): Promise<string> {
  // pnpm links the platform packages beside the package's real location.
  const realDir = await realpath(packageDir)
  const require = createRequire(join(realDir, 'package.json'))
  const platform = `@biomejs/cli-${process.platform}-${process.arch}`
  const file = process.platform === 'win32' ? 'biome.exe' : 'biome'
  for (const name of [platform, `${platform}-musl`]) {
    try {
      const binary = require.resolve(`${name}/${file}`)
      await run([binary, '--version'])
      return binary
    } catch {
      // Not installed, or built against the other libc.
    }
  }
  return join(realDir, 'bin/biome')
}

export function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

/** The version the presets target, parsed from their pinned `$schema` URL. */
export async function readTargetVersion(): Promise<string> {
  const { $schema } = await readJson<{ $schema?: string }>(TARGET_SOURCE)
  const version = pinnedVersion($schema)
  if (!version) {
    fail(`could not parse a Biome version from ${TARGET_SOURCE}: ${$schema}`)
  }
  return version
}

/**
 * What a run uses, and how it was obtained, as its output reports it.
 * `packageDir` is that release's own package, where one is at hand.
 */
export type Binary = {
  argv: Command
  source: 'override' | 'installed' | 'fetched'
  packageDir?: string | undefined
}

/**
 * The Biome release the presets pin, never merely the one installed. Rule
 * metadata and the presets themselves are only valid for that release. It is
 * resolved in order:
 *
 * 1. `override`, the command `sync-rule-metadata` takes as `--biome`, kept for
 *    bootstrap and back-fill, e.g. `--biome "pnpm dlx @biomejs/biome@2.5.9"` —
 *    honoured only when it reports the pinned version;
 * 2. the installed binary, when it is that release, which needs no network;
 * 3. otherwise the release itself, fetched with `pnpm dlx`.
 *
 * The split state an automated bump leaves behind is therefore verified rather
 * than skipped, and a release that cannot be obtained fails the run, naming
 * `purpose`, instead of letting it pass unverified.
 */
export async function resolveBiome(
  target: string,
  purpose: string,
  override?: string
): Promise<Binary> {
  const installed =
    (await packageVersion(INSTALLED_BIOME)) === target
      ? INSTALLED_BIOME
      : undefined

  if (override !== undefined) {
    const argv = parseCommand(override)
    const version = await versionOf(argv, `could not run --biome "${override}"`)
    if (version !== target) {
      fail(
        `--biome runs Biome ${version}, but the presets pin ${target}, `
          + `the only release that can ${purpose}.`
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
  const context = `could not obtain Biome ${version} to ${purpose}`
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
export function reason(error: unknown): string {
  const { message, stderr, stdout } = error as {
    message?: string
    stderr?: string
    stdout?: string
  }
  return stderr?.trim() || stdout?.trim() || message || String(error)
}

/** Runs `fn` over `items` with a bounded number of concurrent invocations. */
export async function mapWithLimit<T, R>(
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
