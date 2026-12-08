// A board as the game shows it: you on the left moving right, the rival on the right moving left. Row letters a–d run
// down its left side and column numbers 1–4 along its foot: the square names the move list uses.
import { ROWS } from './rules.js'
import { svg, tileSvg } from './pieces.js'

function label(text) {
  const el = document.createElement('div')
  el.className = 'lbl'
  el.textContent = text
  return el
}

// Rebuilds el as a board of `size` rows; fill(square, r, c) puts in what the square holds
export function buildBoard(el, size, fill) {
  el.replaceChildren()
  el.style.setProperty('--rows', size)
  for (let r = 0; r < size; r++) {
    el.append(label(ROWS[r]))
    for (let c = 0; c < 4; c++) {
      const sq = document.createElement('div')
      sq.className = 'sq' + (c === 0 ? ' camp-w' : '') + (c === 3 ? ' camp-b' : '')
      sq.dataset.sq = `${r},${c}`
      fill(sq, r, c)
      el.append(sq)
    }
  }
  el.append(label(''))
  for (let c = 0; c < 4; c++) el.append(label(String(c + 1)))
  el.append(svg('svg', { class: 'arrows' }))
}

export const squareAt = (boardEl, r, c) => boardEl.querySelector(`[data-sq="${r},${c}"]`)

// A move drawn on the board in its side's colour: an arrow from square to square, or a dashed ring around a square
// a piece was placed on from the hand. mv uses square names (b2) as rules.applyMove describes a move.
export function drawMove(boardEl, mv) {
  const layer = boardEl.querySelector('.arrows')
  if (!layer) return
  layer.replaceChildren()
  if (!mv || !boardEl.offsetWidth) return
  const box = boardEl.getBoundingClientRect()
  layer.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
  const centre = (name) => {
    const b = squareAt(boardEl, ROWS.indexOf(name[0]), +name.slice(1) - 1)?.getBoundingClientRect()
    return b && { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2, size: b.width }
  }
  const to = centre(mv.to)
  if (!to) return
  const g = svg('g', { class: `move ${mv.side}` })
  const w = to.size * 0.13
  if (mv.drop) {
    g.append(svg('circle', { cx: to.x, cy: to.y, r: to.size * 0.47, fill: 'none', 'stroke-width': w * 0.55, 'stroke-dasharray': `${w} ${w * 0.6}` }))
  } else {
    const from = centre(mv.from)
    if (!from) return
    g.append(svg('polygon', { points: arrow(from, to, w), stroke: 'none' }))
  }
  layer.append(g)
}

// A shaft w wide from the centre of one square towards the next, with a head ending short of its centre
function arrow(a, b, w) {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const ux = (b.x - a.x) / len
  const uy = (b.y - a.y) / len
  const tip = { x: b.x - ux * b.size * 0.12, y: b.y - uy * b.size * 0.12 }
  const head = w * 2.4
  const base = { x: tip.x - ux * head, y: tip.y - uy * head }
  const side = (p, d) => `${(p.x - uy * d).toFixed(1)},${(p.y + ux * d).toFixed(1)}`
  return [side(a, w / 2), side(base, w / 2), side(base, w * 1.2), `${tip.x.toFixed(1)},${tip.y.toFixed(1)}`,
    side(base, -w * 1.2), side(base, -w / 2), side(a, -w / 2)].join(' ')
}

// A small board drawn without labels, for the level cards
export function miniBoard(pos) {
  const el = document.createElement('div')
  el.className = 'mini'
  el.style.setProperty('--rows', pos.size)
  for (let r = 0; r < pos.size; r++) {
    for (let c = 0; c < 4; c++) {
      const sq = document.createElement('div')
      sq.className = 'msq' + (c === 0 ? ' camp-w' : '') + (c === 3 ? ' camp-b' : '')
      const p = pos.board[r][c]
      if (p) sq.append(tileSvg(p.side, p.kind))
      el.append(sq)
    }
  }
  return el
}

// The piece that follows the pointer while dragging
export function ghostOf(pieceNode) {
  const rect = pieceNode.getBoundingClientRect()
  const g = pieceNode.cloneNode(true)
  g.classList.remove('sel', 'can')
  g.classList.add('ghost')
  g.style.width = `${rect.width}px`
  g.style.height = `${rect.height}px`
  document.body.append(g)
  return g
}
