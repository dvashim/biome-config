import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { CancelledError, confirm, select, style } from './prompt.js'

/** The package this command ships in, whose presets and versions it installs. */
const PACKAGE_DIR = resolve(import.meta.dirname, '..')
const PRESETS = '@dvashim/biome-config'
const BIOME = '@biomejs/biome'

/**
 * The presets to choose from, in menu order. `check:init` compares the names with
 * the package's exports, so a published preset cannot be missing here.
 */
export const MENU = [
  {
    description: "Biome's recommended rules, for any project",
    name: 'recommended',
  },
  {
    description: "the above, plus Biome's recommended React rules",
    name: 'react-recommended',
  },
  {
    description: 'optional and nursery rules, the noisy ones relaxed',
    name: 'react-balanced',
  },
  {
    description: 'react-balanced without nursery rules',
    name: 'react-balanced-stable',
  },
  {
    description: 'optional and nursery rules, none relaxed',
    name: 'react-strict',
  },
  {
    description: 'react-strict without nursery rules',
    name: 'react-strict-stable',
  },
]

/** Every file name Biome reads a config from. */
const CONFIG_NAMES = [
  'biome.json',
  'biome.jsonc',
  '.biome.json',
  '.biome.jsonc',
]

/** The scripts to offer, each as the arguments it gives Biome. */
const SCRIPTS = {
  check: 'check',
  fix: 'check --write',
  format: 'format --write',
}

/** @typedef {'npm' | 'pnpm' | 'yarn' | 'bun'} ManagerName */
/** @typedef {{ name: ManagerName, major?: number | undefined }} Manager */

/** @type {[file: string, name: ManagerName][]} */
const LOCKFILES = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
]

/** How each package manager runs an installed executable. */
const EXEC = {
  bun: 'bunx',
  npm: 'npx',
  pnpm: 'pnpm exec',
  yarn: 'yarn',
}

/**
 * @typedef {object} Manifest
 * @property {string} [version]
 * @property {string} [packageManager]
 * @property {unknown} [workspaces]
 * @property {Record<string, string>} [exports]
 * @property {Record<string, string>} [scripts]
 * @property {Record<string, string>} [dependencies]
 * @property {Record<string, string>} [devDependencies]
 * @property {Record<string, string>} [optionalDependencies]
 * @property {Record<string, string>} [peerDependencies]
 */

/**
 * What the project looks like before anything is asked.
 *
 * @typedef {object} Facts
 * @property {Manifest} manifest
 * @property {string[]} configs Biome configs in the project folder.
 * @property {boolean} nested Whether a parent folder in the repository has a config.
 * @property {string | undefined} vcsRoot The repository's root, relative to a project in a subfolder.
 * @property {boolean} lacksIgnoreFile Whether Biome would find no ignore file to read.
 * @property {string | undefined} inheritedFrom The folder whose installed presets the project resolves.
 * @property {Manager} manager
 * @property {boolean} plugAndPlay Whether Yarn installs without a `node_modules` folder.
 * @property {boolean} hasPnpmWorkspace Whether the folder has a `pnpm-workspace.yaml`.
 * @property {string | undefined} biomeVersion The Biome the project uses now, as a version or a range.
 * @property {string[]} rootConfigsBelow Configs in subfolders that are not marked as nested.
 */

/**
 * @typedef {object} Answers
 * @property {Preset} preset
 * @property {boolean} keepConfig
 * @property {boolean} disableVcs
 * @property {boolean} scripts
 * @property {boolean} install
 */

/**
 * A preset as one installed copy of the package publishes it.
 *
 * @typedef {object} Preset
 * @property {string} name
 * @property {string} specifier The path a config extends.
 * @property {string} $schema
 * @property {string} version The version of the package it comes from.
 */

/**
 * @typedef {object} Plan
 * @property {string} preset
 * @property {[command: string, ...args: string[]]} installCommand
 * @property {boolean} install
 * @property {string[]} versionChanges
 * @property {string} configName
 * @property {string} configText
 * @property {'create' | 'replace' | 'keep'} configAction
 * @property {Record<string, string>} addedScripts
 * @property {string[]} skippedScripts
 * @property {string} checkCommand
 * @property {string[]} notes
 */

/**
 * @typedef {object} Options
 * @property {string | undefined} [preset]
 * @property {boolean} yes
 * @property {boolean} force
 * @property {boolean} install
 * @property {boolean} scripts
 */

/**
 * @typedef {object} Context
 * @property {string} cwd
 * @property {NodeJS.ProcessEnv} env
 * @property {boolean} interactive Whether a user can answer questions.
 * @property {import('./prompt.js').Terminal['input']} input
 * @property {import('./prompt.js').Terminal['output']} output
 */

/** A problem to report to the user by its message alone. */
export class InitError extends Error {}

/**
 * @param {string} folder
 * @returns {Manifest | undefined}
 */
function readManifest(folder) {
  const path = join(folder, 'package.json')
  if (!existsSync(path)) return undefined
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new InitError(
      `Could not read ${path}: ${/** @type {Error} */ (error).message}`
    )
  }
}

/**
 * Reads a manifest that is not the project's own. One that does not parse has
 * nothing to tell, and is no reason to stop.
 *
 * @param {string} folder
 * @returns {Manifest | undefined}
 */
function tryReadManifest(folder) {
  try {
    return readManifest(folder)
  } catch {
    return undefined
  }
}

/**
 * Looks a preset up in an installed copy of this package.
 *
 * @param {string} packageDir
 * @param {string} name
 * @returns {Preset}
 */
function readPreset(packageDir, name) {
  const { exports = {}, version = '' } = readManifest(packageDir) ?? {}
  const target = exports[`./${name}`]
  if (target === undefined) {
    throw new InitError(
      `${PRESETS} ${version} in ${packageDir} has no preset "${name}". Update it first.`
    )
  }
  const { $schema } = JSON.parse(readFileSync(join(packageDir, target), 'utf8'))
  // The base preset is also the package's main export, the path the README uses.
  const specifier = exports['.'] === target ? PRESETS : `${PRESETS}/${name}`
  return { $schema, name, specifier, version }
}

/**
 * `folder` and its parents, nearest first, up to and including the first one that
 * `isLast` accepts. Empty when none does.
 *
 * @param {string} folder
 * @param {(folder: string) => boolean} isLast
 * @returns {string[]}
 */
function foldersUpTo(folder, isLast) {
  const folders = []
  for (let current = folder; ; current = dirname(current)) {
    folders.push(current)
    if (isLast(current)) return folders
    if (current === dirname(current)) return []
  }
}

/** @param {string} folder */
function isWorkspaceRoot(folder) {
  return (
    existsSync(join(folder, 'pnpm-workspace.yaml'))
    || tryReadManifest(folder)?.workspaces !== undefined
  )
}

/**
 * The major version a `yarn.lock` was written by. Yarn 2 and later share a format,
 * and nothing here tells them apart, so 2 stands for all of them.
 *
 * @param {string} lockfile
 */
function yarnMajor(lockfile) {
  if (lockfile.includes('# yarn lockfile v1')) return 1
  return lockfile.includes('__metadata:') ? 2 : undefined
}

/** @param {Manager} manager */
function isModernYarn({ major = 0, name }) {
  return name === 'yarn' && major >= 2
}

/**
 * Whether Yarn would install without a `node_modules` folder, its default since
 * Yarn 2. The setting is looked up where Yarn itself reads it.
 *
 * @param {string} cwd
 * @param {Manager} manager
 * @param {NodeJS.ProcessEnv} env
 */
function usesPlugAndPlay(cwd, manager, env) {
  if (!isModernYarn(manager)) return false
  const folders = foldersUpTo(cwd, (folder) => folder === dirname(folder))
  const linkers = [...folders, homedir()].map((folder) => {
    const path = join(folder, '.yarnrc.yml')
    const text = existsSync(path) ? readFileSync(path, 'utf8') : ''
    return /^nodeLinker:\s*["']?([\w-]+)/m.exec(text)?.[1]
  })
  const linker = env.YARN_NODE_LINKER || linkers.find(Boolean) || 'pnp'
  return linker === 'pnp'
}

/**
 * The Biome a project runs: its own, or else the nearest one installed above it.
 *
 * @param {string} cwd
 * @param {string[]} parents
 * @param {Manifest} manifest
 */
function findBiomeVersion(cwd, parents, manifest) {
  /** @param {string} folder */
  const installedIn = (folder) =>
    tryReadManifest(join(folder, 'node_modules', BIOME))?.version
  return (
    installedIn(cwd)
    ?? versionIn(manifest, BIOME)
    ?? parents.map(installedIn).find(Boolean)
  )
}

/**
 * Finds the configs in subfolders that Biome would take for a second root config,
 * and refuse to start. It skips the folders Biome does not read either:
 * `node_modules`, and those the project's `.gitignore` lists by name.
 *
 * @param {string} cwd
 * @returns {string[]} Paths relative to `cwd`.
 */
function findRootConfigsBelow(cwd) {
  const ignoreFile = join(cwd, '.gitignore')
  const patterns = existsSync(ignoreFile)
    ? readFileSync(ignoreFile, 'utf8').split('\n')
    : []
  const skipped = new Set([
    'node_modules',
    ...patterns.map((line) => line.trim().replaceAll(/^\/|\/$/g, '')),
  ])
  /** @type {string[]} */
  const found = []

  /** @param {string} path */
  const visit = (path) => {
    for (const entry of listFolder(join(cwd, path))) {
      const child = path === '' ? entry.name : `${path}/${entry.name}`
      if (entry.isDirectory()) {
        if (!(entry.name.startsWith('.') || skipped.has(entry.name))) {
          visit(child)
        }
      } else if (path !== '' && CONFIG_NAMES.includes(entry.name)) {
        const text = readFileSync(join(cwd, child), 'utf8')
        // Extending "//" marks a config as nested without the setting.
        const nested = /"root"\s*:\s*false|"extends"\s*:\s*"\/\/"/.test(text)
        if (!nested) found.push(child)
      }
    }
  }
  visit('')
  return found.sort()
}

/** @param {string} folder */
function listFolder(folder) {
  try {
    return readdirSync(folder, { withFileTypes: true })
  } catch {
    // A folder that cannot be read is one Biome cannot read either.
    return []
  }
}

/**
 * The project's own signals come before the launcher, because `npx` is often used
 * to run a command in a pnpm or yarn project.
 *
 * @param {string[]} folders The project folder and its parents in the repository.
 * @param {NodeJS.ProcessEnv} env
 * @returns {Manager}
 */
function detectManager(folders, env) {
  /** @param {RegExpExecArray | null} match @returns {Manager | undefined} */
  const fromMatch = (match) =>
    match
      ? { major: Number(match[2]), name: /** @type {ManagerName} */ (match[1]) }
      : undefined

  for (const folder of folders) {
    const field = tryReadManifest(folder)?.packageManager ?? ''
    const manager = fromMatch(/^(npm|pnpm|yarn|bun)@(\d+)/.exec(field))
    if (manager) return manager
  }
  for (const folder of folders) {
    for (const [file, name] of LOCKFILES) {
      const path = join(folder, file)
      if (!existsSync(path)) continue
      return {
        major:
          name === 'yarn' ? yarnMajor(readFileSync(path, 'utf8')) : undefined,
        name,
      }
    }
  }
  const agent = env.npm_config_user_agent ?? ''
  return fromMatch(/^(npm|pnpm|yarn|bun)\/(\d+)/.exec(agent)) ?? { name: 'npm' }
}

/**
 * @param {string} cwd
 * @param {NodeJS.ProcessEnv} env
 * @returns {Facts}
 */
function inspect(cwd, env) {
  const manifest = readManifest(cwd)
  if (!manifest) {
    throw new InitError(
      `There is no package.json in ${cwd}. Run this from your project's folder.`
    )
  }

  const inGit = foldersUpTo(cwd, (folder) => existsSync(join(folder, '.git')))
  const gitRoot = inGit.at(-1)
  // Without Git, only a workspace says that a parent folder belongs to the project.
  const inWorkspace = gitRoot ? [] : foldersUpTo(cwd, isWorkspaceRoot)
  const folders = [inGit, inWorkspace, [cwd]].find(({ length }) => length > 0)
  const [, ...parents] = /** @type {string[]} */ (folders)

  const ignoreFile = join(cwd, '.gitignore')
  // Biome treats an empty `.gitignore` as if there were none.
  const hasIgnoreFile =
    existsSync(ignoreFile) && readFileSync(ignoreFile).length > 0

  /** @param {string} folder */
  const configsIn = (folder) =>
    CONFIG_NAMES.filter((name) => existsSync(join(folder, name)))
  /** @param {string} folder */
  const hasPresets = (folder) =>
    existsSync(join(folder, 'node_modules', PRESETS, 'package.json'))
  const ownsPresets =
    hasPresets(cwd) || versionIn(manifest, PRESETS) !== undefined

  const manager = detectManager([cwd, ...parents], env)

  return {
    biomeVersion: findBiomeVersion(cwd, parents, manifest),
    configs: configsIn(cwd),
    hasPnpmWorkspace: existsSync(join(cwd, 'pnpm-workspace.yaml')),
    inheritedFrom: ownsPresets ? undefined : parents.find(hasPresets),
    lacksIgnoreFile: !(gitRoot || hasIgnoreFile),
    manager,
    manifest,
    nested: parents.some((folder) => configsIn(folder).length > 0),
    plugAndPlay: usesPlugAndPlay(cwd, manager, env),
    rootConfigsBelow: findRootConfigsBelow(cwd),
    vcsRoot:
      gitRoot && gitRoot !== cwd
        ? relative(cwd, gitRoot).replaceAll('\\', '/')
        : undefined,
  }
}

/**
 * The range a project's manifest gives for a package, wherever it lists it.
 *
 * @param {Manifest} manifest
 * @param {string} name
 */
function versionIn(manifest, name) {
  return (
    manifest.dependencies?.[name]
    ?? manifest.devDependencies?.[name]
    ?? manifest.optionalDependencies?.[name]
    ?? manifest.peerDependencies?.[name]
  )
}

/**
 * @param {Manifest} manifest
 * @param {string} name
 */
function hasScript({ scripts = {} }, name) {
  return Object.hasOwn(scripts, name)
}

/**
 * @param {Facts} facts
 * @param {string[]} packages
 * @returns {[command: string, ...args: string[]]}
 */
function installCommand({ hasPnpmWorkspace, manager, manifest }, packages) {
  const { major, name } = manager
  const flags = ['-D', '-E']
  // pnpm before 12 and yarn 1 refuse to add to a workspace's root without these.
  if (name === 'pnpm' && hasPnpmWorkspace) flags.push('-w')
  if (name === 'yarn' && major === 1 && manifest.workspaces) flags.push('-W')
  return [name, name === 'npm' ? 'install' : 'add', ...flags, ...packages]
}

/**
 * Decides everything `init` will do. It reads nothing and changes nothing, so the
 * plan the user confirms is exactly what `apply` carries out.
 *
 * @param {Facts} facts
 * @param {Answers} answers
 * @returns {Plan}
 */
export function buildPlan(facts, answers) {
  const { configs, inheritedFrom, manager, manifest, nested, vcsRoot } = facts
  const { preset } = answers

  /** @type {Record<string, unknown>} */
  const config = { $schema: preset.$schema }
  if (nested) config.root = false
  config.extends = [preset.specifier]
  // A nested config leaves the ignore files to the root config.
  if (!nested && vcsRoot) config.vcs = { root: vcsRoot }
  if (!nested && answers.disableVcs) config.vcs = { enabled: false }

  const biome = /schemas\/([^/]+)\//.exec(preset.$schema)?.[1] ?? 'latest'
  /** @type {[name: string, version: string][]} */
  const versions = [
    [PRESETS, preset.version],
    [BIOME, biome],
  ]
  const packages = versions.map(([name, version]) => `${name}@${version}`)
  const versionChanges = versions.flatMap(([name, version]) => {
    const current = versionIn(manifest, name)
    return current === undefined || current === version
      ? []
      : [`${name}: ${current} -> ${version}`]
  })

  // Yarn 2 and later offer a package only the executables it depends on itself.
  // `-T` takes them from the workspace root, where reused presets are installed.
  const viaRoot = Boolean(inheritedFrom) && isModernYarn(manager)
  const runner = viaRoot ? 'yarn run -T biome' : 'biome'
  const scripts = answers.scripts ? Object.entries(SCRIPTS) : []
  const [configName = 'biome.json'] = configs
  const notes = []
  if (inheritedFrom) {
    notes.push(
      `Uses the presets already installed in ${inheritedFrom}.`,
      ...describeBiome(facts.biomeVersion, biome)
    )
  }
  if (facts.rootConfigsBelow.length > 0) {
    notes.push(
      `Biome will not start here until you add "root": false to ${facts.rootConfigsBelow.join(', ')}.`
    )
  }
  if (facts.lacksIgnoreFile && !nested && !answers.disableVcs) {
    notes.push(
      'Biome stops with an error here until the folder has a Git repository or a '
        + '.gitignore, or the config sets `vcs.enabled` to false.'
    )
  }

  return {
    addedScripts: Object.fromEntries(
      scripts
        .filter(([name]) => !hasScript(manifest, name))
        .map(([name, args]) => [name, `${runner} ${args}`])
    ),
    checkCommand: viaRoot
      ? `${runner} check`
      : `${EXEC[manager.name]} biome check`,
    configAction: replaceOrKeep(configs, answers.keepConfig),
    configName,
    // Biome keeps a one-item array on one line, so the file passes its own check.
    configText: `${JSON.stringify(config, null, 2).replace(/\[\s+("[^"]+")\s+\]/, '[$1]')}\n`,
    install: answers.install && !inheritedFrom,
    installCommand: installCommand(facts, packages),
    notes,
    preset: preset.name,
    skippedScripts: scripts
      .map(([name]) => name)
      .filter((name) => hasScript(manifest, name)),
    versionChanges,
  }
}

/**
 * What to say about the Biome that reused presets will run in. Nothing, if it is
 * the version they target.
 *
 * @param {string | undefined} current
 * @param {string} wanted
 * @returns {string[]}
 */
function describeBiome(current, wanted) {
  if (current === undefined) {
    return [`No Biome is installed here. Install ${BIOME} ${wanted}.`]
  }
  if (current.replace(/^[\^~=]/, '') === wanted) return []
  return [
    `This package uses Biome ${current}, but the presets target ${wanted} and may not load in another version.`,
  ]
}

/**
 * @param {string[]} configs
 * @param {boolean} keep
 */
function replaceOrKeep(configs, keep) {
  if (configs.length === 0) return 'create'
  return keep ? 'keep' : 'replace'
}

/**
 * @param {string} text
 * @param {string} indent
 */
function indentLines(text, indent) {
  return text.trimEnd().replaceAll(/^/gm, indent)
}

/**
 * Where the root object and its `scripts` object start and end, between their
 * braces. `package.json` is edited as text because rewriting it from parsed JSON
 * would also reformat everything else in it.
 *
 * @param {string} text
 */
function locateScripts(text) {
  const root = { end: -1, start: -1 }
  const scripts = { end: -1, start: -1 }
  let depth = 0
  let key = ''
  for (const { 0: token, index } of text.matchAll(
    /"(?:[^"\\]|\\.)*"|[{}[\]]/g
  )) {
    if (token === '{' || token === '[') {
      depth++
      if (depth === 1) root.start = index + 1
      // In the root object, the string before an opening brace is its key.
      if (depth === 2 && token === '{' && key === 'scripts') {
        scripts.start = index + 1
      }
    } else if (token === '}' || token === ']') {
      depth--
      if (depth === 0) root.end = index
      if (depth === 1 && scripts.start >= 0 && scripts.end < 0) {
        scripts.end = index
      }
    } else if (depth === 1) {
      key = JSON.parse(token)
    }
  }
  return { root, scripts: scripts.end < 0 ? undefined : scripts }
}

/**
 * Adds scripts to the text of a `package.json` and leaves the rest as it is.
 *
 * @param {string} text
 * @param {Record<string, string>} added
 */
export function addScripts(text, added) {
  const newline = text.includes('\r\n') ? '\r\n' : '\n'
  const indent = /^[ \t]+(?=")/m.exec(text)?.[0] ?? '  '
  const lines = Object.entries(added)
    .map(([name, command]) => `${indent}${indent}"${name}": "${command}"`)
    .join(`,${newline}`)

  const { root, scripts } = locateScripts(text)
  const { end, start } = scripts ?? root
  const members = scripts
    ? lines
    : `${indent}"scripts": {${newline}${lines}${newline}${indent}}`
  const inside = text.slice(start, end)
  const kept = inside.trimEnd()
  const tail = inside.slice(kept.length)
  const closing = tail.includes('\n')
    ? tail
    : `${newline}${scripts ? indent : ''}`
  return [
    text.slice(0, start),
    kept,
    kept === '' ? '' : ',',
    newline,
    members,
    closing,
    text.slice(end),
  ].join('')
}

/**
 * Runs the package manager with the terminal attached, so its progress and its
 * errors are shown as they are.
 *
 * @param {[command: string, ...args: string[]]} command
 * @param {Context} context
 * @returns {Promise<boolean>} Whether it succeeded.
 */
function runInstall([command, ...args], { cwd, env }) {
  const { promise, resolve: settle } = Promise.withResolvers()
  // Windows package managers are `.cmd` files, which only a shell can start. No
  // argument comes from the user, so nothing needs quoting.
  const child =
    process.platform === 'win32'
      ? spawn([command, ...args].join(' '), {
          cwd,
          env,
          shell: true,
          stdio: 'inherit',
        })
      : spawn(command, args, { cwd, env, stdio: 'inherit' })
  child.on('error', () => settle(false))
  child.on('close', (status) => settle(status === 0))
  return promise
}

/**
 * @param {Plan} plan
 * @param {Context} context
 */
function printPlan(plan, context) {
  /** @param {string} verb @param {string} text */
  const line = (verb, text) =>
    context.output.write(
      `  ${style(context, 'cyan', verb.padEnd(8))} ${text}\n`
    )
  const detail = ' '.repeat(11)

  context.output.write(`${style(context, 'bold', 'Plan')}\n`)
  line('preset', plan.preset)
  if (plan.install) {
    line('run', plan.installCommand.join(' '))
    for (const change of plan.versionChanges) {
      context.output.write(`${detail}${change}\n`)
    }
  }
  if (plan.configAction !== 'keep') {
    line(plan.configAction, plan.configName)
    context.output.write(`${indentLines(plan.configText, detail)}\n`)
  }
  const added = Object.keys(plan.addedScripts)
  if (added.length > 0) {
    line('edit', `package.json, adding scripts: ${added.join(', ')}`)
  }
  if (plan.skippedScripts.length > 0) {
    line(
      'skip',
      `scripts that already exist: ${plan.skippedScripts.join(', ')}`
    )
  }
  for (const note of plan.notes) line('note', note)
  context.output.write('\n')
}

/**
 * Installs first: if that fails, no config is left pointing at missing presets.
 *
 * @param {Plan} plan
 * @param {Context} context
 */
async function apply(plan, context) {
  const command = plan.installCommand.join(' ')
  if (plan.install && !(await runInstall(plan.installCommand, context))) {
    throw new InitError(
      `\nInstalling failed, so no config or scripts were written. The command was:\n  ${command}`
    )
  }
  if (plan.configAction !== 'keep') {
    writeFileSync(join(context.cwd, plan.configName), plan.configText)
  }
  if (Object.keys(plan.addedScripts).length > 0) {
    // Read again, because installing has changed the file.
    const path = join(context.cwd, 'package.json')
    writeFileSync(
      path,
      addScripts(readFileSync(path, 'utf8'), plan.addedScripts)
    )
  }
}

/**
 * @param {Facts} facts
 * @param {Options} options
 * @param {Context} context
 * @returns {Promise<Answers>}
 */
async function ask(facts, options, context) {
  const { configs, inheritedFrom, manifest } = facts
  const presetsDir = inheritedFrom
    ? join(inheritedFrom, 'node_modules', PRESETS)
    : PACKAGE_DIR
  const detected =
    versionIn(manifest, 'react') === undefined
      ? 'recommended'
      : 'react-balanced'

  let name = options.preset
  if (name === undefined && options.yes) name = detected
  name ??= await select(
    context,
    'Which preset should this project use?',
    MENU.map(({ description, name: label }) => ({
      hint: description,
      label,
      value: label,
    })),
    MENU.findIndex((entry) => entry.name === detected)
  )
  const preset = readPreset(presetsDir, name)

  let keepConfig = false
  if (configs.length > 0 && !options.force) {
    keepConfig = await select(context, `${configs[0]} already exists.`, [
      { hint: 'and show the lines to add', label: 'Keep it', value: true },
      { hint: 'and lose its settings', label: 'Replace it', value: false },
    ])
  }

  let disableVcs = facts.lacksIgnoreFile && !facts.nested && !keepConfig
  if (disableVcs && !options.yes) {
    disableVcs = await confirm(
      context,
      'Biome needs a Git repository or a .gitignore here, and there is neither. '
        + 'Turn its Git integration off?'
    )
  }

  let { scripts } = options
  const missing = Object.keys(SCRIPTS).filter(
    (key) => !hasScript(manifest, key)
  )
  if (scripts && missing.length > 0 && !options.yes) {
    scripts = await confirm(
      context,
      `Add ${missing.join(', ')} scripts to package.json?`
    )
  }

  return { disableVcs, install: options.install, keepConfig, preset, scripts }
}

/**
 * Fails before the first question when the run could not finish.
 *
 * @param {Facts} facts
 * @param {Options} options
 * @param {Context} context
 */
function validate({ configs, plugAndPlay }, options, { interactive }) {
  if (plugAndPlay) {
    throw new InitError(
      "Biome cannot find the presets under Yarn's Plug'n'Play. Set `nodeLinker: node-modules` "
        + 'in .yarnrc.yml, run `yarn install`, and then run this again.'
    )
  }
  if (configs.length > 1) {
    throw new InitError(
      `This folder has several Biome configs: ${configs.join(', ')}. Keep one and run this again.`
    )
  }
  const [config] = configs
  if (config && options.yes && !options.force) {
    throw new InitError(
      `${config} already exists. Pass --force to replace it, or run without --yes to keep it.`
    )
  }
  if (!(options.yes || interactive)) {
    const needed = [
      options.preset === undefined ? '--preset <name>' : '',
      config && !options.force ? '--force' : '',
      '--yes',
    ].filter(Boolean)
    throw new InitError(
      `There is no terminal to ask questions in. Answer them with ${needed.join(' ')}.`
    )
  }
}

/**
 * @param {Options} options
 * @param {Context} context
 */
export async function init(options, context) {
  const { output } = context
  const names = MENU.map(({ name }) => name)
  if (options.preset !== undefined && !names.includes(options.preset)) {
    throw new InitError(
      `Unknown preset "${options.preset}". The presets are: ${names.join(', ')}.`
    )
  }
  const facts = inspect(context.cwd, context.env)
  validate(facts, options, context)

  const plan = buildPlan(facts, await ask(facts, options, context))
  printPlan(plan, context)
  if (!(options.yes || (await confirm(context, 'Go ahead?')))) {
    throw new CancelledError()
  }
  await apply(plan, context)

  if (plan.configAction === 'keep') {
    output.write(
      `${plan.configName} was not changed. To use the preset, add these lines to it:\n\n`
        + `${indentLines(plan.configText, '  ')}\n\n`
        + 'Settings already in the file override the preset.\n\n'
    )
  }
  if (!(plan.install || facts.inheritedFrom)) {
    output.write(
      `Install the packages before you run Biome:\n  ${plan.installCommand.join(' ')}\n\n`
    )
  }
  output.write(
    `${style(context, 'green', 'Done.')} Check the project with: ${plan.checkCommand}\n`
  )
}
