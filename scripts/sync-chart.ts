#!/usr/bin/env node
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import {
  activeViaRecommended,
  entriesOf,
  levelOf,
  NURSERY,
  type Preset,
  readJson,
  readText,
  root,
  SNAPSHOT,
  type Snapshot,
} from './shared.ts'

const CHART = 'assets/presets.svg'

/** The rule sets on the left, in the order the presets add them. */
const SETS = [
  { id: 'recommended', name: 'Recommended', unit: 'rules' },
  { id: 'react', name: 'React', unit: 'rules' },
  { id: 'optional', name: 'Optional', unit: 'rules' },
  { id: 'nursery', name: 'Nursery', unit: 'experimental' },
] as const
type SetId = (typeof SETS)[number]['id']

const WIDTH = 800
const MARGIN = 24
const TOP = 96
/** Height per rule. Both sides share it, so a stream never changes width. */
const SCALE = 0.15
const NODE_WIDTH = 10
const SETS_LEFT = 150
const SET_GAP = 58
const PRESETS_LEFT = 596
const PRESET_GAP = 14

/**
 * Colors are GitHub's own for text and surfaces. The three stream colors stay
 * distinct under color blindness on both surfaces, so check any replacement.
 */
const STYLE = `
text { font: 14px -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif; fill: #1f2328 }
.title { font-size: 18px; font-weight: 600 }
.name { font-weight: 600 }
.note { font-size: 13px; fill: #59636e }
.card { fill: #ffffff; stroke: #d1d9e0 }
.recommended, .react { color: #257de0 }
.optional { color: #00b894 }
.nursery { color: #f47230 }
.stream { fill: none; stroke: currentColor; stroke-opacity: 0.38 }
.node { fill: currentColor }
@media (prefers-color-scheme: dark) {
  text { fill: #f0f6fc }
  .note { fill: #9198a1 }
  .card { fill: #0d1117; stroke: #3d444d }
  .recommended, .react { color: #338ced }
  .optional { color: #00a888 }
  .nursery { color: #e76624 }
  .stream { stroke-opacity: 0.42 }
}
`

const { values: options } = parseArgs({
  options: { check: { default: false, type: 'boolean' } },
})
const { biomeVersion, rules } = await readJson<Snapshot>(SNAPSHOT)

/**
 * The rules a preset turns on by itself. Biome also turns on the recommended
 * rules of the frameworks it finds in a consumer's dependencies, which the
 * chart's footnote says.
 */
function rulesOn(preset: Preset): Set<string> {
  const domains = Object.keys(preset.linter?.domains ?? {})
  const on = new Set<string>()
  for (const [name, rule] of Object.entries(rules)) {
    const viaDomain =
      rule.category !== NURSERY
      && rule.recommendedBy?.some((domain) => domains.includes(domain))
    if (viaDomain || activeViaRecommended(rule)) on.add(name)
  }
  for (const { rule, value } of entriesOf(preset)) {
    if (levelOf(value) === 'off') on.delete(rule)
    else on.add(rule)
  }
  return on
}

function setOf(name: string): SetId {
  const rule = rules[name]
  if (!rule) throw new Error(`${SNAPSHOT} has no rule named ${name}`)
  if (rule.category === NURSERY) return 'nursery'
  if (activeViaRecommended(rule)) return 'recommended'
  return rule.recommendedBy?.includes('react') ? 'react' : 'optional'
}

/** Every published preset, from lenient to strict. */
async function readPresets() {
  const { exports } = await readJson<{ exports: Record<string, string> }>(
    'package.json'
  )
  const presets = await Promise.all(
    Array.from(new Set(Object.values(exports)), async (path) => {
      const preset = await readJson<Preset>(path)
      return {
        listed: entriesOf(preset).map(({ rule }) => rule),
        name: path.replace(/^.*\/biome\.|\.json$/g, ''),
        on: rulesOn(preset),
      }
    })
  )
  return presets.sort((a, b) => a.on.size - b.on.size)
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

/** A node, or a preset's share of one, as tall as the rules it stands for. */
function node(set: SetId, x: number, y: number, size: number): string {
  return `<rect class="node ${set}" x="${x}" y="${round(y)}" width="${NODE_WIDTH}" height="${round(size * SCALE)}"/>`
}

/**
 * A stream from a set's node to a preset's, as wide as the rules it carries.
 * Presets share rules, so the streams that leave a set start on top of each
 * other instead of dividing its node between them.
 */
function stream(set: SetId, from: number, to: number, size: number): string {
  const width = size * SCALE
  const start = SETS_LEFT + NODE_WIDTH
  const middle = (start + PRESETS_LEFT) / 2
  const [y1, y2] = [round(from + width / 2), round(to + width / 2)]
  return `<path class="stream ${set}" d="M${start} ${y1}C${middle} ${y1} ${middle} ${y2} ${PRESETS_LEFT} ${y2}" stroke-width="${round(width)}"/>`
}

/** Two lines of text beside a node whose middle is at `y`, on its outer side. */
function label(x: number, y: number, name: string, note: string): string {
  const anchor = x < SETS_LEFT ? ' text-anchor="end"' : ''
  return [
    `<text class="name" x="${x}" y="${round(y - 3)}"${anchor}>${name}</text>`,
    `<text class="note" x="${x}" y="${round(y + 14)}"${anchor}>${note}</text>`,
  ].join('\n')
}

async function draw(): Promise<string> {
  const presets = await readPresets()
  const all = new Set(presets.flatMap(({ listed, on }) => [...listed, ...on]))
  const allBySet = Object.groupBy(all, setOf)
  const streams: string[] = []
  const nodes: string[] = []
  const labels: string[] = []

  const streamed = presets.reduce((sum, { on }) => sum + on.size, 0)
  const height = streamed * SCALE + (presets.length - 1) * PRESET_GAP
  const setsHeight = all.size * SCALE + (SETS.length - 1) * SET_GAP

  const setTops = {} as Record<SetId, number>
  let y = TOP + (height - setsHeight) / 2
  for (const { id, name, unit } of SETS) {
    const size = allBySet[id]?.length ?? 0
    setTops[id] = y
    nodes.push(node(id, SETS_LEFT, y, size))
    const middle = y + (size * SCALE) / 2
    labels.push(label(SETS_LEFT - 10, middle, name, `${size} ${unit}`))
    y += size * SCALE + SET_GAP
  }

  y = TOP
  for (const { name, on } of presets) {
    const middle = y + (on.size * SCALE) / 2
    const labelLeft = PRESETS_LEFT + NODE_WIDTH + 10
    labels.push(label(labelLeft, middle, name, `${on.size} rules`))
    const onBySet = Object.groupBy(on, setOf)
    for (const { id } of SETS) {
      const size = onBySet[id]?.length ?? 0
      if (size === 0) continue
      streams.push(stream(id, setTops[id], y, size))
      nodes.push(node(id, PRESETS_LEFT, y, size))
      y += size * SCALE
    }
    y += PRESET_GAP
  }

  const title = "Where each preset's rules come from"
  const footnote = Math.round(TOP + height + 40)
  const bottom = footnote + MARGIN

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${bottom}" viewBox="0 0 ${WIDTH} ${bottom}" role="img" aria-labelledby="title counts">`,
    '<!-- Drawn by scripts/sync-chart.ts. Run `pnpm sync-chart` instead of editing. -->',
    `<title id="title">${title}</title>`,
    `<desc id="counts">Rules on: ${presets.map(({ name, on }) => `${name} ${on.size}`).join(', ')}.</desc>`,
    `<style>${STYLE}</style>`,
    `<rect class="card" x="0.5" y="0.5" width="${WIDTH - 1}" height="${bottom - 1}" rx="10"/>`,
    `<text class="title" x="${MARGIN}" y="40">${title}</text>`,
    `<text class="note" x="${MARGIN}" y="62">Rule sets on the left flow into the presets that turn them on. Thicker streams carry more rules.</text>`,
    ...streams,
    ...nodes,
    ...labels,
    `<text class="note" x="${MARGIN}" y="${footnote}">Biome ${biomeVersion}. Biome also turns on the recommended rules of frameworks in your dependencies.</text>`,
    '</svg>',
    '',
  ].join('\n')
}

const chart = await draw()

if (!options.check) {
  await writeFile(resolve(root, CHART), chart)
  console.log(`wrote ${CHART}`)
} else if ((await readText(CHART)) !== chart) {
  console.error(`drift: ${CHART} does not match the presets`)
  console.error('\nRun `pnpm sync-chart` to regenerate.')
  process.exit(1)
}
