// The game's rules. A position is { size, board, hands, turn }:
// - size: rows on the board, 3 (the 3×4 game) or 4; there are always 4 columns
// - board[row][col]: { side, kind } or null; row a = 0 at the top, column 1 = 0 on the left
// - hands: { w: { C, E, G }, b: { C, E, G } }, the pieces each side holds
// - turn: 'w' (you, on the left, moving right) or 'b' (the rival, on the right, moving left)
// Kinds: L leader, G dolphin, E whale, C turtle, H gold turtle.
// Moves are written as the engine writes them: b2b3, a3a4+ (turns gold), C@a2 (placed from the hand).

// Each kind's steps as (sideways, forward)
const ALL8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
export const MOVES = {
  L: ALL8,
  G: [[0, 1], [0, -1], [-1, 0], [1, 0]],
  E: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  C: [[0, 1]],
  H: [[0, 1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1]],
}
export const HAND = ['C', 'E', 'G']   // the only kinds a hand can hold
export const ROWS = 'abcd'

export const emptyBoard = () => Array.from({ length: 4 }, () => Array(4).fill(null))
export const emptyHands = () => ({ w: { C: 0, E: 0, G: 0 }, b: { C: 0, E: 0, G: 0 } })
export const other = (side) => (side === 'w' ? 'b' : 'w')
export const ahead = (side) => (side === 'w' ? 1 : -1)     // forward, in columns
export const farCol = (side) => (side === 'w' ? 3 : 0)     // where a side's leader wins and its turtle turns gold
export const sqName = (r, c) => ROWS[r] + (c + 1)

export const copyPos = (p) => ({
  size: p.size,
  board: p.board.map((row) => row.map((q) => q && { ...q })),
  hands: { w: { ...p.hands.w }, b: { ...p.hands.b } },
  turn: p.turn,
})

// The engine's letter for a piece: uppercase yours, a gold turtle +C
export const letter = (side, kind) => {
  const ch = kind === 'H' ? 'C' : kind
  return (kind === 'H' ? '+' : '') + (side === 'w' ? ch : ch.toLowerCase())
}

export function parseMove(text) {
  let m = /^([A-Z])@([a-d])(\d)$/.exec(text)
  if (m) return { text, drop: true, kind: m[1], to: [ROWS.indexOf(m[2]), +m[3] - 1] }
  m = /^([a-d])(\d)([a-d])(\d)(\+?)$/.exec(text)
  if (m) return { text, from: [ROWS.indexOf(m[1]), +m[2] - 1], to: [ROWS.indexOf(m[3]), +m[4] - 1], promote: !!m[5] }
  return null
}

// The position after a move, and the move described; null if it doesn't fit the position
export function applyMove(pos, text) {
  const m = parseMove(text)
  if (!m) return null
  const side = pos.turn
  const next = copyPos(pos)
  const b = next.board
  const [r2, c2] = m.to
  let info
  if (m.drop) {
    if (!next.hands[side][m.kind] || b[r2]?.[c2] !== null) return null
    b[r2][c2] = { side, kind: m.kind }
    next.hands[side][m.kind]--
    info = { text, side, kind: m.kind, to: sqName(r2, c2), drop: true }
  } else {
    const [r1, c1] = m.from
    const p = b[r1]?.[c1]
    if (!p || p.side !== side) return null
    const cap = b[r2][c2]
    if (cap && cap.kind !== 'L') next.hands[side][cap.kind === 'H' ? 'C' : cap.kind]++   // a gold turtle goes back to green
    b[r2][c2] = { side, kind: m.promote ? 'H' : p.kind }
    b[r1][c1] = null
    info = { text, side, kind: p.kind, from: sqName(r1, c1), to: sqName(r2, c2), capture: cap, promote: m.promote }
  }
  next.turn = other(side)
  return { pos: next, info }
}

// Every move of the side to move, by the game's rules: a leader may step where it can be taken
export function legalMoves(pos) {
  const side = pos.turn
  const out = []
  for (let r = 0; r < pos.size; r++) {
    for (let c = 0; c < 4; c++) {
      const p = pos.board[r][c]
      if (!p || p.side !== side) continue
      for (const [s, f] of MOVES[p.kind]) {
        const r2 = r + s
        const c2 = c + f * ahead(side)
        if (r2 < 0 || r2 >= pos.size || c2 < 0 || c2 > 3 || pos.board[r2][c2]?.side === side) continue
        out.push(sqName(r, c) + sqName(r2, c2) + (p.kind === 'C' && c2 === farCol(side) ? '+' : ''))   // always turns gold
      }
    }
  }
  for (const kind of HAND) {
    if (!pos.hands[side][kind]) continue
    for (let r = 0; r < pos.size; r++) for (let c = 0; c < 4; c++) if (!pos.board[r][c]) out.push(`${kind}@${sqName(r, c)}`)
  }
  return out
}

// Whether a piece of `side` could step onto (r, c)
export function attacks(pos, side, r, c) {
  for (let r1 = 0; r1 < pos.size; r1++) {
    for (let c1 = 0; c1 < 4; c1++) {
      const p = pos.board[r1][c1]
      if (p?.side === side && MOVES[p.kind].some(([s, f]) => r1 + s === r && c1 + f * ahead(side) === c)) return true
    }
  }
  return false
}

export function leaderAt(pos, side) {
  for (let r = 0; r < pos.size; r++) for (let c = 0; c < 4; c++) if (pos.board[r][c]?.side === side && pos.board[r][c].kind === 'L') return [r, c]
  return null
}

// The engine's FEN: the columns from the rightmost, each read from the top row down; then the hands and the side to move.
// Also the key that tells repeated positions apart.
export function fenOf(pos) {
  const groups = []
  for (let c = 3; c >= 0; c--) {
    let s = ''
    let empty = 0
    for (let r = 0; r < pos.size; r++) {
      const p = pos.board[r][c]
      if (!p) { empty++; continue }
      if (empty) { s += empty; empty = 0 }
      s += letter(p.side, p.kind)
    }
    if (empty) s += empty
    groups.push(s)
  }
  const hand = ['w', 'b'].map((side) => HAND.map((k) => letter(side, k).repeat(pos.hands[side][k])).join('')).join('') || '-'
  return `${groups.join('/')}[${hand}] ${pos.turn} 0 1`
}

export const variantOf = (pos) => (pos.size === 3 ? 'pukapuka' : 'pukapuka4x4')

// A move of the side to move that takes the rival's leader, if there is one: it wins at once
export function leaderCapture(pos) {
  const target = leaderAt(pos, other(pos.turn))
  if (!target) return null
  return legalMoves(pos).find((t) => {
    const m = parseMove(t)
    return !m.drop && m.to[0] === target[0] && m.to[1] === target[1]
  }) ?? null
}

// How the game stands after `mover` has moved (pos has the other side to move), checked in this order.
// `keys` holds the fenOf of every position of the game so far, this one included.
// Returns { winner: 'w' | 'b' | null (a draw), reason }, or null while the game goes on. Reasons:
// capture (the winner took the leader), reached (the winner's leader reached the far column and wasn't taken),
// safe (the winner's leader reached the far column where it can't be taken), repetition, stuck (the loser has no move).
export function outcome(pos, mover, keys) {
  const rival = other(mover)
  const mine = leaderAt(pos, mover)
  const theirs = leaderAt(pos, rival)
  if (!theirs) return { winner: mover, reason: 'capture' }
  if (theirs[1] === farCol(rival)) return { winner: rival, reason: 'reached' }
  if (mine && mine[1] === farCol(mover) && !attacks(pos, rival, ...mine)) return { winner: mover, reason: 'safe' }
  const key = fenOf(pos)
  if (keys.filter((k) => k === key).length >= 3) return { winner: null, reason: 'repetition' }
  if (!legalMoves(pos).length) return { winner: mover, reason: 'stuck' }
  return null
}
