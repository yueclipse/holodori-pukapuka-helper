// Piece tiles: the game's art in a ring of the side's colour, with a white dot on the ring for each way the piece can step.
// Forward is to the right for your pieces and to the left for the rival's, as the board is drawn.
import { MOVES, ahead } from './rules.js'

export const ART = {
  L: 'img/pieces/leader.webp',
  G: 'img/pieces/dolphin.webp',
  E: 'img/pieces/whale.webp',
  C: 'img/pieces/turtle.webp',
  H: 'img/pieces/turtle-gold.webp',
}

export function svg(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  return el
}

// The tile in a 100×100 box: the ring's centre line 7.5 in from the edge, corners of radius 15
const EDGE = 7.5
const RADIUS = 15
const CORNER = EDGE + RADIUS - RADIUS * Math.SQRT1_2   // where the 45° line meets the rounded corner

// Where the dot for a step sits on the ring: x to the right, y down the screen
function dotAt(x, y) {
  const at = (step) => (step === 0 ? 50 : x && y ? (step < 0 ? CORNER : 100 - CORNER) : step < 0 ? EDGE : 100 - EDGE)
  return [at(x), at(y)]
}

export function tileSvg(side, kind) {
  const tile = svg('svg', { class: `tile ${side}`, viewBox: '0 0 100 100' })
  const art = svg('image', { x: 13, y: 20, width: 74, height: 60, preserveAspectRatio: 'xMidYMid meet', href: ART[kind] })
  const dots = svg('g', { class: 'dots' })
  // the board is sideways: forward is along the row, sideways is up and down
  for (const [s, f] of MOVES[kind]) {
    const [cx, cy] = dotAt(f * ahead(side), s)
    dots.append(svg('circle', { cx: cx.toFixed(2), cy: cy.toFixed(2), r: 4.2 }))
  }
  tile.append(svg('rect', { class: 'base', x: EDGE, y: EDGE, width: 100 - 2 * EDGE, height: 100 - 2 * EDGE, rx: RADIUS }), art, dots)
  return tile
}

// A piece: its tile, named on hover
export function pieceEl(side, kind, name) {
  const el = document.createElement('div')
  el.className = `pc ${side}`
  el.dataset.side = side
  el.dataset.kind = kind
  el.title = name
  el.append(tileSvg(side, kind))
  return el
}
