#!/usr/bin/env node
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  biomeExecutable,
  INSTALLED_BIOME,
  readJson,
  readText,
  root,
  run,
} from './shared.ts'

const PAIRS = [
  ['dist/biome.react-strict.json', 'dist/biome.react-strict-stable.json'],
  ['dist/biome.react-balanced.json', 'dist/biome.react-balanced-stable.json'],
] as const

function addSectionBreaks(text: string): string {
  const lines = text.split('\n')
  const out: string[] = []
  for (const line of lines) {
    if (
      /^ {2}"[^"]+":/.test(line)
      && out.length > 0
      && out.at(-1) !== ''
      && out.at(-1) !== '{'
    ) {
      out.push('')
    }
    out.push(line)
  }
  return out.join('\n')
}

type BiomeConfig = {
  linter?: { rules?: { nursery?: unknown } }
}

const { values: options } = parseArgs({
  options: { check: { default: false, type: 'boolean' } },
})
const biome = await biomeExecutable(INSTALLED_BIOME)

async function deriveStable(source: string, target: string): Promise<string> {
  const config = await readJson<BiomeConfig>(source)
  delete config.linter?.rules?.nursery
  const formatted = await run(
    [biome, 'format', `--stdin-file-path=${target}`],
    `${JSON.stringify(config, null, 2)}\n`
  )
  return addSectionBreaks(formatted)
}

let drift = false

for (const [source, target] of PAIRS) {
  const expected = await deriveStable(source, target)
  if (!options.check) {
    await writeFile(resolve(root, target), expected)
    console.log(`wrote ${target}`)
  } else if ((await readText(target)) !== expected) {
    console.error(`drift: ${target} is out of sync with ${source}`)
    drift = true
  }
}

if (drift) {
  console.error('\nRun `pnpm sync-stable` to regenerate.')
  process.exit(1)
}
