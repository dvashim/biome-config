#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { InitError, init, MENU } from './init.js'
import { CancelledError } from './prompt.js'

const NAME = '@dvashim/biome-config'

const USAGE = `Set up Biome with one of the ${NAME} presets.

Usage:
  npx ${NAME}@latest init [options]

Options:
  --preset <name>  the preset to extend, without asking
  -y, --yes        accept every default, including the detected preset
  --force          replace an existing Biome config
  --no-install     write the config without installing the packages
  --no-scripts     leave the scripts in package.json alone
  -h, --help       show this text

Presets:
${MENU.map(({ name, description }) => `  ${name.padEnd(22)} ${description}`).join('\n')}
`

/**
 * @param {string} message
 * @returns {never}
 */
function fail(message) {
  console.error(message)
  process.exit(1)
}

function parse() {
  try {
    return parseArgs({
      allowNegative: true,
      allowPositionals: true,
      options: {
        force: { default: false, type: 'boolean' },
        help: { default: false, short: 'h', type: 'boolean' },
        install: { default: true, type: 'boolean' },
        preset: { type: 'string' },
        scripts: { default: true, type: 'boolean' },
        yes: { default: false, short: 'y', type: 'boolean' },
      },
    })
  } catch (error) {
    // The first sentence names the option that is unknown or lacks its value.
    const [problem] = /** @type {Error} */ (error).message.split('. ')
    return fail(`${problem}\n\nRun with --help to see the options.`)
  }
}

const { positionals, values: options } = parse()
const [command, ...rest] = positionals

if (options.help || command === undefined) {
  console.log(USAGE)
} else if (command !== 'init') {
  fail(`Unknown command "${command}". The only command is "init".`)
} else if (rest.length > 0) {
  fail(`Unknown argument "${rest[0]}". To name a preset, use --preset <name>.`)
} else {
  try {
    await init(options, {
      cwd: process.cwd(),
      env: process.env,
      input: process.stdin,
      interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
      output: process.stdout,
    })
  } catch (error) {
    if (error instanceof CancelledError) {
      fail('Cancelled. Nothing was changed.')
    }
    if (error instanceof InitError) fail(error.message)
    throw error
  }
}
