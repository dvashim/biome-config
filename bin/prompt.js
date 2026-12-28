import { clearScreenDown, emitKeypressEvents, moveCursor } from 'node:readline'
import { styleText } from 'node:util'

/**
 * Where a question is asked. Both ends are passed in rather than taken from
 * `process`, so `check:init` can answer with simulated keys.
 *
 * @typedef {object} Terminal
 * @property {NodeJS.ReadableStream & { setRawMode?: (mode: boolean) => unknown }} input
 * @property {NodeJS.WritableStream & { columns?: number }} output
 */

/**
 * @typedef {object} Key
 * @property {string} [name]
 * @property {boolean} [ctrl]
 */

/**
 * @template T
 * @typedef {object} Choice
 * @property {T} value
 * @property {string} label
 * @property {string} [hint]
 */

/** The user pressed Ctrl+C or Escape, or said no to the plan. */
export class CancelledError extends Error {}

const HIDE_CURSOR = '\u001B[?25l'
const SHOW_CURSOR = '\u001B[?25h'

/**
 * @param {Terminal} terminal
 * @param {Parameters<typeof styleText>[0]} format
 * @param {string} text
 */
export function style({ output }, format, text) {
  return styleText(format, text, {
    stream: /** @type {NodeJS.WriteStream} */ (output),
  })
}

/**
 * Hands each keypress to `onKey` until it returns something other than
 * `undefined`. Raw mode and the cursor are restored however this ends, because a
 * terminal left in raw mode shows nothing the user types afterwards.
 *
 * @template T
 * @param {Terminal} terminal
 * @param {(key: Key) => T | undefined} onKey
 * @returns {Promise<T>}
 */
async function readKeys({ input, output }, onKey) {
  /** @type {PromiseWithResolvers<T>} */
  const { promise, reject, resolve } = Promise.withResolvers()
  /** @param {string | undefined} _text @param {Key} key */
  const onKeypress = (_text, key) => {
    if (key.name === 'escape' || (key.ctrl && key.name === 'c')) {
      reject(new CancelledError())
      return
    }
    const answer = onKey(key)
    if (answer !== undefined) resolve(answer)
  }
  // Input that ends can no longer answer, and waiting for it would hang.
  const onEnd = () => reject(new CancelledError())

  emitKeypressEvents(input)
  input.on('keypress', onKeypress)
  input.on('end', onEnd)
  try {
    input.setRawMode?.(true)
    output.write(HIDE_CURSOR)
    input.resume()
    return await promise
  } finally {
    input.off('keypress', onKeypress)
    input.off('end', onEnd)
    input.pause()
    input.setRawMode?.(false)
    output.write(SHOW_CURSOR)
  }
}

/**
 * Asks the user to pick one of `choices` with the arrow keys and Enter.
 *
 * @template T
 * @param {Terminal} terminal
 * @param {string} question
 * @param {Choice<T>[]} choices
 * @param {number} [initial]
 * @returns {Promise<T>}
 */
export async function select(terminal, question, choices, initial = 0) {
  const { output } = terminal
  const labelWidth = Math.max(...choices.map(({ label }) => label.length))
  // A line that wraps would take two rows, and redrawing counts one per choice.
  const maxWidth = (output.columns || 80) - 1
  let current = initial

  const draw = () => {
    for (const [index, { hint = '', label }] of choices.entries()) {
      const active = index === current
      const start = `${active ? '>' : ' '} ${label.padEnd(labelWidth)}`
      const end = `  ${hint}`.slice(0, Math.max(0, maxWidth - start.length))
      output.write(
        `${active ? style(terminal, 'cyan', start) : start}${style(terminal, 'dim', end)}\n`
      )
    }
  }
  const erase = () => {
    moveCursor(output, 0, -choices.length)
    clearScreenDown(output)
  }

  output.write(`${style(terminal, 'bold', question)}\n`)
  draw()
  const answer = await readKeys(terminal, ({ name }) => {
    if (name === 'return' || name === 'enter') return { index: current }
    const step = { down: 1, j: 1, k: -1, up: -1 }[name ?? '']
    if (step === undefined) return undefined
    current = (current + step + choices.length) % choices.length
    erase()
    draw()
    return undefined
  })
  const chosen = /** @type {Choice<T>} */ (choices[answer.index])
  erase()
  output.write(`${style(terminal, 'cyan', `> ${chosen.label}`)}\n\n`)
  return chosen.value
}

/**
 * Asks a yes/no question. Enter gives the default.
 *
 * @param {Terminal} terminal
 * @param {string} question
 * @returns {Promise<boolean>}
 */
export async function confirm(terminal, question) {
  const { output } = terminal
  output.write(`${style(terminal, 'bold', question)} (Y/n) `)
  try {
    const answer = await readKeys(terminal, ({ name }) => {
      if (name === 'y' || name === 'return' || name === 'enter') return true
      return name === 'n' ? false : undefined
    })
    output.write(style(terminal, 'cyan', answer ? 'yes' : 'no'))
    return answer
  } finally {
    output.write('\n\n')
  }
}
