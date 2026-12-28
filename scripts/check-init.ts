#!/usr/bin/env node
/**
 * Runs the `init` command against temporary projects and loads what it wrote in
 * the Biome release the presets pin. Nothing is installed from the registry: the
 * cases that reach the install step find a stand-in package manager on the PATH.
 */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { availableParallelism, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { PassThrough } from 'node:stream'
import { addScripts, init, MENU } from '../bin/init.js'
import { CancelledError, confirm, select } from '../bin/prompt.js'
import {
  type Command,
  mapWithLimit,
  readJson,
  readTargetVersion,
  resolveBiome,
  root,
} from './shared.ts'

type Files = Record<string, string>
type Result = { status: number; output: string }
type Config = {
  $schema?: string
  extends?: string[]
  root?: boolean
  vcs?: { enabled?: boolean; root?: string }
}

const pkg = await readJson<{
  name: string
  version: string
  files: string[]
  exports: Record<string, string>
}>('package.json')
const target = await readTargetVersion()
const biome = await resolveBiome(target, 'load the configs `init` writes')

const base = await realpath(await mkdtemp(join(tmpdir(), 'biome-config-init-')))
/** The package as npm would unpack it, holding only what `files` publishes. */
const unpacked = join(base, 'unpacked')

const CONFIG_NAMES = [
  'biome.json',
  'biome.jsonc',
  '.biome.json',
  '.biome.jsonc',
]
const PACKAGES = `${pkg.name}@${pkg.version} @biomejs/biome@${target}`
const MANIFEST = '{\n  "name": "app"\n}\n'
/** The `.yarnrc.yml` that gives Yarn 2 or later a `node_modules` folder. */
const NODE_MODULES = 'nodeLinker: node-modules\n'
const KEYS = {
  ctrlC: '\u0003',
  down: '\u001B[B',
  enter: '\r',
  escape: '\u001B',
  up: '\u001B[A',
}

/**
 * The environment without what the caller's own package manager and Git put
 * there: `init` reads the first, and `git init` would obey the second.
 */
const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) => !/^(npm_config_user_agent$|GIT_)/.test(name)
  )
)

/** Runs a command to its end, whatever its exit status. */
function execute(
  [command, ...args]: Command,
  cwd: string,
  env: NodeJS.ProcessEnv = {}
): Promise<Result> {
  const { promise, resolve } = Promise.withResolvers<Result>()
  // The child's stdin stays open and empty, so a command that waits for an answer
  // runs into the timeout.
  execFile(
    command,
    args,
    { cwd, env: { ...cleanEnv, ...env }, timeout: 30_000 },
    (error, stdout, stderr) => {
      const status = error ? Number(error.code ?? -1) : 0
      resolve({ output: stdout + stderr, status })
    }
  )
  return promise
}

async function write(dir: string, files: Files): Promise<void> {
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, path)), { recursive: true })
    await writeFile(join(dir, path), text)
  }
}

let projects = 0

/** A new folder with a `package.json` and `files`, in a Git repository or not. */
async function project(files: Files = {}, git = true): Promise<string> {
  projects++
  const dir = join(base, `project-${projects}`)
  await write(dir, { 'package.json': MANIFEST, ...files })
  if (git) await gitInit(dir)
  return dir
}

async function gitInit(dir: string): Promise<void> {
  const { output, status } = await execute(['git', 'init', '--quiet'], dir)
  assert.equal(status, 0, output)
}

/** Puts the presets where an install in `dir` would, for `extends` to resolve. */
async function installPresets(dir: string): Promise<void> {
  const scope = join(dir, 'node_modules', dirname(pkg.name))
  await mkdir(scope, { recursive: true })
  await symlink(unpacked, join(dir, 'node_modules', pkg.name))
}

/** Every file under `dir` outside `node_modules` and `.git`, with its text. */
async function filesIn(dir: string): Promise<Files> {
  const files: Files = {}
  const entries = await readdir(dir, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    const path = join(entry.parentPath, entry.name).slice(dir.length + 1)
    if (!entry.isFile() || /(^|\/)(node_modules|\.git)\//.test(path)) continue
    files[path] = await readFile(join(dir, path), 'utf8')
  }
  return files
}

/** Runs the published executable without a terminal. */
function cli(
  dir: string,
  args: string[],
  env?: NodeJS.ProcessEnv
): Promise<Result> {
  const bin = join(unpacked, 'bin/biome-config.js')
  return execute([process.execPath, bin, ...args], dir, env)
}

async function initConfig(
  dir: string,
  args: string[] = [],
  name = 'biome.json'
): Promise<Config> {
  const { output, status } = await cli(dir, [
    'init',
    '--yes',
    '--no-install',
    ...args,
  ])
  assert.equal(status, 0, output)
  return JSON.parse(await readFile(join(dir, name), 'utf8')) as Config
}

/** Fails with Biome's own report unless it accepts every file under `dir`. */
async function assertLoads(dir: string): Promise<string> {
  const { output, status } = await execute([...biome.argv, 'check', '.'], dir)
  assert.equal(status, 0, `Biome ${target} rejects it:\n${output}`)
  return output
}

/** Asserts that the run fails, mentions each of `mentions`, and changes nothing. */
async function assertRefuses(
  dir: string,
  args: string[],
  ...mentions: string[]
): Promise<void> {
  const before = await filesIn(dir)
  const { output, status } = await cli(dir, args)
  assert.equal(status, 1, `\`${args.join(' ')}\` did not fail:\n${output}`)
  for (const text of mentions) {
    assert.ok(output.includes(text), `"${text}" is not in:\n${output}`)
  }
  assert.deepEqual(await filesIn(dir), before)
}

/** A terminal whose keys are pressed by the case, and which records raw mode. */
function fakeTerminal() {
  const rawModes: boolean[] = []
  const input = Object.assign(new PassThrough(), {
    setRawMode: (mode: boolean) => rawModes.push(mode),
  })
  const output = Object.assign(new PassThrough(), { columns: 80 })
  const terminal = { input, output }
  return { input, output, rawModes, terminal }
}

/**
 * Runs `init` as in a terminal, pressing `keys` once each question shows. Returns
 * the output, and whether the run was cancelled.
 */
async function answer(
  dir: string,
  steps: [question: string, keys: string][],
  options: Partial<Parameters<typeof init>[0]> = {},
  env: NodeJS.ProcessEnv = {}
): Promise<{ output: string; cancelled: boolean }> {
  const { input, output, rawModes, terminal } = fakeTerminal()
  const waiting = [...steps]
  let text = ''
  let seen = 0
  output.on('data', (chunk) => {
    text += chunk
    const [next] = waiting
    if (!(next && text.slice(seen).includes(next[0]))) return
    waiting.shift()
    seen = text.length
    input.write(next[1])
  })
  // Ending the input cancels a question no step answers, instead of hanging.
  const timer = setTimeout(() => input.end(), 10_000)
  let cancelled = false
  try {
    await init(
      { force: false, install: false, scripts: true, yes: false, ...options },
      {
        ...terminal,
        cwd: dir,
        env: { ...cleanEnv, ...env },
        interactive: true,
      }
    )
  } catch (error) {
    if (!(error instanceof CancelledError)) throw error
    cancelled = true
  } finally {
    clearTimeout(timer)
  }
  assert.deepEqual(waiting, [], `questions never asked, after:\n${text}`)
  assert.ok(!input.readableEnded, `a question had no answer:\n${text}`)
  assert.equal(rawModes.at(-1), false, 'raw mode was left on')
  return { cancelled, output: text }
}

/** A folder for the PATH with a package manager that logs, then exits. */
async function fakeManager(name: string, status: number) {
  const bin = await mkdtemp(join(base, 'path-'))
  const log = join(bin, 'log')
  await writeFile(
    join(bin, name),
    `#!/bin/sh\necho "${name} $*" >> "${log}"\nls -A >> "${log}"\nexit ${status}\n`,
    { mode: 0o755 }
  )
  return {
    env: { PATH: `${bin}${delimiter}${process.env.PATH}` },
    readLog: async () => (await readFile(log, 'utf8')).trim().split('\n'),
  }
}

/** The install command `init` settles on for `dir`. */
async function installLine(
  dir: string,
  env?: NodeJS.ProcessEnv
): Promise<string> {
  const args = ['init', '--yes', '--no-install', '--force', '--no-scripts']
  const { output, status } = await cli(dir, args, env)
  assert.equal(status, 0, output)
  const line = output.split('\n').find((text) => text.includes(PACKAGES))
  assert.ok(line, `no install command in:\n${output}`)
  return line.trim().replace(PACKAGES, '…')
}

const cases: Record<string, () => Promise<void>> = {
  'config: holds $schema and extends alone': async () => {
    const dir = await project()
    await initConfig(dir)
    assert.equal(
      await readFile(join(dir, 'biome.json'), 'utf8'),
      `{\n  "$schema": "https://biomejs.dev/schemas/${target}/schema.json",\n`
        + `  "extends": ["${pkg.name}"]\n}\n`
    )
  },

  'existing config: several are refused, even with --force': async () => {
    const dir = await project({ '.biome.jsonc': '{}\n', 'biome.json': '{}\n' })
    const args = ['init', '--yes', '--force']
    await assertRefuses(dir, args, 'biome.json', '.biome.jsonc')
  },

  'git: a .gitignore is enough without a repository': async () => {
    const dir = await project({ '.gitignore': 'node_modules\n' }, false)
    assert.equal((await initConfig(dir)).vcs, undefined)
    await installPresets(dir)
    await assertLoads(dir)
  },

  'git: a subfolder follows the ignore rules of its repository': async () => {
    const bad = 'let  a'
    const top = await project({
      '.gitignore': 'gen\nnode_modules\n',
      'web/app/gen/bad.js': bad,
      'web/app/package.json': MANIFEST,
    })
    const dir = join(top, 'web/app')
    assert.deepEqual((await initConfig(dir)).vcs, { root: '../..' })
    await installPresets(dir)
    await assertLoads(dir)
    // Its own ignore file adds to the repository's instead of replacing it.
    await write(dir, { '.gitignore': 'own\n', 'own/bad.js': bad })
    assert.deepEqual((await initConfig(dir, ['--force'])).vcs, {
      root: '../..',
    })
    await assertLoads(dir)
  },

  'git: a subfolder loads when the repository has no .gitignore': async () => {
    const top = await project({ 'web/package.json': MANIFEST })
    const dir = join(top, 'web')
    assert.deepEqual((await initConfig(dir)).vcs, { root: '..' })
    await installPresets(dir)
    await assertLoads(dir)
  },

  'git: with no ignore file the integration is turned off': async () => {
    const without = await project({}, false)
    const empty = await project({ '.gitignore': '' }, false)
    for (const dir of [without, empty]) {
      assert.deepEqual((await initConfig(dir)).vcs, { enabled: false })
      await installPresets(dir)
      await assertLoads(dir)
    }
  },

  'install: a failure leaves no config and no scripts': async () => {
    const dir = await project()
    const before = await filesIn(dir)
    const npm = await fakeManager('npm', 7)
    const { output, status } = await cli(dir, ['init', '--yes'], npm.env)
    assert.equal(status, 1, output)
    assert.ok(output.includes(`npm install -D -E ${PACKAGES}`), output)
    assert.deepEqual(await filesIn(dir), before)
  },

  'install: a package manager that is missing counts as a failure':
    async () => {
      const dir = await project({ 'pnpm-lock.yaml': '' })
      const before = await filesIn(dir)
      const { output, status } = await cli(dir, ['init', '--yes'], { PATH: '' })
      assert.equal(status, 1, output)
      assert.deepEqual(await filesIn(dir), before)
    },

  'install: runs before any file is written': async () => {
    const dir = await project({
      'package.json':
        '{\n  "devDependencies": {\n    "@biomejs/biome": "^1.9.0"\n  }\n}\n',
    })
    const npm = await fakeManager('npm', 0)
    const { output, status } = await cli(dir, ['init', '--yes'], npm.env)
    assert.equal(status, 0, output)
    assert.ok(
      output.includes(`@biomejs/biome: ^1.9.0 -> ${target}`),
      `the plan does not show the version change:\n${output}`
    )
    assert.deepEqual(await npm.readLog(), [
      `npm install -D -E ${PACKAGES}`,
      '.git',
      'package.json',
    ])
    assert.ok(existsSync(join(dir, 'biome.json')))
  },

  "install: Yarn's Plug'n'Play is refused": async () => {
    const env = { HOME: base }
    const args = ['init', '--yes', '--no-install']
    const berry = { 'yarn.lock': '__metadata:\n  version: 8\n' }
    const dir = await project(berry)
    const refusal = 'nodeLinker: node-modules'
    const before = await filesIn(dir)
    const { output, status } = await cli(dir, args, env)
    assert.equal(status, 1, output)
    assert.ok(output.includes(refusal), output)
    assert.deepEqual(await filesIn(dir), before)
    await write(dir, { '.yarnrc.yml': 'nodeLinker: pnp\n' })
    await assertRefuses(dir, args, refusal)

    // Each place that Yarn reads the linker from.
    const home = await mkdtemp(join(base, 'home-'))
    await write(home, { '.yarnrc.yml': 'nodeLinker: "pnpm"\n' })
    const parent = await project({
      '.yarnrc.yml': NODE_MODULES,
      'web/package.json': '{ "packageManager": "yarn@3.8.7" }',
    })
    const plain = await project(berry)
    const yarn1 = await project({ 'yarn.lock': '# yarn lockfile v1\n' })
    for (const [folder, vars] of [
      [join(parent, 'web'), env],
      [plain, { ...env, YARN_NODE_LINKER: 'node-modules' }],
      [await project(berry), { HOME: home }],
      [yarn1, env],
    ] as const) {
      const run = await cli(folder, args, vars)
      assert.equal(run.status, 0, run.output)
    }
  },

  'manager: each lockfile is recognised, also in a parent folder': async () => {
    const lockfiles = {
      'bun.lock': 'bun add',
      'bun.lockb': 'bun add',
      'npm-shrinkwrap.json': 'npm install',
      'package-lock.json': 'npm install',
      'pnpm-lock.yaml': 'pnpm add',
      'yarn.lock': 'yarn add',
    }
    for (const [file, command] of Object.entries(lockfiles)) {
      const top = await project({ [file]: '', 'web/package.json': MANIFEST })
      const line = await installLine(join(top, 'web'))
      assert.equal(line, `${command} -D -E …`, file)
    }
  },

  'manager: packageManager, then lockfile, then launcher, then npm':
    async () => {
      const launcher = { npm_config_user_agent: 'bun/1.3.0 npm/? node/v24.0.0' }
      const dir = await project()
      assert.equal(await installLine(dir), 'npm install -D -E …')
      assert.equal(await installLine(dir, launcher), 'bun add -D -E …')
      await write(dir, { 'pnpm-lock.yaml': '' })
      assert.equal(await installLine(dir, launcher), 'pnpm add -D -E …')
      await write(dir, {
        '.yarnrc.yml': NODE_MODULES,
        'package.json': '{ "packageManager": "yarn@4.9.0" }',
      })
      assert.equal(await installLine(dir, launcher), 'yarn add -D -E …')
    },

  'manager: workspace roots get the option they need': async () => {
    const workspaces = '{ "workspaces": ["packages/*"] }'
    const pnpm = await project({
      'pnpm-lock.yaml': '',
      'pnpm-workspace.yaml': '',
    })
    assert.equal(await installLine(pnpm), 'pnpm add -D -E -w …')
    const yarn1 = await project({
      'package.json': workspaces,
      'yarn.lock': '# yarn lockfile v1\n',
    })
    assert.equal(await installLine(yarn1), 'yarn add -D -E -W …')
    const yarn4 = await project({
      '.yarnrc.yml': NODE_MODULES,
      'package.json': workspaces,
      'yarn.lock': '__metadata:\n  version: 8\n',
    })
    assert.equal(await installLine(yarn4), 'yarn add -D -E …')
    // pnpm reads its workspaces from its own file and rejects `-w` without it.
    const noFile = await project({
      'package.json': workspaces,
      'pnpm-lock.yaml': '',
    })
    assert.equal(await installLine(noFile), 'pnpm add -D -E …')
  },

  // An alias counts as the preset it points to.
  'menu: offers every published preset once': async () => {
    const published = new Set(Object.values(pkg.exports))
    assert.ok(published.size > 0, 'package.json exports no presets')
    const offered = MENU.map(({ name }) => pkg.exports[`./${name}`])
    const problems = [
      ...[...published]
        .filter((path) => !offered.includes(path))
        .map((path) => `${path} is published, but the menu does not offer it`),
      ...MENU.filter((_, index) => offered[index] === undefined).map(
        ({ name }) => `the menu offers ${name}, which is not published`
      ),
      ...MENU.filter(
        (_, index) => offered.indexOf(offered[index]) !== index
      ).map(({ name }) => `the menu offers ${name} twice`),
    ]
    assert.ok(problems.length === 0, problems.join('\n'))
  },

  'monorepo: a Biome that does not match reused presets is noted': async () => {
    const top = await project()
    await installPresets(top)
    const biomeAt = (folder: string, version: string): Files => ({
      [join(folder, 'node_modules/@biomejs/biome/package.json')]:
        `{ "version": "${version}" }`,
    })
    const noteFor = async (name: string, files: Files): Promise<string> => {
      const dir = join(top, name)
      await write(dir, { 'package.json': MANIFEST, ...files })
      const { output, status } = await cli(dir, ['init', '--yes'])
      assert.equal(status, 0, output)
      return output.split('\n').find((line) => line.includes('Biome')) ?? ''
    }
    const listing = '{ "devDependencies": { "@biomejs/biome": "^1.9.0" } }'

    assert.match(await noteFor('none', {}), /No Biome is installed/)
    await write(top, biomeAt('', target))
    assert.equal(await noteFor('same', {}), '')
    for (const [name, files, version] of [
      ['listed', { 'package.json': listing }, '^1.9.0'],
      ['installed', biomeAt('', '2.0.0'), '2.0.0'],
    ] as const) {
      const note = await noteFor(name, files)
      assert.ok(
        note.includes(version) && note.includes(target),
        `${name}: ${note}`
      )
    }
  },

  'monorepo: a config above the repository is ignored': async () => {
    const top = await project(
      { 'biome.json': '{}\n', 'repo/package.json': MANIFEST },
      false
    )
    const dir = join(top, 'repo')
    await gitInit(dir)
    assert.equal((await initConfig(dir)).root, undefined)
  },

  'monorepo: a package gets a nested config': async () => {
    const top = await project({ 'packages/a/package.json': MANIFEST })
    const dir = join(top, 'packages/a')
    await initConfig(top)
    await installPresets(top)
    const config = await initConfig(dir, ['--preset', 'react-strict'])
    assert.deepEqual(Object.keys(config), ['$schema', 'root', 'extends'])
    assert.equal(config.root, false)
    await assertLoads(dir)
    await assertLoads(top)
  },

  'monorepo: a workspace is recognised without Git': async () => {
    const top = await project(
      {
        '.gitignore': 'node_modules\n',
        'biome.json': '{}\n',
        'packages/a/package.json': MANIFEST,
        'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      },
      false
    )
    const config = await initConfig(join(top, 'packages/a'))
    assert.equal(config.root, false)
    assert.equal(config.vcs, undefined)
  },

  'monorepo: configs that would stop Biome are named': async () => {
    const extending = (rest: string) =>
      `{ "extends": ["${pkg.name}"]${rest} }\n`
    const top = await project({
      '.gitignore': 'node_modules\n/gen/\n',
      'gen/biome.json': '{}\n',
      'packages/a/biome.json': extending(''),
      'packages/b/deep/.biome.jsonc': extending(', "vcs": { "root": ".." }'),
      'packages/c/biome.json': extending(', "root": false'),
      'packages/d/biome.json': '{ "extends": "//" }\n',
    })
    await installPresets(top)
    const { output, status } = await cli(top, ['init', '--yes', '--no-install'])
    assert.equal(status, 0, output)
    const note = output
      .split('\n')
      .find((line) => line.includes('"root": false'))
    assert.ok(note, `no note names the configs:\n${output}`)
    assert.deepEqual(note.match(/[\w./]+\.jsonc?/g), [
      'packages/a/biome.json',
      'packages/b/deep/.biome.jsonc',
    ])
    // Biome stops until exactly those are changed.
    const check: Command = [...biome.argv, 'lint', '.']
    assert.match((await execute(check, top)).output, /nested root config/)
    await write(top, {
      'packages/a/biome.json': extending(', "root": false'),
      'packages/b/deep/.biome.jsonc': extending(', "root": false'),
    })
    const after = await execute(check, top)
    assert.equal(after.status, 0, after.output)
  },

  'monorepo: presets installed in a parent folder are reused': async () => {
    const top = await project({ 'packages/a/package.json': MANIFEST })
    const dir = join(top, 'packages/a')
    // An older release, to tell its Biome version from this package's own.
    const older = join(top, 'node_modules', pkg.name)
    await cp(unpacked, older, { recursive: true })
    const preset = join(older, 'dist/biome.recommended.json')
    const text = await readFile(preset, 'utf8')
    await writeFile(preset, text.replace(target, '2.0.0'))

    const npm = await fakeManager('npm', 1)
    const { output, status } = await cli(dir, ['init', '--yes'], npm.env)
    assert.equal(status, 0, output)
    assert.ok(output.includes(top), `the plan does not name ${top}:\n${output}`)
    const written = JSON.parse(await readFile(join(dir, 'biome.json'), 'utf8'))
    assert.match(written.$schema, /\/2\.0\.0\//)
  },

  'monorepo: Yarn 2 and later run the Biome of the workspace root':
    async () => {
      const top = await project({
        '.yarnrc.yml': NODE_MODULES,
        'package.json': '{ "workspaces": ["a"] }',
        'yarn.lock': '__metadata:\n  version: 8\n',
      })
      const dir = join(top, 'a')
      await write(dir, { 'package.json': MANIFEST })
      const own = await cli(top, ['init', '--yes', '--no-install'])
      assert.match(own.output, /with: yarn biome check\n/)
      await installPresets(top)
      const reused = await cli(dir, ['init', '--yes'])
      assert.match(reused.output, /with: yarn run -T biome check\n/)
      const scriptsOf = async (folder: string) =>
        JSON.parse(await readFile(join(folder, 'package.json'), 'utf8')).scripts
      assert.deepEqual(await scriptsOf(top), {
        check: 'biome check',
        fix: 'biome check --write',
        format: 'biome format --write',
      })
      assert.deepEqual(await scriptsOf(dir), {
        check: 'yarn run -T biome check',
        fix: 'yarn run -T biome check --write',
        format: 'yarn run -T biome format --write',
      })
    },

  'prompt: arrows move the choice, and Enter takes it': async () => {
    const choices = ['a', 'b', 'c'].map((value) => ({ label: value, value }))
    const { down, enter, up } = KEYS
    const expected: [keys: string, value: string][] = [
      [enter, 'b'],
      [down + enter, 'c'],
      [down + down + enter, 'a'],
      [up + up + enter, 'c'],
    ]
    for (const [keys, value] of expected) {
      const { input, rawModes, terminal } = fakeTerminal()
      input.write(keys)
      assert.equal(await select(terminal, 'Pick', choices, 1), value)
      assert.deepEqual(rawModes, [true, false])
    }
  },

  'prompt: Escape, Ctrl+C, and closed input cancel': async () => {
    for (const key of [KEYS.escape, KEYS.ctrlC, undefined]) {
      const { input, rawModes, terminal } = fakeTerminal()
      if (key === undefined) input.end()
      else input.write(key)
      await assert.rejects(confirm(terminal, 'Sure?'), CancelledError)
      assert.deepEqual(rawModes, [true, false])
    }
  },

  'prompt: y, n, and Enter answer a yes/no question': async () => {
    for (const [key, value] of [
      ['y', true],
      ['n', false],
      ['x\r', true],
    ] as const) {
      const { input, rawModes, terminal } = fakeTerminal()
      input.write(key)
      assert.equal(await confirm(terminal, 'Sure?'), value)
      assert.deepEqual(rawModes, [true, false])
    }
  },

  'questions: an existing config can be kept or replaced': async () => {
    const old = '{ "formatter": { "indentStyle": "tab" } }\n'
    const dir = await project({ 'biome.jsonc': old })
    const ask = (keys: string) =>
      answer(
        dir,
        [
          ['biome.jsonc already exists', keys],
          ['Go ahead?', 'y'],
        ],
        { preset: 'react-strict', scripts: false }
      )

    const kept = await ask(KEYS.enter)
    assert.equal((await filesIn(dir))['biome.jsonc'], old)
    assert.match(kept.output, /"\$schema": .*\n.*"extends": .*react-strict"/)
    assert.match(kept.output, /override the preset/)

    await ask(KEYS.down + KEYS.enter)
    const files = await filesIn(dir)
    assert.match(files['biome.jsonc'] ?? '', /react-strict/)
    assert.equal(files['biome.json'], undefined)
  },

  'questions: cancelling at any of them changes nothing': async () => {
    const dir = await project({ 'biome.json': '{}\n' }, false)
    const before = await filesIn(dir)
    const npm = await fakeManager('npm', 0)
    const steps: [string, string][] = [
      ['Which preset', KEYS.enter],
      ['already exists', KEYS.down + KEYS.enter],
      ['Git integration off?', 'y'],
      ['scripts to package.json?', 'y'],
      ['Go ahead?', 'n'],
    ]
    for (const [index, [question]] of steps.entries()) {
      const asked: typeof steps = [
        ...steps.slice(0, index),
        [question, index === steps.length - 1 ? 'n' : KEYS.ctrlC],
      ]
      const run = await answer(dir, asked, { install: true }, npm.env)
      assert.ok(run.cancelled, `"${question}" was not cancelled`)
      assert.deepEqual(await filesIn(dir), before, question)
    }
    await assert.rejects(npm.readLog(), 'the package manager was run')
  },

  'questions: react preselects react-balanced': async () => {
    const react = await project({
      'package.json': '{ "peerDependencies": { "react": ">=19" } }',
    })
    const plain = await project()
    for (const [dir, preset] of [
      [react, `${pkg.name}/react-balanced`],
      [plain, pkg.name],
    ] as const) {
      await answer(dir, [
        ['Which preset', KEYS.enter],
        ['scripts to package.json?', 'n'],
        ['Go ahead?', 'y'],
      ])
      const files = await filesIn(dir)
      const config = JSON.parse(files['biome.json'] ?? '{}') as Config
      assert.deepEqual(config.extends, [preset])
      assert.doesNotMatch(files['package.json'] ?? '', /scripts/)
      // `--yes` settles on the same preset and says which.
      const { output } = await cli(dir, [
        'init',
        '--yes',
        '--force',
        '--no-install',
      ])
      assert.ok(output.includes(preset), output)
    }
  },

  'questions: the Git integration can be left on': async () => {
    const dir = await project({}, false)
    const { output } = await answer(
      dir,
      [
        ['Git integration off?', 'n'],
        ['Go ahead?', 'y'],
      ],
      { preset: 'recommended', scripts: false }
    )
    const files = await filesIn(dir)
    assert.doesNotMatch(files['biome.json'] ?? '', /vcs/)
    assert.match(output, /Biome stops with an error/)
  },

  'questions: without a terminal the options are named': async () => {
    const dir = await project()
    await assertRefuses(dir, ['init'], '--preset', '--yes')
    await assertRefuses(dir, ['init', '--preset', 'react-strict'], '--yes')
    await write(dir, { 'biome.json': '{}\n' })
    await assertRefuses(dir, ['init'], '--preset', '--force', '--yes')
  },

  'scripts: --no-scripts adds none': async () => {
    const dir = await project()
    await initConfig(dir, ['--no-scripts'])
    assert.equal(await readFile(join(dir, 'package.json'), 'utf8'), MANIFEST)
  },

  'scripts: any layout of package.json stays valid': async () => {
    const added = { check: 'a', fix: 'b', format: 'c' }
    const names = Object.keys(added)
    const layouts = [
      '{}',
      '{ "name": "scripts", "a": { "scripts": {} } }',
      '{"scripts":{},"name":"app"}',
      '{\n  "scripts": {\n  }\n}\n',
      '{\r\n    "scripts": {\r\n        "a": "echo \\"}\\""\r\n    }\r\n}\r\n',
      '{\n  "name": "app",\n  "dependencies": {\n    "a": "1"\n  }\n}\n',
    ]
    for (const text of layouts) {
      const before = JSON.parse(text)
      const after = JSON.parse(addScripts(text, added))
      assert.deepEqual(Object.keys(after.scripts).slice(-3), names, text)
      for (const name of names) delete after.scripts[name]
      assert.deepEqual(after, { ...before, scripts: before.scripts ?? {} })
    }
  },

  'scripts: are added without touching the rest': async () => {
    const dir = await project({
      'package.json':
        '{\n\t"name": "app",\n\t"files": ["a", "b"],\n\t"scripts": {\n'
        + '\t\t"check": "tsc"\n\t}\n}',
    })
    const { output, status } = await cli(dir, ['init', '--yes', '--no-install'])
    assert.equal(status, 0, output)
    assert.match(output, /already exist: check\n/)
    assert.equal(
      await readFile(join(dir, 'package.json'), 'utf8'),
      '{\n\t"name": "app",\n\t"files": ["a", "b"],\n\t"scripts": {\n'
        + '\t\t"check": "tsc",\n\t\t"fix": "biome check --write",\n'
        + '\t\t"format": "biome format --write"\n\t}\n}'
    )
  },

  'usage: a broken package.json above the project is ignored': async () => {
    const top = await project({ 'package.json': '{ "name": ' }, false)
    await write(top, { 'code/app/package.json': MANIFEST })
    await initConfig(join(top, 'code/app'))
  },

  'usage: a folder without a package.json is refused': async () => {
    const dir = await project()
    await rm(join(dir, 'package.json'))
    await assertRefuses(dir, ['init', '--yes'], 'no package.json', dir)
  },

  'usage: a package.json that does not parse is refused': async () => {
    const dir = await project({ 'package.json': '{ "name": ' })
    await assertRefuses(dir, ['init', '--yes'], 'package.json')
  },
  'usage: no command and --help change nothing': async () => {
    const dir = await project()
    const before = await filesIn(dir)
    for (const args of [[], ['--help'], ['-h'], ['init', '--help']]) {
      const { output, status } = await cli(dir, args)
      assert.equal(status, 0, output)
      assert.match(output, /npx @dvashim\/biome-config@latest init/)
    }
    assert.deepEqual(await filesIn(dir), before)
  },

  'usage: unknown values are named': async () => {
    const dir = await project()
    await assertRefuses(dir, ['deploy'], 'deploy')
    await assertRefuses(dir, ['init', '--nope'], '--nope')
    await assertRefuses(dir, ['init', 'extra'], 'extra')
    await assertRefuses(dir, ['init', '--preset'], '--preset')
    await assertRefuses(dir, ['init', '--yes', '--preset', 'nope'], '"nope"')
  },
}

for (const { name } of MENU) {
  cases[`preset ${name}: its config loads and formats`] = async () => {
    const dir = await project()
    const config = await initConfig(dir, ['--preset', name])
    await installPresets(dir)
    assert.match(config.$schema ?? '', new RegExp(`/${target}/`))
    await write(dir, {
      'src/a.js': 'export const f = () => {\n\treturn "a";\n}',
    })
    const format: Command = [...biome.argv, 'format', '--write', 'src']
    const { output, status } = await execute(format, dir)
    assert.equal(status, 0, `Biome ${target} rejects it:\n${output}`)
    assert.equal(
      await readFile(join(dir, 'src/a.js'), 'utf8'),
      "export const f = () => {\n  return 'a'\n}\n"
    )
    await assertLoads(dir)
  }
}

for (const name of CONFIG_NAMES) {
  cases[`existing config: ${name} is replaced only with --force`] =
    async () => {
      const dir = await project({ [name]: '{ "formatter": {} }\n' })
      await assertRefuses(dir, ['init', '--yes'], name, '--force')
      await initConfig(dir, ['--force', '--preset', 'react-balanced'], name)
      const found = Object.keys(await filesIn(dir)).filter((path) =>
        CONFIG_NAMES.includes(path)
      )
      assert.deepEqual(found, [name])
      await installPresets(dir)
      await assertLoads(dir)
    }
}

const failures: string[] = []
try {
  for (const path of ['package.json', ...pkg.files]) {
    await cp(join(root, path), join(unpacked, path), { recursive: true })
  }
  await mapWithLimit(
    Object.entries(cases),
    availableParallelism(),
    async ([name, body]) => {
      try {
        await body()
      } catch (error) {
        const { message } = error as Error
        failures.push(`${name}\n${message.replaceAll(/^/gm, '  ')}`)
      }
    }
  )
} finally {
  await rm(base, { force: true, recursive: true })
}

if (failures.length > 0) {
  console.error(failures.join('\n\n'))
  console.error(`\n${failures.length} check(s) of \`init\` failed.`)
  process.exit(1)
}
console.log(
  `init works for ${MENU.length} presets in Biome ${target} (${biome.source}) — `
    + `${Object.keys(cases).length} cases`
)
