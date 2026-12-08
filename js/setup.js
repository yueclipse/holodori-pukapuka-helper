// The Levels screen: a board where only the two leaders can be placed, and the levels that start with them there.
import { HAND } from './rules.js'
import { pieceEl, tileSvg } from './pieces.js'
import { buildBoard, ghostOf, miniBoard } from './board.js'
import { t, onLang } from './i18n.js'
import { fits, isNormal, levelTitle } from './levels.js'

const $ = (s) => document.querySelector(s)
const SIDES = ['w', 'b']

let levels = []
let cards = []                        // [{ lv, el }]
let size = 3
const leaders = { w: null, b: null }  // each leader's square, [r, c], or null
let filter = 'all'                    // all | normal | challenge
let sel = null                        // the leader picked up: 'w' or 'b'
let drag = null
let over = null

export function initSetup(list) {
  levels = list
  buildCards()
  wire()
  render()
  onLang(() => {
    buildCards()
    render()
  })
}

// Takes both leaders off the board, so the list shows every level again
export function clearLeaders() {
  leaders.w = null
  leaders.b = null
  sel = null
  render()
}

function buildCards() {
  cards = levels.map((lv) => ({ lv, el: cardEl(lv) }))
  $('#cards').replaceChildren(...cards.map((c) => c.el))
}

function heldEl(pos, side) {
  const el = document.createElement('span')
  el.className = `held ${side}`
  for (const kind of HAND) for (let n = 0; n < pos.hands[side][kind]; n++) el.append(tileSvg(side, kind))
  return el
}

function cardEl(lv) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'card'
  const title = levelTitle(lv)
  const head = document.createElement('span')
  head.className = 'card-title'
  head.textContent = title
  el.append(head)
  if (lv.standardStart) {
    el.append(Object.assign(document.createElement('span'), { className: 'card-sub', textContent: t('standardStart') }))
  }
  const holds = document.createElement('span')
  holds.className = 'holds'
  holds.append(heldEl(lv.pos, 'w'), heldEl(lv.pos, 'b'))
  el.append(miniBoard(lv.pos), holds)
  el.addEventListener('click', () => { location.hash = `#/${lv.id}` })
  return el
}

// Whether a level is on the board size shown and in filter f (all | normal | challenge)
const inFilter = (lv, f) => lv.size === size && (f === 'all' || (f === 'normal') === isNormal(lv))

function place(side, r, c) {
  const rival = side === 'w' ? 'b' : 'w'
  if (leaders[rival]?.[0] === r && leaders[rival]?.[1] === c) leaders[rival] = null   // replaces what's there
  leaders[side] = [r, c]
}

function render() {
  for (const b of document.querySelectorAll('[data-size]')) b.classList.toggle('on', +b.dataset.size === size)
  for (const b of document.querySelectorAll('[data-filter]')) {
    b.classList.toggle('on', b.dataset.filter === filter)
    b.disabled = !levels.some((lv) => inFilter(lv, b.dataset.filter))   // nothing of that kind on this board size
  }
  $('#clear').disabled = !leaders.w && !leaders.b

  const bd = $('#setup-board')
  buildBoard(bd, size, (sq, r, c) => {
    if (sel) sq.classList.add('target')
    for (const side of SIDES) {
      if (leaders[side]?.[0] !== r || leaders[side]?.[1] !== c) continue
      const el = pieceEl(side, 'L', t('piece', side, 'L'))
      el.classList.add('can')
      if (sel === side) el.classList.add('sel')
      sq.append(el)
    }
  })
  bd.classList.toggle('picking', !!sel)

  for (const side of SIDES) {
    const tray = $(`#tray-${side}`)
    const name = t('piece', side, 'L')
    let token = tray.querySelector('.token')
    if (!token) {
      token = document.createElement('button')
      token.type = 'button'
      token.className = `token ${side}`
      token.dataset.side = side
      tray.append(token)
    }
    const pc = pieceEl(side, 'L', name)
    pc.removeAttribute('title')
    token.replaceChildren(pc, Object.assign(document.createElement('span'), { textContent: name }))
    token.classList.toggle('sel', sel === side)
    token.classList.toggle('placed', !!leaders[side])
  }

  let shown = 0
  let total = 0
  for (const { lv, el } of cards) {
    const listed = inFilter(lv, filter)
    const ok = listed && fits(lv, size, leaders)
    total += listed
    shown += ok
    el.hidden = !ok
  }
  $('#count').textContent = t('count', shown, total)
  $('#no-fit').hidden = shown > 0 || total === 0   // only when the leaders rule out every level there is
}

function squareFrom(x, y) {
  return document.elementFromPoint(x, y)?.closest('#setup-board [data-sq]') ?? null
}

function setOver(el) {
  if (el === over) return
  over?.classList.remove('over')
  over = el
  over?.classList.add('over')
}

function wire() {
  for (const b of document.querySelectorAll('[data-size]')) {
    b.addEventListener('click', () => {
      size = +b.dataset.size
      if (!levels.some((lv) => inFilter(lv, filter))) filter = 'all'
      for (const side of SIDES) if (leaders[side] && leaders[side][0] >= size) leaders[side] = null
      render()
    })
  }
  for (const b of document.querySelectorAll('[data-filter]')) {
    b.addEventListener('click', () => {
      filter = b.dataset.filter
      render()
    })
  }
  $('#clear').addEventListener('click', clearLeaders)
  $('#play-screen .back').addEventListener('click', clearLeaders)   // ← Levels starts a fresh search
  $('#skip').addEventListener('click', () => $('#list').scrollIntoView({ behavior: 'smooth', block: 'start' }))

  $('#levels-screen').addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || drag) return
    const token = ev.target.closest('.token')
    const piece = ev.target.closest('#setup-board .pc')
    if (token || piece) {
      ev.preventDefault()
      const side = (token ?? piece).dataset.side
      drag = { side, from: piece ? 'board' : 'tray', wasSel: sel === side, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId,
        moved: false, node: piece ?? token.querySelector('.pc') }
      if (sel !== side) {
        sel = side
        render()
        drag.node = piece ? $(`#setup-board .pc.${side}`) : token.querySelector('.pc')
      }
      return
    }
    const sq = ev.target.closest('#setup-board [data-sq]')
    if (sq && sel) {
      const [r, c] = sq.dataset.sq.split(',').map(Number)
      place(sel, r, c)
      sel = null
      render()
    } else if (sel && !ev.target.closest('button, select, a')) {
      sel = null
      render()
    }
  })

  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    if (!drag.moved) {
      if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 6) return
      drag.moved = true
      drag.ghost = ghostOf(drag.node)
      drag.node.classList.add('lifting')
    }
    drag.ghost.style.left = `${ev.clientX}px`
    drag.ghost.style.top = `${ev.clientY}px`
    setOver(squareFrom(ev.clientX, ev.clientY))
  })

  document.addEventListener('pointerup', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    const d = drag
    drag = null
    setOver(null)
    d.ghost?.remove()
    if (d.moved) {
      const sq = squareFrom(ev.clientX, ev.clientY)
      if (sq) {
        const [r, c] = sq.dataset.sq.split(',').map(Number)
        place(d.side, r, c)
      } else if (d.from === 'board') {
        leaders[d.side] = null   // dragged off the board
      }
      sel = null
    } else if (d.wasSel) {
      if (d.from === 'board') leaders[d.side] = null   // a second tap on a placed leader takes it off
      sel = null
    }
    render()
  })

  document.addEventListener('pointercancel', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    drag.ghost?.remove()
    drag = null
    setOver(null)
    render()
  })

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sel && !$('#levels-screen').hidden) {
      sel = null
      render()
    }
  })
}
