import { execFile } from 'node:child_process'
import { readFile, realpath } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

/** The repository root, which every path the scripts name is relative to. */
export const root = resolve(import.meta.dirname, '..')

export const SNAPSHOT = 'audit/rule-metadata.json'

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
