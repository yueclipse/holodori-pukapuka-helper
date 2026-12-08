// The Play screen. The engine plays your side; you make the rival's moves as they happen in the game. Without the engine
// (the browser can't run it), both sides are moved by hand.
import { applyMove, copyPos, fenOf, HAND, leaderCapture, legalMoves, other, outcome, parseMove } from './rules.js'
import { ART, pieceEl } from './pieces.js'
import { buildBoard, drawMove, ghostOf, squareAt } from './board.js'
import { onLang, resultText, t } from './i18n.js'
import { levelTitle } from './levels.js'
import * as eng from './engine.js'

const $ = (s) => document.querySelector(s)
const ENGINE_SIDE = 'w'
const THINK = [2000, 5000, 15000]
const THINK_STORE = 'pukapuka-think'

// game: { level, start, startResult, plies: [{ text, info, pos, key, result, by, eval, note }], at: the moves shown }
let game = null
let pos = null        // the position shown
let sel = null        // the piece picked up: { src: 'board', r, c } or { src: 'hand', side, kind }
let thinking = null   // the engine's search for the latest position: { id, info }
let searchId = 0
let drag = null
let over = null
let thinkMs = 2000

const manual = () => eng.engine.state === 'unsupported' || eng.engine.state === 'failed'
const latestPos = () => (game.plies.length ? game.plies.at(-1).pos : game.start)
const latestResult = () => (game.plies.length ? game.plies.at(-1).result : game.startResult)
const shownResult = () => (game.at ? game.plies[game.at - 1].result : game.startResult)
const atLatest = () => game.at === game.plies.length
const canMove = (side) => !!game && atLatest() && !shownResult() && side === pos.turn && (manual() || side !== ENGINE_SIDE)
const posAt = (at) => (at ? game.plies[at - 1].pos : game.start)

export function initPlay() {
  try {
    const saved = +localStorage.getItem(THINK_STORE)
    if (THINK.includes(saved)) thinkMs = saved
  } catch {}
  fillThink()
  wire()
  eng.onEngineState((state) => {
    if (!game) return
    render()
    if (state === 'ready') think(true)
  })
  onLang(() => {
    fillThink()
    if (game) render()
  })
}

export function openLevel(level) {
  cancelThinking()
  game = { level, start: copyPos(level.pos), plies: [], at: 0 }
  game.startResult = outcome(game.start, other(game.start.turn), [fenOf(game.start)])
  pos = copyPos(game.start)
  sel = null
  render()
  eng.loadEngine()
  think(true)
}

export function closeLevel() {
  cancelThinking()
  game = null
  sel = null
}

// ---------- the game ----------

function cancelThinking() {
  if (thinking) eng.cancel()
  thinking = null
}

// Starts the engine on the latest position when it's your side's move there. The engine gets the game from the level's
// start, so it knows which positions came before; `alone` gives it only the latest position.
function think(newGame = false, alone = false) {
  if (!game || thinking || manual() || eng.engine.state !== 'ready') return
  const p = latestPos()
  if (latestResult() || p.turn !== ENGINE_SIDE) return
  const quick = leaderCapture(p)   // the engine counts a leader on the far column as already won, so it gives no move
  if (quick) return addPly(quick, { by: 'engine', note: 'takeLeader' })
  const id = ++searchId
  thinking = { id, info: null }
  eng.search({
    start: alone ? p : game.start,
    moves: alone ? [] : game.plies.map((q) => q.text),
    ms: thinkMs,
    newGame,
    onInfo: (info) => {
      if (thinking?.id !== id) return
      thinking.info = info
      showEngine()
    },
    onDone: (move) => {
      if (thinking?.id !== id) return
      const info = thinking.info
      thinking = null
      const latest = latestPos()
      if (legalMoves(latest).includes(move)) return addPly(move, { by: 'engine', eval: info })
      if (move !== '(none)' && !alone) {   // the engine read the game differently: ask again with the position alone
        console.error(`Engine: ${move} isn't a move in this position`)
        return think(false, true)
      }
      const any = legalMoves(latest)[0]   // every move loses; the game still needs one
      if (any) addPly(any, { by: 'engine', note: 'allLose' })
      else render()
    },
  })
  render()
}

function addPly(text, extra = {}) {
  const done = applyMove(latestPos(), text)
  if (!done) return
  const key = fenOf(done.pos)
  const keys = [fenOf(game.start), ...game.plies.map((p) => p.key), key]
  const result = outcome(done.pos, done.info.side, keys)
  const follow = atLatest()
  game.plies.push({ text, info: done.info, pos: done.pos, key, result, by: 'hand', ...extra })
  if (follow) {
    game.at = game.plies.length
    pos = copyPos(done.pos)
  }
  sel = null
  render()
  think()
}

function showAt(at) {
  game.at = Math.max(0, Math.min(at, game.plies.length))
  pos = copyPos(posAt(game.at))
  sel = null
  render()
}

const step = (by) => showAt(game.at + by)

// Back to where you make the rival's move: the rival's last move and the engine's reply go (by hand: the last move)
function canUndo() {
  return manual() ? game.plies.length > 0 : game.plies.some((p) => p.info.side !== ENGINE_SIDE)
}

function undo() {
  if (!canUndo()) return
  cancelThinking()
  if (manual()) game.plies.pop()
  else while (game.plies.length && game.plies.pop().info.side === ENGINE_SIDE);
  showAt(game.plies.length)
  think()
}

function restart() {
  cancelThinking()
  game.plies = []
  showAt(0)
  think(true)
}

// ---------- moving pieces by hand ----------

function targetMoves(s) {
  if (!s) return []
  return legalMoves(pos).map(parseMove).filter((m) => (s.src === 'hand'
    ? m.drop && m.kind === s.kind
    : !m.drop && m.from[0] === s.r && m.from[1] === s.c))
}

function moveTo(s, sqEl) {
  if (!s || !sqEl) return null
  const [r, c] = sqEl.dataset.sq.split(',').map(Number)
  return targetMoves(s).find((m) => m.to[0] === r && m.to[1] === c)?.text ?? null
}

const sameSel = (a, b) => !!a && !!b && a.src === b.src && a.r === b.r && a.c === b.c && a.kind === b.kind && a.side === b.side

function markTargets() {
  const bd = $('#play-board')
  for (const el of bd.querySelectorAll('.target')) el.classList.remove('target', 'take')
  for (const el of document.querySelectorAll('#play-screen .pc.sel')) el.classList.remove('sel')
  if (!sel) return
  for (const m of targetMoves(sel)) squareAt(bd, ...m.to)?.classList.add('target', ...(pos.board[m.to[0]][m.to[1]] ? ['take'] : []))
  const piece = sel.src === 'board'
    ? squareAt(bd, sel.r, sel.c)?.querySelector('.pc')
    : $(`#hand-${sel.side} .pc[data-kind="${sel.kind}"]`)
  piece?.classList.add('sel')
}

function setOver(el) {
  if (el === over) return
  over?.classList.remove('over')
  over = el
  over?.classList.add('over')
}

function wire() {
  const root = $('#play-screen')
  root.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || drag || !game) return
    const sqEl = ev.target.closest('#play-board [data-sq]')
    const move = moveTo(sel, sqEl)
    if (move) {
      ev.preventDefault()
      return addPly(move)
    }
    const el = ev.target.closest('.pc.can')
    if (!el) {
      if (sel) {
        sel = null
        markTargets()
      }
      return
    }
    ev.preventDefault()
    const s = el.dataset.src === 'board'
      ? { src: 'board', r: +el.dataset.r, c: +el.dataset.c }
      : { src: 'hand', side: el.dataset.side, kind: el.dataset.kind }
    drag = { s, el, wasSel: sameSel(sel, s), x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, moved: false }
    sel = s
    markTargets()
  })

  document.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    if (!drag.moved) {
      if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 6) return
      drag.moved = true
      drag.ghost = ghostOf(drag.el)
      drag.el.classList.add('lifting')
    }
    drag.ghost.style.left = `${ev.clientX}px`
    drag.ghost.style.top = `${ev.clientY}px`
    setOver(document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#play-board .sq.target') ?? null)
  })

  document.addEventListener('pointerup', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    const d = drag
    drag = null
    setOver(null)
    d.ghost?.remove()
    d.el.classList.remove('lifting')
    if (d.moved) {
      const move = moveTo(sel, document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#play-board [data-sq]'))
      if (move) return addPly(move)
    } else if (d.wasSel) {
      sel = null   // a second tap on the picked-up piece puts it down
      markTargets()
    }
  })

  document.addEventListener('pointercancel', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return
    drag.ghost?.remove()
    drag.el.classList.remove('lifting')
    drag = null
    setOver(null)
  })

  document.addEventListener('keydown', (ev) => {
    if (!game || root.hidden || ev.target.closest?.('input, select, textarea')) return
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault()
      step(ev.key === 'ArrowLeft' ? -1 : 1)
    } else if (ev.key === 'Escape' && sel) {
      sel = null
      markTargets()
    }
  })

  $('#prev').addEventListener('click', () => step(-1))
  $('#next').addEventListener('click', () => step(1))
  $('#undo').addEventListener('click', undo)
  $('#restart').addEventListener('click', restart)
  $('#play-now').addEventListener('click', () => eng.playNow())
  $('#think').addEventListener('change', (ev) => {
    thinkMs = +ev.target.value
    try { localStorage.setItem(THINK_STORE, String(thinkMs)) } catch {}
  })
  new ResizeObserver(() => { if (game) drawLastMove() }).observe($('#play-board'))
}

// ---------- drawing ----------

function render() {
  if (!game) return
  $('#play-title').textContent = levelTitle(game.level)
  const notes = [manual() ? t('manualHint') : t('playHint')]
  if (game.level.hiddenHand) notes.push(t('hiddenHand'))
  $('#play-hint').textContent = notes.join(' ')

  const bd = $('#play-board')
  buildBoard(bd, pos.size, (sq, r, c) => {
    const p = pos.board[r][c]
    if (!p) return
    const el = pieceEl(p.side, p.kind, t('piece', p.side, p.kind))
    Object.assign(el.dataset, { src: 'board', r, c })
    if (canMove(p.side)) el.classList.add('can')
    sq.append(el)
  })

  for (const side of ['w', 'b']) {
    const slots = $(`#hand-${side} .slots`)
    slots.replaceChildren()
    for (const kind of HAND) {
      const n = pos.hands[side][kind]
      if (!n) continue
      const el = pieceEl(side, kind, t('piece', side, kind))
      el.dataset.src = 'hand'
      if (canMove(side)) el.classList.add('can')
      if (n > 1) el.append(Object.assign(document.createElement('span'), { className: 'count', textContent: `×${n}` }))
      slots.append(el)
    }
    if (!slots.children.length) slots.append(Object.assign(document.createElement('span'), { className: 'empty', textContent: t('nothing') }))
  }

  const r = shownResult()
  $('#play-status').textContent = !atLatest() ? t('lookingBack', game.at, game.plies.length)
    : r ? resultText(r)
      : manual() ? t(pos.turn === 'w' ? 'yourMove' : 'rivalMove')
        : pos.turn === ENGINE_SIDE ? t(eng.engine.state === 'ready' ? 'engineTurn' : 'engineWait')
          : t('rivalTurn')
  $('#play-status').className = `status ${r ? (r.winner ?? 'draw') : pos.turn}`
  $('#prev').disabled = game.at === 0
  $('#next').disabled = atLatest()
  $('#undo').disabled = !canUndo()
  $('#undo').title = t(manual() ? 'undoManualTitle' : 'undoTitle')
  $('#restart').disabled = !game.plies.length

  const list = $('#moves')
  list.replaceChildren(...game.plies.map((p, i) => {
    const li = document.createElement('li')
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'ply' + (i === game.at - 1 ? ' cur' : '') + (i >= game.at ? ' ahead' : '')
    btn.title = t('moveTitle', i + 1)
    btn.addEventListener('click', () => showAt(i + 1))
    btn.append(Object.assign(document.createElement('span'), { className: 'num', textContent: `${i + 1}` }), moveChip(p.info))
    li.append(btn)
    return li
  }))
  if (!game.plies.length) list.append(Object.assign(document.createElement('li'), { className: 'muted', textContent: t('noMoves') }))
  const cur = list.querySelector('.cur')   // kept in view by scrolling the list only, never the page
  if (cur && (cur.offsetTop < list.scrollTop || cur.offsetTop + cur.offsetHeight > list.scrollTop + list.clientHeight)) {
    list.scrollTop = cur.offsetTop - list.clientHeight / 2
  }

  markTargets()
  showEngine()
  drawLastMove()
}

function drawLastMove() {
  requestAnimationFrame(() => {
    if (!game) return
    drawMove($('#play-board'), game.at ? game.plies[game.at - 1].info : null)
  })
}

// A move as a chip: the piece's art in the mover's colour, then from→to (× a capture, + turns gold) or ↓ a placed piece
function moveChip(mv) {
  const el = document.createElement('span')
  el.className = `mv ${mv.side}`
  if (!mv.kind) {
    el.textContent = mv.text
    return el
  }
  const img = new Image()
  img.src = ART[mv.kind]
  const piece = t('piece', mv.side, mv.kind)
  if (mv.drop) {
    el.title = t('moveDrop', piece, mv.to)
    el.append(img, `↓${mv.to}`)
  } else {
    const took = mv.capture ? t('takes', mv.capture.side, mv.capture.kind) : ''
    el.title = t('moveStep', piece, mv.from, mv.to, took, mv.promote)
    el.append(img, `${mv.from}${mv.capture ? '×' : '→'}${mv.to}${mv.promote ? '+' : ''}`)
  }
  return el
}

// The moves of a line played out from a position, each described for its chip
function playLine(start, pv, max) {
  const out = []
  let p = start
  for (const text of pv.slice(0, max)) {
    const done = applyMove(p, text)
    if (!done) break
    out.push(done.info)
    p = done.pos
  }
  return out
}

// The engine searches as your side, so its scores are from your side: above 0 good for you
function scoreEl(info) {
  const el = document.createElement('span')
  el.title = t('scoreTitle')
  if (info.mate !== null) {
    const youWin = info.mate > 0
    el.textContent = t(youWin ? 'youWinIn' : 'rivalWinsIn', Math.abs(info.mate))
    el.className = `score ${youWin ? 'w' : 'b'}`
  } else {
    const v = info.cp / 100
    el.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2)
    el.className = `score${v > 0 ? ' w' : v < 0 ? ' b' : ''}`
  }
  return el
}

function row(labelText, ...children) {
  const el = document.createElement('div')
  el.className = 'eng-row'
  el.append(Object.assign(document.createElement('span'), { className: 'eng-label', textContent: labelText }), ...children)
  return el
}

function chips(moves) {
  const el = document.createElement('span')
  el.className = 'pv'
  el.append(...moves.map(moveChip))
  return el
}

const PV_SHOWN = 8

function showEngine() {
  if (!game) return
  const msg = $('#engine-msg')
  const out = $('#engine-out')
  const state = eng.engine.state
  out.replaceChildren()
  $('#play-now').hidden = !thinking
  $('#engine-settings').hidden = manual()
  if (manual()) {
    msg.textContent = t(state === 'unsupported' ? 'unsupported' : 'failed')
    return
  }
  if (state !== 'ready') {
    msg.textContent = t('loading')
    return
  }
  if (thinking && atLatest()) {
    const info = thinking.info
    msg.textContent = t('thinking') + (info ? ` · ${t('depth', info.depth)}` : '')
    if (info) out.append(row(t('expected'), scoreEl(info), chips(playLine(latestPos(), info.pv, PV_SHOWN))))
    return
  }
  // the engine's last move up to the position shown
  let i = game.at - 1
  while (i >= 0 && game.plies[i].by !== 'engine') i--
  const notes = []
  if (!atLatest()) notes.push(t('latestOnly'))
  else if (shownResult()) notes.push(t('gameOver'))
  else if (pos.turn !== ENGINE_SIDE) notes.push(t('waitRival'))
  if (i >= 0) {
    const ply = game.plies[i]
    if (ply.note) notes.unshift(t(ply.note))
    const played = [moveChip(ply.info)]
    if (ply.eval) played.push(scoreEl(ply.eval))
    out.append(row(t('played'), ...played))
    if (ply.eval?.pv[0] === ply.text && ply.eval.pv.length > 1) {
      out.append(row(t('expected'), chips(playLine(ply.pos, ply.eval.pv.slice(1), PV_SHOWN))))
    }
  }
  msg.textContent = notes.join(' ')
}

function fillThink() {
  $('#think').replaceChildren(...THINK.map((ms) => Object.assign(document.createElement('option'), {
    value: ms, textContent: t('sec', ms / 1000), selected: ms === thinkMs,
  })))
}
