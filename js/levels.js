// The game's levels, from data/levels.json. Each level has a start position written as
// rows: the board's rows from the top, columns 1–4 from the left (your side), '.' empty, uppercase yours, lowercase the rival's
// hand: the pieces held, uppercase yours
// Normal stages have `stage`; challenge levels are one entry per starting layout, with the challenge numbers using it.
// Only the levels whose start is among STARTS are offered.
import { emptyBoard, emptyHands, fenOf } from './rules.js'
import { t } from './i18n.js'
import { STARTS } from './starts.js'

const SALT = 'j4ka8026ekwmqany'

export function decode(level) {
  const pos = { size: level.size, board: emptyBoard(), hands: emptyHands(), turn: 'w' }
  level.rows.forEach((row, r) => {
    ;[...row].forEach((ch, c) => {
      if (ch === '.') return
      pos.board[r][c] = { side: ch === ch.toUpperCase() ? 'w' : 'b', kind: ch.toUpperCase() }
    })
  })
  for (const ch of level.hand) pos.hands[ch === ch.toUpperCase() ? 'w' : 'b'][ch.toUpperCase()]++
  return pos
}

export async function fingerprint(pos) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SALT + fenOf(pos)))
  return [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function loadLevels(url = 'data/levels.json') {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
  const data = await r.json()
  const levels = data.levels.map((lv) => ({ ...lv, pos: decode(lv) }))
  // crypto.subtle needs a secure page; so does the engine, which then stays off and the board is moved by hand
  if (!globalThis.crypto?.subtle) return levels
  const known = new Set(STARTS)
  const prints = await Promise.all(levels.map((lv) => fingerprint(lv.pos)))
  return levels.filter((_, i) => known.has(prints[i]))
}

// 63, 64, 65, 78 → "63–65, 78"
export function ranges(numbers) {
  const out = []
  for (let i = 0; i < numbers.length; i++) {
    let j = i
    while (j + 1 < numbers.length && numbers[j + 1] === numbers[j] + 1) j++
    out.push(j > i ? `${numbers[i]}–${numbers[j]}` : `${numbers[i]}`)
    i = j
  }
  return out.join(', ')
}

export const isNormal = (lv) => lv.stage !== undefined

export function levelTitle(lv) {
  return isNormal(lv) ? t('stage', lv.stage) : t('challenges', ranges(lv.challenges), lv.challenges.length > 1)
}

// Whether a level starts with each placed leader on its square: leaders is { w: [r, c] | null, b: [r, c] | null }
export function fits(lv, size, leaders) {
  if (lv.size !== size) return false
  for (const side of ['w', 'b']) {
    const at = leaders[side]
    if (!at) continue
    const p = lv.pos.board[at[0]][at[1]]
    if (p?.side !== side || p.kind !== 'L') return false
  }
  return true
}
