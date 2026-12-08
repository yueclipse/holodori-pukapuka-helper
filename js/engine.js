// Fairy-Stockfish, compiled to WebAssembly, running in this page with threads. Threads need cross-origin isolation
// (SharedArrayBuffer): the server's headers give it, or coi-serviceworker.js where the server can't send them.
// One search at a time: a new search stops the running one first, and a stopped search's bestmove is dropped.
import { fenOf, variantOf } from './rules.js'

export const engine = { state: 'off' }   // off | loading | ready | unsupported | failed

const HASH_MB = 32
const LOAD_TIMEOUT = 30000
const listeners = new Set()
let sf = null
let loading = null
let waiters = []
let running = null   // the search the engine is on: { req, dropped }
let queued = null    // the search to start next
let variant = null   // as last sent

export const onEngineState = (f) => listeners.add(f)

function setState(state) {
  engine.state = state
  for (const f of listeners) f(state)
}

function send(...lines) {
  for (const line of lines) sf.postMessage(line)
}

const until = (test) => new Promise((resolve) => waiters.push((line) => (test(line) ? (resolve(), true) : false)))

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.onload = resolve
    el.onerror = () => reject(new Error(`${src} not loaded`))
    document.head.append(el)
  })
}

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timed out')), ms))

// Starts the engine once; resolves true when it's ready
export function loadEngine() {
  if (loading) return loading
  if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer === 'undefined') {
    setState('unsupported')
    return (loading = Promise.resolve(false))
  }
  setState('loading')
  loading = (async () => {
    try {
      await Promise.race([(async () => {
        await loadScript('engine/stockfish.js')
        const [mod, ini] = await Promise.all([
          globalThis.Stockfish(),
          fetch('engine/pukapuka.ini').then((r) => {
            if (!r.ok) throw new Error(`pukapuka.ini: HTTP ${r.status}`)
            return r.text()
          }),
        ])
        sf = mod
        sf.addMessageListener(onLine)
        sf.FS.writeFile('/pukapuka.ini', ini)
        const uciok = until((l) => l === 'uciok')
        send('uci')
        await uciok
        const threads = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))
        const ready = until((l) => l === 'readyok')
        send('setoption name VariantPath value /pukapuka.ini', `setoption name Threads value ${threads}`,
          `setoption name Hash value ${HASH_MB}`, 'isready')
        await ready
      })(), timeout(LOAD_TIMEOUT)])
      setState('ready')
      return true
    } catch (e) {
      console.error('Engine:', e)
      setState('failed')
      return false
    }
  })()
  return loading
}

// Searches for req.ms milliseconds after the moves req.moves from req.start: the engine counts repeated positions only
// among the ones it's given. req.onInfo(info) gets each update, req.onDone(move) the move it picks ('(none)' when every
// move loses). req.newGame clears what the engine remembers from earlier positions.
export function search(req) {
  queued = req
  if (running) {
    if (!running.dropped) {
      running.dropped = true
      send('stop')
    }
    return
  }
  startNext()
}

function startNext() {
  const req = queued
  queued = null
  if (!req || engine.state !== 'ready') return
  const lines = []
  const v = variantOf(req.start)
  if (v !== variant) {
    lines.push(`setoption name UCI_Variant value ${v}`)
    variant = v
    req.newGame = true
  }
  if (req.newGame) lines.push('ucinewgame')
  lines.push(`position fen ${fenOf(req.start)}${req.moves.length ? ` moves ${req.moves.join(' ')}` : ''}`, `go movetime ${req.ms}`)
  running = { req, dropped: false }
  send(...lines)
}

// Stops the search without using its move
export function cancel() {
  queued = null
  if (running && !running.dropped) {
    running.dropped = true
    send('stop')
  }
}

// Ends the search now and uses its best move so far
export function playNow() {
  if (running && !running.dropped) send('stop')
}

function onLine(line) {
  waiters = waiters.filter((w) => !w(line))
  if (line.startsWith('bestmove')) {
    const done = running
    running = null
    if (done && !done.dropped) done.req.onDone(line.split(' ')[1])
    startNext()
    return
  }
  if (running && !running.dropped && line.startsWith('info ')) {
    const info = parseInfo(line)
    if (info) running.req.onInfo(info)
  }
}

// "info depth 20 seldepth 21 multipv 1 score cp -7 nodes … time 754 pv b2b3 c4b3 …"; bound scores are skipped.
// Scores are from the side to move.
export function parseInfo(line) {
  const tok = line.split(' ')
  const at = (k) => {
    const i = tok.indexOf(k)
    return i < 0 ? null : tok[i + 1]
  }
  const s = tok.indexOf('score')
  const p = tok.indexOf('pv')
  if (s < 0 || p < 0 || tok.includes('lowerbound') || tok.includes('upperbound')) return null
  return {
    depth: +at('depth'),
    cp: tok[s + 1] === 'cp' ? +tok[s + 2] : null,
    mate: tok[s + 1] === 'mate' ? +tok[s + 2] : null,
    pv: tok.slice(p + 1),
  }
}
