// The page's text in each language. t(key, ...args) gives the text for the current language; a function value
// builds it from the arguments. Elements with data-i18n="key" (text) or data-i18n-title="key" (tooltip) follow along.

export const LANGS = [['en', 'English'], ['ja', '日本語'], ['zh-Hant', '繁體中文']]

const PIECES = {
  en: { L: 'leader', G: 'dolphin', E: 'whale', C: 'turtle', H: 'turtle (gold)' },
  ja: { L: 'リーダー', G: 'イルカ', E: 'クジラ', C: 'カメ', H: 'カメ（金）' },
  'zh-Hant': { L: '隊長', G: '海豚', E: '鯨魚', C: '烏龜', H: '烏龜（金）' },
}

const DICT = {
  en: {
    title: 'Puka Puka Fight Helper',
    language: 'Language',
    dreamDrawTag: 'unofficial holodori gacha companion',   // Dream Draw's own tagline, in each language as Dream Draw has it
    // levels screen
    intro: 'Place each side\'s leader where the game shows it, and the list keeps only the levels that start that way. Or pick a level straight from the list.',
    placeHint: 'Drag a leader onto the board, or tap it and then a square. Tap a placed leader twice to take it off.',
    clear: 'Clear',
    skip: 'Skip to the levels',
    levels: 'Levels',
    count: (n, total) => (n === total ? `${total} levels` : `${n} of ${total} levels fit`),
    all: 'All',
    normal: 'Normal',
    challenge: 'Challenge',
    noFit: 'No level starts with the leaders there. Yours is blue, on the left; the opponent\'s is orange, on the right.',
    stage: (n) => `Stage ${n}`,
    challenges: (list, many) => `${many ? 'Challenges' : 'Challenge'} ${list}`,
    standardStart: 'Standard start',
    youHold: 'You hold',
    rivalHolds: 'Opponent holds',
    nothing: 'Nothing',
    // play screen
    back: '← Levels',
    playHint: 'The engine plays your side (blue). Make the opponent\'s moves (orange) as they happen in the game: drag a piece, or tap it and then a square.',
    manualHint: 'Move both sides by hand: drag a piece, or tap it and then a square.',
    hiddenHand: 'In this stage the game hides the opponent\'s hand at the start.',
    engineTurn: 'Your move: the engine is choosing it…',
    engineWait: 'Your move: waiting for the engine…',
    rivalTurn: 'Opponent\'s move: make the move the opponent made in the game.',
    yourMove: 'Your move',
    rivalMove: 'Opponent\'s move',
    lookingBack: (at, n) => (at ? `Looking back: after move ${at} of ${n}` : `Looking back: the start (${n} moves played)`),
    result: (head, reason) => `${head}: ${reason}.`,
    win: { w: 'You win', b: 'The opponent wins', null: 'Draw' },
    reason: {
      capture: { w: 'you knocked the opponent\'s leader into the water', b: 'the opponent knocked your leader into the water' },
      reached: { w: 'you scored a Try', b: 'the opponent scored a Try' },
      safe: { w: 'you scored a Try', b: 'the opponent scored a Try' },
      repetition: { null: 'the same position came up 3 times' },
      stuck: { w: 'the opponent has no move left', b: 'you have no move left' },
    },
    prev: 'Prev',
    next: 'Next',
    undo: 'Undo',
    restart: 'Restart',
    prevTitle: 'Show the position before (←)',
    nextTitle: 'Show the position after (→)',
    undoTitle: 'Take back the opponent\'s last move and the engine\'s reply',
    undoManualTitle: 'Take back the last move',
    restartTitle: 'Back to the start of the level',
    moves: 'Moves',
    noMoves: 'No moves yet.',
    moveTitle: (n) => `Show the position after move ${n}`,
    // engine panel
    engine: 'Engine',
    think: 'Think time',
    sec: (n) => `${n} s`,
    playNow: 'Play now',
    loading: 'Loading the engine…',
    thinking: 'Thinking…',
    depth: (d) => `depth ${d}`,
    played: 'Played',
    expected: 'Expected next',
    waitRival: 'The engine is waiting for the opponent\'s move.',
    latestOnly: 'The engine plays only at the latest move.',
    gameOver: 'The game is over. Undo or Restart to play on.',
    unsupported: 'The engine can\'t run in this browser. You can still move both sides by hand.',
    failed: 'The engine couldn\'t start. You can still move both sides by hand.',
    takeLeader: 'Knocking the opponent\'s leader into the water wins, so it was played without the engine.',
    allLose: 'Every move loses here; one was played anyway.',
    youWinIn: (n) => `You win in ${n}`,
    rivalWinsIn: (n) => `Opponent wins in ${n}`,
    scoreTitle: 'Score from your side: above 0 is good for you',
    // pieces and moves
    piece: (side, kind) => `${side === 'w' ? 'Your' : 'Opponent\'s'} ${PIECES.en[kind]}`,
    moveStep: (piece, from, to, took, promote) => `${piece}: ${from} to ${to}${took ? `, ${took}` : ''}${promote ? ', turns gold' : ''}`,
    moveDrop: (piece, to) => `${piece}: placed from the hand on ${to}`,
    takes: (side, kind) => {
      const whose = `${side === 'w' ? 'your' : 'the opponent\'s'} ${PIECES.en[kind]}`
      return kind === 'L' ? `knocks ${whose} into the water` : `takes ${whose}`
    },
    // footer
    disclaimer: 'This is an unofficial fan site and is not affiliated with or endorsed by COVER Corporation, QualiArts, Inc., or any hololive talents. hololive Dreams and all related assets belong to their respective owners.',
    credits: 'Moves by {fsf}, licensed under the GPL-3.0. {coi} is licensed under MIT. This site is licensed under the {license}.',
  },

  ja: {
    title: 'ぷかぷかファイト お助けツール',
    language: '言語',
    dreamDrawTag: 'ホロドリ非公式ガチャツール',
    intro: 'ゲーム画面と同じマスに両方のリーダーを置くと、その配置で始まるレベルだけが一覧に残ります。一覧から直接選ぶこともできます。',
    placeHint: 'リーダーを盤にドラッグするか、タップしてからマスをタップします。置いたリーダーを2回タップすると外せます。',
    clear: 'クリア',
    skip: 'レベル一覧へ',
    levels: 'レベル',
    count: (n, total) => (n === total ? `${total}レベル` : `${total}レベル中 ${n}件が一致`),
    all: 'すべて',
    normal: 'Normal',
    challenge: 'Challenge',
    noFit: 'その位置にリーダーがいるレベルはありません。あなたのリーダーは青（左側）、相手のリーダーはオレンジ（右側）です。',
    stage: (n) => `ステージ ${n}`,
    challenges: (list) => `Challenge ${list}`,
    standardStart: '通常の初期配置',
    youHold: 'あなたの持ち駒',
    rivalHolds: '相手の持ち駒',
    nothing: 'なし',
    back: '← レベル一覧',
    playHint: 'エンジンがあなた（青）の手を指します。ゲームで相手（オレンジ）が指した手を入力してください：駒をドラッグするか、駒をタップしてからマスをタップします。',
    manualHint: '両方の駒を手で動かします：駒をドラッグするか、駒をタップしてからマスをタップします。',
    hiddenHand: 'このステージでは、開始時に相手の持ち駒がゲーム内で隠されています。',
    engineTurn: 'あなたの番：エンジンが考えています…',
    engineWait: 'あなたの番：エンジンを待っています…',
    rivalTurn: '相手の番：ゲームで相手が指した手を入力してください。',
    yourMove: 'あなたの番',
    rivalMove: '相手の番',
    lookingBack: (at, n) => (at ? `振り返り中：${n}手中 ${at}手目のあと` : `振り返り中：開始局面（${n}手まで指しています）`),
    result: (head, reason) => `${head}：${reason}。`,
    win: { w: 'あなたの勝ち', b: '相手の勝ち', null: '引き分け' },
    reason: {
      capture: { w: '相手のリーダーを水に落とした', b: 'あなたのリーダーが水に落とされた' },
      reached: { w: 'トライ成功', b: '相手のトライ成功' },
      safe: { w: 'トライ成功', b: '相手のトライ成功' },
      repetition: { null: '同じ局面が3回現れた' },
      stuck: { w: '相手に指せる手がない', b: 'あなたに指せる手がない' },
    },
    prev: '前へ',
    next: '次へ',
    undo: '戻す',
    restart: '最初から',
    prevTitle: 'ひとつ前の局面を見る（←）',
    nextTitle: 'ひとつ後の局面を見る（→）',
    undoTitle: '相手の最後の手とエンジンの応手を取り消す',
    undoManualTitle: '最後の手を取り消す',
    restartTitle: 'レベルの最初に戻る',
    moves: '棋譜',
    noMoves: 'まだ手がありません。',
    moveTitle: (n) => `${n}手目のあとの局面を見る`,
    engine: 'エンジン',
    think: '思考時間',
    sec: (n) => `${n}秒`,
    playNow: '今すぐ指す',
    loading: 'エンジンを読み込み中…',
    thinking: '考え中…',
    depth: (d) => `深さ ${d}`,
    played: '指した手',
    expected: '予想される続き',
    waitRival: 'エンジンは相手の手を待っています。',
    latestOnly: 'エンジンは最新の局面でだけ指します。',
    gameOver: '対局は終わりました。続けるには「戻す」か「最初から」を押してください。',
    unsupported: 'このブラウザではエンジンを動かせません。両方の駒を手で動かすことはできます。',
    failed: 'エンジンを起動できませんでした。両方の駒を手で動かすことはできます。',
    takeLeader: '相手のリーダーを水に落とせば勝ちなので、エンジンを使わずに指しました。',
    allLose: 'どの手も負けになる局面です。それでも1手指しました。',
    youWinIn: (n) => `あと${n}手であなたの勝ち`,
    rivalWinsIn: (n) => `あと${n}手で相手の勝ち`,
    scoreTitle: 'あなた側から見た評価値：0より上ならあなたが有利',
    piece: (side, kind) => `${side === 'w' ? 'あなたの' : '相手の'}${PIECES.ja[kind]}`,
    moveStep: (piece, from, to, took, promote) => `${piece}：${from} → ${to}${took ? `（${took}）` : ''}${promote ? '、カメ（金）になる' : ''}`,
    moveDrop: (piece, to) => `${piece}：持ち駒から ${to} に置く`,
    takes: (side, kind) => {
      const whose = `${side === 'w' ? 'あなたの' : '相手の'}${PIECES.ja[kind]}`
      return kind === 'L' ? `${whose}を水に落とす` : `${whose}を取る`
    },
    disclaimer: '当サイトは非公式のファンサイトです。カバー株式会社、株式会社QualiArts、ホロライブ所属タレントとは一切関係がなく、承認を受けたものでもありません。hololive Dreamsおよび関連するすべての素材の権利は、それぞれの権利者に帰属します。',
    credits: '指し手は {fsf}（GPL-3.0）によるものです。{coi} は MIT ライセンスです。このサイトは {license} で公開しています。',
  },

  'zh-Hant': {
    title: '漂漂大亂鬥 小幫手',
    language: '語言',
    dreamDrawTag: 'holodori 非官方抽卡小幫手',
    intro: '把雙方的隊長放到遊戲中顯示的格子，便會只顯示這樣開局的關卡。也可以直接從清單選擇關卡。',
    placeHint: '把隊長拖到棋盤上，或點選隊長再點選格子。點兩下已放置的隊長即可移除。',
    clear: '清除',
    skip: '跳到關卡清單',
    levels: '關卡',
    count: (n, total) => (n === total ? `共 ${total} 個關卡` : `${total} 個關卡中有 ${n} 個符合`),
    all: '全部',
    normal: 'Normal',
    challenge: 'Challenge',
    noFit: '沒有關卡的隊長在這些位置開局。你的隊長是藍色（左側），對方的是橘色（右側）。',
    stage: (n) => `第 ${n} 關`,
    challenges: (list) => `Challenge ${list}`,
    standardStart: '標準開局',
    youHold: '你手中的棋子',
    rivalHolds: '對方手中的棋子',
    nothing: '無',
    back: '← 關卡清單',
    playHint: '程式替你（藍色）下棋。請照遊戲中對方（橘色）的走法輸入：拖曳棋子，或點選棋子再點選格子。',
    manualHint: '手動移動雙方：拖曳棋子，或點選棋子再點選格子。',
    hiddenHand: '此關卡開局時，遊戲會隱藏對方的手中棋子。',
    engineTurn: '輪到你：程式思考中…',
    engineWait: '輪到你：等待程式…',
    rivalTurn: '輪到對方：請輸入遊戲中對方走的那一步。',
    yourMove: '輪到你',
    rivalMove: '輪到對方',
    lookingBack: (at, n) => (at ? `回顧中：第 ${at} 步後（共 ${n} 步）` : `回顧中：開局（共 ${n} 步）`),
    result: (head, reason) => `${head}：${reason}。`,
    win: { w: '你贏了', b: '對方贏了', null: '和局' },
    reason: {
      capture: { w: '你讓對方的隊長落水', b: '對方讓你的隊長落水' },
      reached: { w: '衝鋒陷陣成功', b: '對方衝鋒陷陣成功' },
      safe: { w: '衝鋒陷陣成功', b: '對方衝鋒陷陣成功' },
      repetition: { null: '同一局面出現了 3 次' },
      stuck: { w: '對方無棋可走', b: '你無棋可走' },
    },
    prev: '上一步',
    next: '下一步',
    undo: '悔棋',
    restart: '重來',
    prevTitle: '查看前一個局面（←）',
    nextTitle: '查看後一個局面（→）',
    undoTitle: '撤回對方的上一步和程式的回應',
    undoManualTitle: '撤回上一步',
    restartTitle: '回到關卡開局',
    moves: '棋譜',
    noMoves: '尚無棋步。',
    moveTitle: (n) => `查看第 ${n} 步後的局面`,
    engine: '程式',
    think: '思考時間',
    sec: (n) => `${n} 秒`,
    playNow: '立即走下一步',
    loading: '正在載入程式…',
    thinking: '思考中…',
    depth: (d) => `深度 ${d}`,
    played: '走了',
    expected: '預期後續',
    waitRival: '程式正在等待對方的一步。',
    latestOnly: '程式只在最新局面走下一步。',
    gameOver: '對局已結束。按「悔棋」或「重來」可繼續。',
    unsupported: '此瀏覽器無法執行程式。你仍可手動移動雙方的棋子。',
    failed: '程式無法啟動。你仍可手動移動雙方的棋子。',
    takeLeader: '讓對方的隊長落水即可獲勝，因此未經程式直接走最後一步。',
    allLose: '此局面每一步都會輸，仍走了一步。',
    youWinIn: (n) => `你在 ${n} 步內獲勝`,
    rivalWinsIn: (n) => `對方在 ${n} 步內獲勝`,
    scoreTitle: '從你這方看的評分：高於 0 對你有利',
    piece: (side, kind) => `${side === 'w' ? '你的' : '對方的'}${PIECES['zh-Hant'][kind]}`,
    moveStep: (piece, from, to, took, promote) => `${piece}：${from} 到 ${to}${took ? `，${took}` : ''}${promote ? '，變成烏龜（金）' : ''}`,
    moveDrop: (piece, to) => `${piece}：從手中放到 ${to}`,
    takes: (side, kind) => {
      const whose = `${side === 'w' ? '你的' : '對方的'}${PIECES['zh-Hant'][kind]}`
      return kind === 'L' ? `讓${whose}落水` : `吃掉${whose}`
    },
    disclaimer: '本站為非官方粉絲網站，與 COVER Corporation、QualiArts, Inc. 及任何 hololive 成員均無關聯，亦未獲其認可。hololive Dreams 及所有相關素材之權利歸各自權利人所有。',
    credits: '棋步由 {fsf}（GPL-3.0）計算。{coi} 採用 MIT 授權。本站以 {license} 授權。',
  },
}

const STORE = 'pukapuka-lang'
const listeners = new Set()

function pick() {
  try {
    const saved = localStorage.getItem(STORE)
    if (DICT[saved]) return saved
  } catch {}
  for (const tag of navigator.languages ?? [navigator.language]) {
    const l = String(tag).toLowerCase()
    if (l.startsWith('ja')) return 'ja'
    if (l.startsWith('zh')) return 'zh-Hant'
    if (l.startsWith('en')) return 'en'
  }
  return 'en'
}

let lang = pick()

export const getLang = () => lang

export function t(key, ...args) {
  const v = DICT[lang][key] ?? DICT.en[key]
  return typeof v === 'function' ? v(...args) : v
}

// A game result as a sentence: { winner, reason } from rules.outcome
export function resultText(r) {
  const reasons = DICT[lang].reason[r.reason]
  return t('result', DICT[lang].win[r.winner], reasons[r.winner] ?? reasons.null)
}

export function applyStatic(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n)
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle)
}

export function setLang(next) {
  if (!DICT[next]) return
  lang = next
  try { localStorage.setItem(STORE, next) } catch {}
  document.documentElement.lang = next
  applyStatic()
  for (const f of listeners) f()
}

export const onLang = (f) => listeners.add(f)

document.documentElement.lang = lang
