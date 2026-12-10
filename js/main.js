// Starts the page: the language menu, the Dream Draw link, the footer, the levels, and the two screens. #/<level id>
// opens a level in Play; anything else shows the Levels screen.
import { LANGS, applyStatic, getLang, onLang, setLang, t } from './i18n.js'
import { loadLevels } from './levels.js'
import { initSetup } from './setup.js'
import { closeLevel, initPlay, openLevel } from './play.js'

const $ = (s) => document.querySelector(s)
const LINKS = {
  fsf: ['Fairy-Stockfish', 'https://github.com/fairy-stockfish/fairy-stockfish.wasm'],
  coi: ['coi-serviceworker', 'https://github.com/gzuidhof/coi-serviceworker'],
  license: ['GPL-3.0', 'https://www.gnu.org/licenses/gpl-3.0.html'],
}
const DREAM_DRAW = 'https://holodori-dreamdraw.com/'

let byId = new Map()

function credits() {
  const el = $('#credits')
  el.replaceChildren()
  for (const part of t('credits').split(/(\{\w+\})/)) {
    const link = /^\{(\w+)\}$/.exec(part)
    if (!link) {
      el.append(part)
      continue
    }
    const [text, href] = LINKS[link[1]]
    el.append(Object.assign(document.createElement('a'), { href, textContent: text, rel: 'noopener' }))
  }
}

// The header's link opens Dream Draw in the page's language: /en/, /ja/ or /zh-hant/
function dreamDraw() {
  $('#dreamdraw').href = `${DREAM_DRAW}${getLang().toLowerCase()}/`
}

function route() {
  const id = /^#\/(.+)$/.exec(location.hash)?.[1]
  const level = id && byId.get(decodeURIComponent(id))
  $('#levels-screen').hidden = !!level
  $('#play-screen').hidden = !level
  if (level) {
    openLevel(level)
    window.scrollTo(0, 0)
  } else {
    closeLevel()
    if (location.hash && location.hash !== '#/') history.replaceState(null, '', location.pathname + location.search)
  }
}

async function main() {
  const langSel = $('#lang')
  langSel.replaceChildren(...LANGS.map(([value, name]) => Object.assign(document.createElement('option'), { value, textContent: name })))
  langSel.value = getLang()
  langSel.addEventListener('change', () => setLang(langSel.value))
  applyStatic()
  dreamDraw()
  onLang(dreamDraw)
  credits()
  onLang(credits)

  initPlay()
  try {
    const levels = await loadLevels()
    byId = new Map(levels.map((lv) => [lv.id, lv]))
    initSetup(levels)
  } catch (e) {
    console.error(e)
    $('#count').textContent = String(e.message)
  }
  window.addEventListener('hashchange', route)
  route()
}

main()
