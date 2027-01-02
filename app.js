// 狩猟サークルアプリ 試作版。入力はこの端末のブラウザ（localStorage）にだけ保存する。
const KEY = SOLO ? 'hunting-circle-solo-v1' : API ? 'hunting-circle-live-v2' : 'hunting-circle-trial-v4';
const D = (o = 0) => { const d = new Date(); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const md = (k) => { const p = k.split('-'); return +p[1] + '/' + +p[2]; };
const wd = (k) => '日月火水木金土'[new Date(k + 'T00:00:00').getDay()];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const norm = (s) => s.normalize('NFKC').replace(/\s/g, '').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

// 拡大地図（map.jpg）の画像上の位置を緯度経度に直す（国土地理院タイル z16 を切り出した範囲）
const Z = 16, N = 256 * Math.pow(2, Z);
const TX = Math.floor((140.03 + 180) / 360 * Math.pow(2, Z)), TY = Math.floor((1 - Math.asinh(Math.tan(35.215 * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, Z));
const toLatLon = (xp, yp) => { const X = TX * 256 + 122 + xp / 100 * 780, Y = TY * 256 + 112 + yp / 100 * 1568; return [(Math.atan(Math.sinh(Math.PI * (1 - 2 * Y / N))) * 180 / Math.PI).toFixed(6), (X / N * 360 - 180).toFixed(6)]; };
const HUNT_MAP = 'https://map.pref.chiba.lg.jp/sp/';

function seed() {
  const s = {
    me: null,
    members: [
      { name: 'かもしか', role: '代表', attrs: { car: true, license: true, reg: true } },
      { name: 'やまびこ', role: '副代表', attrs: { car: true, license: true, reg: true } },
      { name: 'こだま', role: '', attrs: {} },
      { name: 'つぐみ', role: '', attrs: { license: true } },
      { name: 'ふくろう', role: '', attrs: {} },
      { name: 'いたち', role: '', attrs: { car: true, license: true } },
      { name: 'うりぼう', role: '', attrs: { license: true, reg: true } },
    ],
    roles: ['代表', '副代表', '会計'],
    leadRoles: ['代表', '副代表'],
    attrDefs: [
      { id: 'car', label: '自車を出せる', mark: '車', color: '#C0392B' },
      { id: 'license', label: '運転免許がある', mark: '免', color: '#F2C94C' },
      { id: 'reg', label: '狩猟者登録がある', mark: '登', color: '' },
    ],
    types: [
      { id: 'kukuri', label: 'くくりわな', ch: 'く', shape: 'c' },
      { id: 'hako_l', label: '箱わな（大）', ch: '箱', shape: 's' },
      { id: 'hako_s', label: '箱わな（小）', ch: '小', shape: 's' },
    ],
    opts: [
      { id: 'ok', label: '✓', color: '#1F5FA8', kind: 'ok' },
      { id: 'set', label: '設置', color: '#2F8F5B', kind: 'ok' },
      { id: 'on', label: '起動', color: '#2F8F5B', kind: 'ok' },
      { id: 'off', label: '不動化', color: '#C0392B', kind: 'off' },
      { id: 'reset', label: 'からはじき再設置', color: '#2F8F5B', kind: 'ok' },
      { id: 'kara', label: 'からはじき撤去', color: '#C0392B', kind: 'end' },
      { id: 'catch', label: '捕獲撤去', color: '#E02B20', kind: 'alert' },
      { id: 'rm', label: '撤去', color: '#C0392B', kind: 'end' },
      { id: 'skip', label: '見回り不要', color: '#6B716E', kind: 'ok' },
    ],
    areas: [
      { id: 'A', name: '罠場A', x: 36, y: 15 }, { id: 'B', name: '罠場B', x: 70, y: 24 },
      { id: 'C', name: '罠場C', x: 26, y: 33 }, { id: 'D', name: '罠場D', x: 60, y: 41 }, { id: 'E', name: '罠場E', x: 20, y: 48 },
    ],
    traps: [
      { id: 't1', name: 'たぬき罠1', type: 'kukuri', area: 'A', x: 19.5, y: 58.2, by: 'こだま', date: D(-3), note: 'ピンクテープの木の根元' },
      { id: 't2', name: 'こだま罠2', type: 'kukuri', area: 'A', x: 37.4, y: 64.3, by: 'こだま', date: D(-3), note: '' },
      { id: 't3', name: '箱罠 大1', type: 'hako_l', area: 'A', x: 11.3, y: 36.5, by: 'かもしか', date: D(-4), note: '標識を付け直す' },
      { id: 't4', name: '箱罠 小1', type: 'hako_s', area: 'A', x: 71, y: 61.9, by: 'かもしか', date: D(-4), note: '' },
      { id: 't5', name: 'やまびこ罠1', type: 'kukuri', area: 'B', x: 55, y: 30, by: 'やまびこ', date: D(-2), note: '' },
      { id: 't6', name: 'かもしか罠3', type: 'kukuri', area: 'B', x: 30, y: 45, by: 'かもしか', date: D(-2), note: '足跡あり' },
      { id: 't7', name: '箱罠 大2', type: 'hako_l', area: 'C', x: 45, y: 70, by: 'つぐみ', date: D(-1), note: '' },
      { id: 't8', name: 'いたち罠1', type: 'kukuri', area: 'D', x: 62, y: 50, by: 'いたち', date: D(-1), note: '' },
      { id: 't9', name: 'うりぼう罠1', type: 'kukuri', area: 'E', x: 25, y: 22, by: 'うりぼう', date: D(-2), note: '' },
    ],
    season: { name: '今の猟期', start: D(-8), end: D(40) }, archive: [],
    checks: {}, join: {}, assign: {},
    lists: [
      { id: 'todo', name: 'ToDo', items: [{ id: uid(), text: '罠場Bに降りる道の倒木確認', by: 'かもしか', done: false }, { id: uid(), text: 'いも収穫', by: 'つぐみ', done: true }] },
      { id: 'shop', name: '買い物', items: [{ id: uid(), text: 'ねきり', by: 'やまびこ', done: false }, { id: uid(), text: 'ピンクテープ', by: 'こだま', done: false }] },
      { id: 'fb', name: 'アプリへの要望', items: [] },
    ],
    markDefs: [{ id: 'base', label: '拠点', ch: '拠' }, { id: 'park', label: '駐車地点', ch: 'P' }, { id: 'fork', label: '分岐・目印', ch: '旗' }, { id: 'warn', label: '危険・注意', ch: '！' }, { id: 'slide', label: '崩落・土砂くずれ', ch: '崩', color: '#C0392B' }, { id: 'closed', label: '通行止め', ch: '止', color: '#C0392B' }, { id: 'tree', label: '倒木', ch: '倒', color: '#F2C94C' }],
    marks: [], routes: [],
    log: [],
  };
  const C = { A: [35.2067, 140.0307], B: [35.2290, 140.0640], C: [35.1930, 140.0080], D: [35.1760, 140.0530], E: [35.1650, 139.9980] };
  s.areas.forEach((a) => { a.lat = C[a.id][0]; a.lon = C[a.id][1]; delete a.x; delete a.y; });
  s.traps.forEach((t) => { if (t.area === 'A') { const ll = toLatLon(t.x, t.y); t.lat = +ll[0]; t.lon = +ll[1]; } else { t.lat = +(C[t.area][0] + (50 - t.y) / 100 * 0.012).toFixed(6); t.lon = +(C[t.area][1] + (t.x - 50) / 100 * 0.012).toFixed(6); } delete t.x; delete t.y; });
  s.members.push({ name: 'もぐら', role: '', attrs: {}, pending: true });
  const mk = (kind, x, y, note) => { const ll = toLatLon(x, y); s.marks.push({ id: uid(), kind: kind, lat: +ll[0], lon: +ll[1], note: note, by: 'かもしか' }); };
  mk('park', 55.9, 37.5, '2台まで'); mk('fork', 39.5, 41.2, '分岐を左'); mk('warn', 25.4, 47.3, 'ぬかるみ');
  s.routes.push({ id: uid(), name: '駐車地点から罠まで', by: 'かもしか', pts: [[54.9, 39.8], [39.5, 43.1], [25.1, 47.4], [20, 56.1]].map((p) => toLatLon(p[0], p[1]).map(Number)) });
  const put = (t, o, id, by) => { (s.checks[t] = s.checks[t] || {})[D(o)] = { o: id, by: by, with: [], at: Date.now() + o * 864e5, hist: [] }; };
  put('t1', -3, 'set', 'こだま'); put('t1', -2, 'ok', 'やまびこ'); put('t1', -1, 'ok', 'かもしか');
  put('t2', -3, 'set', 'こだま'); put('t2', -2, 'ok', 'やまびこ'); put('t2', -1, 'ok', 'かもしか');
  put('t3', -4, 'set', 'かもしか'); put('t3', -2, 'ok', 'やまびこ'); put('t3', -1, 'kara', 'かもしか');
  put('t4', -4, 'set', 'かもしか'); put('t4', -2, 'off', 'やまびこ'); put('t4', -1, 'off', 'かもしか');
  put('t5', -2, 'set', 'やまびこ'); put('t5', -1, 'ok', 'いたち'); put('t6', -2, 'set', 'かもしか');
  put('t7', -1, 'set', 'つぐみ'); put('t8', -1, 'set', 'いたち'); put('t9', -2, 'set', 'うりぼう'); put('t9', -1, 'ok', 'うりぼう');
  const pat = { 'かもしか': [0, 1, 2, 3, 4], 'やまびこ': [0, 1, 2], 'こだま': [0, 1], 'つぐみ': [0, 2, 3], 'ふくろう': [0, 1], 'いたち': [0, 1, 4], 'うりぼう': [1, 2] };
  Object.keys(pat).forEach((n) => pat[n].forEach((o) => { (s.join[D(o)] = s.join[D(o)] || {})[n] = true; }));
  return s;
}

let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
// スプレッドシートにつないだときは、見本を入れずに空から始める
function blank() { const s = seed(); s.members = []; s.areas = []; s.traps = []; s.marks = []; s.routes = []; s.checks = {}; s.join = {}; s.assign = {}; s.log = []; s.archive = []; s.lists.forEach((l) => { l.items = []; }); s.season = { name: '今の猟期', start: D(0), end: D(60) }; return s; }
// 個人用：この端末だけに保存する、自分ひとりの場所。サークルの記録とは別に持つ
function soloSeed() { const s = blank(); let n = 'わたし'; try { n = localStorage.getItem('hc-solo-nick') || n; } catch (e) { /* 既定の名前 */ } s.me = n; s.members = [{ name: n, role: '代表', attrs: {} }]; s.season = { name: '今の猟期', start: D(0), end: D(120) }; return s; }
if (!S || !S.members) S = SOLO ? soloSeed() : API ? blank() : seed();
if (!S.season) S.season = { start: D(-8), end: D(40) };
if (!S.season.name) S.season.name = '今の猟期';
if (!S.archive) S.archive = [];
if (!S.seasons) S.seasons = [];   // 名前を付けて保存した猟期（期間）。代表が切り替える
if (!S.marks) { S.marks = []; S.routes = []; S.markDefs = seed().markDefs; }
if (!S.markDefs.some((d) => d.id === 'base')) S.markDefs.unshift({ id: 'base', label: '拠点', ch: '拠' });
if (!S.leadRoles) S.leadRoles = ['代表', '副代表'];
if (!S.fbOpen) S.fbOpen = 0;
if (!S.links) S.links = { sheet: '', doc: '' };
if (!S.photos) S.photos = [];
if (!S.tgroups) S.tgroups = [];
if (!S.trash) S.trash = [];
if (!S.drives) S.drives = [];
if (!S.lists.some((l) => l.id === 'fb')) S.lists.push({ id: 'fb', name: 'アプリへの要望', items: [] });
S.traps.forEach((t) => { if (t.gone === true) t.gone = D(0); });
// 対応が済んだ要望。アプリが新しくなったとき、要望リストの同じ文に自動でチェックを入れる（1回だけ）
// 内容がはっきりしない要望への、AIからの質問（要望の文 → 質問）。要望の下に出て、みんなが追記で答えられる
const FB_NOTE = {
  '見回りの項目は数字を先にだしてほしい': 'どの数字のことか、教えてください。①見回り表の罠の名前で番号を先に出す（例：「3 罠場A」） ②見回りで選ぶ項目（設置・起動・撤去など）に番号を付ける ③そのほか',
  'カルレコからリアルタイムでデータを反映できるようにして': 'カルレコには、ほかのアプリから自動で読み取る仕組みが公開されていないため、作れません。カルレコで書き出したファイル（GPX）を「ファイルを読み込む」で取り込む形なら使えます。',
};
const FB_DONE = [
  '・罠以外のもの(例えば駐車場の位置)の位置情報も登録できるようにして',
  'マップを、地形図、航空写真、標準地図で切り替えられるようにする',
  '各ポイントに対して、ジオグラフィカとGoogleで書き出しができるようにする',
  '参加票に関して、Googleスプシと連携',
  'Googleマップだけじゃなくジオグラフィカにも飛べるようにして',
  'グループ使用と個人使用を分けたい',
  'マップのピン刺し',
  'ピンの形を、地点が正確にわかるように、フキダシのような形に変更してほしい',
  'マップのピン刺しGoogleマップのように画面を長押しで、登録したいです',
  '陰影起伏図を重ねられるようにして',
  'Googleマップに飛んでナビを使いたい',
  'ダブルタップ&スワイプでズームイン、アウトできるようにして',
  '罠を追加で、くくりや箱罠以外に駐車場も追加できるように',
  'マップ上にある、ボタンを消すボタンを作って',
  '各猟期に関して、名前をつけれるようにして。また、複数の猟期を切り替えられるようにして',
  'ダブルタップの判定が緩すぎてすぐにズームイン、アウトされてしまうから直して',
  '「振り分けへ」から、その他の目的地を追加できるようにして(例:巻狩り)',
  'ホーム画面で、猟期の変更をできるようにしたい。',
  'ボタン隠すボタンは、-ボタンの下に設置して',
  '今日やることの配車リストから振り分けを変更できるようにしたい',
  '方位磁石ですが、にかいめたっぷすると消えるようにして',
  '方位磁石がでかすぎる',
  'ハンターマップについて、位置がずれています',
  'ハンターマップについて、千葉県全域を反映して欲しい。あと、可能なら解像度も上げて欲しい(マップを重ねるのではなく、千葉県庁のホームページから詳細なデータを取得できないかな)',
  'そのほかの機能の中にある「ボタンを消す」は消して欲しい',
  'エサを撒いている箱罠とそうでない箱罠が一目でわかるようにしてほしい',
  '箱罠に関して、箱罠の名前は1つずつ登録できるようにし、グループ化しないようにして',
  'スプレッドシートから読み込むとき、リンクを貼り付けて読み取るを押してもできるようにしてほしい。',
].map((t) => t.replace(/\s/g, ''));
// 記号の形を選ぶ行（◯・□・▽ピン）。ピンは、とがった先が正確な場所を指す
// 画面の中の折りたたみ。見出しを押すと開き、もう一度押すとたたむ
function fold(key, title, body, sub) {
  const on = ui.sheet && ui.sheet.open === key;
  return '<div class="fold' + (on ? ' on' : '') + '"><button class="fh" data-a="fold" data-v="' + key + '" aria-expanded="' + on + '"><span>' + title + (sub ? '<small>' + sub + '</small>' : '') + '</span><i>' + (on ? '▾' : '▸') + '</i></button>' + (on ? '<div class="fb">' + body + '</div>' : '') + '</div>';
}
const SHAPES = [['c', '◯'], ['v', '▽ピン'], ['x', '×']];   // 四角はやめた。前に四角だったものは◯で出す
// 罠1基ごとの形を選ぶ行
function trapShapeRow(cur, act, id) {
  return '<b style="font-size:14px">地図の記号の形</b><div class="row" style="gap:6px">' + SHAPES.map((o) => '<button class="btn s' + ((cur === 's' ? 'c' : cur) === o[0] ? ' p' : ' dim') + '" style="flex:1;height:44px;padding:0" data-a="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + ' data-v="' + o[0] + '" aria-pressed="' + ((cur === 's' ? 'c' : cur) === o[0]) + '">' + o[1] + '</button>').join('') + '</div><p class="note" style="margin:0">「▽ピン」はとがった先、「×」は交わる点が、正確な場所を指します。</p>';
}
function shapeRows(kind, list) {
  const opts = SHAPES;
  return '<b style="font-size:14px;display:block;margin-top:10px">地図の記号の形</b><p class="note" style="margin:2px 0 6px">「▽ピン」はとがった先、「×」は交わる点が、正確な場所を指します。</p>' + list.map((d) => '<div class="row" style="min-height:44px;border-bottom:1px solid #EEE;gap:6px"><span style="flex:1;font-size:15px">' + esc(d.label) + '</span>' + opts.map((o) => '<button class="btn s' + ((d.shape === 's' ? 'c' : d.shape || 'c') === o[0] ? ' p' : ' dim') + '" style="height:36px;padding:0 10px" data-a="shape" data-k="' + kind + '" data-id="' + esc(d.id) + '" data-v="' + o[0] + '" aria-pressed="' + ((d.shape || 's') === o[0]) + '">' + o[1] + '</button>').join('') + '</div>').join('');
}
function fbAuto() { const l = (S.lists || []).find((x) => x.id === 'fb'); if (!l) return; l.items.forEach((i) => { const q = FB_NOTE[String(i.text || '').replace(/\s/g, '')]; if (q && i.aiQ !== q) { i.ai = q; i.aiQ = q; } if (!i.auto && FB_DONE.includes(String(i.text || '').replace(/\s/g, ''))) { i.auto = 1; if (!i.done) { i.done = true; i.doneBy = 'AI'; } } }); }
// 古い版のアプリが、罠を置いた日に自動で付けた「設置」を消す（12/30 の分を、代表・副代表の端末で1回だけ）
function fixAutoSet() {
  try { if (localStorage.getItem('hc-fixset1230b') || !S.me || !member(S.me) || !isLead() || (API && !(typeof SY !== 'undefined' && SY.pulled))) return; } catch (e) { return; }
  let n = 0; S.traps.forEach((t) => { const c = S.checks[t.id], r = c && c['2026-12-30']; if (r && r.o === 'set' && t.date === '2026-12-30' && r.by === t.by && !(r.hist || []).length) { delete c['2026-12-30']; n++; } });
  try { localStorage.setItem('hc-fixset1230b', '1'); } catch (e) { /* 保存できない環境 */ }
  if (n) { log('自動で付いていた「設置」を ' + n + '件 消した'); toast('自動で付いていた「設置」を ' + n + '件 消しました'); }
}
// 道の危険を知らせる種類（崩落・通行止め・倒木）を、まだなければ足す（端末ごとに1回）
function fixHazard() { try { if (localStorage.getItem('hc-haz1') || !S.me || !member(S.me) || (API && !(typeof SY !== 'undefined' && SY.pulled))) return; localStorage.setItem('hc-haz1', '1'); } catch (e) { return; }
  [{ id: 'slide', label: '崩落・土砂くずれ', ch: '崩', color: '#C0392B' }, { id: 'closed', label: '通行止め', ch: '止', color: '#C0392B' }, { id: 'tree', label: '倒木', ch: '倒', color: '#F2C94C' }].reverse().forEach((d) => { if (!S.markDefs.some((x) => x.id === d.id || x.label === d.label)) { const i = S.markDefs.findIndex((x) => x.id === 'warn'); S.markDefs.splice(i < 0 ? S.markDefs.length : i + 1, 0, d); } }); }
function fixNames() { fixAutoSet(); fixHazard(); setTimeout(nearAuto, 3000); fbAuto(); trashClean(); (S.types || []).forEach((d) => { if (!d.sh2) { if (d.shape !== 'x') d.shape = 'v'; d.sh2 = 1; } });   // 罠の記号は、先が場所を指す▽ピンを標準にする（1回だけ直す。あとから選び直せる）
   S.traps.forEach((t) => { if (!t.no || t.noArea !== t.area) { t.no = Math.max(0, ...S.traps.filter((x) => x !== t && x.area === t.area && x.noArea === t.area).map((x) => x.no || 0)) + 1; t.noArea = t.area; } const a = S.areas.find((x) => x.id === t.area); t.name = t.own || (a ? a.name : '罠') + '-' + t.no; });   // 自分の名前を付けた罠（箱罠など）は、その名前で出す
  // 圏外で別々に付いて重なった番号は、後から設置したほうを振り直す
  const seen = {}; S.traps.slice().sort((a, b) => (a.date + a.id < b.date + b.id ? -1 : 1)).forEach((t) => { const k = t.area + '/' + t.no; if (seen[k]) { t.no = Math.max(0, ...S.traps.filter((x) => x.area === t.area).map((x) => x.no || 0)) + 1; const a = S.areas.find((x) => x.id === t.area); t.name = t.own || (a ? a.name : '罠') + '-' + t.no; } seen[t.area + '/' + t.no] = 1; }); }
const save = () => { fixNames(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境でも動かす */ } syncAfterSave(); };
const log = (what) => { S.log.unshift({ t: Date.now(), by: S.me, what: what }); S.log = S.log.slice(0, 60); };

const ui = { zoom: [1, 1], cz: 1, rpts: [], rstk: [], free: true, handover: false, ns: false, past: false, tab: 'home', area: null, pin: null, trap: null, sheet: null, place: null, sel: null, adate: D(0), list: 'todo', optEdit: false, hunt: false, toast: '', reset: false };
let toastTimer = null;
// 現在地で置く時、GPSの誤差が大きければ知らせる（置き間違いを防ぐ）
const accWarn = () => { if (here && here.acc > 30) toast('GPSの誤差が 約' + Math.round(here.acc) + 'm あります。地図で場所を確かめ、ずれていたら「場所を変える」で直してください'); };
const toast = (m) => { ui.toast = m; clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast = ''; ui.keep = true; render(); }, 3500); };

const fail = (m) => { ui.keep = true; toast(m); };
const member = (n) => S.members.find((m) => m.name === n);
const actives = () => S.members.filter((m) => !m.pending);
const markDef = (id) => S.markDefs.find((d) => d.id === id) || S.markDefs[0];
const areaOf = (id) => S.areas.find((a) => a.id === id);
const typeOf = (id) => S.types.find((t) => t.id === id) || S.types[0];
// 見回りの項目のまとまり
const OPT_G = [['chk', '見回り'], ['on', '設置・起動'], ['end', '停止・撤去'], ['etc', 'そのほか']];
const optGrp = (o) => o.grp || ({ ok: 'chk', skip: 'chk', set: 'on', on: 'on', reset: 'on', off: 'end', kara: 'end', catch: 'end', rm: 'end' })[o.id] || (['end', 'alert', 'off'].includes(o.kind) ? 'end' : 'etc');
// 地図でよく使われている順に並べる（同じ数なら元の順）
const byUse = (defs, items, key) => { const n = {}; items.forEach((x) => { n[x[key]] = (n[x[key]] || 0) + 1; }); return defs.map((d, i) => [d, i]).sort((a, b) => (n[b[0].id] || 0) - (n[a[0].id] || 0) || a[1] - b[1]).map((x) => x[0]); };
const markDefsU = () => byUse(S.markDefs, S.marks, 'kind'), typesU = () => byUse(S.types, S.traps, 'type');
// 目印の種類のまとまり。名前から自動で分け、あとから変えられる
const MK_G = [['base', '拠点・駐車'], ['road', '道・注意'], ['animal', '動物・目撃'], ['fac', '施設・回収'], ['etc', 'そのほか']];
const mkGrp = (d) => d.grp || (/拠点|駐車|集合|基地/.test(d.label) ? 'base' : /分岐|目印|危険|注意|道|ゲート|通行|崖|橋|崩|土砂|倒木|落石|冠水/.test(d.label) ? 'road' : /目撃|シカ|鹿|イノシシ|猪|リス|鴨|カモ|キョン|サル|猿|クマ|熊|鳥|足跡|ぬた|糞|獣/.test(d.label) ? 'animal' : /ゴミ|回収|米糠|ぬか|水場|トイレ|店|倉庫|収集|小屋|餌/.test(d.label) ? 'fac' : 'etc');
// まとまりごとに並べる（中は、よく使う順）。f は1つ分の HTML を作る
// まとまりも、地図でよく使われている順に並べる（同じ数なら元の順）
const mkGroupsU = () => { const u = markDefsU(), n = {}; S.marks.forEach((m) => { const d = S.markDefs.find((x) => x.id === m.kind); if (d) n[mkGrp(d)] = (n[mkGrp(d)] || 0) + 1; }); return MK_G.map((g, i) => [g, i]).sort((a, b) => (n[b[0][0]] || 0) - (n[a[0][0]] || 0) || a[1] - b[1]).map((x) => x[0]); };
const mkByGrp = (f) => { const u = markDefsU(); return mkGroupsU().map((g) => { const ds = u.filter((d) => mkGrp(d) === g[0]); return ds.length ? '<b style="font-size:12px;color:#666;display:block;margin:2px 0 -2px">' + g[1] + '</b><div class="row wrap" style="gap:6px">' + ds.map(f).join('') + '</div>' : ''; }).join(''); };
const optOf = (id) => S.opts.find((o) => o.id === id);
const liveAreas = () => S.areas.filter((a) => !a.hidden);
const mapAreas = () => liveAreas().filter((a) => S.traps.some((t) => t.area === a.id && !t.gone));   // 地図に出すのは、罠が1基以上ある罠場だけ
const liveTraps = (aid) => S.traps.filter((t) => !t.gone && (!aid || t.area === aid));
const tableTraps = (aid, first) => S.traps.filter((t) => t.area === aid && (!t.gone || t.gone >= first));
const inSeason = (d) => d >= S.season.start && d <= S.season.end;
const myRole = () => (member(S.me) || {}).role;
// アドミン（アプリ管理者）：代表と同じことが全部できる。役職の一覧には出さず、アドミンだけが任命できる
const ADMIN = 'アドミン';
const isAdmin = () => myRole() === ADMIN;
const isRep = () => myRole() === '代表' || isAdmin();
// 役職を付けたり増やしたりできる役職（代表はいつでもできる）
const leadRole = (r) => r === '代表' || r === ADMIN || (!!r && (S.leadRoles || []).includes(r));
// 全員に影響する大事な変更は、代表・副代表（と、権限のある役職）だけ。ふだんの入力（罠を置く・見回り・参加・配車・目印・巻狩り）は全員ができる
const LEAD_ACTS = ['delmember', 'giverole', 'addrole', 'leadrole', 'approver', 'addtype', 'addtype2', 'optedit', 'optcol', 'opthide', 'optdel', 'optgrp', 'addopt', 'attredit', 'attrcol', 'delattr', 'addattr', 'impgo', 'jgo', 'reset2', 'amerge', 'dosplit', 'arename', 'arename2', 'mkrename', 'mkrename2', 'savelinks'];
const REP_ACTS = ['approvemode', 'saveseason', 'seasonuse', 'seasondel', 'ns1', 'ns2', 'hand2'], APPR_ACTS = ['approve', 'reject'];
const canApprove = (m) => { m = m || member(S.me); return !!m && (leadRole(m.role) || !!m.approver); };
const isLead = () => leadRole(myRole());
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
function seasonLine() { const t = D(0), p = S.season.name + ' ' + md(S.season.start) + '〜' + md(S.season.end); if (t < S.season.start) return p + ' ・ 開始まで' + dayDiff(t, S.season.start) + '日'; if (t > S.season.end) return p + ' ・ 終了しました'; return p + ' ・ あと' + dayDiff(t, S.season.end) + '日'; }
const marks = (m) => S.attrDefs.filter((a) => m.attrs[a.id]).map((a) => a.mark).join(' ');
const groupOfMe = (date) => { const A = S.assign[date]; if (!A) return null; const i = A.groups.findIndex((g) => g.members.includes(S.me)); return i < 0 ? null : { g: A.groups[i], i: i, done: A.done }; };
const companions = (date) => { const m = groupOfMe(date); return m ? m.g.members.filter((n) => n !== S.me) : []; };
function trapState(t) {
  const c = S.checks[t.id] || {}, today = c[D(0)];
  const last = Object.keys(c).sort().filter((k) => k <= D(0)).pop();
  const lk = last ? (optOf(c[last].o) || {}).kind : '';
  if (today && (optOf(today.o) || {}).kind === 'alert') return 'alert';
  if (lk === 'off' || lk === 'end') return 'off';
  return today ? 'done' : 'todo';
}
const nearArea = (lat, lon) => { let best = null, bd = 1e9; liveAreas().forEach((a) => { const p = areaPos(a), d = Math.hypot(p[0] - lat, (p[1] - lon) * 0.82); if (d < bd) { bd = d; best = a.id; } }); return best; };
const stateWord = { done: '今日 見回り済み', todo: '今日 まだ', alert: '要対応', off: '不動化・撤去中' };
function areaPos(a) { const ts = liveTraps(a.id); return ts.length ? [ts.reduce((p, t) => p + t.lat, 0) / ts.length, ts.reduce((p, t) => p + t.lon, 0) / ts.length] : [a.lat, a.lon]; }
// ジオグラフィカの、場所を指定して開くリンク
const geoUrl = (ll) => 'https://geographica.biz/l/jump?lat=' + ll[0] + '&lon=' + ll[1] + '&zoom=17';
// 現在地からの直線距離と方角（現在地が取れているときだけ）
function fromHere(ll) {
  if (typeof here === 'undefined' || !here) return '';
  const r = Math.PI / 180, x = (ll[1] - here.lon) * r * Math.cos((ll[0] + here.lat) / 2 * r), y = (ll[0] - here.lat) * r, d = Math.sqrt(x * x + y * y) * 6371000;
  const dir = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][Math.round(((Math.atan2(x, y) / r + 360) % 360) / 45) % 8];
  return '<p class="note" style="margin:0">現在地から <b style="color:#1A1A1A">' + (d < 1000 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1) + ' km') + '</b>' + (d < 15 ? '' : ' ・ ' + dir + 'の方向') + '（直線）</p>';
}
const llRow = (ll) => '<div class="row" style="justify-content:space-between;font-size:13px;color:#666"><span>' + ll[0] + ', ' + ll[1] + '</span><button class="btn s" style="height:34px;padding:0 10px" data-a="copyll" data-v="' + ll[0] + ',' + ll[1] + '">座標をコピー</button></div>';
const gmap = (ll) => 'https://www.google.com/maps/dir/?api=1&destination=' + ll[0] + ',' + ll[1];

// ---------- 画面 ----------
const VER = '1/2-157';
// 新しい版が公開されていたら、自動で読み込み直す（入力の途中では行わない）
function doUpdate(tag) { const go = () => { location.replace(location.pathname + '?v=' + encodeURIComponent(tag)); }; const p = []; if (navigator.serviceWorker) p.push(navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister())))); if (window.caches) p.push(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('shell') === 0).map((k) => caches.delete(k))))); Promise.all(p).then(go, go); }
function checkVer() {
  if (location.protocol === 'file:' || !navigator.onLine) return;
  fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
    t = t.trim(); if (!t || t.length > 20 || t === VER) return;
    const el = document.activeElement, busy = (typeof ui !== 'undefined' && (ui.sheet || ui.place)) || (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName) && el.value);
    if (busy) return;                                         // 次の確認のときに回す
    try { if (sessionStorage.getItem('hc-upd') === t) return; sessionStorage.setItem('hc-upd', t); } catch (e) { return; }   // 同じ版で読み込み直しを繰り返さない
    doUpdate(t.replace(/\D/g, ''));
  }).catch(() => {});
}
setTimeout(checkVer, 1500); setInterval(checkVer, 10 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVer(); });
const verLine = () => '<p class="note" style="margin-top:24px">版 ' + VER + ' ・ <button data-a="update" style="background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline">最新版に更新する</button></p>';
const NAME_WARN = '<div role="alert" style="background:#B3261E;color:#fff;border-radius:10px;padding:14px 16px;margin:0 0 16px"><div style="font-size:22px;font-weight:800;line-height:1.3">⚠ 実名は書かない</div><div style="font-size:15px;font-weight:700;margin-top:4px">ニックネームだけ。漏れても個人が分からないように。</div></div>';
function browserNote() {
  const ua = navigator.userAgent, inapp = /Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger/i.test(ua);
  return '<p style="font-size:14px;font-weight:700;margin:0 0 14px;padding:8px 12px;border:1px solid #1A1A1A;border-radius:8px' + (inapp ? ';background:#B3261E;color:#fff;border-color:#B3261E' : '') + '">' + (inapp ? '⚠ この画面では動かないことがあります。Chrome か Safari で開き直してください。' : 'Chrome か Safari で開いてください（ほかは未確認）。') + '</p>';
}
function vOnboard() {
  const mail = '<h2 style="margin-top:0">メールアドレス</h2><p class="sub">本人確認用。ほかの人には見えません。</p><div class="row"><input class="inp" id="mail" type="email" inputmode="email" autocomplete="email" placeholder="例：name@example.com" aria-label="メールアドレス"></div>';
  const tabs = API ? '<div class="seg" style="margin-bottom:16px"><button class="chip' + (ui.login ? '' : ' on') + '" data-a="logmode" data-v="">はじめて登録</button><button class="chip' + (ui.login ? ' on' : '') + '" data-a="logmode" data-v="1">登録済み（ログイン）</button></div>' : '';
  if (API && ui.login) return '<div class="pad"><h1>ログイン</h1>' + tabs + browserNote() + mail + '<button class="btn p w" style="margin-top:16px" data-a="setme">確認コードを送る</button><p class="note" style="margin-top:16px">登録したときのメールアドレスを入れてください。届いた数字を入れると、同じニックネームで入れます。</p>' + verLine() + '</div>';
  return '<div class="pad"><h1>登録する</h1>' + tabs + browserNote() + NAME_WARN + mail +
    '<h2>ニックネーム</h2><p class="sub">ほかの人と同じ名前は使えません。</p><div class="row"><input class="inp" id="nick" maxlength="8" placeholder="例：たぬき" aria-label="ニックネーム"><button class="btn p" data-a="setme">登録する</button></div>' +
    '<p class="note" style="margin-top:16px">登録後、代表などの許可で使えるようになります。' + (API ? '' : '<br>試作版：メールは送られず、保存もされません。') + '</p>' + verLine() + '</div>';
}
function vPending() {
  return '<div class="pad"><h1>参加の許可を待っています</h1><p class="sub">「' + esc(S.me) + '」として登録しました。' + esc(S.season.name) + 'の代表や、許可を任された人が許可すると、アプリを使えるようになります。</p>' +
    (API ? '<div class="row"><button class="btn p" data-a="syncnow">更新</button></div></div>' : '<h2>試用のための切り替え</h2><p class="sub">本番では代表・副代表のスマホで許可します。試作版では、このボタンで許可されたことにして先へ進めます。</p><button class="btn p" data-a="approveme">許可されたことにして進む</button></div>');
}
// 日の出・日の入り（計算で出す。日本時間）
function sunTimes(iso, lat, lon) {
  const p = iso.split('-').map(Number), r = Math.PI / 180, N = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(p[0], 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (N - 1 + 0.5);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const c = (Math.cos(90.833 * r) - Math.sin(lat * r) * Math.sin(dec)) / (Math.cos(lat * r) * Math.cos(dec)); if (c > 1 || c < -1) return null;
  const ha = Math.acos(c) / r, f = (m) => { m = Math.round(((m + 540) % 1440 + 1440) % 1440); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  return { rise: f(720 - 4 * (lon + ha) - eq), set: f(720 - 4 * (lon - ha) - eq) };
}
// ホームの上に出す、参加の申請（許可できる人にだけ）
function joinBox() {
  const w = S.members.filter((m) => m.pending); if (!w.length || !canApprove()) return '';
  return '<div style="border:2px solid #1A1A1A;border-radius:12px;padding:10px 12px;margin-top:10px"><b style="font-size:16px">参加の申請が ' + w.length + '件あります</b>' + w.map((m) => '<div class="row" style="min-height:52px;border-top:1px solid #EEE;margin-top:8px;padding-top:8px"><span style="flex:1;font-size:16px">' + esc(m.name) + '</span><button class="btn p s go" data-a="approve" data-n="' + esc(m.name) + '">許可</button>' + (ui.delq === 'rej:' + m.name ? '<button class="btn s warn go" data-a="reject" data-n="' + esc(m.name) + '">本当に断る</button>' : '<button class="btn s" data-a="reject" data-n="' + esc(m.name) + '">断る</button>') + '</div>').join('') + '</div>';
}
function sunBox() {
  // 千葉県の時刻として、暦で使われる千葉市（県庁）の位置で出す
  const pos = [35.6047, 140.1233];
  const row = (n, lab) => { const t = sunTimes(D(n), pos[0], pos[1]); return t ? '<span style="color:#666">' + lab + '</span><span>日の出 <b>' + t.rise + '</b></span><span>日の入り <b>' + t.set + '</b></span>' : ''; };
  return '<div style="border:1px solid #DDD;border-radius:12px;padding:10px 12px;margin-top:10px;display:grid;grid-template-columns:auto 1fr 1fr;gap:4px 14px;font-size:15px"><b style="grid-column:1/-1;font-size:13px">千葉県（千葉市）の日の出・日の入り</b>' + row(0, '今日') + row(1, '明日') + '</div>';
}
function vHome() {
  let h = '<div class="pad">' + '<div class="row" style="gap:8px;margin-bottom:12px">' + (API ? '<button class="btn p" style="flex:1;height:52px;font-size:17px" data-a="refresh" aria-label="更新する：みんなの最新の内容を取り込み、アプリも最新版にする">↻ 更新する</button>' : '') + '<button class="btn" style="flex:1;height:52px;font-size:14px;padding:0 8px" data-a="fb">アプリへの要望を書く</button></div>' + offBox() + '<div class="seg" style="margin-bottom:10px" role="group" aria-label="使う場所の切り替え"><button class="chip' + (SOLO ? '' : ' on') + '" style="flex:1" ' + (SOLO ? 'data-a="solo"' : 'aria-current="true"') + '>サークル</button><button class="chip' + (SOLO ? ' on' : '') + '" style="flex:1" ' + (SOLO ? 'aria-current="true"' : 'data-a="solo"') + '>個人用</button></div>' + (SOLO ? '<p class="note" style="margin:0 0 8px">個人用：このスマホだけに保存され、ほかの人には見えません。</p>' : '') + '<div class="row" style="justify-content:space-between;font-size:14px;color:#666"><span>' + md(D(0)) + '（' + wd(D(0)) + '）</span><button class="btn s" data-a="tab" data-v="set">' + esc(S.me) + ' ・ 設定</button></div><p class="note" id="season" style="margin:8px 0 0">' + seasonLine() + '</p>' + (isRep() ? '<div class="row wrap" style="gap:6px;margin-top:6px">' + (S.seasons || []).filter((x) => x.name !== S.season.name).map((x) => '<button class="chip" data-a="seasonuse" data-v="' + esc(x.name) + '">「' + esc(x.name) + '」に切り替える</button>').join('') + '<button class="chip" data-a="tab" data-v="set">猟期の期間を変える</button></div>' : '') + joinBox() + sunBox() + '<h1 style="margin-top:12px;font-size:26px">今日のやること</h1>';
  // 決定した配車を、組ごとに出す（車・運転する人・乗る人・回る罠場）。自分の組は上に、濃い枠で出す
  [[0, '今日'], [1, '明日']].forEach((p) => {
    const A = S.assign[D(p[0])]; if (!A || !A.done) return;
    const gs = A.groups.map((g, i) => ({ g: g, i: i, mine: g.members.includes(S.me) })).filter((x) => x.g.members.length || x.g.areas.length || gTasks(x.g).length).sort((a, b) => b.mine - a.mine);
    if (!gs.length) return;
    h += '<div style="margin:10px 0 14px"><b style="font-size:15px">【' + p[1] + ' ' + md(D(p[0])) + '】配車と見回り</b>' + (gs.some((x) => x.mine) ? '' : '<p class="note" style="margin:4px 0 0">あなたは、まだどの組にも入っていません。</p>') +
      gs.map((x) => { const g = x.g, names = g.areas.map((a) => (areaOf(a) || {}).name).filter(Boolean), drv = g.driver && g.members.includes(g.driver) ? g.driver : '';
        const dt = D(p[0]), key = dt + '/' + g.id, open = ui.gopen === undefined ? x.mine && p[0] === 0 : ui.gopen === key, ck = g.ck || {};
        const items = g.areas.filter((a) => areaOf(a)).map((a) => { const ts = liveTraps(a), left = ts.filter((t) => !(S.checks[t.id] || {})[dt]).length, auto = ts.length > 0 && left === 0; return { k: 'a:' + a, label: areaOf(a).name + ' の見回り', sub: ts.length ? (auto ? '全部の罠を見回り済み' : '残り ' + left + ' / ' + ts.length + '基') : '罠なし', done: auto || !!ck['a:' + a], auto: auto, by: ck['a:' + a] }; }).concat(gTasks(g).map((n) => ({ k: 't:' + n, label: n, sub: '', done: !!ck['t:' + n], by: ck['t:' + n] })));
        const nd = items.filter((it) => it.done).length;
        return '<div style="background:' + (x.mine ? '#F2F7F0' : '#fff') + ';border:' + (x.mine ? '2px solid #3F7D3A' : '1px solid #CCC') + ';border-radius:12px;margin-top:8px;overflow:hidden"><button data-a="gopen" data-v="' + key + '" aria-expanded="' + open + '" style="display:block;width:100%;text-align:left;background:none;border:0;font:inherit;color:#1A1A1A;padding:10px 12px;line-height:1.55">' +
          '<b style="font-size:16px">🚗 ' + esc(g.name || (x.i + 1) + '組') + '</b>' + (x.mine ? ' <span style="font-size:12px;font-weight:700;background:#3F7D3A;color:#fff;border-radius:10px;padding:2px 8px">あなたの組</span>' : '') + (items.length ? ' <span style="font-size:13px;font-weight:700;color:' + (nd === items.length ? '#2F7D32' : '#666') + '">' + (nd === items.length ? '✓ 全部完了' : nd + ' / ' + items.length + ' 完了') + '</span>' : '') + '<span style="float:right" aria-hidden="true">' + (open ? '▾' : '▸') + '</span>' +
          '<br><span style="font-size:14px"><span style="color:#666">乗る人</span>　' + (g.members.length ? g.members.map((n) => (n === S.me ? '<b>' + esc(n) + '</b>' : esc(n)) + (n === drv ? '（運転）' : '')).join('、') : 'まだいません') + '</span>' +
          (open ? '' : '<br><span style="font-size:14px"><span style="color:#666">回る罠場</span>　' + (names.length ? esc(names.join('・')) : gTasks(g).length ? 'なし' : '未定') + '</span>' + (gTasks(g).length ? '<br><span style="font-size:14px"><span style="color:#666">ほかにやること</span>　<b>' + esc(gTasks(g).join('・')) + '</b></span>' : '')) + '</button>' +
          (open ? '<div style="border-top:1px solid ' + (x.mine ? '#BFD3BB' : '#DDD') + '">' + (items.length ? items.map((it) => '<button data-a="gck" data-d="' + dt + '" data-g="' + g.id + '" data-v="' + esc(it.k) + '" role="checkbox" aria-checked="' + it.done + '" style="display:flex;align-items:center;gap:12px;width:100%;min-height:52px;text-align:left;background:none;border:0;border-bottom:1px solid ' + (x.mine ? '#D9E5D6' : '#EEE') + ';font:inherit;color:#1A1A1A;padding:6px 12px"><span aria-hidden="true" style="flex:none;width:28px;height:28px;border-radius:50%;border:2px solid ' + (it.done ? '#3F7D3A' : '#888') + ';background:' + (it.done ? '#3F7D3A' : '#fff') + ';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">' + (it.done ? '✓' : '') + '</span><span style="flex:1;min-width:0"><span style="font-size:16px;' + (it.done ? 'color:#888;text-decoration:line-through' : 'font-weight:700') + '">' + esc(it.label) + '</span>' + (it.sub || it.by ? '<br><small style="color:#666">' + esc(it.sub) + (it.by && !it.auto ? (it.sub ? ' ・ ' : '') + esc(it.by) + ' がチェック' : '') + '</small>' : '') + '</span></button>').join('') : '<p class="note" style="margin:8px 12px">この組には、まだやることが入っていません。</p>') + '<div style="padding:8px 12px"><button class="btn s" data-a="tab" data-v="check">見回りを入力する</button></div></div>' : '') + '</div>'; }).join('') + (() => { const mine = gs.filter((x) => x.mine).flatMap((x) => x.g.areas), ms = S.marks.filter((m) => m.area && mine.includes(m.area) && areaOf(m.area)); return ms.length ? '<div class="row wrap" style="gap:6px;margin-top:8px">' + ms.map((m) => '<a class="btn s" target="_blank" rel="noopener" href="' + gmap([m.lat, m.lon]) + '">' + esc(markDef(m.kind).ch) + ' ' + esc(areaOf(m.area).name) + 'の' + esc(markDef(m.kind).label) + 'へ道案内</a>').join('') + '</div>' : ''; })() + '<button class="btn s" style="margin-top:8px" data-a="toassign" data-v="' + D(p[0]) + '">この日の振り分けを変える</button></div>';
  });
  const L = S.lists.find((l) => l.id === 'todo');
  if (L) h += itemsHtml(L) + addRow('todo', 'やることを追加');
  return h + '</div>';
}
function itemsHtml(L) {
  const fb = L.id === 'fb', nv = (it) => (it.votes || []).length;
  return L.items.slice().sort((a, b) => a.done - b.done || (fb ? nv(b) - nv(a) : 0)).map((it) => '<div' + (fb ? ' style="display:flex;align-items:center;gap:8px"' : '') + '><button class="item' + (it.done ? ' done' : '') + '" style="flex:1" data-a="tick" data-l="' + L.id + '" data-i="' + it.id + '"><span class="box' + (it.done ? ' on' : '') + '">' + (it.done ? '✓' : '') + '</span><span><span class="t">' + esc(it.text) + '</span><br><span class="m">追加：' + esc(it.by) + (it.at ? '（' + md(it.at) + '）' : '') + (it.done && it.doneBy ? ' ・ 完了：' + esc(it.doneBy) : '') + '</span></span></button>' +
    (fb ? '<button class="btn s' + ((it.votes || []).includes(S.me) ? ' p' : '') + '" style="flex:none" data-a="vote" data-i="' + it.id + '" aria-label="同じ要望に賛成">私も ' + nv(it) + '</button>' : '') + '</div>' + (fb ? fbMore(it) : '')).join('');
}
// 要望の下に出すもの：AIからの質問、みんなの追記、追記を書く欄
function fbMore(it) {
  const open = ui.fbAdd === it.id;
  return '<div style="margin:-2px 0 10px 44px;display:flex;flex-direction:column;gap:6px">' +
    (it.ai ? '<div style="border:2px solid #3F7D3A;background:#F2F7F0;border-radius:10px;padding:8px 10px;font-size:14px;line-height:1.6"><b>' + (/教えて|？/.test(it.ai) ? 'AIからの質問' : 'AIからのコメント') + '</b><br>' + esc(it.ai) + (/教えて|？/.test(it.ai) ? '<br><span class="m" style="color:#555">下の「追記する」で答えてください。</span>' : '') + '</div>' : '') +
    (it.adds || []).map((a) => '<div style="border-left:3px solid #BBB;padding:2px 0 2px 10px;font-size:14px;line-height:1.6">' + esc(a.t) + '<br><span class="m" style="color:#666">追記：' + esc(a.by) + (a.at ? '（' + md(a.at) + '）' : '') + '</span></div>').join('') +
    (open ? '<div class="row"><input class="inp" id="fbadd" maxlength="200" placeholder="追記（例：どの画面の、どの数字か）" aria-label="追記"><button class="btn p s" style="height:44px" data-a="fbaddsave" data-i="' + it.id + '">追記する</button></div><p class="note" style="margin:0"><b style="color:#B3261E">実名は書かないでください。</b></p>' : '<div><button class="btn s dim" style="height:34px;font-size:13px" data-a="fbaddopen" data-i="' + it.id + '">＋ 追記する</button></div>') + '</div>';
}
const addRow = (lid, ph) => '<div class="row" style="margin-top:12px"><input class="inp" id="add_' + lid + '" placeholder="' + ph + '" aria-label="' + ph + '"><button class="btn p s" style="height:44px" data-a="additem" data-l="' + lid + '">追加</button></div>';
// 種類などを消すための小さなボタンの列。1回押すと確認になり、もう1回で消える
function delChips(kind, items) {
  if (!items.length) return '';
  return '<div class="row wrap" style="gap:6px">' + items.map((x) => { const k = kind + ':' + x.id, on = ui.delq === k; return '<button class="btn s' + (on ? ' warn go' : '') + '" style="height:36px;padding:0 10px;font-size:13px" data-a="delx" data-k="' + kind + '" data-v="' + esc(x.id) + '">' + (on ? '「' + esc(x.label) + '」を本当に消す' : esc(x.label) + ' ×') + '</button>'; }).join('') + (ui.delq && ui.delq.indexOf(kind + ':') === 0 ? '<button class="btn s" style="height:36px;padding:0 10px;font-size:13px" data-a="delx0">やめる</button>' : '') + '</div>';
}
// 「追加」の横に置く小さな「削除」ボタンと、押したときだけ開く選択欄（複数選べる）
const delBtn = (kind) => '<button class="btn s' + '" style="height:44px;flex:none" data-a="deltog" data-k="' + kind + '">削除</button>';
function delPanel(kind, items, note) {
  if (!ui.del || ui.del.kind !== kind) return '';
  const n = ui.del.sel.length, st = 'height:36px;padding:0 10px;font-size:13px';
  return '<div style="border:2px solid #111;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px"><b style="font-size:14px">消すものを選ぶ（いくつでも）</b>' + (items.length ? '<div class="row wrap" style="gap:6px">' + items.map((x) => { const on = ui.del.sel.includes(x.id); return '<button class="btn s' + (on ? ' p' : ' dim') + '" style="' + st + '" aria-pressed="' + on + '" data-a="delpick" data-v="' + esc(x.id) + '">' + (on ? '✓ ' : '') + esc(x.label) + '</button>'; }).join('') + '</div>' : '<p class="note" style="margin:0">消せるものがありません。</p>') + (note ? '<p class="note" style="margin:0">' + note + '</p>' : '') + '<div class="row wrap" style="gap:6px">' + (items.length ? '<button class="btn s warn' + (n ? ' go' : '') + '" style="' + st + '" data-a="delgo"' + (n ? '' : ' disabled') + '>' + (n ? '選んだ' + n + '件を削除する' : '削除する') + '</button>' : '') + '<button class="btn s" style="' + st + '" data-a="deltog" data-k="' + kind + '">やめる</button></div></div>';
}
function vLists() {
  const L = S.lists.find((l) => l.id === ui.list) || S.lists[0];
  return '<div class="pad"><h1>リスト</h1><div class="seg">' + S.lists.map((l) => '<button class="chip' + (l.id === L.id ? ' on' : '') + '" data-a="list" data-v="' + l.id + '">' + esc(l.name) + '</button>').join('') + '</div>' + (L.id === 'fb' ? '<p class="sub">使いにくい所、ほしい機能、直してほしい所を書いてください。<b>書く前に、下の一覧に同じ要望がないか見てください。同じなら「私も」を押します。</b>対応したものにはチェックを付けます。</p>' + '<button class="btn s" style="margin-bottom:8px" data-a="fbcopy">要望をまとめてコピー</button>' : '') + itemsHtml(L) + addRow(L.id, L.id === 'fb' ? '要望を書く' : esc(L.name) + 'に追加') + (L.id === 'fb' ? '<p class="note" style="margin:6px 0 0">書かれた要望は、AIが順に改善していきます</p>' : '') +
    (L.id !== 'fb' && L.items.some((i) => i.done) ? '<div style="margin-top:12px">' + delChips('done', [{ id: L.id, label: '完了したもの（' + L.items.filter((i) => i.done).length + '件）' }]) + '</div>' : '') +
    '<h2>リストの種類を増やす</h2><div class="row"><input class="inp" id="newlist" placeholder="例：持ち物" aria-label="新しいリストの名前"><button class="btn s" style="height:44px" data-a="addlist">追加</button>' + delBtn('list') + '</div><div style="margin-top:8px">' + delPanel('list', S.lists.filter((l) => !['todo', 'shop', 'fb'].includes(l.id)).map((l) => ({ id: l.id, label: l.name })), '中の項目ごと消えます。ToDo・買い物・アプリへの要望は消せません。') + '</div></div>';
}
const chkRight = () => setTimeout(() => { const c = document.getElementById('chk'); if (c) c.scrollLeft = c.scrollWidth; }, 0);
const CZ = [3, 4, 5, 7], SHORT = { 'からはじき再設置': '空再', 'からはじき撤去': '空撤', '捕獲撤去': '捕獲', '見回り不要': '不要' };
function cellTxt(label, cw) { if (label.length * 13 <= cw - 6) return [label, '']; if (label.length * 10 <= cw - 4) return [label, ' sm']; const t = SHORT[label] || label.slice(0, 2); return [t, t.length * 13 <= cw - 6 ? '' : ' sm']; }
// ---------- 写真（罠ごと） ----------
// 写真そのものは大きいので、スマホの別の置き場（IndexedDB）に入れ、小分けにして送る
const PH = { d: {}, out: [], db: null };
const photosOf = (id) => (S.photos || []).filter((p) => p.trap === id);
function phOpen() {
  try {
    const r = indexedDB.open('hc-photos', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('d'); r.result.createObjectStore('out', { keyPath: 'k' }); };
    r.onsuccess = () => {
      PH.db = r.result; const tx = PH.db.transaction(['d', 'out']), cur = tx.objectStore('d').openCursor();
      cur.onsuccess = () => { const c = cur.result; if (c) { if (!(c.key in PH.d)) PH.d[c.key] = c.value; c.continue(); } };
      tx.objectStore('out').getAll().onsuccess = (e) => { e.target.result.forEach((o) => { if (!PH.out.some((x) => x.k === o.k)) PH.out.push(o); }); };
      tx.oncomplete = () => { Object.keys(PH.d).forEach((k) => { const v = PH.d[k]; if (k.indexOf('pd/') === 0 && v && v[0] !== '"') { phPut(k, JSON.stringify(v)); phQueue(k, JSON.stringify(v)); } }); trkResume(); ui.keep = true; render(); if (PH.out.length && typeof syncSoon === 'function') syncSoon(0); };
    };
  } catch (e) { /* 使えない環境では、開いているあいだだけ持つ */ }
}
function phPut(k, v) { if (v == null) delete PH.d[k]; else PH.d[k] = v; try { if (PH.db) { const st = PH.db.transaction('d', 'readwrite').objectStore('d'); if (v == null) st.delete(k); else st.put(v, k); } } catch (e) { /* 保存できない環境 */ } }
function phQueue(k, v) { if (!API || !SY.token) return; const o = { k: k, v: v, t: Date.now() }; PH.out = PH.out.filter((x) => x.k !== k); PH.out.push(o); try { if (PH.db) PH.db.transaction('out', 'readwrite').objectStore('out').put(o); } catch (e) { /* 保存できない環境 */ } }
function phSent(list) { list.forEach((o) => { const c = PH.out.find((x) => x.k === o.k); if (c && c.t === o.t) { PH.out = PH.out.filter((x) => x !== c); try { if (PH.db) PH.db.transaction('out', 'readwrite').objectStore('out').delete(o.k); } catch (e) { /* 保存できない環境 */ } } }); }
const phRaw = (c) => (c && c[0] === '"' ? JSON.parse(c) : c);   // 古い版は、そのままの文字で入れていた
function phUrl(p) { let u = ''; for (let i = 0; i < p.n; i++) { const c = PH.d['pd/' + p.id + '/' + i]; if (c == null) return ''; u += phRaw(c); } return u; }
function phDrop(list) { list.forEach((p) => { for (let i = 0; i < p.n; i++) { phPut('pd/' + p.id + '/' + i, null); phQueue('pd/' + p.id + '/' + i, null); } }); S.photos = (S.photos || []).filter((p) => !list.includes(p)); }
// 何枚かまとめて選んだとき：空きの分だけ、1枚ずつ順に取り込む
function phInMany(files, trapId) {
  const room = 6 - photosOf(trapId).length, list = [...files].slice(0, Math.max(room, 0)), skip = files.length - list.length; let ok = 0, ng = 0, i = 0;
  if (!list.length) { toast('写真は罠1基につき6枚までです。どれかを消してから足してください'); render(); return; }
  if (list.length === 1 && !skip) return phIn(list[0], trapId);
  const next = () => { if (i >= list.length) { toast('写真を ' + ok + '枚 追加しました' + (ng ? '（' + ng + '枚は読めませんでした）' : '') + (skip ? '。6枚までのため、' + skip + '枚は入れていません' : '') + '。写真を押すと説明を書けます'); save(); render(); return; } toast('写真を取り込んでいます… ' + (i + 1) + ' / ' + list.length); render(); phIn(list[i++], trapId, (good) => { if (good) ok++; else ng++; setTimeout(next, 30); }); };
  next();
}
function phIn(file, trapId, cb) {
  const t = S.traps.find((x) => x.id === trapId); if (!t) return;
  if (photosOf(trapId).length >= 6) { toast('写真は罠1基につき6枚までです。どれかを消してから足してください'); render(); return; }
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    let max = 960, q = 0.62, out = '';
    for (let i = 0; i < 6; i++) { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); out = cv.toDataURL('image/jpeg', q); if (out.length <= 150000) break; max *= 0.8; q -= 0.05; }
    URL.revokeObjectURL(url);
    const id = uid(), n = Math.ceil(out.length / 40000);
    for (let i = 0; i < n; i++) { const c = JSON.stringify(out.slice(i * 40000, (i + 1) * 40000)); phPut('pd/' + id + '/' + i, c); phQueue('pd/' + id + '/' + i, c); }
    (S.photos = S.photos || []).push({ id: id, trap: trapId, by: S.me, date: D(0), note: '', n: n });
    log('罠「' + t.name + '」に写真を追加'); if (cb) { save(); return cb(true); } ui.sheet = { k: 'photo', p: id, fresh: true }; save(); render();
  };
  im.onerror = () => { URL.revokeObjectURL(url); if (cb) return cb(false); toast('この写真は読めませんでした。スクリーンショットにしてから選ぶと読めることがあります'); render(); };
  im.src = url;
}
// ---------- トラッキング（グループで位置を見せ合う） ----------
// 記録は 1時間ごとに小分けにして、写真と同じ置き場に入れる。鍵は tk/グループ/日付/名前/時
const TK_COL = ['#C0392B', '#1F5FA8', '#2F8F5B', '#8E44AD', '#D98A00', '#0E7C86', '#6B716E', '#B03A78'];
let TRK = { on: '', date: '' }, trkLayer = null, trkLast = null, trkT = null, trkLock = null;
try { TRK = Object.assign(TRK, JSON.parse(localStorage.getItem('hc-trk')) || {}); } catch (e) { /* 初回 */ }
const trkSave = () => { try { localStorage.setItem('hc-trk', JSON.stringify(TRK)); } catch (e) { /* 保存できない環境 */ } };
const myTg = () => (S.tgroups || []).filter((g) => g.members.includes(S.me));
const tgOf = (id) => (S.tgroups || []).find((g) => g.id === id);
const hm = (sec) => Math.floor(sec / 3600) + ':' + String(Math.floor(sec % 3600 / 60)).padStart(2, '0');
const dist = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 6371000; };
function trkDates(g) { const o = {}; Object.keys(PH.d).forEach((k) => { const p = k.split('/'); if (p[0] === 'tk' && p[1] === g && PH.d[k] && PH.d[k] !== '[]') o[p[2]] = 1; }); o[D(0)] = 1; return Object.keys(o).sort().reverse(); }
function trkPaths(g, d) {
  const o = {}, pre = 'tk/' + g + '/' + d + '/';
  Object.keys(PH.d).filter((k) => k.indexOf(pre) === 0).sort().forEach((k) => { const n = k.slice(pre.length).split('/')[0]; let a = []; try { a = JSON.parse(PH.d[k]) || []; } catch (e) { /* こわれた記録は飛ばす */ } if (a.length) o[n] = (o[n] || []).concat(a); });
  Object.keys(o).forEach((n) => o[n].sort((a, b) => a[2] - b[2]));
  return o;
}
function trkWake() { try { if (TRK.on && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then((l) => { trkLock = l; }, () => {}); } catch (e) { /* 使えない環境 */ } }
function trkStart(g) { TRK = { on: g, date: D(0) }; trkLast = null; trkSave(); trkWake(); if (here) trkFix(); else if (watchId === null) startHere(); }
function trkStop() { TRK = { on: '', date: '' }; trkSave(); try { if (trkLock) trkLock.release(); } catch (e) { /* すでに外れている */ } trkLock = null; if (trkT) { clearTimeout(trkT); trkT = null; if (typeof syncNow === 'function') syncNow(); } }
function trkResume() { if (!TRK.on) return; if (TRK.date !== D(0) || !tgOf(TRK.on) || !S.me) { trkStop(); return; } trkWake(); if (watchId === null && navigator.geolocation) startHere(); }
function trkFix() {
  if (!TRK.on || !here) return;
  if (TRK.date !== D(0) || !tgOf(TRK.on) || !tgOf(TRK.on).members.includes(S.me)) { trkStop(); render(); return; }
  if (here.acc > 80) return;   // あいまいな測位は記録しない
  const n = new Date(), sec = n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds(), pt = [+here.lat.toFixed(5), +here.lon.toFixed(5), sec];
  if (trkLast && dist(trkLast, pt) < 10 && sec - trkLast[2] < 60) return;   // 10m動くか、1分たったら記録
  trkLast = pt;
  const k = 'tk/' + TRK.on + '/' + TRK.date + '/' + S.me + '/' + String(n.getHours()).padStart(2, '0'); let a = []; try { a = JSON.parse(PH.d[k] || '[]'); } catch (e) { /* 作り直す */ }
  a.push(pt); const v = JSON.stringify(a); phPut(k, v); phQueue(k, v);
  if (!trkT && typeof syncNow === 'function') trkT = setTimeout(() => { trkT = null; syncNow(); }, 10000);
  drawTrk(); const el = document.getElementById('trkcnt'); if (el) el.textContent = trkCount();
}
const trkCount = () => { const p = trkPaths(TRK.on, TRK.date)[S.me]; return p ? p.length + '点 ・ 最後 ' + hm(p[p.length - 1][2]) : 'まだ記録なし（位置を取得中）'; };
function drawTrk() {
  if (!map) return; if (!trkLayer) trkLayer = L.layerGroup().addTo(map); trkLayer.clearLayers();
  if (!ui.trkShow || !ui.trkG || !tgOf(ui.trkG) || !tgOf(ui.trkG).members.includes(S.me)) return;
  const g = tgOf(ui.trkG), ps = trkPaths(ui.trkG, ui.trkD || D(0));
  Object.keys(ps).forEach((n) => { const c = TK_COL[Math.max(0, g.members.indexOf(n)) % TK_COL.length], p = ps[n], ll = p.map((x) => [x[0], x[1]]), e = p[p.length - 1];
    L.polyline(ll, { color: '#fff', weight: 7, opacity: 0.85, interactive: false }).addTo(trkLayer); L.polyline(ll, { color: c, weight: 4, interactive: false }).addTo(trkLayer);
    L.marker([e[0], e[1]], { interactive: false, icon: icon('<span class="tkdot" style="background:' + c + '"></span><span class="lab" style="transform:translate(-50%,12px);border-color:' + c + '">' + esc(n) + ' ' + hm(e[2]) + '</span>') }).addTo(trkLayer); });
}
function trkSheet(hd) {
  const gs = myTg();
  if (!gs.length) return hd('トラッキング') + '<p class="sub" style="margin:0">一緒に動く人とグループを組むと、歩いた道と今の位置を、地図で見せ合えます。</p><button class="btn p" data-a="tab" data-v="set" data-g="mem">設定でグループを作る ›</button>';
  if (!gs.some((g) => g.id === ui.trkG)) ui.trkG = (tgOf(TRK.on) && TRK.on) || gs[0].id;
  const g = tgOf(ui.trkG), ds = trkDates(g.id); if (!ds.includes(ui.trkD)) ui.trkD = D(0);
  const ps = trkPaths(g.id, ui.trkD), on = TRK.on === g.id, other = TRK.on && !on && tgOf(TRK.on);
  return hd('トラッキング') + '<div class="g2"><select class="inp" data-c="trkg" aria-label="グループ">' + gs.map((x) => '<option value="' + x.id + '"' + (x.id === g.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select><select class="inp" data-c="trkd" aria-label="日付">' + ds.map((d) => '<option value="' + d + '"' + (d === ui.trkD ? ' selected' : '') + '>' + md(d) + (d === D(0) ? '（今日）' : '') + '</option>').join('') + '</select></div>' +
    '<button class="btn' + (ui.trkShow ? ' p' : '') + '" data-a="trkshow" aria-pressed="' + !!ui.trkShow + '">' + (ui.trkShow ? '✓ 地図に表示中（押すと隠す）' : 'この日の記録を地図に表示する') + '</button>' +
    '<div style="display:flex;flex-direction:column;gap:2px;flex:none">' + g.members.map((n, i) => { const p = ps[n]; return '<div class="row" style="min-height:34px;font-size:15px"><span class="tkdot" style="position:static;transform:none;background:' + TK_COL[i % TK_COL.length] + '"></span><span style="flex:1">' + esc(n) + (n === S.me ? '（あなた）' : '') + '</span><span style="color:#666;font-size:13px">' + (p ? '最後 ' + hm(p[p.length - 1][2]) + ' ・ ' + p.length + '点' : '記録なし') + '</span>' + (p ? '<button class="btn s" style="height:34px;padding:0 10px" data-a="trkgo" data-v="' + esc(n) + '">見る</button>' : '') + '</div>'; }).join('') + '</div>' +
    (on ? '<div style="border:2px solid #A32A1E;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;flex:none"><b style="color:#A32A1E">● あなたの位置を共有中</b><span id="trkcnt" style="font-size:14px">' + trkCount() + '</span><button class="btn warn" data-a="trkstop">共有を止める</button></div>' :
      '<button class="btn' + (ui.trkD === D(0) ? ' p' : '') + '" data-a="trkstart">自分の位置の共有を始める（' + esc(g.name) + '・今日）</button>' + (other ? '<p class="note" style="margin:0">今は「' + esc(other.name) + '」で共有中です。始めると、こちらに切り替わります。</p>' : '')) +
    '<p class="note" style="margin:0">共有中は、歩いた道がこのグループの人の地図に出ます。<b>画面を消したり、ほかのアプリに切り替えたりすると、記録は止まります</b>（共有中は画面が消えないようにします）。圏外で歩いた分は、電波が戻ると届きます。</p>' +
    (ps[S.me] ? (ui.delq === 'trk' ? '<div class="row wrap"><button class="btn s warn go" data-a="trkdel">本当に消す</button><button class="btn s" data-a="delx0">やめる</button></div>' : '<button class="btn s" data-a="trkdel">この日の自分の記録を消す</button>') : '');
}
// 罠を記録ごと消せる人：置いた本人、代表・副代表、役職を付けられる人
const canDelTrap = (t) => isLead() || myRole() === '副代表' || t.by === S.me;
// 削除した罠は30日間「ごみ箱」に残し、設定から戻せる
function dropTraps(ids, keepAreas) {
  const areas = new Set(); let n = 0; S.trash = S.trash || [];
  ids.forEach((id) => { const t = S.traps.find((x) => x.id === id); if (!t) return; const ar = S.areas.find((x) => x.id === t.area); S.trash = S.trash.filter((x) => x.id !== id); S.trash.push({ id: id, t: t, c: S.checks[id] || {}, a: ar ? { id: ar.id, name: ar.name, lat: ar.lat, lon: ar.lon } : null, at: D(0), by: S.me }); areas.add(t.area); S.traps = S.traps.filter((x) => x !== t); delete S.checks[id]; n++; log('罠「' + t.name + '」を削除'); });
  if (!keepAreas) areas.forEach((a) => { if (!S.traps.some((t) => t.area === a)) { const ar = S.areas.find((x) => x.id === a); if (ar) { S.areas = S.areas.filter((x) => x !== ar); log('罠のなくなった罠場「' + ar.name + '」を削除'); } } });
  return n;
}
function trashClean() { if (!S.trash || !S.trash.length) return; const lim = D(-30), old = S.trash.filter((x) => x.at < lim); if (!old.length) return; old.forEach((x) => phDrop(photosOf(x.id))); S.trash = S.trash.filter((x) => !old.includes(x)); }
function restoreTrap(id) {
  const x = (S.trash || []).find((y) => y.id === id); if (!x || S.traps.some((t) => t.id === id)) return null;
  if (!S.areas.some((a) => a.id === x.t.area)) { const same = x.a && S.areas.find((a) => norm(a.name) === norm(x.a.name)); if (same) x.t.area = same.id; else if (x.a) S.areas.push(x.a); else if (S.areas[0]) x.t.area = S.areas[0].id; else { S.areas.push({ id: uid(), name: '戻した罠', lat: x.t.lat, lon: x.t.lon }); x.t.area = S.areas[0].id; } }
  x.t.no = 0; S.traps.push(x.t); S.checks[id] = x.c || {}; S.trash = S.trash.filter((y) => y !== x); fixNames(); log('罠「' + x.t.name + '」を戻した'); return x.t;
}
function vCheck() {
  const SP = [[4, '直近4日'], [7, '1週間'], [30, '1か月']], span = ui.cspan || 4, days = Array.from({ length: span }, (x, i) => D(i - span + 1)), n = Math.min(span, 7), cw = Math.floor(((document.getElementById('view').clientWidth || 390) - 32 - 78) / n) - 4;
  let h = '<div class="pad"><h1>わな見回りチェック</h1><div class="seg" role="group" aria-label="表示する期間">' + SP.map((x) => '<button class="chip' + (span === x[0] ? ' on' : '') + '" data-a="cspan" data-v="' + x[0] + '" aria-pressed="' + (span === x[0]) + '">' + x[1] + '</button>').join('') + '</div><p class="sub">下線のある名前をタップ＝詳細 ／ マスをタップ＝状態を選ぶ・入力者を見る' + (span > 7 ? ' ／ 表を横にずらすと前の日が見えます' : '') + '</p><div class="sx" id="chk" data-keep="r" style="--cw:' + cw + 'px"><table><tr><th class="c0" style="font-size:12px;color:#666">罠</th>' + days.map((d) => '<th style="font-size:' + (n > 5 ? 10 : 12) + 'px;white-space:nowrap' + (d === D(0) ? ';font-weight:700;color:#1A1A1A' : ';color:#666;font-weight:400') + '">' + md(d) + (d === D(0) && n < 7 ? ' 今日' : '') + '</th>').join('') + '</tr>';
  liveAreas().forEach((a) => {
    const ts = tableTraps(a.id, days[0]); if (!ts.length) return;
    h += '<tr><td class="ar" colspan="2">' + esc(a.name) + '</td></tr>';
    ts.forEach((t) => {
      h += '<tr><td class="c0"><button class="tn" data-a="trapinfo" data-t="' + t.id + '"' + (t.gone ? ' style="color:#888"' : '') + '>' + esc(t.name) + '</button></td>' + days.map((d) => {
        const r = (S.checks[t.id] || {})[d], auto = !r && t.gone && d >= t.gone, o = auto ? { label: '見回り不要', color: '#B5B9B7' } : r && optOf(r.o), ct = o ? cellTxt(o.label, cw) : ['', ''], sel = ui.sheet && ui.sheet.t === t.id && ui.sheet.d === d;
        return '<td><button class="cell' + ct[1] + (sel ? ' sel' : '') + '" data-a="cell" data-t="' + t.id + '" data-d="' + d + '"' + (o ? ' style="background:' + o.color + '"' : '') + ' aria-label="' + esc(t.name) + ' ' + md(d) + (o ? ' ' + esc(o.label) : '') + '">' + esc(ct[0]) + '</button></td>';
      }).join('') + '</tr>';
    });
  });
  return h + '</table></div><div class="row wrap" style="margin-top:12px"><button class="btn s" style="height:44px" data-a="tab" data-v="map">＋ 罠を追加（地図で設置）</button>' + delBtn('trap').replace('>削除<', '>罠を削除<') + '</div><div style="margin-top:8px">' + delPanel('trap', S.traps.map((t) => ({ id: t.id, label: t.name + (t.gone ? '（外した）' : '') })), '選んだ罠を、見回りの記録ごと消します。地図からも消えます。30日以内なら「設定 → 罠・地図」から戻せます。罠が1つもなくなった罠場も一緒に消えます。消せるのは、置いた本人・代表・副代表です。') + '</div></div>';
}
const COLS = [['', '白'], ['#1A1A1A', '黒'], ['#C0392B', '赤'], ['#F2C94C', '黄'], ['#2F8F5B', '緑'], ['#1F5FA8', '青'], ['#8E44AD', '紫']];
const swatches = (cur, a, id) => '<span class="row" style="gap:5px;flex-wrap:wrap;justify-content:flex-end">' + COLS.map((c) => '<button class="swc' + ((cur || '') === c[0] ? ' on' : '') + '" style="background:' + (c[0] || '#fff') + '" data-a="' + a + '" data-v="' + c[0] + '"' + (id ? ' data-id="' + id + '"' : '') + ' aria-label="' + c[1] + '"></button>').join('') + '</span>';
function attrEditor() {
  if (!ui.attrEdit) return '<button class="btn s" style="margin-top:10px" data-a="attredit">項目を増やす・消す</button>';
  return '<div style="background:#F5F5F5;border-radius:12px;padding:12px;margin-top:10px;display:flex;flex-direction:column;gap:10px"><b>項目を増やす・消す</b><p class="note" style="margin:0">色を付けた項目は、参加表のマスがその色になります（上にある項目が優先）。白は色なしです。</p>' +
    S.attrDefs.map((a) => '<div style="border-bottom:1px solid #DDD;padding-bottom:10px;display:flex;flex-direction:column;gap:6px"><div class="row" style="justify-content:space-between"><span style="font-weight:700">' + esc(a.label) + '</span>' + (ui.attrDel === a.id ? '<span class="row" style="gap:6px"><button class="btn s warn go" data-a="delattr" data-v="' + a.id + '">本当に消す</button><button class="btn s" data-a="delattr0">やめる</button></span>' : '<button class="btn s" data-a="delattr1" data-v="' + a.id + '">消す</button>') + '</div>' + swatches(a.color, 'attrcol', a.id) + '</div>').join('') +
    '<div class="row"><input class="inp" id="newattr" maxlength="14" placeholder="新しい項目（例：チェーンソーを使える）" aria-label="新しい項目"></div><div class="row" style="justify-content:space-between">' + swatches(ui.newcol, 'newcol') + '<button class="btn p s" style="height:44px" data-a="addattr">追加</button></div><button class="btn s" data-a="attredit">編集を終わる</button></div>';
}
function vJoin() {
  const allDays = () => { const a = [], e = new Date(S.season.end + 'T00:00:00'); for (let d = new Date(S.season.start + 'T00:00:00'), n = 0; d <= e && n < 200; d.setDate(d.getDate() + 1), n++) a.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); return a; };
  const days = ui.jall ? allDays() : [-1, 0, 1, 2, 3, 4, 5].map(D).filter(inSeason), me = member(S.me);
  const ms = [me].concat(actives().filter((m) => m !== me));
  let h = '<div class="pad"><h1>参加表</h1><button class="btn p w" style="margin-bottom:12px" data-a="tab" data-v="assign">配車・振り分けへ ›</button><div class="row wrap" style="font-size:13px;margin-bottom:10px">' + S.attrDefs.filter((a) => a.color).map((a) => '<span class="row" style="gap:5px"><span style="width:14px;height:14px;background:' + a.color + '"></span>' + esc(a.label) + '</span>').join('') + '</div><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="sub" style="margin:0">' + (ui.jall ? '猟期のすべての日（' + md(S.season.start) + '〜' + md(S.season.end) + '）' : '昨日から1週間') + '</span><button class="btn s" data-a="jall">' + (ui.jall ? '1週間の表示に戻す' : 'すべての期間を表示') + '</button></div><button class="btn s" style="margin-bottom:8px" data-a="jimp">スプレッドシートから読み込む</button><div class="sx" id="joinsx" data-keep="1"><table><tr><th class="c0" style="min-width:92px;max-width:92px"></th>' +
    ms.map((m) => '<th class="jh' + (m === me ? ' me' : '') + '">' + '<button class="jn" data-a="minfo" data-n="' + esc(m.name) + '">' + esc(m.name) + '</button></th>').join('') + '</tr>';
  days.forEach((d) => {
    const j = S.join[d] || {}, n = Object.keys(j).filter((k) => j[k] && member(k) && !member(k).pending).length;
    h += '<tr><td class="c0" style="min-width:92px;max-width:92px;font-size:14px' + (d === D(0) ? ';font-weight:700' : '') + '">' + md(d) + ' ' + wd(d) + ' <span style="color:#666;font-size:12px">' + n + '人</span></td>' + ms.map((m) => {
      const on = !!j[m.name], col = on ? (S.attrDefs.find((a) => a.color && m.attrs[a.id]) || {}).color : '';
      return '<td' + (col ? ' style="background:' + col + '"' : '') + '><button class="jc" data-a="join" data-d="' + d + '" data-n="' + esc(m.name) + '" aria-label="' + esc(m.name) + ' ' + md(d) + '"><span class="box' + (on ? ' on' : '') + '" style="width:22px;height:22px;font-size:13px' + (on ? '' : ';border-color:#999') + '">' + (on ? '✓' : '') + '</span></button></td>';
    }).join('') + '</tr>';
  });
  h += '</table></div>' + (days.length ? '' : '<p class="sub">猟期の外のため、参加を入れられる日がありません。</p>') + '<h2>自分の情報（いつもの設定）</h2><p class="sub">参加を入れると、この内容がそのまま使われます。</p>' + S.attrDefs.map((a) => '<button class="tog" data-a="attr" data-v="' + a.id + '"><span>' + esc(a.label) + '</span><span class="sw' + (me.attrs[a.id] ? ' on' : '') + '"></span></button>').join('') +
    attrEditor() +
    '</div>';
  return h;
}
// 組ごとの車：運転する人（車を出せる人から選ぶ）と、乗れる人数
function carRow(g, ms) {
  const cars = ms.filter((m) => m.attrs.car), drv = cars.find((m) => m.name === g.driver) || cars[0], cap = g.cap || 0, over = cap && ms.length > cap;
  return '<div class="row" style="gap:6px;font-size:14px;flex-wrap:wrap"><span>🚗</span>' + (cars.length > 1 ? '<select class="inp" style="flex:none;width:auto;height:34px;font-size:14px;padding:0 6px" data-c="gdrv" data-g="' + g.id + '" aria-label="運転する人">' + cars.map((m) => '<option' + (m === drv ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select>' : '<b>' + (drv ? esc(drv.name) : '<span style="color:#B3261E">車を出せる人がいません</span>') + '</b>') + '<span style="flex:1"></span><span' + (over ? ' style="color:#B3261E;font-weight:700"' : '') + '>' + ms.length + (cap ? ' / ' + cap : '') + '人' + (over ? ' 超過' : '') + '</span><span style="display:inline-flex;align-items:center;gap:6px;flex:none"><button class="btn s" style="height:34px;width:34px;padding:0" data-a="gcap" data-g="' + g.id + '" data-v="-1" aria-label="定員を減らす">−</button><span style="font-size:12px;color:#666">定員' + (cap || 'なし') + '</span><button class="btn s" style="height:34px;width:34px;padding:0" data-a="gcap" data-g="' + g.id + '" data-v="1" aria-label="定員を増やす">＋</button></span></div>';
}
// 罠場以外のやること（買い物、巻狩りなど）。その日に足したものと、最近よく使ったものを選択肢に出す
const gTasks = (g) => (g.tasks || []).concat(g.dest && !(g.tasks || []).includes(g.dest) ? [g.dest] : []);
function taskNames(A) { const cnt = {}; Object.keys(S.assign).forEach((d) => S.assign[d].groups.forEach((g) => gTasks(g).forEach((n) => { cnt[n] = (cnt[n] || 0) + 1; }))); const cur = (A.tasks || []).concat(...A.groups.map(gTasks)); return [...new Set(cur.concat(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6)))]; }
function getAssign(date) { if (!S.assign[date]) S.assign[date] = { groups: [{ id: uid(), areas: [], members: [] }, { id: uid(), areas: [], members: [] }], done: false }; return S.assign[date]; }
function vAssign() {
  const d = ui.adate, A = getAssign(d), j = S.join[d] || {}, part = actives().filter((m) => j[m.name]);
  const chip = (m) => '<button class="chip' + (ui.sel === m.name ? ' on' : '') + '" data-a="pick" data-n="' + esc(m.name) + '">' + esc(m.name) + (marks(m) ? ' <span style="font-size:12px">' + esc(marks(m)) + '</span>' : '') + '</button>';
  let h = '<div class="pad"><div class="row" style="justify-content:space-between"><h1>配車・振り分け</h1><button class="btn s" data-a="tab" data-v="join">‹ 参加表</button></div><div class="seg"><button class="chip' + (d === D(0) ? ' on' : '') + '" data-a="adate" data-v="' + D(0) + '">今日 ' + md(D(0)) + '</button><button class="chip' + (d === D(1) ? ' on' : '') + '" data-a="adate" data-v="' + D(1) + '">明日 ' + md(D(1)) + '</button>' + [...new Set(Object.keys(S.assign).filter((k) => k > D(1) && S.assign[k].groups.some((g) => g.members.length)).concat(d > D(1) ? [d] : []))].sort().slice(0, 5).map((k) => '<button class="chip' + (d === k ? ' on' : '') + '" data-a="adate" data-v="' + k + '">' + md(k) + '（' + wd(k) + '）</button>').join('') + '<input class="inp" type="date" id="adate" value="' + d + '" style="flex:none;width:150px;height:40px" aria-label="日付を選ぶ"></div>' +
    '<p class="sub"><b>右の人・罠場・やることを押してから、左の組を押すと入ります。</b>指でつかんで動かしても入ります。外す時は、押してから右の枠を押します。' + md(d) + ' の参加は ' + part.length + '人です。' + (ui.sel && member(ui.sel) ? '<br><b style="color:#2E6B2A">「' + esc(ui.sel) + '」を選択中' + (member(ui.sel).role ? '（' + esc(member(ui.sel).role) + '）' : '') + ' → 入れたい組を押してください</b>' : ui.selA && areaOf(ui.selA) ? '<br><b style="color:#2E6B2A">罠場「' + esc(areaOf(ui.selA).name) + '」を選択中 → 入れたい組を押してください</b>' : ui.selT ? '<br><b style="color:#2E6B2A">「' + esc(ui.selT) + '」を選択中 → 入れたい組を押してください</b>' : '') + (A.done ? '<br><b>この日は決定済みです。動かすと変更できます。</b>' : '') + '</p>';
  const placed = new Set(), las = liveAreas(), selA = ui.selA && areaOf(ui.selA) ? ui.selA : '', selT = ui.selT || '', any = !!(ui.sel || selA || selT);
  const chipA = (a) => '<button class="chip ar' + (selA === a.id ? ' on' : '') + '" data-a="apick" data-v="' + a.id + '">' + esc(a.name) + '</button>';
  const chipT = (n) => '<button class="chip tk' + (selT === n ? ' on' : '') + '" data-a="tpick" data-v="' + esc(n) + '">' + esc(n) + '</button>';
  const lbl = (t) => '<b style="font-size:12px;color:#666">' + t + '</b>';
  let L = '';
  A.groups.forEach((g, i) => {
    const ms = g.members.map(member).filter((m) => m && j[m.name]); ms.forEach((m) => placed.add(m.name));
    const noReg = ms.length && !ms.some((m) => m.attrs.reg), as = g.areas.map(areaOf).filter((a) => a && !a.gone), ts = gTasks(g);
    L += '<div class="grp' + (any ? ' can' : '') + '" data-a="drop" data-g="' + g.id + '"><div class="row" style="justify-content:space-between;gap:4px"><input class="inp" style="flex:1;min-width:0;height:36px;font-weight:700;font-size:15px;border-color:#BBB" maxlength="12" data-c="gname" data-g="' + g.id + '" value="' + esc(g.name || (i + 1) + '組') + '" aria-label="組の名前（書き換えられます）"><button class="x" data-a="delgrp" data-g="' + g.id + '" aria-label="この組を消す">×</button></div>' + carRow(g, ms) +
      (ms.length ? '<div class="row wrap" style="gap:6px">' + ms.map(chip).join('') + '</div>' : '') + (as.length || ts.length ? '<div class="row wrap" style="gap:4px">' + as.map(chipA).join('') + ts.map(chipT).join('') + '</div>' : '') +
      (!ms.length && !as.length && !ts.length ? '<span class="note">' + (any ? 'ここを押すと入ります' : 'まだ空です') + '</span>' : '') + (noReg ? '<div class="warn">狩猟者登録者がいません</div>' : '') + '</div>';
  });
  L += '<button class="btn s" data-a="addgrp" style="width:100%">＋ 組を増やす</button>';
  const usedA = new Set([].concat(...A.groups.map((g) => g.areas))), usedT = new Set([].concat(...A.groups.map(gTasks)));
  const freeM = part.filter((m) => !placed.has(m.name)), freeA = las.filter((a) => !usedA.has(a.id)), freeT = taskNames(A).filter((n) => !usedT.has(n));
  const off = ui.asOff || {}, box = (k, title, n, body) => '<div class="grp un' + (any ? ' can' : '') + '" style="min-height:0" data-a="drop" data-g=""><button class="asH" data-a="asfold" data-v="' + k + '" aria-expanded="' + !off[k] + '"><span>' + title + (n ? '（' + n + '）' : '') + '</span><span>' + (off[k] ? '▸' : '▾') + '</span></button>' + (off[k] ? '' : body) + '</div>';
  const R = '<div class="asR">' +
    box('m', 'まだ組に入っていない人', freeM.length, '<div class="row wrap" style="gap:6px">' + (freeM.map(chip).join('') || '<span class="note">全員入りました</span>') + '</div>') +
    box('a', 'まだ組に入っていない罠場', freeA.length, '<div class="row wrap" style="gap:4px">' + (freeA.map(chipA).join('') || '<span class="note">' + (las.length ? '全部入りました' : '罠場がありません') + '</span>') + '</div>') +
    box('t', '罠場以外のやること', freeT.length, (freeT.length ? '<div class="row wrap" style="gap:4px">' + freeT.map(chipT).join('') + '</div>' : '') + '<div class="row" style="gap:4px"><input class="inp" style="flex:1;min-width:0;height:36px;font-size:13px;padding:0 8px" maxlength="20" id="newtask" placeholder="例：買い物" aria-label="罠場以外のやることを足す"><button class="btn s" style="flex:none;padding:0 10px" data-a="taskadd">追加</button></div>') + '</div>';
  h += '<div class="as2"><div class="asL">' + L + '</div>' + R + '</div><button class="btn p w" style="margin-top:12px" data-a="decide">' + (A.done ? '変更を決定する' : '決定する') + '</button></div>';
  return h;
}
// 設定は、内容ごとにまとめて表示する。見出しを押すと、その中身が開く
const SET_G = [['acct', 'アカウント', '名前・メールアドレス・ログイン', ['ニックネーム', 'メールアドレス', '共有']], ['mem', 'メンバー・役職', '参加の申請・役職・代表の引き継ぎ', ['参加の申請', '役職', '代表を引き継ぐ', 'アドミン', 'トラッキング', '試用のための切り替え']], ['season', '猟期', '期間・過去の記録', ['猟期', '過去の猟期の記録']], ['trap', '罠・地図', '罠の種類・位置情報', ['罠の種類', '位置情報', '罠を', '圏外用', '削除した罠']], ['link', 'スプレッドシート・ドキュメント', 'サークルのファイルを開く', ['\u0000']], ['app', 'アプリ', '要望の受け渡し・変更の履歴・版', []]];
function vSet() {
  let raw = vSet0(); raw = raw.slice(0, raw.lastIndexOf('</div>'));
  const parts = raw.split(/(?=<h2[ >])/).slice(1), by = {}; SET_G.forEach((g) => { by[g[0]] = ''; });
  const mail = typeof SY !== 'undefined' && SY.email ? SY.email : '';
  parts.forEach((p) => { const t = (p.match(/<h2[^>]*>([^<]*)/) || [])[1] || '', g = SET_G.find((x) => x[3].some((k) => t.indexOf(k) === 0)) || SET_G[SET_G.length - 1]; by[g[0]] += p; if (t === 'ニックネーム') by.acct += '<h2>メールアドレス</h2><p class="sub" style="margin:0">' + (mail ? '<b style="color:#1A1A1A;font-size:15px;word-break:break-all">' + esc(mail) + '</b><br>' : '') + '本人確認用です。ほかの人には見えません。' + (API ? '変えるときは、下の「ログインし直す」から別のメールアドレスで登録します（別の人として扱われます）。' : '試用中は保存していません。') + '</p>'; });
  by.acct += '<h2>' + (SOLO ? 'サークルに戻る' : '個人用に切り替える') + '</h2><p class="sub">' + (SOLO ? '今は個人用です。サークルの記録はそのまま残っています。' : 'サークルとは別に、自分だけの罠や目印を記録する場所です。このスマホの中だけに保存され、ほかの人には見えません。サークルの記録はそのまま残り、いつでも戻れます。') + '</p><button class="btn ' + (SOLO ? 'p' : 's') + '" data-a="solo">' + (SOLO ? 'サークルに戻る' : '個人用に切り替える') + '</button>';
  const lk = S.links || {}, lead = isLead(), gl = (u) => /^https:\/\/(docs|drive)\.google\.com\//.test(u || '');
  by.link = '<p class="sub" style="margin:8px 0 0">サークルで使っているファイルを開きます。開けるのは、そのファイルを見る権限をもらっている人だけです。</p><div class="row wrap" style="margin-top:8px">' + (gl(lk.sheet) ? '<a class="btn" href="' + esc(lk.sheet) + '" target="_blank" rel="noopener">スプレッドシートを開く ›</a>' : '') + (gl(lk.doc) ? '<a class="btn" href="' + esc(lk.doc) + '" target="_blank" rel="noopener">ドキュメントを開く ›</a>' : '') + '</div>' + (!gl(lk.sheet) && !gl(lk.doc) ? '<p class="note" style="margin:0">まだ登録されていません。' + (lead ? '下の欄にURLを入れてください。' : '代表か、役職を付けられる人が登録できます。') + '</p>' : '') +
    (lead ? '<h2>リンクを登録する</h2><p class="sub">Googleスプレッドシート・ドキュメントで「共有」→「リンクをコピー」したものを貼ります。</p><input class="inp" id="lksheet" style="margin-bottom:8px" value="' + esc(lk.sheet || '') + '" placeholder="スプレッドシートのURL" aria-label="スプレッドシートのURL"><input class="inp" id="lkdoc" style="margin-bottom:8px" value="' + esc(lk.doc || '') + '" placeholder="ドキュメント（写真など）のURL" aria-label="ドキュメントのURL"><button class="btn s" data-a="savelinks">リンクを保存</button><p class="note">登録したURLは、ログインした全員に共有されます。会員のメールアドレスが入ったシートは、見せたい人だけに共有してください。</p>' : '');
  by.app += '<h2>版</h2><p class="sub" style="margin:0">' + VER + '（新しい版は自動で入ります）</p>';
  const wait = S.members.filter((m) => m.pending).length, open = ui.setg === undefined ? 'acct' : ui.setg;
  return '<div class="pad"><h1>設定</h1><p class="sub">見出しを押すと、中身が開きます。</p>' + SET_G.map((g) => { const on = open === g[0]; return '<div class="sg' + (on ? ' on' : '') + '"><button class="sgh" data-a="setg" data-v="' + g[0] + '" aria-expanded="' + on + '"><span><b>' + g[1] + (g[0] === 'mem' && wait ? '<i>申請 ' + wait + '</i>' : '') + '</b><small>' + g[2] + '</small></span><span class="cv" aria-hidden="true">' + (on ? '－' : '＋') + '</span></button>' + (on ? '<div class="sgb">' + by[g[0]] + '</div>' : '') + '</div>'; }).join('') + '</div>';
}
function vSet0() {
  const rep = isRep(), lead = isLead(), others = actives().filter((m) => m.name !== S.me), waiting = S.members.filter((m) => m.pending);
  let h = '<div class="pad"><div class="row" style="justify-content:space-between"><h1>設定</h1><button class="btn s" data-a="tab" data-v="home">‹ ホーム</button></div><h2>ニックネーム</h2>' + '<p class="sub" style="color:#B3261E;font-weight:800;font-size:15px">⚠ 実名は書かない</p><div class="row"><input class="inp" id="rename" maxlength="8" value="' + esc(S.me) + '" aria-label="ニックネーム"><button class="btn s" style="height:44px" data-a="rename">変更</button></div><p class="note">変更は1日1回までです。これまでの記録の名前も、新しい名前に変わります。</p>';
  if (canApprove()) h += '<h2>参加の申請</h2>' + (waiting.length ? waiting.map((m) => '<div class="row" style="min-height:52px;border-bottom:1px solid #EEE"><span style="flex:1">' + esc(m.name) + '</span><button class="btn p s" data-a="approve" data-n="' + esc(m.name) + '">許可</button><button class="btn s" data-a="reject" data-n="' + esc(m.name) + '">断る</button></div>').join('') : '<p class="sub">申請はありません</p>') +
    '<div style="border:2px solid #1A1A1A;border-radius:12px;padding:10px 12px;margin-top:10px;display:flex;flex-direction:column;gap:8px"><b style="font-size:15px">今の設定：' + (S.approve ? '許可制（許可された人だけが入れます）' : '許可なし（登録した人は、そのまま入れます）') + '</b>' + (rep ? '<button class="btn' + (S.approve ? '' : ' p') + '" data-a="approvemode">' + (S.approve ? '許可なしで入れる形に戻す' : '許可制に切り替える') + '</button><p class="note" style="margin:0">切り替えられるのは、代表とアドミンだけです。すでに入っている人は、そのまま使えます。</p>' : '<p class="note" style="margin:0">切り替えられるのは、代表とアドミンだけです。</p>') + (S.approve ? '' : '<p class="note" style="margin:0;color:#B3261E"><b>⚠ 許可なしのあいだは、アプリのアドレスを知った人が誰でも登録して、罠の場所を見られます。</b></p>') + '</div>';
  else if (waiting.length) h += '<h2>参加の申請</h2><p class="sub">' + waiting.length + '人が許可を待っています。</p>';
  h += '<p class="sub">許可できる人：' + esc(actives().filter((m) => canApprove(m)).map((m) => m.name).join('、')) + '<br>代表は、参加表で名前をタップして、許可できる人を増やせます。</p>';
  h += '<h2>猟期</h2><p class="sub">' + seasonLine() + '。猟期の期間は代表が決めます。猟期の外の日には参加や見回りを入力できません。</p>';
  if (rep) h += '<div class="row"><input class="inp" id="pn" maxlength="12" value="' + esc(S.season.name || '') + '" placeholder="猟期の名前（例：令和8年度 狩猟期）" aria-label="猟期の名前"></div><div class="row wrap"><input class="inp" type="date" id="ps" value="' + S.season.start + '" aria-label="開始日" style="flex:none;width:150px"><span>〜</span><input class="inp" type="date" id="pe" value="' + S.season.end + '" aria-label="終了日" style="flex:none;width:150px"><button class="btn s" style="height:44px" data-a="saveseason">名前と期間を保存</button></div>' +
    '<p class="note" style="margin:0">名前を変えて保存すると、別の猟期として下の一覧に加わります（例：狩猟期、有害駆除）。</p>' + ((S.seasons || []).length > 1 ? '<b style="font-size:14px;display:block;margin-top:10px">猟期を切り替える</b>' + S.seasons.map((x) => { const cur = x.name === S.season.name; return '<div class="row" style="gap:6px"><button class="fh solo' + (cur ? '' : '') + '" style="flex:1' + (cur ? ';background:#1A1A1A;color:#fff' : '') + '" data-a="seasonuse" data-v="' + esc(x.name) + '"><span>' + (cur ? '✓ ' : '') + esc(x.name) + '<small' + (cur ? ' style="color:#DDD"' : '') + '>' + md(x.start) + '〜' + md(x.end) + '</small></span><i>' + (cur ? '使用中' : '›') + '</i></button>' + (cur ? '' : '<button class="btn s warn" style="flex:none;height:44px" data-a="seasondel" data-v="' + esc(x.name) + '">' + (ui.delq === 'sn:' + x.name ? '本当に消す' : '消す') + '</button>') + '</div>'; }).join('') + '<p class="note" style="margin:0">切り替えで変わるのは、名前と期間（入力できる日、参加表の範囲）です。罠や見回りの記録はそのまま残ります。</p>' : '') +
    (ui.ns ? '<div style="background:#F5F5F5;border-radius:12px;padding:12px;margin-top:12px;display:flex;flex-direction:column;gap:8px"><b>次の猟期を始める</b><p class="note" style="margin:0">今の猟期を締めて、新しい猟期を始めます。<br>・残すもの：罠の位置の記録（過去の猟期として見られます）、罠場、メンバー、役職、見回りの項目、アプリへの要望<br>・空にするもの：見回りチェック、参加表、振り分け、ToDo、買い物リスト、地図上の罠</p><input class="inp" id="nsn" maxlength="12" placeholder="次の猟期の名前（例：令和9年度）" aria-label="次の猟期の名前" style="flex:none"><div class="row wrap"><input class="inp" type="date" id="nss" value="' + D(0) + '" aria-label="次の猟期の開始日" style="flex:none;width:150px"><span>〜</span><input class="inp" type="date" id="nse" value="' + D(60) + '" aria-label="次の猟期の終了日" style="flex:none;width:150px"></div><div class="row wrap"><button class="btn warn go" data-a="ns2">今の猟期を締めて始める</button><button class="btn" data-a="ns0">やめる</button></div></div>' : '<button class="btn s" style="margin-top:10px" data-a="ns1">次の猟期を始める…</button>');
  if (S.archive.length) h += '<h2>過去の猟期の記録</h2>' + S.archive.map((a) => '<div class="log" style="font-size:14px;color:#1A1A1A">' + esc(a.name) + '（' + md(a.start) + '〜' + md(a.end) + '） ・ 罠の位置 ' + a.traps.length + '基</div>').join('') + '<p class="note">罠の位置は、罠場の地図の「前期の罠」ボタンで見られます。</p>';
  if (API && lead) { const op = S.fbOpen > Date.now(); h += '<h2>要望を開発担当に見せる</h2><p class="sub">ふだんは、アプリの外から要望を読めません。押してから1時間だけ、開発の担当が要望の文を読めます（名前は見せません）。</p>' + (op ? '<p class="note"><b>今は開いています</b>（' + new Date(S.fbOpen).getHours() + ':' + ('0' + new Date(S.fbOpen).getMinutes()).slice(-2) + ' まで）</p><button class="btn s" data-a="fbclose">今すぐ閉じる</button>' : '<button class="btn s" data-a="fbopen">1時間だけ見せる</button>'); }
  h += '<h2>役職</h2><p class="sub">役職を付けたり増やしたりできるのは：' + esc(S.roles.filter(leadRole).concat(ADMIN).join('、')) + '。' + 'あなたの役職：<b>' + (esc(myRole()) || 'なし') + '</b>' + (lead ? '' : '（見るだけです）') + '</p>' + actives().filter((m) => m.role).map((m) => '<div class="row" style="min-height:48px;border-bottom:1px solid #EEE"><span style="flex:1">' + esc(m.name) + '</span>' + (m.role === '代表' || m.role === ADMIN || !lead ? '<span style="font-size:14px;font-weight:700">' + (esc(m.role) || '<span style="color:#888;font-weight:400">なし</span>') + '</span>' : '<select class="inp" style="flex:none;width:140px;height:40px" data-c="role" data-n="' + esc(m.name) + '" aria-label="' + esc(m.name) + 'の役職"><option value="">なし</option>' + S.roles.filter((r) => r !== '代表').map((r) => '<option' + (m.role === r ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>') + '</div>').join('');
  const noRole = actives().filter((m) => !m.role);
  if (lead) h += '<div style="background:#F5F5F5;border-radius:12px;padding:12px;margin-top:12px;display:flex;flex-direction:column;gap:8px"><b>ほかの人に役職を付ける</b>' + (noRole.length ? '<div class="row"><select class="inp" id="rolewho" aria-label="役職を付ける人">' + noRole.map((m) => '<option>' + esc(m.name) + '</option>').join('') + '</select><select class="inp" id="rolewhat" aria-label="付ける役職">' + S.roles.filter((r) => r !== '代表').map((r) => '<option>' + esc(r) + '</option>').join('') + '</select></div><button class="btn p" data-a="giverole">この役職を付ける</button>' : '<p class="note" style="margin:0">役職のない人がいません。</p>') + '<p class="note" style="margin:0">外すときや変えるときは、上の一覧で選び直します。代表を替えるときは、下の「代表を引き継ぐ」を使います。</p></div>';
  if (lead) h += '<div style="background:#F5F5F5;border-radius:12px;padding:12px;margin-top:12px;display:flex;flex-direction:column;gap:8px"><b>役職の種類と権限</b><p class="note" style="margin:0">「できる」にした役職の人は、役職を付ける・増やす、参加の許可ができます。</p>' +
    S.roles.map((r) => '<div class="row" style="justify-content:space-between;min-height:44px;border-bottom:1px solid #DDD"><span>' + esc(r) + '</span>' + (r === '代表' ? '<span style="font-size:14px;font-weight:700">できる（固定）</span>' : '<span style="display:flex;gap:6px"><button class="btn s' + (leadRole(r) ? ' p' : '') + '" data-a="leadrole" data-v="' + esc(r) + '">' + (leadRole(r) ? 'できる' : 'できない') + '</button><button class="btn s' + (ui.delq === 'role:' + r ? ' warn go' : '') + '" data-a="delx" data-k="role" data-v="' + esc(r) + '" aria-label="' + esc(r) + 'を消す">' + (ui.delq === 'role:' + r ? '本当に消す' : '×') + '</button></span>') + '</div>').join('') +
    '<div class="row"><input class="inp" id="newrole" maxlength="8" placeholder="役職を増やす（例：車両係）" aria-label="新しい役職"></div><label class="row" style="gap:10px;font-size:15px"><input type="checkbox" id="newrolelead" style="width:22px;height:22px"><span>この役職も、役職を付けたり増やしたりできる</span></label><button class="btn s" data-a="addrole">役職を追加</button></div>';
  const admins = actives().filter((m) => m.role === ADMIN), adm = isAdmin();
  if (rep) h += '<h2>代表を引き継ぐ</h2><p class="sub">代表は1人です。' + (adm ? '代表を別の人に替えます。あなたはアドミンのままです。' : '引き継ぐと、あなたは代表ではなくなります。') + '</p>' + (adm ? '' : '<label class="row" style="font-size:15px;gap:10px;margin-bottom:8px"><input type="checkbox" id="handadm"' + (ui.handadm ? ' checked' : '') + ' style="width:22px;height:22px;flex:none"><span>引き継いだあと、自分は<b>アドミン（アプリ管理者）</b>として残る</span></label>') + (ui.handover ? '<div class="row wrap"><button class="btn warn go" data-a="hand2">' + esc(ui.handover) + ' に引き継ぐ</button><button class="btn" data-a="hand0">やめる</button></div>' : '<div class="row"><select class="inp" id="handto" aria-label="引き継ぐ相手">' + others.map((m) => '<option>' + esc(m.name) + '</option>').join('') + '</select><button class="btn s" style="height:44px" data-a="hand1">引き継ぐ</button></div>');
  const tgs = S.tgroups || [], tgE = ui.tgEdit && tgOf(ui.tgEdit);
  h += '<h2>トラッキングのグループ</h2><p class="sub">一緒に動く人とグループを組むと、地図の「トラッキング」で、歩いた道と今の位置を見せ合えます。見られるのは、同じグループの人だけです。</p>' +
    tgs.map((g) => { const mine = g.by === S.me || lead; return '<div style="border-bottom:1px solid #EEE;padding:8px 0"><div class="row"><b style="flex:1">' + esc(g.name) + '</b>' + (mine ? '<button class="btn s" data-a="tgedit" data-v="' + g.id + '">' + (ui.tgEdit === g.id ? '閉じる' : 'メンバーを変える') + '</button>' + (ui.delq === 'tg:' + g.id ? '<button class="btn s warn go" data-a="tgdel" data-v="' + g.id + '">本当に消す</button>' : '<button class="btn s" data-a="tgdel" data-v="' + g.id + '" aria-label="' + esc(g.name) + 'を消す">×</button>') : '') + '</div><span style="font-size:14px;color:#666">' + esc(g.members.join('、')) + '</span></div>'; }).join('') +
    '<div style="background:#F5F5F5;border-radius:12px;padding:12px;margin-top:12px;display:flex;flex-direction:column;gap:8px"><b>' + (tgE ? '「' + esc(tgE.name) + '」のメンバーを変える' : '新しいグループを作る') + '</b>' + (tgE ? '' : '<input class="inp" id="tgname" maxlength="12" placeholder="グループの名前　例：A班" aria-label="グループの名前">') + '<div class="row wrap">' + actives().map((m) => '<label class="btn s" style="display:inline-flex;align-items:center;gap:6px;font-weight:400"><input type="checkbox" data-tg="' + esc(m.name) + '"' + ((tgE ? tgE.members.includes(m.name) : m.name === S.me) ? ' checked' : '') + ' style="width:20px;height:20px">' + esc(m.name) + '</label>').join('') + '</div><button class="btn' + (tgE ? ' p' : '') + '" data-a="tgsave">' + (tgE ? 'このメンバーで保存' : 'グループを作る') + '</button></div>';
  if (rep || admins.length) h += '<h2>アドミン（アプリ管理者）</h2><p class="sub">アドミンは、代表と同じことが全部できます（猟期・役職・削除・要望の公開など）。アプリの世話をする人のための役職で、サークルの代表とは別です。任命と解除は、アドミンだけができます。</p>' + (admins.length ? admins.map((m) => '<div class="row" style="min-height:48px;border-bottom:1px solid #EEE"><span style="flex:1">' + esc(m.name) + (m.name === S.me ? '（あなた）' : '') + '</span>' + (adm ? (ui.delq === 'adm:' + m.name ? '<button class="btn s warn go" data-a="admoff" data-v="' + esc(m.name) + '">本当に外す</button><button class="btn s" data-a="delx0">やめる</button>' : '<button class="btn s" data-a="admoff" data-v="' + esc(m.name) + '">外す</button>') : '') + '</div>').join('') : '<p class="note" style="margin:0">今はいません。代表が引き継ぐときに、「アドミンとして残る」にチェックを入れるとなれます。</p>') + (adm && others.filter((m) => m.role !== ADMIN && m.role !== '代表').length ? '<div class="row" style="margin-top:8px"><select class="inp" id="admwho" aria-label="アドミンにする人">' + others.filter((m) => m.role !== ADMIN && m.role !== '代表').map((m) => '<option>' + esc(m.name) + '</option>').join('') + '</select><button class="btn s" style="height:44px" data-a="admon">アドミンにする</button></div>' : '');
  else if (!API && !SOLO) h += '<h2>試用のための切り替え</h2><p class="sub">代表だけができる操作（利用期間、役職、代表の引き継ぎ）を試すためのボタンです。本番のアプリにはありません。</p><button class="btn s" data-a="trialrep">自分を代表にする</button>';
  h += '<h2>罠の種類</h2><p class="sub">' + S.types.map((t) => esc(t.label) + '（' + esc(t.ch) + '）').join('、') + '</p><div class="row"><input class="inp" id="newtype" placeholder="種類を増やす（例：囲いわな）" aria-label="新しい罠の種類"><button class="btn s" style="height:44px" data-a="addtype">追加</button>' + delBtn('type') + '</div><div style="margin-top:8px">' + delPanel('type', S.types.map((t) => ({ id: t.id, label: t.label })), '使っている罠がある種類は消せません。') + '</div>' + shapeRows('type', S.types) +
    ''+
    (['代表', '副代表', ADMIN].includes(myRole()) ? '<h2>罠をすべて削除</h2><p class="sub">今の猟期の罠（' + S.traps.length + '基）と、その見回りの記録を、全員の画面から消します。罠場の名前、目印、道筋は残ります。代表と副代表だけができます。</p>' + (ui.wipe ? '<p class="warnbox" style="border:2px solid #A32A1E;border-radius:12px;padding:10px;color:#A32A1E;font-weight:700;font-size:14px;margin:0 0 8px">30日以内なら、下の「削除した罠を戻す」から1基ずつ戻せます。まとめて戻したいときのために、先に「今の罠をCSVで書き出す」で控えを取っておくと安心です。</p><div class="row wrap"><button class="btn warn go" data-a="wipe2">本当に ' + S.traps.length + ' 基をすべて削除する</button><button class="btn" data-a="wipe0">やめる</button></div>' : '<button class="btn s warn" data-a="wipe1"' + (S.traps.length ? '' : ' disabled') + '>今の猟期の罠をすべて削除…</button>') : '') +
    ((S.trash || []).length ? '<h2>削除した罠を戻す</h2><p class="sub">削除してから30日のあいだ、ここから戻せます。見回りの記録と写真も一緒に戻ります。</p>' + S.trash.slice().sort((a, b) => (a.at < b.at ? 1 : -1)).map((x) => '<div class="row" style="min-height:48px;border-bottom:1px solid #EEE"><span style="flex:1">' + esc(x.t.name) + '<br><span style="font-size:13px;color:#666">' + md(x.at) + ' に ' + esc(x.by) + ' が削除</span></span>' + (isLead() || myRole() === '副代表' || x.by === S.me || x.t.by === S.me ? '<button class="btn s" data-a="untrash" data-v="' + x.id + '">戻す</button>' : '') + '</div>').join('') : '') +
    '<h2>圏外用に地図を保存</h2><p class="sub">千葉県全体の地図を、このスマホに保存します。保存しておくと、電波のない山の中でも地図が出ます。<br>・千葉県全体：広い縮尺（市町村〜集落が分かるくらい）まで<br>・罠場と目印のまわり：いちばん細かい縮尺まで<br>・ハンターマップ（千葉県全域、約45MB。Wi-Fi のある所で保存してください）</p>' + (mapSaving ? '<p id="mapprog" style="font-weight:700;margin:0 0 8px">保存中…</p><button class="btn s" data-a="savestop">保存を止める</button>' : '<button class="btn' + (mapSaved() ? ' s' : '') + '" data-a="savemap">' + (mapSaved() ? '地図を保存し直す（' + md(mapSaved()) + ' 保存済み）' : '千葉県全体の地図を保存する') + '</button>') + '<p class="note">約6,600枚・100MB前後を読み込みます。<b>Wi-Fi のある場所で</b>行ってください。数分かかります。罠場を増やしたあとは、もう一度押すと足りない分だけ保存します。</p>' +
    '<h2>位置情報</h2><p class="sub">現在地が出ないときは、ここから設定の手順を開けます。</p><button class="btn s" data-a="lochelp">位置情報の設定を開く</button>' +
    verLine() +
    '<h2>変更の履歴</h2>' + (S.log.length ? S.log.slice(0, 20).map((l) => '<div class="log">' + new Date(l.t).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' ' + esc(l.by) + '：' + esc(l.what) + '</div>').join('') : '<p class="sub">まだありません</p>') +
    (SOLO ? '<h2>個人用のデータ</h2><p class="sub">入力はこのスマホの中だけに保存され、ほかの人には届きません。機種変更やブラウザのデータ消去で消えるので、地図の「目印など」→「ほかのアプリと連携」でときどき書き出しておくと安心です。</p>' : API ? '<h2>共有</h2><p class="sub">入力はスプレッドシートに保存され、全員に届きます。圏外のあいだはスマホにためて、つながると自動で送ります。' + (SY.out.length ? '未送信 ' + SY.out.length + '件。' : '') + '</p><div class="row wrap"><button class="btn s" data-a="syncnow">今すぐ更新</button><button class="btn s" data-a="relogin">ログアウト</button></div>' : '<h2>試作版のデータ</h2><p class="sub">入力はこのスマホの中だけに保存されています。</p>' + (ui.reset ? '<div class="row"><button class="btn warn go" data-a="reset2">本当に最初の状態に戻す</button><button class="btn" data-a="reset0">やめる</button></div>' : '<button class="btn warn" data-a="reset1">最初の状態に戻す</button>')) + '</div>';
  return h;
}
// スマホの向いている方位（方位磁針）。iPhone は、ボタンを押した時に許可を求める必要がある
let HEAD = null, headOn = false, headT = 0;
let headHide = false;   // 方位磁石を押して消したとき
function headStart(ask) {
  if (typeof window.DeviceOrientationEvent === 'undefined') { if (ask) toast('このブラウザは、方位に対応していません'); return; }
  const on = (e) => { let h = null; if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading; else if (e.absolute && typeof e.alpha === 'number') h = 360 - e.alpha; if (h == null || !isFinite(h)) return; h = (Math.round(h) % 360 + 360) % 360; if (h === HEAD || Date.now() - headT < 250) return; HEAD = h; headT = Date.now(); hudUp(); drawHere(); };
  const go = () => { if (headOn) return; headOn = true; window.addEventListener('deviceorientationabsolute', on); window.addEventListener('deviceorientation', on); };
  // iPhone は、ボタンを押した時に毎回許可を確かめる。断られていたら、直し方を知らせる
  try { if (typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then((r) => { go(); if (r === 'denied' && ask) setTimeout(() => { if (HEAD != null) return; ui.sheet = { k: 'info', t: '方位の許可がありません', b: 'このスマホで、方位（動作と方向）の利用が断られています。次のどちらかで直ります。\n\n1. このブラウザをいったん完全に閉じて開き直し、もう一度「方位を出す」を押して「許可」を選ぶ\n\n2. Safari の場合：「設定」アプリ →「アプリ」→「Safari」→「モーションと画面の向きのアクセス」をオンにする' }; render(); }, 1200); }, () => { go(); }); else go(); } catch (e) { go(); }
}
const DIR16 = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
// 地図の左下：縮尺、今の場所の高さ・座標・速さ・向き、使っている機能
function hudHtml() {
  if (!map) return '';
  const c = map.getCenter(), z = map.getZoom(), mpp = 156543.03392 * Math.cos(c.lat * Math.PI / 180) / Math.pow(2, z), nice = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000], m = nice.filter((x) => x / mpp <= (HEAD != null && !headHide ? 80 : 110)).pop() || 5;
  const on = [ui.hunt ? 'ハンターマップ' : '', TRK.on ? 'トラッキング中' : '', drvCur() ? '巻狩り：' + esc(drvCur().name) : '', DVREC ? '歩いた道を記録中（' + DVREC.pts.length + '点）' : ''].filter(Boolean), dir = (d) => ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][Math.round(d / 45) % 8];
  const sc = '<div class="sc"><i style="width:' + Math.round(m / mpp) + 'px"></i><b>' + (m >= 1000 ? m / 1000 + ' km' : m + ' m') + '</b><span>拡大 ' + z + '</span></div>';
  const info = (here ? '<div>' + (here.alt != null ? '高さ <b>' + Math.round(here.alt) + 'm</b> ・ ' : '') + '誤差 ±' + Math.round(here.acc) + 'm</div><div>北緯 ' + here.lat.toFixed(5) + (HEAD != null && !headHide ? '</div><div>' : '　') + '東経 ' + here.lon.toFixed(5) + '</div>' + (here.spd != null && here.spd >= 0 ? '<div>速さ <b>' + (here.spd * 3.6).toFixed(1) + ' km/h</b>' + (here.hdg != null && here.spd > 0.5 ? ' ・ ' + dir(here.hdg) + 'へ' : '') + '</div>' : '') : '') +
    (on.length ? '<div class="on">' + on.join(' ・ ') + '</div>' : '');
  if (HEAD == null || headHide) return sc + (typeof window.DeviceOrientationEvent !== 'undefined' ? '<button class="hb" data-a="headon">🧭 方位を出す</button>' : '') + info;
  // 方位磁石：文字盤が回り、上の▼がスマホの向いている方角を指す
  const dial = '<svg viewBox="-50 -50 100 100"><g style="transform:rotate(' + -HEAD + 'deg)"><circle r="46" fill="rgba(255,255,255,.08)" stroke="#fff" stroke-width="2"/>' + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => '<line x1="0" y1="-46" x2="0" y2="' + (a % 90 ? -40 : -36) + '" stroke="#fff" stroke-width="' + (a % 90 ? 1.5 : 2.5) + '" transform="rotate(' + a + ')"/>').join('') + '<path d="M0 -30l8 30h-16z" fill="#E0483A"/><path d="M0 30l8 -30h-16z" fill="#fff" opacity=".75"/><text y="-17" text-anchor="middle" font-size="15" font-weight="700" fill="#fff" style="paint-order:stroke" stroke="#E0483A" stroke-width="3">N</text></g><path d="M0 -50l7 -0h-14z" fill="#7DC470"/><path d="M-7 -50h14l-7 11z" fill="#7DC470"/></svg>';
  return '<div class="cpb"><button class="dial hb2" data-a="headoff" aria-label="方位磁石を消す">' + dial + '<b>' + DIR16[Math.round(HEAD / 22.5) % 16] + ' ' + HEAD + '°</b></button><div>' + sc + info + '</div></div>';
}
function hudUp() { const e = document.getElementById('hud'); if (e) e.innerHTML = hudHtml(); }
function vMap() {
  if (ui.bare && !ui.place) return '<div class="mr"><button class="rb" data-a="bare" aria-label="ボタンを出す">ボタン<br>を出す</button></div>';
  const far = map && map.getZoom() < ZT, pl = ui.place;
  const tip = watchId !== null && !here && !pl ? '現在地を取得中…' : pl === 'trap' ? '地図を動かして＋を合わせる' : pl === 'route' ? (ui.rkind ? dvL(ui.rkind)[1] + '：' : '道筋：') + (ui.free ? '指でなぞって描く' : 'タップで点を足す（' + ui.rpts.length + '点）') : pl && (pl.move || pl.drv) ? '地図を動かして＋を合わせる' : pl && pl.mark ? 'タップで「' + esc(markDef(pl.mark).label) + '」を置く' : pl ? 'タップで罠場の場所を決める' : far ? '広い地図 ・ 罠場' + mapAreas().length + 'か所' : '罠と記号を表示中';
  return '<div class="mt"><button class="mchip" data-a="fitall">全体を映す</button><button class="mchip" data-a="base" aria-label="地図の種類を切り替える">地図：' + BASES.find((x) => x[0] === baseId())[1] + ' ▾</button><button class="mchip' + (hideN() ? ' on' : '') + '" data-a="filt" aria-label="地図に出す種類をしぼる">表示：' + (hideN() ? 'しぼり中' : 'すべて') + ' ▾</button><span class="mchip">' + tip + '</span>' + (pl === 'trap' && here ? '<button class="mchip on" data-a="placehere">現在地に設置</button>' : '') + (pl && pl.mark && here ? '<button class="mchip on" data-a="markhere">現在地に置く</button>' : '') + (pl && pl.drv ? '<button class="mchip on" data-a="dvhere">' + (here ? '現在地に置く' : '現在地を出す') + '</button>' : '') + (pl && pl.move && here ? '<button class="mchip on" data-a="movehere">現在地にする</button>' : '') + (pl === 'trap' || (pl && (pl.mark || pl.move || pl.drv)) ? '<button class="mchip go" style="background:#1A1A1A;color:#fff" data-a="aimok">＋の位置に決定</button><button class="mchip" data-a="findloc">住所・リンクで探す</button>' : '') + (pl === 'route' ? '<button class="mchip on" data-a="routedone">完了</button><button class="mchip" data-a="routeundo">' + (ui.free ? '1本戻す' : '1点戻す') + '</button><button class="mchip" data-a="routemode">' + (ui.free ? '地図を動かす' : 'なぞって描く') + '</button>' : '') + (pl && pl.multi ? '<button class="mchip on" data-a="dvmultidone">置き終わる（' + (pl.n || 0) + 'か所）</button>' : pl ? '<button class="mchip" data-a="placecancel">やめる</button>' : '') + '</div>' +
    (ui.hunt ? '<div class="mleg"><b>ハンターマップ（千葉県）</b><span><i style="background:#F4B6B0"></i>鳥獣保護区</span><span><i style="background:#A9C4E8"></i>銃の禁止区域</span><span><i style="background:#F6E3A8"></i>鉛弾の禁止</span><span style="width:100%;gap:6px;margin-top:2px">濃さ' + [[0.5, '薄い'], [1, 'ふつう'], [1.3, '濃い']].map((o) => '<button class="btn s' + (huntOp() === o[0] ? ' p' : '') + '" style="height:30px;padding:0 10px;font-size:12px" data-a="huntop" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</span><span class="n">境界は目安です。正確な範囲は県の位置図で確かめてください。</span></div>' : '') +
    '<div class="mr"><button class="rb' + (here ? ' on' : '') + '" data-a="here" aria-pressed="' + !!ui.follow + '">' + (here && ui.follow ? '追従中' : '現在地') + '</button><button class="rb' + (pl === 'trap' ? ' on' : '') + '" data-a="place">罠を<br>設置</button><button class="rb' + (ui.sheet && ui.sheet.k === 'menu' ? ' on' : '') + '" data-a="menu">目印<br>など</button><button class="rb' + (ui.hunt ? ' on' : '') + '" style="font-size:12px;line-height:1.2" data-a="hunt" aria-pressed="' + !!ui.hunt + '" aria-label="ハンターマップ（鳥獣保護区など）を重ねる・消す">ハンター<br>マップ</button>' + (drvCur() ? '<button class="rb on" data-a="drv" aria-label="巻狩りの計画を追加・編集する">巻狩り<br>編集</button>' : '') + '<button class="rb' + (ui.sheet && ui.sheet.k === 'more' ? ' on' : '') + '" data-a="more" aria-label="そのほかの機能">≡<br>ほか</button><button class="rb z" data-a="zin" aria-label="拡大">＋</button><button class="rb z" data-a="zout" aria-label="縮小">－</button><button class="rb z" style="font-size:12px;line-height:1.2" data-a="bare" aria-label="ボタンを隠す">ボタン<br>を隠す</button></div>' + (ui.sheet || pl ? '' : '<div class="hud" id="hud">' + hudHtml() + '</div>');
}
// ---------- 地図（Leaflet＋国土地理院タイル） ----------
// ハンターマップ：千葉県が公開している鳥獣保護区等位置図（北部地区・南部地区）を、地形図に重ねて位置を合わせ、切り出したもの
// 地図の下絵：標準 → 写真 → 地形（陰影つき）
const BASES = [
  ['std', '標準', 'ジオグラフィカと同じ地形図。等高線・道・地名が出ます。圏外用に保存できるのはこの地図です。'],
  ['pale', 'すっきり', 'Googleマップに近い、淡い色の地図。道と地名が読みやすく、罠の記号が目立ちます。'],
  ['photo', '写真', '航空写真。林や畑、建物の様子が分かります。'],
  ['topo', '地形', '標準の地図に影を付けて、尾根と谷を立体的に見せます。'],
  ['relief', '高さ', '標準の地図に、高さごとの色を重ねます。影も付くので、山の形がひと目で分かります。'],
  ['slope', '斜面', '標準の地図に、斜面のきつさを重ねます。黒いほど急です。'],
];
let baseLayers = [];
const shadeOn = () => { try { return localStorage.getItem('hc-shade') === '1'; } catch (e) { return false; } };
const baseId = () => { try { const b = localStorage.getItem('hc-base'); return BASES.some((x) => x[0] === b) ? b : 'std'; } catch (e) { return 'std'; } };
function setBase() {
  if (!map) return; baseLayers.forEach((l) => map.removeLayer(l)); baseLayers = [];
  const G = 'https://cyberjapandata.gsi.go.jp/xyz/', at = '出典：<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>', b = baseId();
  const add = (path, o) => { const l = L.tileLayer(G + path, Object.assign({ maxZoom: 20, zIndex: 0, attribution: at }, o)).addTo(map); baseLayers.push(l); return l; };
  if (b === 'photo') add('seamlessphoto/{z}/{x}/{y}.jpg', { maxNativeZoom: 18 });
  else if (b === 'pale') add('pale/{z}/{x}/{y}.png', { maxNativeZoom: 18 });
  else { add('std/{z}/{x}/{y}.png', { maxNativeZoom: 18 }); const ov = { topo: ['hillshademap', 16, 0.55], relief: ['relief', 15, 0.6], slope: ['slopemap', 15, 0.6] }[b]; if (ov) { const h = add(ov[0] + '/{z}/{x}/{y}.png', { maxNativeZoom: ov[1], opacity: ov[2], zIndex: 1 }), c = h.getContainer(); if (c) c.style.mixBlendMode = 'multiply'; } }
  if (shadeOn() && b !== 'topo') { const h = add('hillshademap/{z}/{x}/{y}.png', { maxNativeZoom: 16, opacity: b === 'photo' ? 0.4 : 0.5, zIndex: 2 }), c = h.getContainer(); if (c) c.style.mixBlendMode = 'multiply'; }
}
// 場所を決めるとき、地図のまん中に＋を出す（地図を動かして合わせる）
let dropMark = null;
function drawAim() { if (!map) return; if (dropMark) { map.removeLayer(dropMark); dropMark = null; } const ds = ui.sheet; if (ui.tab === 'map' && ds && ['drop', 'newtrap', 'newmark', 'drvpt'].includes(ds.k) && ds.lat) dropMark = L.circleMarker([ds.lat, ds.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#C0392B', fillOpacity: 1, interactive: false }).addTo(map); const c = map.getContainer(), pl = ui.place, on = ui.tab === 'map' && !ui.sheet && (pl === 'trap' || (pl && (pl.mark || pl.move || pl.drv))); let a = c.querySelector('.aim'); if (on && !a) { a = document.createElement('div'); a.className = 'aim'; c.appendChild(a); } if (a) a.style.display = on ? '' : 'none'; }
const huntOp = () => { try { return +localStorage.getItem('hc-huntop') || 1; } catch (e) { return 1; } };
let huntLayer = null;
function drawHunt() {
  if (!map) return;
  if (ui.hunt && !huntLayer) huntLayer = L.tileLayer('hunt/{z}/{x}/{y}.webp?3', { minNativeZoom: 10, maxNativeZoom: 14, maxZoom: 20, minZoom: 8, opacity: 0.9, bounds: [[34.88, 139.72], [36.12, 140.90]], attribution: '千葉県 R8鳥獣保護区等位置図' }).addTo(map);
  else if (!ui.hunt && huntLayer) { map.removeLayer(huntLayer); huntLayer = null; }
  // 大きく拡大したときは、元の図がぼやけるので、くっきりした地形図の上に色だけを重ねる
  if (huntLayer) { const deep = map.getZoom() >= 14, c = huntLayer.getContainer(); if (c) c.style.mixBlendMode = deep ? 'multiply' : ''; huntLayer.setOpacity(Math.min(1, (deep ? 0.75 : 0.9) * huntOp())); }
}
const ZT = 14; // これより引くと罠場の印、寄ると罠1基ずつ
let draft = null, map = null, layer = null, hereLayer = null, here = null, watchId = null;
function initMap() {
  if (map || !window.L) return;
  map = L.map('mapbox', { zoomControl: false, maxZoom: 20, minZoom: 9 });
  { // 1本指の拡大縮小：軽く1回たたき、すぐ2回目を押したまま上下に動かす。
    // 1回目が「短く、動かさないタップ」のときだけ始める（地図を続けて動かしただけでは始めない）
    const el = map.getContainer(); let tEnd = 0, tx = 0, ty = 0, t0 = 0, mv = 0, zm = null;
    el.addEventListener('touchstart', (e) => { if (map.doubleClickZoom.enabled()) map.doubleClickZoom.disable();   // 指で使うときは、地図の部品まかせの2回たたき判定（緩い）を切り、下の判定だけにする
      if (e.touches.length !== 1 || ui.place) { zm = null; tEnd = 0; return; } const t = e.touches[0]; if (Date.now() - tEnd < 260 && Math.abs(t.clientX - tx) < 24 && Math.abs(t.clientY - ty) < 24) { zm = { y: t.clientY, z: map.getZoom(), moved: false }; map.dragging.disable(); } tx = t.clientX; ty = t.clientY; t0 = Date.now(); mv = 0; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (e.touches.length !== 1) { zm = null; mv = 99; return; } const t = e.touches[0]; mv = Math.max(mv, Math.abs(t.clientX - tx), Math.abs(t.clientY - ty)); if (!zm) return; const dy = t.clientY - zm.y; if (Math.abs(dy) > 28) zm.moved = true; if (!zm.moved) return; e.preventDefault(); const z = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zm.z + Math.round((dy - Math.sign(dy) * 28) / 90))); if (z !== map.getZoom()) map.setZoom(z, { animate: false }); }, { passive: false });
    const end = () => { const tap = Date.now() - t0 < 220 && mv < 10; if (zm) { map.dragging.enable(); if (!zm.moved && tap) map.zoomIn(); zm = null; tEnd = 0; return; } tEnd = tap ? Date.now() : 0; };
    el.addEventListener('touchend', end, { passive: true }); el.addEventListener('touchcancel', end, { passive: true }); }
  setBase();
  map.attributionControl.setPrefix(false);
  layer = L.layerGroup().addTo(map); hereLayer = L.layerGroup().addTo(map); freeInit();
  map.on('zoomend', () => { drawMap(); drawHunt(); const u = document.getElementById('mapui'); if (u && ui.tab === 'map') u.innerHTML = vMap(); });
  // 長押しで、その場所に罠や目印を置く
  map.on('contextmenu', (e) => { if (e.originalEvent && e.originalEvent.preventDefault) e.originalEvent.preventDefault(); if (ui.place || ui.sheet) return; if (map.getZoom() < ZT) { toast('もう少し地図を拡大してから、長押ししてください'); render(); return; } ui.trap = null; ui.pin = null; ui.sheet = { k: 'drop', lat: +e.latlng.lat.toFixed(6), lon: +e.latlng.lng.toFixed(6) }; render(); });
  map.on('dragstart', () => { if (ui.follow) { ui.follow = false; const u = document.getElementById('mapui'); if (u && ui.tab === 'map') u.innerHTML = vMap(); } });
  map.on('click', (e) => {
    const lat = +e.latlng.lat.toFixed(6), lon = +e.latlng.lng.toFixed(6);
    if (ui.place === 'trap') { ui.sheet = { k: 'newtrap', lat: lat, lon: lon }; ui.place = null; }
    else if (ui.place === 'route') { if (Date.now() - strokeEnd < 500) return; ui.rstk.push(ui.rpts.length); ui.rpts.push([lat, lon]); }
    else if (ui.place && ui.place.mark) { ui.sheet = { k: 'newmark', kind: ui.place.mark, lat: lat, lon: lon }; ui.place = null; }
    else if (ui.place && ui.place.move) { moveMark(ui.place.move, lat, lon); return; }
    else if (ui.place && ui.place.drv && ui.place.mv) { const d = drvCur(), q = d && d.pts.find((x) => x.id === ui.place.mv); ui.place = null; if (q) { q.lat = lat; q.lon = lon; log('巻狩りの計画「' + d.name + '」の' + dvName(d, q) + 'の場所を変更'); toast(dvName(d, q) + ' の場所を変えました'); ui.sheet = { k: 'drvpt', p: q.id }; } }
    else if (ui.place && ui.place.drv && ui.place.multi) { const d = drvCur(); if (!d) { ui.place = null; return; } const q = { id: uid(), k: ui.place.drv, lat: lat, lon: lon, by: S.me, note: '' }; if (ui.place.who) { q.who = ui.place.who; ui.place.who = ''; } d.pts.push(q); ui.place.n = (ui.place.n || 0) + 1; log('巻狩りの計画「' + d.name + '」に' + dvP(q.k)[1] + 'を追加'); toast(dvName(d, q) + ' を置きました。続けて置けます'); }
    else if (ui.place && ui.place.drv) { ui.sheet = { k: 'drvpt', nw: ui.place.drv, lat: lat, lon: lon }; if (ui.place.who) ui.sheet.who = ui.place.who; ui.place = null; }
    else if (ui.place) { S.areas.push({ id: uid(), name: ui.place.name, lat: lat, lon: lon }); log('罠場「' + ui.place.name + '」を追加'); ui.place = null; ui.sheet = { k: 'areas' }; }
    else if (ui.sheet) { ui.sheet = null; ui.trap = null; ui.pin = null; } else return;
    save(); render();
  });
  fitAll();
}
// 広い地図（引いた地図）でも表示する記号の種類か。決めていない種類は、拠点だけ表示する
const wideKind = (k) => { const d = S.markDefs.find((x) => x.id === k); return d ? (d.wide === undefined ? d.id === 'base' : !!d.wide) : false; };
function fitAll() { const ps = mapAreas().map(areaPos).concat(S.marks.filter((m) => wideKind(m.kind)).map((m) => [m.lat, m.lon])); if (ps.length) map.fitBounds(L.latLngBounds(ps).pad(0.25), { maxZoom: ZT - 1 }); else map.setView([35.2, 140.03], 11); }
const icon = (html) => L.divIcon({ className: 'mk0', html: html, iconSize: [0, 0] });
// 地図に出す種類をしぼる（このスマホだけの設定）。隠す種類を覚えておく
let HIDE = []; try { HIDE = JSON.parse(localStorage.getItem('hc-hide')) || []; } catch (e) { HIDE = []; }
const shown = (k) => !HIDE.includes(k), hideSave = () => { try { localStorage.setItem('hc-hide', JSON.stringify(HIDE)); } catch (e) { /* 保存できない環境 */ } };
const filtKeys = () => S.types.map((t) => ['t:' + t.id, t.label, t.ch]).concat(S.markDefs.map((d) => ['m:' + d.id, d.label, d.ch]), [['r', '歩く道筋', '┅']]);
const hideN = () => filtKeys().filter((k) => !shown(k[0])).length;
// ---------- 巻狩りの計画（見切りの記録、タツ、囲む範囲、勢子の道） ----------
const DV_P = [['ashi', '足跡（見切り）', '足', '#8E44AD'], ['tatsu', 'タツ（待ち場）', 'タ', '#C0392B'], ['neya', '寝屋・居そうな所', '寝', '#D98A00'], ['meet', '集合場所', '集', '#1F5FA8']];
const DV_L = [['area', '囲む範囲', '#C0392B'], ['seko', '勢子の進む道', '#1F5FA8'], ['walk', '見切りで歩いた道', '#8E44AD'], ['ashil', '足跡（見切り）の線', '#7A4A1E']];
// 見切りで歩いた道の記録（GPS）。記録中の点はこのスマホに置き、止めた時に計画の線として保存する
let DVREC = null, dvRecLine = null; try { DVREC = JSON.parse(localStorage.getItem('hc-dvrec') || 'null'); } catch (e) { DVREC = null; }
const dvRecSave = () => { try { if (DVREC) localStorage.setItem('hc-dvrec', JSON.stringify(DVREC)); else localStorage.removeItem('hc-dvrec'); } catch (e) { /* 保存できなくても記録は続ける */ } };
function dvRecDraw() { if (!map) return; if (dvRecLine && (!DVREC || dvRecLine._map !== map)) { try { dvRecLine.remove(); } catch (e) { /* 地図が作り直された */ } dvRecLine = null; } if (!DVREC || DVREC.pts.length < 2) return; if (!dvRecLine) dvRecLine = L.polyline(DVREC.pts, { color: '#8E44AD', weight: 5, interactive: false }).addTo(map); else dvRecLine.setLatLngs(DVREC.pts); }
function dvRecFix() { if (!DVREC || !here || !(here.acc <= 50)) return; const l = DVREC.pts[DVREC.pts.length - 1]; if (l && Math.hypot((l[0] - here.lat) * 111000, (l[1] - here.lon) * 91000) < 8) return; DVREC.pts.push([+here.lat.toFixed(6), +here.lon.toFixed(6)]); dvRecSave(); dvRecDraw(); hudUp(); }
const dvP = (k) => DV_P.find((x) => x[0] === k) || DV_P[0], dvL = (k) => DV_L.find((x) => x[0] === k) || DV_L[0];
let DRV = ''; try { DRV = localStorage.getItem('hc-drv') || ''; } catch (e) { DRV = ''; }
// タツに立つ人の候補：名簿の人と、この計画ですでに書かれた名簿外の呼び名
const whoNames = (d, cur) => [...new Set(actives().map((m) => m.name).concat((d ? d.pts : []).map((p) => p.who || ''), [cur || '']).filter(Boolean))];
const drvCur = () => (S.drives || []).find((d) => d.id === DRV), drvSet = (id) => { DRV = id || ''; try { localStorage.setItem('hc-drv', DRV); } catch (e) { /* 保存できない環境 */ } };
const dvNo = (d, p) => d.pts.filter((x) => x.k === 'tatsu').indexOf(p) + 1;
const dvName = (d, p) => (p.k === 'tatsu' ? 'タツ' + dvNo(d, p) + (p.who ? ' ' + p.who : '') : dvP(p.k)[1].replace(/（.*/, '')) + (p.note ? '：' + p.note : '');
// なぞって描いた線を、指を離した所で分ける（囲む範囲だけは、ひと続きにする）
function rSegs() { if (ui.rkind === 'area') return [ui.rpts]; const b = (ui.rbrk || []).filter((i) => i > 0 && i < ui.rpts.length), out = []; let from = 0; b.concat([ui.rpts.length]).forEach((i) => { if (i > from) out.push(ui.rpts.slice(from, i)); from = i; }); return out; }
function drawDrv() {
  const d = drvCur(); if (!d || !map) return;
  const open = (o) => () => { ui.trap = null; ui.pin = null; ui.sheet = o; save(); render(); };
  d.lines.forEach((l) => { const c = dvL(l.k)[2]; (l.k === 'area' ? L.polygon(l.pts, { color: c, weight: 3, fillColor: c, fillOpacity: 0.08, interactive: false }) : L.polyline(l.pts, { color: c, weight: 4, dashArray: '10 8', interactive: false })).addTo(layer); L.polyline(l.k === 'area' ? l.pts.concat([l.pts[0]]) : l.pts, { color: '#000', weight: 26, opacity: 0 }).on('click', (e) => { L.DomEvent.stopPropagation(e); open({ k: 'drvln', l: l.id })(); }).addTo(layer); if (l.k === 'seko') { const e = l.pts[l.pts.length - 1]; L.marker(e, { interactive: false, icon: icon('<span class="lab" style="transform:translate(-50%,-50%);background:' + c + ';color:#fff">勢子 ▶</span>') }).addTo(layer); }
    if (l.k === 'ashil') L.marker(l.pts[l.pts.length - 1], { interactive: false, icon: icon('<span class="lab" style="transform:translate(-50%,-50%);background:' + c + ';color:#fff">足跡 ▶' + (l.note ? ' ' + esc(l.note) : '') + '</span>') }).addTo(layer); });
  d.pts.forEach((p) => { const k = dvP(p.k); L.marker([p.lat, p.lon], { icon: icon('<button class="sym v mark" style="background:' + k[3] + ';color:#fff" aria-label="' + esc(dvName(d, p)) + '"><span>' + (p.k === 'tatsu' ? dvNo(d, p) : k[2]) + '</span></button><span class="lab" style="transform:translate(-50%,5px)">' + esc(dvName(d, p)) + '</span>') }).on('click', open({ k: 'drvpt', p: p.id })).addTo(layer); });
}
function drvSheet(hd, s) {
  const d = drvCur(), lk = 'style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center"';
  if (s.k === 'drvln') { const l = d && d.lines.find((x) => x.id === s.l); if (!l) return hd('線') + '<p class="sub">この線は消されました。</p>'; return hd(dvL(l.k)[1]) + (l.k === 'ashil' ? '<div class="row wrap" style="gap:6px">' + ['入り・新しい', '出・新しい', '入り・古い', '出・古い', '行き来が多い'].map((t) => '<button class="btn s' + (l.note === t ? ' p' : ' dim') + '" aria-pressed="' + (l.note === t) + '" data-a="dvlq" data-id="' + l.id + '" data-v="' + t + '">' + t + '</button>').join('') + '</div><p class="note" style="margin:0">線の終わりが、足跡の進んだ向きです。</p>' : '') + '<p class="note" style="margin:0">描いた人：' + esc(l.by || '') + '</p>' + (ui.delq === 'dvl:' + l.id ? '<div class="row wrap"><button class="btn s warn go" data-a="dvldel" data-v="' + l.id + '">本当に消す</button><button class="btn s" data-a="delx0">やめる</button></div>' : '<button class="btn s" data-a="dvlredo" data-v="' + l.id + '">線を描き直す（内容はそのまま）</button><button class="btn s warn" data-a="dvldel" data-v="' + l.id + '">この線を消す</button>') + '<button class="btn s" data-a="drv">‹ 計画の画面へ</button>'; }
  if (s.k === 'drvpt') {
    const p = s.p ? d && d.pts.find((x) => x.id === s.p) : { k: s.nw, lat: s.lat, lon: s.lon, note: '', who: '' }; if (!d || !p) return hd('巻狩りの計画') + '<p class="sub">この地点は消されました。</p>';
    const ll = [p.lat, p.lon], note = s.note !== undefined ? s.note : p.note || '', who = s.who !== undefined ? s.who : p.who || '';
    return hd(s.p ? esc(dvName(d, p)) : esc(dvP(p.k)[1]) + 'を置く') +
      (p.k === 'ashi' ? '<div class="row wrap" style="gap:6px">' + ['入り・新しい', '出・新しい', '入り・古い', '出・古い', '行き来が多い'].map((t) => '<button class="btn s' + (note === t ? ' p' : '') + '" data-a="dvq" data-v="' + t + '">' + t + '</button>').join('') + '</div>' : '') +
      (p.k === 'tatsu' ? '<div class="row" style="justify-content:space-between"><span style="font-size:14px">立つ人</span><select class="inp" id="dvwho" style="flex:none;width:190px;height:40px" aria-label="立つ人"><option value="">まだ決めない</option>' + whoNames(d, who).map((n) => '<option' + (n === who ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div><div class="row"><input class="inp" id="dvwho2" maxlength="12" placeholder="名簿にいない人は、ここに呼び名を書く" aria-label="名簿にいない人の呼び名"></div>' : '') +
      '<div class="row"><input class="inp" id="dvnote" maxlength="24" value="' + esc(note) + '" placeholder="ひとこと（例：尾根の鞍部、3頭分）" aria-label="ひとこと"></div><p class="note" style="margin:0"><b style="color:#B3261E">⚠ 実名は書かない</b></p>' + (!s.p && p.k === 'tatsu' ? '<button class="btn p" data-a="dvsave" data-next="1">この場所に置いて、続きのタツを置く</button><button class="btn" data-a="dvsave">この場所に置いて終了</button>' : '<button class="btn p" data-a="dvsave">' + (s.p ? '保存' : 'この場所に置く') + '</button>') +
      (s.p ? '<button class="btn s" data-a="dvmove" data-v="' + p.id + '">場所を変える（地図で決め直す）</button><div class="g2"><a class="btn s" ' + lk + ' href="' + gmap(ll) + '" target="_blank" rel="noopener">Googleマップで道案内</a><a class="btn s" ' + lk + ' href="' + geoUrl(ll) + '" target="_blank" rel="noopener">ジオグラフィカで開く</a></div>' + fromHere(ll) + (ui.delq === 'dvp:' + p.id ? '<div class="row wrap"><button class="btn s warn go" data-a="dvpdel" data-v="' + p.id + '">本当に消す</button><button class="btn s" data-a="delx0">やめる</button></div>' : '<button class="btn s warn" data-a="dvpdel" data-v="' + p.id + '">この地点を消す</button>') : '');
  }
  if (!d) return hd('巻狩りの計画') + '<p class="note" style="margin:0">見切りで見つけた足跡、タツ（待ち場）、囲む範囲、勢子の道を地図に書き込んで、みんなで見られます。</p>' +
    (S.drives.length ? '<b style="font-size:14px">計画を開く</b>' + S.drives.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => '<button class="fh solo" data-a="drvopen" data-v="' + x.id + '"><span>' + esc(x.name) + '<small>' + md(x.date) + '（' + wd(x.date) + '） ・ タツ' + x.pts.filter((p) => p.k === 'tatsu').length + ' ・ 足跡' + x.pts.filter((p) => p.k === 'ashi').length + '</small></span><i>›</i></button>').join('') : '') +
    '<b style="font-size:14px">新しい計画を作る</b><div class="row"><input class="inp" id="drvname" maxlength="14" placeholder="名前（例：北の沢）" aria-label="計画の名前"><input class="inp" type="date" id="drvdate" value="' + D(0) + '" style="flex:none;width:150px" aria-label="巻狩りの日"></div><button class="btn p" data-a="drvnew">計画を作る</button>';
  const ts = d.pts.filter((p) => p.k === 'tatsu'), as = d.pts.filter((p) => p.k === 'ashi'), wk = d.lines.filter((l) => l.k === 'walk'), al = d.lines.filter((l) => l.k === 'ashil');
  return hd(esc(d.name) + ' ・ ' + md(d.date)) +
    fold('put', '地点を置く', '<button class="btn" style="width:100%" data-a="dvline" data-v="ashil"><span style="display:inline-block;width:18px;height:4px;background:#7A4A1E;margin-right:6px;vertical-align:middle"></span>足跡（見切り）を線で描く</button><div class="row wrap" style="gap:6px">' + DV_P.map((k) => '<button class="btn s" data-a="dvput" data-v="' + k[0] + '"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + k[3] + ';margin-right:6px"></span>' + (k[0] === 'ashi' ? '足跡（見切り）を点で置く' : k[1]) + '</button>').join('') + '</div><p class="note" style="margin:0">選ぶと、地図で場所を決める画面になります。地図の長押しからも置けます。</p>', '足跡・タツ・寝屋・集合場所') +
    (DVREC && DVREC.id === d.id ? '<button class="btn p" style="width:100%;background:#8E44AD;border-color:#8E44AD" data-a="dvrec">■ 歩いた道の記録を止めて保存する（' + DVREC.pts.length + '点）</button><p class="note" style="margin:0 0 8px">歩いた道を記録中です。画面を消すと記録が止まるので、画面はつけたままにしてください。</p>' : '') +
    fold('line', '線を描く', '<div class="row wrap" style="gap:6px">' + DV_L.map((k) => '<button class="btn s" data-a="dvline" data-v="' + k[0] + '"><span style="display:inline-block;width:16px;height:4px;background:' + k[2] + ';margin-right:6px;vertical-align:middle"></span>' + k[1] + '</button>').join('') + '</div><p class="note" style="margin:0">指でなぞって描きます。囲む範囲は、始めと終わりが自動でつながります。消すときは、地図でその線を押します。（今 ' + d.lines.length + '本）</p>', '囲む範囲・勢子の進む道・足跡の線・歩いた道') +
    fold('tatsu', 'タツの割り当て', (ts.length ? ts.map((p) => '<div class="row" style="gap:8px"><b style="width:56px;flex:none">タツ' + dvNo(d, p) + '</b><select class="inp" style="height:40px" data-c="dvwho" data-id="' + p.id + '" aria-label="タツ' + dvNo(d, p) + 'に立つ人"><option value="">まだ決めない</option>' + whoNames(d, p.who).map((n) => '<option' + (n === p.who ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></div>').join('') : '<p class="sub" style="margin:0">まだタツがありません。下から追加してください。</p>') + '<div style="border:2px solid #1A1A1A;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-top:4px"><b style="font-size:14px">タツを追加する</b><div class="row" style="justify-content:space-between"><span style="font-size:14px">立つ人（あとでも決められます）</span><select class="inp" id="dvnewwho" style="flex:none;width:150px;height:40px" aria-label="立つ人"><option value="">まだ決めない</option>' + actives().map((m) => '<option>' + esc(m.name) + '</option>').join('') + '</select></div><button class="btn p" data-a="dvput" data-v="tatsu">地図で場所を決める</button><p class="note" style="margin:0">場所を決めたあと、「続きのタツを置く」を押すと、そのまま次のタツを置けます。</p></div>', ts.length + 'か所 ・ 決定 ' + ts.filter((p) => p.who).length + '人') +
    fold('ashi', '見切りの記録', al.map((l, i) => '<button class="fh solo" style="min-height:44px" data-a="dvlopen" data-v="' + l.id + '"><span style="font-size:14px"><span style="display:inline-block;width:16px;height:4px;background:#7A4A1E;margin-right:6px;vertical-align:middle"></span>足跡の線 ' + (i + 1) + (l.note ? '：' + esc(l.note) : '') + '<small>' + esc(l.by || '') + '</small></span><i>›</i></button>').join('') + (as.length || !al.length ? as.length ? as.map((p) => '<button class="fh solo" style="min-height:44px" data-a="dvgo" data-v="' + p.id + '"><span style="font-size:14px">' + esc(p.note || '（ひとことなし）') + '<small>' + esc(p.by || '') + '</small></span><i>›</i></button>').join('') : '<p class="sub" style="margin:0">まだ足跡の記録がありません。</p>' : '') + (as.length || al.length ? '<p class="note" style="margin:0">押すと、内容の書き換えや、消すことができます。</p>' : '') +
      wk.map((l, i) => '<button class="fh solo" style="min-height:44px" data-a="dvlopen" data-v="' + l.id + '"><span style="font-size:14px"><span style="display:inline-block;width:16px;height:4px;background:#8E44AD;margin-right:6px;vertical-align:middle"></span>歩いた道 ' + (i + 1) + '<small>' + esc(l.by || '') + '</small></span><i>›</i></button>').join('') +
      '<div style="border:2px solid #1A1A1A;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-top:4px"><b style="font-size:14px">見切りを追加する</b><button class="btn p" data-a="dvline" data-v="ashil">足跡を線で描く（進んだ向きに、指でなぞる）</button><button class="btn" data-a="dvput" data-v="ashi">足跡を点で置く</button>' + (DVREC && DVREC.id === d.id ? '<button class="btn" style="background:#8E44AD;border-color:#8E44AD;color:#fff" data-a="dvrec">■ 歩いた道の記録を止めて保存する（' + DVREC.pts.length + '点）</button>' : '<button class="btn" data-a="dvrec">🚶 歩く道を記録する（GPS）</button>') + '<button class="btn" data-a="dvline" data-v="walk">歩いた道を、指でなぞって描く</button></div>', '足跡 ' + (as.length + al.length) + '件 ・ 歩いた道 ' + wk.length + '本') +
    fold('share', 'ジオグラフィカと共有', '<button class="btn p" data-a="dvgpx" data-v="gpx">この計画をジオグラフィカへ渡す（GPX）</button><button class="btn s" data-a="dvgpx" data-v="kml">KMLで書き出す</button><p class="note" style="margin:0">タツ・足跡などの地点と、囲む範囲・勢子の道の線が入ります。出てきた共有の画面で、ジオグラフィカを選びます。1か所だけ開くときは、地図でその地点を押して「ジオグラフィカで開く」を使います。</p>', 'GPX・KML') +
    fold('etc', 'そのほか', '<button class="btn s" data-a="drvclose">計画を閉じる（地図から隠す）・別の計画を開く</button>' + (ui.delq === 'drv:' + d.id ? '<div class="row wrap"><button class="btn s warn go" data-a="drvdel">本当に削除する</button><button class="btn s" data-a="delx0">やめる</button></div>' : '<button class="btn s warn" data-a="drvdel">この計画を削除</button>') + '<p class="note" style="margin:0">作った人：' + esc(d.by || '') + '</p>', '閉じる・削除');
}
function shareText(g, name, mimes) {
  const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([g], { type: mimes[0] })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  try { const f = mimes.map((t) => new File([g], name, { type: t })).find((x) => navigator.canShare && navigator.canShare({ files: [x] })); if (f) { navigator.share({ files: [f], title: name }).then(() => {}, (e) => { if (e && e.name !== 'AbortError') dl(); }); return; } } catch (e) { /* 共有できない端末は保存する */ }
  ui.sheet = { k: 'info', t: 'ファイルを保存しました', b: 'このブラウザからは、ジオグラフィカへ直接渡せませんでした。保存した「' + name + '」を、「ファイル」アプリで長押しし、「共有」からジオグラフィカを選んでください。' }; dl(); render();
}
function drvFile(d, fmt) {
  const x = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ln = (l) => (l.k === 'area' ? l.pts.concat([l.pts[0]]) : l.pts);
  if (fmt === 'kml') return '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + x(d.name) + '</name>\n' + d.pts.map((p) => '<Placemark><name>' + x(dvName(d, p)) + '</name><Point><coordinates>' + p.lon + ',' + p.lat + ',0</coordinates></Point></Placemark>').concat(d.lines.map((l) => '<Placemark><name>' + x(dvL(l.k)[1]) + '</name><LineString><coordinates>' + ln(l).map((p) => p[1] + ',' + p[0] + ',0').join(' ') + '</coordinates></LineString></Placemark>')).join('\n') + '\n</Document></kml>\n';
  return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="hunting-circle-app" xmlns="http://www.topografix.com/GPX/1/1">\n' + d.pts.map((p) => '<wpt lat="' + p.lat + '" lon="' + p.lon + '"><name>' + x(dvName(d, p)) + '</name><desc>' + x(dvP(p.k)[1]) + '</desc></wpt>').join('\n') + '\n' + d.lines.map((l) => '<trk><name>' + x(dvL(l.k)[1]) + '</name><trkseg>' + ln(l).map((p) => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"/>').join('') + '</trkseg></trk>').join('\n') + '\n</gpx>\n';
}
function drawMap() {
  if (!map) return; layer.clearLayers();
  const go = (f) => () => { f(); save(); render(); };
  const mLab = (m) => [m.area && areaOf(m.area) ? areaOf(m.area).name : '', m.note || ''].filter(Boolean).join(' ');   // ひも付けた罠場の名前を、ひとことの前に出す
  const dm = (m) => { const d = Object.assign({}, markDef(m.kind), m.shape ? { shape: m.shape } : {}), mc = m.color || d.color || ''; L.marker([m.lat, m.lon], { icon: icon('<button class="sym ' + (d.shape || 's') + ' mark' + (!d.shape && m.kind === 'warn' ? ' dia' : '') + '"' + (mc ? ' style="' + (d.shape === 'x' ? '--c:' + mc : 'background:' + mc + ';color:' + (mc === '#F2C94C' ? '#1A1A1A' : '#fff')) + '"' : '') + ' aria-label="' + esc(d.label) + '"><span>' + esc(d.ch) + '</span></button>' + (mLab(m) ? '<span class="lab"' + (d.shape === 'v' ? ' style="transform:translate(-50%,5px)"' : '') + '>' + esc(mLab(m)) + '</span>' : '')) }).on('click', go(() => { ui.sheet = { k: 'mark', m: m.id }; })).addTo(layer); };
  if (map.getZoom() < ZT) {
    S.marks.filter((m) => wideKind(m.kind) && shown('m:' + m.kind)).forEach(dm);
    mapAreas().forEach((a) => L.marker(areaPos(a), { icon: icon('<button class="pin' + (ui.pin === a.id ? ' on' : '') + '" aria-label="' + esc(a.name) + '">' + liveTraps(a.id).length + '</button><span class="lab" style="transform:translate(-50%,26px)">' + esc(a.name) + '</span>') }).on('click', go(() => { ui.pin = a.id; ui.sheet = { k: 'pin', a: a.id }; })).addTo(layer));
  } else {
    liveTraps().filter((t) => shown('t:' + t.type)).forEach((t) => { const ty = Object.assign({}, typeOf(t.type), t.shape ? { shape: t.shape } : {}); L.marker([t.lat, t.lon], { icon: icon((t.bait ? '<i class="bait' + (ty.shape === 'v' ? ' v' : '') + '">餌</i>' : '') + '<button class="sym ' + ty.shape + ' ' + trapState(t) + (ui.trap === t.id ? ' sel' : '') + '"' + (t.color && !/done|alert/.test(trapState(t)) ? ' style="' + (ty.shape === 'x' ? '--c:' + t.color : 'background:' + t.color + ';color:' + (t.color === '#F2C94C' ? '#1A1A1A' : '#fff')) + '"' : '') + ' aria-label=""' + esc(t.name) + '"><span>' + esc(ty.ch) + '</span></button><span class="lab"' + (ty.shape === 'v' ? ' style="transform:translate(-50%,5px)"' : '') + '>' + esc(t.name) + '</span>') }).on('click', go(() => { ui.trap = t.id; ui.sheet = { k: 'trap', t: t.id }; ui.place = null; })).addTo(layer); });
    (shown('r') ? S.routes : []).forEach((r) => L.polyline(r.pts, { color: '#fff', weight: 7, opacity: 0.9, interactive: false }).addTo(layer) && L.polyline(r.pts, { color: '#1A1A1A', weight: 3, dashArray: '2 8', lineCap: 'round', interactive: false }).addTo(layer) && L.polyline(r.pts, { color: '#000', weight: 28, opacity: 0 }).on('click', (e) => { L.DomEvent.stopPropagation(e); ui.trap = null; ui.pin = null; ui.sheet = { k: 'route', r: r.id }; save(); render(); }).addTo(layer));
    S.marks.filter((m) => shown('m:' + m.kind)).forEach(dm);
    }
  drawDrv(); dvRecDraw();
  if (map.getZoom() >= ZT) {
    if (ui.past && S.archive.length) S.archive[0].traps.forEach((t) => L.marker([t.lat, t.lon], { interactive: false, icon: icon('<span class="sym past ' + typeOf(t.type).shape + '"><span>' + esc(typeOf(t.type).ch) + '</span></span><span class="lab" style="color:#666">前期 ' + esc(t.name) + '</span>') }).addTo(layer));
  }
}
function drawDraft() {
  if (!map) return;
  if (draft) { draft.remove(); draft = null; }
  if (ui.place === 'route' && ui.rpts.length) draft = L.polyline(rSegs(), { color: '#C0392B', weight: 4, dashArray: '2 9', lineCap: 'round', interactive: false }).addTo(map);
  // なぞって描くあいだは、1本指で地図が動かないようにする（2本指の拡大縮小はそのまま使える）
  const free = ui.place === 'route' && ui.free;
  if (free && map.dragging.enabled()) map.dragging.disable(); else if (!free && !map.dragging.enabled()) map.dragging.enable();
}
// 指でなぞった線を、道筋の点として足していく
let stroke = null, strokeEnd = 0;
function freeInit() {
  const box = map.getContainer(), fingers = new Set();
  box.style.touchAction = 'none';   // なぞっている途中で、ブラウザが画面を動かさないようにする
  const pt = (e) => { const r = box.getBoundingClientRect(); return L.point(e.clientX - r.left, e.clientY - r.top); };
  const add = (p) => { const ll = map.containerPointToLatLng(p); ui.rpts.push([+ll.lat.toFixed(6), +ll.lng.toFixed(6)]); };
  box.addEventListener('pointerdown', (e) => {
    fingers.add(e.pointerId);
    if (!(ui.place === 'route' && ui.free) || e.target.closest('button,a,.leaflet-control')) return;
    if (fingers.size > 1) { if (stroke) { ui.rpts.length = stroke.from; ui.rstk.pop(); (ui.rbrk || []).pop(); stroke = null; drawDraft(); } return; }   // 2本指は拡大縮小
    stroke = { id: e.pointerId, from: ui.rpts.length, last: pt(e), moved: false }; ui.rstk.push(ui.rpts.length); (ui.rbrk = ui.rbrk || []).push(ui.rpts.length);
  });
  box.addEventListener('pointermove', (e) => {
    if (!stroke || e.pointerId !== stroke.id || fingers.size > 1) return;
    const p = pt(e); if (p.distanceTo(stroke.last) < 7) return;
    if (!stroke.moved) { add(stroke.last); stroke.moved = true; }
    add(p); stroke.last = p;
    if (draft) draft.setLatLngs(rSegs()); else drawDraft();
  });
  const end = (e) => {
    fingers.delete(e.pointerId);
    if (!stroke || e.pointerId !== stroke.id) return;
    if (stroke.moved) { strokeEnd = Date.now(); const u = document.getElementById('mapui'); if (u) u.innerHTML = vMap(); } else ui.rstk.pop();   // 動かさなかったときは、タップとして扱う
    stroke = null;
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
}
function drawHere() { if (!map || !here) return; hereLayer.clearLayers(); L.circle([here.lat, here.lon], { radius: here.acc, color: '#1F5FA8', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(hereLayer); L.marker([here.lat, here.lon], { interactive: false, icon: icon((HEAD != null ? '<svg class="herecone" viewBox="-50 -50 100 100" style="transform:rotate(' + HEAD + 'deg)"><path d="M0 0L-24 -42A48 48 0 0 1 24 -42Z" fill="rgba(31,95,168,.4)" stroke="#1F5FA8" stroke-width="1"/></svg>' : '') + '<span class="heredot"></span>') }).addTo(hereLayer); }
let hereTry = 0;
function startHere(low) {
  if (!navigator.geolocation) return fail('このスマホでは現在地を取得できません');
  if (here) { if (map) map.setView([here.lat, here.lon], Math.max(map.getZoom(), 16)); return; }
  if (watchId !== null) return fail('現在地を取得しています…（屋内では30秒ほどかかることがあります）');
  if (!low) { hereTry = 0; toast('現在地を取得しています…'); }
  watchGo(low);
}
function watchGo(low) {
  watchId = navigator.geolocation.watchPosition((p) => { const first = !here; here = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, alt: p.coords.altitude, spd: p.coords.speed, hdg: p.coords.heading }; drawHere(); hudUp(); trkFix(); dvRecFix(); if (!first && ui.follow && map && ui.tab === 'map' && !ui.place) map.panTo([here.lat, here.lon]); if (first) { if (map && ui.tab === 'map') map.setView([here.lat, here.lon], Math.max(map.getZoom(), 16)); ui.toast = ''; render(); } },
    (e) => {
      navigator.geolocation.clearWatch(watchId); watchId = null;
      if (e.code === 1) ui.sheet = { k: 'lochelp' };
      else if (here || TRK.on) { setTimeout(() => { if (watchId === null) watchGo(low); }, 500); return; }   // 一度取れたあとの失敗は、黙って取り直す（止まったままにしない）
      else if (hereTry++ < 1) { startHere(true); return; }   // 精密な測位に失敗したら、おおまかな測位でもう一度
      else toast(e.code === 3 ? '現在地の取得が時間切れになりました。空の見える場所でもう一度「現在地」を押してください' : '現在地を特定できませんでした。スマホの位置情報（GPS）がオンか確かめて、もう一度「現在地」を押してください');
      render();
    }, { enableHighAccuracy: !low, maximumAge: low ? 60000 : 5000, timeout: low ? 15000 : 20000 });
}
const tileXY = (lat, lon, z) => [Math.floor((lon + 180) / 360 * Math.pow(2, z)), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, z))];
// 圏外用の地図：千葉県全体（広い縮尺）＋罠場のまわり（細かい縮尺）＋ハンターマップ
const CHIBA = [36.11, 34.89, 139.74, 140.88];   // 北・南・西・東
let mapSaving = false;
const mapSaved = () => { try { return localStorage.getItem('hc-mapsaved') || ''; } catch (e) { return ''; } };
// 罠場と目印の場所の控え。保存した時と変わっていたら、細かい地図が足りていない
const mapWhen = () => { let at = 0; try { at = Number(localStorage.getItem('hc-mapsavedat')) || 0; } catch (e) { /* 読めない環境 */ } if (!at) return md(mapSaved()); const d = new Date(at), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return (day === D(0) ? '今日' : md(day)) + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
const mapSig = () => liveAreas().map((a) => { const p = areaPos(a); return a.id + Math.round(p[0] * 500) + Math.round(p[1] * 500) + liveTraps(a.id).length; }).concat(S.marks.map((k) => k.id)).sort().join('|');
const mapStale = () => { try { return !!mapSaved() && localStorage.getItem('hc-mapsig') !== mapSig(); } catch (e) { return false; } };
let nearTried = '';
// 罠場が増えたり動いたりしたら、そのまわりの細かい地図だけを、電波のある時に自動で足す（数十枚ほど）
function nearAuto() { if (!mapSaved() || mapSaving || navigator.onLine === false || !navigator.serviceWorker || !navigator.serviceWorker.controller) return; const g = mapSig(); if (nearTried === g || !mapStale()) return; nearTried = g; saveChiba(true); }
// ホームに出す「圏外の準備」
function offBox() {
  const at = (typeof SY !== 'undefined' && SY.at) || 0, d = at ? new Date(at) : null, when = d ? md(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')) + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') : '';
  const ok = '<b style="color:#2F7D32">✓</b> ', ng = '<b style="color:#B3261E">！</b> ', sv = mapSaved(), st = mapStale();
  const body = '<div style="display:flex;flex-direction:column;gap:6px;font-size:14px">' +
    '<span>' + ok + 'アプリの画面：保存済み</span>' +
    '<span>' + ok + '罠の位置・見回り・目印：' + liveTraps().length + '基ぶんを保存済み' + (API && when ? '<small style="color:#666">（最後に受け取ったのは ' + when + '）</small>' : '') + '</span>' +
    '<span>' + (sv ? ok + '普通の地図（千葉県全体）：保存済み（' + mapWhen() + ' に保存）' : ng + '普通の地図：まだ保存していません') + '</span>' +
    '<span>' + (sv ? ok + 'ハンターマップ（千葉県）：保存済み（' + mapWhen() + ' に保存）' : ng + 'ハンターマップ：まだ保存していません') + '</span>' +
    (st ? '<span>' + ng + '保存したあとに、罠場や目印が増えています。電波のある時に自動で足しますが、下のボタンでも足せます</span>' : '') + '</div>' +
    (mapSaving ? '<p id="mapprog" style="font-weight:700;margin:0">保存中…</p><button class="btn s" data-a="savestop">保存を止める</button>' : '<button class="btn' + (sv && !st ? ' s' : ' p') + '" data-a="savemap">' + (sv ? '地図を保存し直す（足りない分だけ読み込みます）' : '地図を保存する（普通の地図＋ハンターマップ）') + '</button>') +
    '<p class="note" style="margin:0">' + (sv ? '' : '約6,600枚・100MB前後です。<b>Wi-Fi のある場所で</b>、山に入る前に行ってください。数分かかります。<br>') + '圏外で入力した見回りや罠は、このスマホにためておき、電波が戻ると自動で送ります。写真は圏外では見られません。</p>';
  const open = ui.off || mapSaving, sub = sv ? (st ? '地図の追加が必要です' : '準備できています') : '地図がまだ保存されていません';
  return '<div style="border:' + (sv && !st ? '1px solid #CCC' : '2px solid #1A1A1A') + ';border-radius:12px;margin-bottom:10px;overflow:hidden"><button data-a="offtog" aria-expanded="' + !!open + '" style="width:100%;min-height:52px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:none;border:0;font:inherit;text-align:left;color:#1A1A1A"><span><b style="font-size:15px">圏外の準備</b><br><small style="color:' + (sv && !st ? '#2F7D32' : '#B3261E') + ';font-weight:700">' + sub + '</small></span><span aria-hidden="true">' + (open ? '▾' : '▸') + '</span></button>' + (open ? '<div style="padding:0 12px 12px;display:flex;flex-direction:column;gap:10px">' + body + '</div>' : '') + '</div>';
}
async function saveChiba(near) {
  if (mapSaving) return;
  if (!('caches' in window) || !navigator.serviceWorker || !navigator.serviceWorker.controller) { if (!near) { toast('この開き方では地図を保存できません。ページを一度読み込み直してから試してください'); render(); } return; }
  if (navigator.onLine === false) { if (!near) { toast('圏外では保存できません。電波のある場所で押してください'); render(); } return; }
  const sig0 = mapSig();
  const set = new Set(), G = 'https://cyberjapandata.gsi.go.jp/xyz/std/';
  const box = (n, so, w, e, z0, z1) => { for (let z = z0; z <= z1; z++) { const a1 = tileXY(n, w, z), a2 = tileXY(so, e, z); for (let x = a1[0]; x <= a2[0]; x++) for (let y = a1[1]; y <= a2[1]; y++) set.add(G + z + '/' + x + '/' + y + '.png'); } };
  if (!near) box(CHIBA[0], CHIBA[1], CHIBA[2], CHIBA[3], 9, 14);
  liveAreas().forEach((a) => { const ts = liveTraps(a.id), ps = ts.length ? ts.map((t) => [t.lat, t.lon]) : [areaPos(a)], m = 0.006; box(Math.max.apply(null, ps.map((p) => p[0])) + m, Math.min.apply(null, ps.map((p) => p[0])) - m, Math.min.apply(null, ps.map((p) => p[1])) - m, Math.max.apply(null, ps.map((p) => p[1])) + m, 15, 17); });
  S.marks.forEach((k) => box(k.lat + 0.003, k.lat - 0.003, k.lon - 0.003, k.lon + 0.003, 15, 17));
  if (!near) try { (await (await fetch('hunt/list.txt')).text()).split('\n').forEach((l) => { if (l.trim()) set.add(new URL('hunt/' + l.trim() + '.webp?3', location.href).href); }); } catch (e) { /* ハンターマップの一覧が取れなくても、地図は保存する */ }
  const all = Array.from(set), c = await caches.open('tiles-v1'); let ok = 0, ng = 0, got = 0;
  // 先に、まだ保存していない分だけを選び出す（保存済みの分は読み込み直さない）
  let have = new Set(); try { have = new Set((await c.keys()).map((r) => r.url)); } catch (e) { /* 一覧が取れない時は、1枚ずつ確かめる */ }
  const urls = all.filter((u) => !have.has(u)); ok = all.length - urls.length; const ok0 = ok;
  mapSaving = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const show = () => { const el = document.getElementById('mapprog'); if (el) el.textContent = '足りない ' + urls.length + '枚を読み込み中… ' + (ok - ok0 + ng) + ' / ' + urls.length + ' 枚（画面を閉じずにお待ちください）'; };
  if (!near && urls.length) { ui.toast = ''; render(); show(); }
  for (let i = 0; i < urls.length && mapSaving; i += 8) {
    await Promise.all(urls.slice(i, i + 8).map((u) => c.match(u).then((hit) => hit ? ok++ : fetch(u).then((r) => { if (r.ok) { ok++; got++; } else ng++; }, () => { ng++; }))));
    if (!near) show(); if (ng > 40 && ng > ok) break;   // つながらなくなったら、途中でやめる
  }
  const stopped = !mapSaving; mapSaving = false;
  if (!stopped && ng === 0) { try { localStorage.setItem('hc-mapsig', sig0); } catch (e) { /* 保存できない環境 */ } }
  if (near) { if (ui.tab === 'home' && !ui.sheet) { ui.keep = true; render(); } return; }
  if (!stopped && ng === 0) { try { localStorage.setItem('hc-mapsaved', D(0)); localStorage.setItem('hc-mapsavedat', String(Date.now())); } catch (e) { /* 保存できない環境 */ } toast(got ? '地図を保存しました（新しく ' + got + '枚、合わせて ' + ok + '枚）。圏外でも表示できます' : 'すでに全部保存されています（' + ok + '枚）。圏外でも表示できます'); }
  else toast((stopped ? '保存を止めました。' : '') + '保存できたのは ' + ok + ' / ' + all.length + ' 枚です。もう一度押すと、続きから保存します');
  render();
}
// ---------- 下から出る枠 ----------
function vSheet() {
  const s = ui.sheet; if (!s) return '';
  const hd = (t) => '<div class="hd"><b>' + t + '</b><button class="x" data-a="close" aria-label="閉じる">×</button></div>';
  if (s.k === 'cell') {
    const t = S.traps.find((x) => x.id === s.t), r = (S.checks[s.t] || {})[s.d];
    const line = (x) => esc((optOf(x.o) || {}).label || '') + ' ／ 入力：' + esc(x.by) + '（' + new Date(x.at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) + '）' + (x.with && x.with.length ? ' ／ 同行：' + esc(x.with.join('、')) : '');
    let h = hd(esc(t.name) + ' ・ ' + md(s.d)) + (r ? '<div id="whoinfo" style="font-size:13px;line-height:1.6;margin-bottom:10px">' + line(r) + (r.hist || []).map((x) => '<br><span style="color:#666">前の入力：' + line(x) + '</span>').join('') + '</div>' : '') + OPT_G.map((g) => { const os = S.opts.filter((o) => (ui.optEdit || !o.hidden) && optGrp(o) === g[0]); return os.length ? '<b style="font-size:13px;color:#555;margin-top:2px">' + g[1] + '</b><div class="g3">' + os.map((o) => '<button class="opt' + (o.label.length > 5 ? ' sm' : '') + '" style="background:' + (o.hidden ? '#DDD;color:#777' : o.color) + (ui.optEdit && ui.optSel === o.id ? ';outline:3px solid #1A1A1A;outline-offset:2px' : '') + '" data-a="opt" data-v="' + o.id + '">' + esc(o.label) + '</button>').join('') + '</div>' : ''; }).join('');
    if (ui.optEdit) {
      const o = optOf(ui.optSel), OC = ['#1F5FA8', '#2F8F5B', '#C0392B', '#E02B20', '#D98A00', '#8E44AD', '#6B716E', '#1A1A1A'], used = o && Object.keys(S.checks).some((t) => Object.keys(S.checks[t]).some((d) => S.checks[t][d] && S.checks[t][d].o === o.id)), dq = o && ui.delq === 'opt:' + o.id;
      h += o ? '<div style="border:2px solid #1A1A1A;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;flex:none"><b style="font-size:14px">「' + esc(o.label) + '」を編集</b><div class="row" style="gap:8px;flex-wrap:wrap"><span style="font-size:13px">色</span>' + OC.map((c) => '<button class="swc' + (o.color === c ? ' on' : '') + '" style="background:' + c + '" data-a="optcol" data-v="' + c + '" aria-label="色を変える"></button>').join('') + '</div><div class="row" style="gap:6px;flex-wrap:wrap"><span style="font-size:13px">まとまり</span>' + OPT_G.map((g) => '<button class="btn s' + (optGrp(o) === g[0] ? ' p' : ' dim') + '" style="height:34px;padding:0 10px" data-a="optgrp" data-v="' + g[0] + '">' + g[1] + '</button>').join('') + '</div><div class="row wrap" style="gap:6px"><button class="btn s" data-a="opthide">' + (o.hidden ? '使うに戻す' : '使わないにする') + '</button><button class="btn s warn' + (dq ? ' go' : '') + '" data-a="optdel">' + (dq ? '本当に削除する' : '削除') + '</button>' + (dq ? '<button class="btn s" data-a="delx0">やめる</button>' : '') + '</div>' + (used || o.id === 'set' ? '<p class="note" style="margin:0">' + (o.id === 'set' ? '「設置」は罠を置いたときに自動で使うため、削除できません。' : 'すでに記録で使われているため、削除できません。') + '出したくないときは「使わないにする」を押してください。</p>' : '') + '</div>' : '<p class="note" style="margin:0"><b>編集したい項目をタップしてください。</b>色の変更・使う／使わない・削除ができます。</p>';
      h += '<div class="row" style="flex:none"><input class="inp" id="newopt" maxlength="10" placeholder="新しい項目の名前" aria-label="新しい項目の名前"><button class="btn p s" style="height:44px" data-a="addopt">追加</button></div>';
    }
    return h + '<div class="row">' + (r ? '<button class="btn s" data-a="clearcell">空に戻す</button>' : '') + '<button class="btn s" data-a="optedit">' + (ui.optEdit ? '編集を終わる' : '項目を追加・編集') + '</button></div>';
  }
  if (s.k === 'who') {
    const t = S.traps.find((x) => x.id === s.t), r = (S.checks[s.t] || {})[s.d];
    const line = (x) => esc((optOf(x.o) || {}).label || '') + ' ／ 入力：' + esc(x.by) + '（' + new Date(x.at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) + '）' + (x.with && x.with.length ? ' ／ 同行：' + esc(x.with.join('、')) : '');
    return hd(esc(t.name) + ' ・ ' + md(s.d)) + (r ? '<div style="font-size:14px;line-height:1.7">' + line(r) + (r.hist || []).map((x) => '<br><span style="color:#666">前の入力：' + line(x) + '</span>').join('') + '</div>' : '<p class="sub">まだ入力がありません</p>');
  }
  if (s.k === 'hist') {
    const t = S.traps.find((x) => x.id === s.t); if (!t) return hd('履歴') + '<p class="sub">この罠は削除されました。</p>';
    const c = S.checks[t.id] || {}, ds = Object.keys(c).filter((d) => c[d] && c[d].o).sort().reverse(), cnt = {}; ds.forEach((d) => { cnt[c[d].o] = (cnt[c[d].o] || 0) + 1; });
    const show = ds.filter((d) => !s.f || c[d].o !== 'ok');
    return hd(esc(t.name) + ' の見回り履歴') + '<div class="row wrap" style="gap:6px">' + Object.keys(cnt).map((o) => { const op = optOf(o) || { label: o, color: '#666' }; return '<span style="font-size:13px;border:1px solid ' + op.color + ';color:' + op.color + ';border-radius:12px;padding:2px 8px;font-weight:700">' + esc(op.label) + ' ' + cnt[o] + '</span>'; }).join('') + '</div>' +
      (cnt.ok ? '<button class="btn s' + (s.f ? ' p' : '') + '" data-a="histf" aria-pressed="' + !!s.f + '">' + (s.f ? '✓ 変化のあった日だけ表示中' : '「✓」を除いて、変化のあった日だけ見る') + '</button>' : '') +
      (show.length ? '<div style="display:flex;flex-direction:column;flex:none">' + show.map((d) => { const r = c[d], op = optOf(r.o) || { label: r.o, color: '#666' }; return '<div class="row" style="min-height:40px;border-bottom:1px solid #EEE;font-size:15px;gap:8px"><span style="width:86px;flex:none">' + md(d) + '（' + wd(d) + '）</span><span style="background:' + op.color + ';color:#fff;border-radius:6px;padding:2px 8px;font-weight:700;font-size:13px;flex:none">' + esc(op.label) + '</span><span style="flex:1;color:#666;font-size:13px">' + esc(r.by || '') + ((r.with || []).length ? ' ＋' + esc(r.with.join('、')) : '') + '</span></div>'; }).join('') + '</div>' : '<p class="sub" style="margin:0">' + (ds.length ? '変化のあった日はありません。' : 'まだ記録がありません。') + '</p>') +
      '<button class="btn s" data-a="phback" data-v="' + t.id + '">‹ 罠の画面へ</button>';
  }
  if (s.k === 'filt') { const ks = filtKeys(), row = (pre) => '<div class="row wrap" style="gap:6px">' + ks.filter((k) => k[0].slice(0, 1) === pre).map((k) => '<button class="btn s' + (shown(k[0]) ? ' p' : ' dim') + '" aria-pressed="' + shown(k[0]) + '" data-a="filtt" data-v="' + esc(k[0]) + '">' + (shown(k[0]) ? '✓ ' : '') + esc(k[2]) + ' ' + esc(k[1]) + '</button>').join('') + '</div>';
    return hd('地図に出す種類') + '<p class="note" style="margin:0">黒いものが地図に出ます。押すと出す・隠すが切り替わります。この設定は、このスマホだけのものです。</p><div class="g2"><button class="btn s" data-a="filta" data-v="1">すべて出す</button><button class="btn s" data-a="filta" data-v="0">すべて隠す</button></div><b style="font-size:14px">罠</b>' + row('t') + '<b style="font-size:14px">目印</b>' + mkByGrp((d) => { const k = 'm:' + d.id; return '<button class="btn s' + (shown(k) ? ' p' : ' dim') + '" aria-pressed="' + shown(k) + '" data-a="filtt" data-v="' + esc(k) + '">' + (shown(k) ? '✓ ' : '') + esc(d.ch) + ' ' + esc(d.label) + '</button>'; }) + '<b style="font-size:14px">そのほか</b>' + row('r') + '<p class="note" style="margin:0">1つだけ見たいときは、「すべて隠す」を押してから、見たい種類を押します。</p>'; }
  if (s.k === 'base') return hd('地図の種類を選ぶ') + BASES.map((x) => '<button class="btn s' + (baseId() === x[0] ? ' p' : '') + '" style="height:auto;min-height:58px;padding:8px 12px;text-align:left;display:block;line-height:1.45" data-a="baseset" data-v="' + x[0] + '" aria-pressed="' + (baseId() === x[0]) + '"><b style="font-size:16px">' + (baseId() === x[0] ? '✓ ' : '') + x[1] + '</b><br><span style="font-size:13px;font-weight:400">' + x[2] + '</span></button>').join('') + '<button class="btn s' + (shadeOn() ? ' p' : '') + '" data-a="shade" aria-pressed="' + shadeOn() + '">' + (shadeOn() ? '✓ ' : '') + '陰影（山の影）を重ねる</button><p class="note" style="margin:0">陰影は、どの地図にも重ねられます（陰影起伏図）。どれも国土地理院の地図です。標準以外は、電波のある所で使ってください。</p>';
  if (s.k === 'drop') { const ll = [s.lat, s.lon]; return hd('長押しした場所') +
    '<button class="fh solo" data-a="dropgo" data-v=""><span>罠を設置する</span><i>›</i></button>' +
    fold('mark', '目印を置く', mkByGrp((d) => '<button class="btn s" data-a="dropgo" data-v="' + esc(d.id) + '">' + esc(d.ch) + ' ' + esc(d.label) + '</button>') + '<b style="font-size:13px;color:#666;display:block;margin-top:10px">ほしい種類がない時</b><div class="row" style="gap:6px"><input class="inp" style="flex:1" id="newmark2" maxlength="8" placeholder="新しい種類の名前（例：水場）" aria-label="新しい目印の種類の名前"><button class="btn s" style="height:44px" data-a="addmark2">追加して置く</button></div>', '駐車地点・分岐・危険な所など') +
    (drvCur() ? fold('drv', '巻狩り計画を追加・編集', '<p class="note" style="margin:0">この場所に追加するものを選びます。</p><div class="row wrap" style="gap:6px">' + DV_P.map((k) => '<button class="btn s" data-a="dropdrv" data-v="' + k[0] + '">' + k[1] + '</button>').join('') + '</div><button class="btn s" data-a="dvline" data-v="ashil">足跡（見切り）を線で描く</button><button class="btn s" data-a="drv">計画の画面を開く（線を描く・道を記録する・消す）</button>', esc(drvCur().name)) : '') +
    fold('open', '他のアプリで開く', '<div class="g2"><a class="btn s" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="' + gmap(ll) + '" target="_blank" rel="noopener">Googleマップで道案内</a><a class="btn s" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="' + geoUrl(ll) + '" target="_blank" rel="noopener">ジオグラフィカで開く</a></div>' + llRow(ll), 'Googleマップ・ジオグラフィカ・座標') +
    fromHere(ll); }
  if (s.k === 'drv' || s.k === 'drvpt' || s.k === 'drvln') return drvSheet(hd, s);
  if (s.k === 'trk') return trkSheet(hd);
  if (s.k === 'photo') {
    const p = (S.photos || []).find((x) => x.id === s.p); if (!p) return hd('写真') + '<p class="sub">この写真は消されました。</p>';
    const t = S.traps.find((x) => x.id === p.trap), u = phUrl(p), can = isLead() || myRole() === '副代表' || p.by === S.me;
    return hd('写真 ・ ' + esc(t ? t.name : '')) + (u ? '<img src="' + u + '" alt="" style="width:100%;max-height:46vh;object-fit:contain;border-radius:10px;background:#F2F2F2;flex:none">' : '<p class="sub">写真を読み込み中です（ほかの人のスマホから届くまで、少しかかります）。</p>') +
      '<p class="note" style="margin:0">' + esc(p.by) + ' ・ ' + md(p.date) + '</p>' +
      (can ? '<div class="row"><input class="inp" id="phnote" maxlength="60" value="' + esc(p.note) + '" placeholder="説明　例：この木の右を降りる" aria-label="写真の説明"><button class="btn' + (s.fresh ? ' p' : ' s') + '" style="height:44px" data-a="phsave" data-v="' + p.id + '">保存</button></div><p class="note" style="margin:0"><b style="color:#B3261E">⚠ 人の顔・車のナンバー・実名が写った写真は載せない</b>（説明にも実名は書かない）</p>' : (p.note ? '<p style="margin:0;font-size:16px">' + esc(p.note) + '</p>' : '')) +
      '<div class="row wrap"><button class="btn s" data-a="phback" data-v="' + p.trap + '">‹ 罠の画面へ</button>' + (can ? (ui.delq === 'ph:' + p.id ? '<button class="btn s warn go" data-a="phdel" data-v="' + p.id + '">本当に消す</button><button class="btn s" data-a="delx0">やめる</button>' : '<button class="btn s warn" data-a="phdel" data-v="' + p.id + '">この写真を消す</button>') : '') + '</div>';
  }
  if (s.k === 'trap') {
    const t = S.traps.find((x) => x.id === s.t), ll = [t.lat, t.lon];
    return hd(esc(t.name)) + (/箱/.test(typeOf(t.type).label) || t.bait ? '<button class="btn' + (t.bait ? ' p' : '') + '" style="width:100%;margin-bottom:10px" data-a="bait" aria-pressed="' + !!t.bait + '">' + (t.bait ? '🌾 エサをまいている（押すと「まいていない」にする）' : 'エサをまいていない（押すと「まいている」にする）') + '</button>' : '') + '<p class="note" style="margin:0 0 4px">罠場（名前のもと）：一覧から選ぶか、新しく作ります</p><div class="row" style="margin-bottom:' + (s.newa2 ? '4' : '10') + 'px"><select class="inp" id="mvarea2" data-c="mvsel" aria-label="罠場を選ぶ">' + liveAreas().map((a) => '<option value="' + a.id + '"' + (!s.newa2 && a.id === t.area ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '<option value="__new"' + (s.newa2 ? ' selected' : '') + '>＋ 新しい罠場を作る</option></select>' + (s.newa2 ? '' : '<button class="btn s" style="height:44px" data-a="mvtrap2" data-t="' + t.id + '">変更</button>') + '</div>' + (s.newa2 ? '<div class="row" style="margin-bottom:10px"><input class="inp" id="mvnew2" maxlength="10" placeholder="新しい罠場の名前" aria-label="新しい罠場の名前"><button class="btn p s" style="height:44px" data-a="mvtrap2" data-t="' + t.id + '">作って移す</button></div>' : '') + '<div class="kv"><span>わなの種類</span><span>' + esc(typeOf(t.type).label) + '</span><span>状態</span><span>' + (t.gone ? '地図から外した' : stateWord[trapState(t)]) + '</span><span>わなの設置日</span><span>' + md(t.date) + '</span><span>わなの設置者</span><span>' + esc(t.by) + '</span><span>罠場</span><span>' + esc((areaOf(t.area) || {}).name) + '</span><span>その他</span><span>' + (esc(t.note) || 'なし') + '</span></div>' +
      '<div class="phs">' + photosOf(t.id).map((p) => { const u = phUrl(p); return '<button class="ph" data-a="photo" data-v="' + p.id + '" aria-label="写真' + (p.note ? '：' + esc(p.note) : '') + '">' + (u ? '<img src="' + u + '" alt="">' : '<span>読み込み中</span>') + (p.note ? '<b>' + esc(p.note) + '</b>' : '') + '</button>'; }).join('') + '<label class="ph add">＋<br>写真<input type="file" id="phin" data-t="' + t.id + '" accept="image/*" multiple style="display:none"></label></div>' +
      '<div class="g2"><a class="btn p" href="' + gmap(ll) + '" target="_blank" rel="noopener">Googleマップで案内</a><button class="btn" data-a="' + (ui.tab === 'map' ? 'tocheck' : 'tomap') + '" data-t="' + t.id + '">' + (ui.tab === 'map' ? '見回りを入力' : '地図で場所を見る') + '</button></div><a class="btn s" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="' + geoUrl(ll) + '" target="_blank" rel="noopener">ジオグラフィカで開く</a>' + fromHere(ll) + '<button class="btn s" data-a="hist" data-t="' + t.id + '">見回りの履歴を見る（' + Object.keys(S.checks[t.id] || {}).length + '日分）</button>' +
      fold('edit', 'この罠を編集', '<div class="row" style="justify-content:space-between;gap:8px"><b style="font-size:14px;flex:none">罠の種類</b><select class="inp" style="height:44px" data-c="ttypechg" data-id="' + t.id + '" aria-label="罠の種類を変える">' + typesU().concat(typesU().some((x) => x.id === t.type) ? [] : [typeOf(t.type)]).map((x) => '<option value="' + x.id + '"' + (x.id === t.type ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select></div><p class="note" style="margin:0">選ぶとすぐ変わります。名前・場所・見回りの記録はそのままです。</p>' + trapShapeRow(t.shape || typeOf(t.type).shape || 'c', 'tshape', t.id) + '<div class="row" style="justify-content:space-between"><b style="font-size:14px">色</b>' + swatches(t.color || '', 'trapcol', t.id) + '</div><p class="note" style="margin:0">見回り済み（薄い灰色）や捕獲（赤）のときは、その色が優先されます。</p>' + (/箱/.test(typeOf(t.type).label) || t.own ? '<p class="note" style="margin:0">この箱罠だけの名前（付けなくても構いません）</p><div class="row"><input class="inp" id="town" maxlength="16" value="' + esc(t.own || '') + '" placeholder="例：竹やぶ奥" aria-label="この罠だけの名前"><button class="btn s" style="height:44px" data-a="trapown">名前を保存</button></div><p class="note" style="margin:0">空にして保存すると「罠場の名前-番号」に戻ります。<b style="color:#B3261E">実名は書かないでください。</b></p>' : '') + '<p class="note" style="margin:0">グループ（罠場）を変える：地図の位置はそのまま</p><div class="row"><select class="inp" id="mvarea" aria-label="グループ（罠場）を変える">' + liveAreas().map((a) => '<option value="' + a.id + '"' + (!s.ren && a.id === t.area ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '<option value="__ren"' + (s.ren ? ' selected' : '') + '>✎ 名前を変更（' + esc((areaOf(t.area) || {}).name) + '）</option></select><button class="btn s" id="mvbtn" style="height:44px' + (s.ren ? ';display:none' : '') + '" data-a="mvtrap" data-t="' + t.id + '">グループを変更</button></div><div class="row" id="renrow"' + (s.ren ? '' : ' style="display:none"') + '><input class="inp" id="renarea" maxlength="10" value="' + esc((areaOf(t.area) || {}).name) + '" aria-label="グループの新しい名前"><button class="btn p s" style="height:44px" data-a="arename2" data-t="' + t.id + '">名前を変更</button></div>' + (t.gone ? '' : '<button class="btn s" data-a="markmove" data-v="' + t.id + '">地図上の位置を動かす</button>') + llRow(ll), '形・グループ・位置・座標') +
      fold('del', '外す・削除', (t.gone ? '<p class="note" style="margin:0">' + md(t.gone) + ' に地図から外しました。以降の見回りは自動で「見回り不要」になります。</p><button class="btn s" data-a="ungone" data-t="' + t.id + '">地図に戻す</button>' : (s.cg ? '<div class="row wrap"><button class="btn s warn go" data-a="gone" data-t="' + t.id + '">本当に外す</button><button class="btn s" data-a="gone0">やめる</button></div>' : '<button class="btn s warn" data-a="gone1">この罠を地図から外す（以降は見回り不要）</button>')) + (canDelTrap(t) ? (ui.delq === 'trap:' + t.id ? '<div class="row wrap"><button class="btn s warn go" data-a="trapdel" data-t="' + t.id + '">本当に削除する（記録も消える）</button><button class="btn s" data-a="delx0">やめる</button></div>' : '<button class="btn s warn" data-a="trapdel" data-t="' + t.id + '">この罠を削除（記録ごと消す）</button>') : '<p class="note" style="margin:0">この罠の削除は、置いた人（' + esc(t.by || '不明') + '）か、代表・副代表ができます。</p>'));
  }
  if (s.k === 'newtrap') {
    let n = 1; while (S.traps.some((t) => t.name === S.me + '罠' + n)) n++;
    const las = liveAreas();
    return hd('罠を設置') + (las.length ? '<div class="row"><select class="inp" id="tarea" aria-label="罠場"><option value="__new"' + (s.newa ? ' selected' : '') + '>＋ 新しい罠場を作る</option>' + las.map((a) => '<option value="' + a.id + '"' + (!s.newa && a.id === nearArea(s.lat, s.lon) ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></div><div class="row" id="tareanewrow"' + (s.newa ? '' : ' style="display:none"') + '><input class="inp" id="tareanew" maxlength="10" placeholder="新しい罠場の名前　例：罠場F" aria-label="新しい罠場の名前"></div>' : '<div class="row"><input class="inp" id="tareanew" maxlength="10" placeholder="罠場（グループ）の名前　例：罠場A" aria-label="罠場の名前"></div>') + '<div class="row"><select class="inp" id="ttype" aria-label="罠の種類">' + typesU().map((t) => '<option value="' + t.id + '"' + (s.ty === t.id ? ' selected' : '') + '>' + esc(t.label) + '</option>').join('') + '</select></div>' + (isLead() ? '<div class="row" style="gap:6px"><input class="inp" style="flex:1" id="newtype2" maxlength="8" placeholder="ほしい種類がない時：名前を書く" aria-label="新しい罠の種類の名前"><button class="btn s" style="height:44px" data-a="addtype2">種類を追加</button></div>' : '') + '<div class="row"><input class="inp" id="tnote" placeholder="メモ（目印など）" aria-label="メモ"></div>' + trapShapeRow(s.shape || 'v', 'newshape') + '<div class="row" style="justify-content:space-between"><b style="font-size:14px">色</b>' + swatches(s.col || '', 'ntcol') + '</div>' + '<p class="note"><b style="color:#B3261E">⚠ メモに実名は書かない</b><br>名前は「罠場名-番号」で自動で付きます。<br>設置者は「' + esc(S.me) + '」、設置日は今日で記録します。見回り表のマスは空のままです。</p><button class="btn p" data-a="savetrap">この場所に設置する</button>' + '<button class="btn s" data-a="trap2mark">罠ではなく、駐車場などの目印を置く</button>';
  }
  if (s.k === 'imp') {
    const ars = liveAreas(), own = s.pts.filter((p) => p.area).length, tr = s.pts.filter((p) => p.kd === '罠').length;
    return hd('ファイルから取り込む') + '<p class="sub" style="margin-top:0">地点 <b style="color:#1A1A1A">' + s.pts.length + '件</b>' + (s.routes.length ? '・道筋 ' + s.routes.length + '件' : '') + 'が見つかりました' + (s.skip ? '（すでにある ' + s.skip + '件は除きました）' : '') + '。<br>' + esc(s.pts.slice(0, 4).map((p) => p.note || '名前なし').join('、')) + (s.pts.length > 4 ? ' ほか' : '') + '</p>' +
      '<div style="border:1px solid #1A1A1A;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;flex:none"><b>罠として入れる</b>' + (own ? '<p class="note" style="margin:0">ファイルに罠場の名前がある地点（' + own + '件）は、その罠場に入ります。</p>' : '') + (s.pts.some((p) => p.kd === '目印') ? '<p class="note" style="margin:0">ファイルで「目印」となっている地点（' + s.pts.filter((p) => p.kd === '目印').length + '件）は、目印のまま入ります。</p>' : '') + '<select style="flex:none" class="inp" id="imparea" aria-label="入れる罠場"><option value="__auto">場所が近いものどうしで、自動で罠場に分ける</option><option value="">罠場を選ぶ' + (own === s.pts.length ? '（選ばなくてもよい）' : '') + '</option>' + ars.map((a) => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select><input style="flex:none" class="inp" id="impareanew" maxlength="12" placeholder="または、新しい罠場の名前" aria-label="新しい罠場の名前"><select style="flex:none" class="inp" id="imptype" aria-label="罠の種類">' + typesU().map((t) => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join('') + '</select>' + (s.rep ? '' : '<p style="margin:0;font-size:14px;font-weight:700;color:#2F7D32">今ある罠（' + S.traps.length + '基）は、そのまま残ります。新しい ' + s.pts.filter((p) => p.kd !== '目印').length + '件だけを足します。</p>') + '<button class="btn' + (s.rep ? ' warn' : tr ? ' p' : '') + '" data-a="impgo" data-v="trap">' + (s.rep ? '今の罠を全部消して、置き換える' : '罠として入れる（今の罠は残す）') + '</button>' + '<details' + (s.rep ? ' open' : '') + ' style="font-size:13px;color:#666"><summary style="min-height:36px;display:flex;align-items:center">別のやり方：今の罠を全部消して、置き換える ▸</summary><div style="display:flex;flex-direction:column;gap:8px;padding-top:6px">' + (['代表', '副代表', ADMIN].includes(myRole()) && S.traps.length ? '<label style="display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;color:#A32A1E;border:2px solid #A32A1E;border-radius:10px;padding:8px 10px"><input type="checkbox" id="imprep" data-c="imprep"' + (s.rep ? ' checked' : '') + ' style="width:22px;height:22px;flex:none">今の罠 ' + S.traps.length + '基をすべて消して、このファイルの罠（' + (s.all || []).filter((p) => p.kd !== '目印').length + '件）に置き換える</label><p class="note" style="margin:0">消した罠は30日間、「設定 → 罠・地図 → 削除した罠を戻す」から戻せます。目印や道筋は今のままで、ファイルの目印も入れません（罠だけを置き換えます）。</p>' : '') + '</div></details><p class="note" style="margin:0">罠の名前は「罠場-番号」で自動に付きます。ファイルの名前はメモに入ります。</p></div>' +
      '<div style="border:1px solid #1A1A1A;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;margin-top:10px;flex:none"><b>目印として入れる</b><select style="flex:none" class="inp" id="impkind" aria-label="目印の種類">' + S.markDefs.map((d) => '<option value="' + d.id + '"' + (d.id === 'fork' ? ' selected' : '') + '>' + esc(d.label) + '</option>').join('') + '</select><button class="btn" data-a="impgo" data-v="mark">' + s.pts.length + '件を目印として入れる</button></div>';
  }
  if (s.k === 'jimp') {
    if (s.step !== 2) return hd('スプレッドシートから参加表を読み込む') + '<ol style="margin:0;padding-left:22px;font-size:15px;line-height:1.7"><li>スプレッドシートで、<b>日付の行と名前の列を含めて</b>表を選び、コピーする</li><li>下の欄に貼り付けて、「読み取る」を押す</li></ol><p class="note" style="margin:0">または、<b>スプレッドシートのリンク</b>を貼り付けて「読み取る」を押す（代表・副代表・アドミンのみ。開いているシートのリンクを貼ると、そのシートを読みます）。</p><textarea class="inp" id="jtxt" style="flex:none;height:120px;padding:10px;font-size:14px" placeholder="ここに貼り付け（表、またはスプレッドシートのリンク）" aria-label="コピーした表か、スプレッドシートのリンクを貼り付ける"></textarea><div class="row wrap"><button class="btn" data-a="jread">読み取る</button><label class="btn s" style="display:inline-flex;align-items:center;cursor:pointer">CSVファイルから<input type="file" id="jfile" accept=".csv,.tsv,.txt,text/csv,text/plain" style="display:none"></label></div><p class="note" style="margin:0">マスに ○ や ✓、文字が入っている日を「参加」として読みます。空・×・不参加は読みません。次の画面で、表の名前をアプリのニックネームに結び付けます。表の名前は保存しません。</p>';
    const ms = actives(), tot = s.people.reduce((n, p) => n + p.dates.filter(inSeason).length, 0);
    return hd('名前をニックネームに結び付ける') + '<p class="sub" style="margin-top:0">' + s.people.length + '人・日付 ' + s.days + '日分を読みました。表の名前ごとに、アプリのだれの参加かを選んでください。</p>' +
      s.people.map((p, i) => { const hit = ms.find((m) => norm(m.name) === norm(p.name)), n = p.dates.filter(inSeason).length; return '<div class="row" style="flex:none;gap:8px"><span style="flex:1;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.name) + ' <span style="color:#666;font-size:12px">' + n + '日</span></span><select class="inp" data-c="jmap" id="jm_' + i + '" style="flex:none;width:150px" aria-label="' + esc(p.name) + ' はだれか"><option value="">入れない</option>' + ms.map((m) => '<option' + (m === hit ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select></div>'; }).join('') +
      '<button class="btn p" style="flex:none" data-a="jgo">参加表に入れる</button><p class="note" style="margin:0">猟期の中の日だけ入ります（合わせて ' + tot + ' マス）。今ある参加の印は消しません。表の名前は、この画面を閉じると残りません。</p>';
  }
  if (s.k === 'more') { const row = (a, t, sub, on) => '<button class="fh solo" data-a="' + a + '"><span>' + t + '<small>' + sub + '</small></span><i>' + (on ? '<b style="font-style:normal;font-size:12px;background:#1A1A1A;color:#fff;border-radius:10px;padding:2px 8px">' + on + '</b>' : '›') + '</i></button>';
    return hd('そのほかの機能') + row('drv', '巻狩りの計画', '見切りの足跡、タツ、囲む範囲を書き込む', drvCur() ? '表示中' : '') + row('trk', 'トラッキング', '歩いた道を記録して、仲間と見る', TRK.on ? '記録中' : '') + row('geo', 'ジオグラフィカ', '今の場所を開く、罠や目印をまとめて渡す', ''); }
  if (s.k === 'geo') { const c = map ? map.getCenter() : { lat: 35.3, lng: 140 }, ll = [+c.lat.toFixed(6), +c.lng.toFixed(6)]; return hd('ジオグラフィカ') + '<a class="btn p" style="flex:none;text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="' + geoUrl(ll) + '" target="_blank" rel="noopener">今見ている場所をジオグラフィカで開く</a><p class="note" style="margin:0">地図のまん中の場所が、ジオグラフィカで開きます。罠や目印の1つを開くときは、その記号を押して「ジオグラフィカで開く」を使います。</p><button class="btn s" style="flex:none" data-a="gpxout" data-v="gpx">罠・目印をまとめて渡す（GPXファイル）</button>'; }
  if (s.k === 'info') return hd(esc(s.t)) + '<p style="white-space:pre-line;font-size:15px;line-height:1.7;margin:0">' + esc(s.b) + '</p>';
  if (s.k === 'text') return hd('要望（長押しでコピー）') + '<textarea class="inp" style="height:200px;padding:10px" readonly>' + esc(s.t) + '</textarea>';
  if (s.k === 'lochelp') {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), chrome = /CriOS|Chrome/.test(ua), br = chrome ? 'Chrome' : 'Safari';
    const steps = ios
      ? (chrome ? ['「設定」アプリ →「アプリ」→「Chrome」→「位置情報」を開く', '「このアプリの使用中」を選び、「正確な位置情報」をオンにする', 'この画面に戻り、「もう一度試す」を押す', '「位置情報の利用を許可しますか」と出たら「許可」を押す（このアプリだけが許可されます）']
        : ['アドレス欄の「ぁあ」（または左端のマーク）→「Webサイトの設定」を開く', '「位置情報」を「許可」にする（このアプリだけが許可されます）', '出てこないときは「設定」アプリ →「アプリ」→「Safari」→「位置情報」を「確認」か「許可」にする', 'この画面に戻り、「もう一度試す」を押す'])
      : ['アドレス欄の左のマーク（鍵など）を押す', '「権限」→「位置情報」を「許可」にする（このアプリだけが許可されます）', '出てこないときは、スマホの「設定」→「アプリ」→「Chrome」→「権限」→「位置情報」を「使用中のみ許可」にしてから、1 をやり直す', 'この画面に戻り、「もう一度試す」を押す'];
    return hd('位置情報の設定') + '<p class="sub" style="margin-top:0">許可は、このアプリ（このサイト）だけに与えられます。ほかのサイトやアプリには広がりません。</p><ol style="margin:0 0 12px;padding-left:22px;font-size:15px;line-height:1.7">' + steps.map((x) => '<li>' + x + '</li>').join('') + '</ol>' + (ios ? '<a class="btn p" href="app-settings:" style="margin-bottom:8px">' + br + ' の設定画面を開く</a><button class="btn" data-a="here">もう一度試す</button><p class="note">「設定画面を開く」を押して「開きますか」と聞かれたら「開く」を押します。何も起きないときは、上の手順 1 から手で開いてください（ブラウザによっては、設定を直接開くことが禁止されています）。</p>' : '<button class="btn p" data-a="here">もう一度試す</button><p class="note">設定の画面へ直接飛ぶボタンは作れません。' + br + ' などのブラウザが、ウェブのアプリから設定を開くことを禁止しているためです。</p>');
  }
  if (s.k === 'member') {
    const m = member(s.n), at = S.attrDefs.filter((a) => m.attrs[a.id]).map((a) => a.label);
    return hd(esc(m.name)) + '<div class="kv"><span>役職</span><span>' + (esc(m.role) || 'なし') + '</span><span>情報</span><span>' + (at.length ? esc(at.join('、')) : 'なし') + '</span><span>参加の許可</span><span>' + (canApprove(m) ? 'できる' : 'できない') + '</span></div>' + (isRep() && !leadRole(m.role) ? '<button class="btn s' + (m.approver ? '' : ' p') + '" data-a="approver" data-n="' + esc(m.name) + '">' + (m.approver ? '参加の許可を任せるのをやめる' : '参加の許可を任せる') + '</button>' : '') + (isLead() && m.role !== '代表' ? '<div class="row"><span style="font-size:14px">役職を付ける</span><select class="inp" data-c="role" data-n="' + esc(m.name) + '" aria-label="役職"><option value="">なし</option>' + S.roles.filter((r) => r !== '代表').map((r) => '<option' + (m.role === r ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></div>' : '') + (isLead() && m.name !== S.me && m.role !== '代表' ? (s.cd ? '<div class="row wrap"><button class="btn s warn go" data-a="delmember" data-n="' + esc(m.name) + '">本当に外す</button><button class="btn s" data-a="delmember0">やめる</button></div>' : '<button class="btn s warn" data-a="delmember1">このメンバーを外す（重複した名前の整理など）</button>') : '');
  }
  if (s.k === 'menu') {
    return hd('目印など') +
      fold('place', '目印を置く', mkByGrp((d) => '<button class="btn s" data-a="markplace" data-v="' + d.id + '">' + esc(d.ch) + ' ' + esc(d.label) + '</button>') + '<p class="note" style="margin:0">種類を選ぶと、地図で場所を決める画面になります。</p>' + '<b style="font-size:13px;color:#666;display:block;margin-top:10px">ほしい種類がない時</b><div class="row" style="gap:6px"><input class="inp" style="flex:1" id="newmark2" maxlength="8" placeholder="新しい種類の名前（例：水場）" aria-label="新しい目印の種類の名前"><button class="btn s" style="height:44px" data-a="addmark2">追加して置く</button></div>', '駐車地点・分岐・危険な所など') +
      '<button class="fh solo" data-a="routestart"><span>歩く道筋を描く<small>地図を指でなぞって線を引く（消す時は、地図の線を押す）</small></span><i>›</i></button>' +
      fold('kinds', '目印の種類を変える', '<b style="font-size:14px">名前とまとまりを変える</b>' + mkGroupsU().map((g) => { const ds = markDefsU().filter((d) => mkGrp(d) === g[0]); return ds.length ? '<b style="font-size:12px;color:#666">' + g[1] + '</b>' + ds.map((d) => '<div class="row" style="gap:6px"><input class="inp" maxlength="10" style="height:40px;min-width:0" id="mkn_' + esc(d.id) + '" value="' + esc(d.label) + '" aria-label="' + esc(d.label) + 'の新しい名前"><select class="inp" style="flex:none;width:112px;height:40px;font-size:13px;padding:0 4px" data-c="mkgrp" data-id="' + esc(d.id) + '" aria-label="' + esc(d.label) + 'のまとまり">' + MK_G.map((x) => '<option value="' + x[0] + '"' + (x[0] === g[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select><button class="btn s" style="flex:none" data-a="mkrename2" data-v="' + esc(d.id) + '">変更</button></div>').join('') : ''; }).join('') + '<p class="note" style="margin:0">名前を書き換えて「変更」を押すと、その種類の目印すべての名前が変わります。まとまりは、選ぶとすぐ変わります。</p><b style="font-size:14px">増やす・消す</b>' + '<div class="row"><input class="inp" id="newmarkdef" maxlength="8" placeholder="記号の種類を増やす（例：水場）" aria-label="新しい記号の種類"><button class="btn s" style="height:44px" data-a="addmarkdef">追加</button>' + delBtn('markdef') + '</div>' + delPanel('markdef', S.markDefs.map((d) => ({ id: d.id, label: d.label })), '地図に置いてある種類は消せません。先に記号を消すか、種類を変えてください。'), '名前の変更・追加・削除') +
      fold('look', '見え方を変える', '<b style="font-size:14px">広い地図でも表示する種類</b>' + '<p class="note" style="margin:0">チェックを入れた種類は、地図を引いても表示されます。入れない種類は、拡大したときだけ出ます。</p><div class="row wrap" style="gap:6px 14px">' + S.markDefs.map((d) => '<label style="display:inline-flex;align-items:center;gap:6px;font-size:15px;min-height:36px"><input type="checkbox" data-c="wide" data-id="' + esc(d.id) + '"' + (wideKind(d.id) ? ' checked' : '') + ' style="width:22px;height:22px">' + esc(d.label) + '</label>').join('') + '</div>' + shapeRows('mark', S.markDefs), '形・広い地図での表示') +
      fold('link', 'ほかのアプリと連携', '<p class="note" style="margin:0">書き出す：罠・目印・道筋をファイルにします。</p><div class="row wrap"><button class="btn s" data-a="gpxout" data-v="gpx">GPX（ジオグラフィカ用）</button><button class="btn s" data-a="gpxout" data-v="kml">KML</button><button class="btn s" data-a="gpxout" data-v="csv">CSV（表）</button></div><p class="note" style="margin:0">読み込む：GPX・KML・CSV のファイルから、罠や目印を入れます。罠にするか目印にするかは、読み込んだあとに選べます。</p><div class="row wrap"><button class="btn s" data-a="gpxpick">ファイルを読み込む</button></div>', 'ジオグラフィカ・GPX・KML・CSV') +
      fold('other', 'そのほか', '<div class="row wrap"><button class="btn s" data-a="areas">罠場を編集</button>' + (S.archive.length ? '<button class="btn s' + (ui.past ? ' p' : '') + '" data-a="past">前期の罠を' + (ui.past ? '隠す' : '表示') + '</button>' : '') + '<a class="btn s" href="' + HUNT_MAP + '" target="_blank" rel="noopener">千葉県のハンターマップ ›</a></div>', '罠場の編集・前期の罠・県のハンターマップ');
  }
  if (s.k === 'how') {
    const mvt = s.pl.move && S.traps.find((x) => x.id === s.pl.move), mv = s.pl.move && S.marks.find((x) => x.id === s.pl.move), nm = s.pl === 'trap' ? '罠' : s.pl.drv ? esc(dvP(s.pl.drv)[1]) : mvt ? esc(mvt.name) + '」の新しい' : esc(markDef(mv ? mv.kind : s.pl.mark).label) + (mv ? '」の新しい' : '');
    return hd(('「' + nm + '」の場所の決め方').replace('」の新しい」の', '」の新しい')) + '<button class="btn p" data-a="howtap">地図をタップして決める</button><button class="btn s" data-a="howhere">今いる場所（現在地）にする</button><button class="btn s" data-a="howfind">住所・Googleマップのリンクで探す</button><a class="btn s" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="https://www.google.com/maps" target="_blank" rel="noopener">Googleマップを開いて場所を選ぶ ›</a><p class="note" style="margin:0">Googleマップで選ぶとき：場所を長押し →「共有」→「コピー」。このアプリに戻って「住所・Googleマップのリンクで探す」に貼り付けます。</p>';
  }
  if (s.k === 'find') {
    return hd('住所・リンクで場所を探す') + '<p class="note" style="margin:0">住所や施設名、Googleマップの共有リンク、座標（例：35.2075, 140.0325）のどれかを入れます。</p><div class="row"><input class="inp" id="findq" value="' + esc(s.q || '') + '" placeholder="住所 ／ Googleマップのリンク" aria-label="住所またはリンク"><button class="btn p" style="height:44px" data-a="findgo">探す</button></div><div class="row wrap"><button class="btn s" data-a="findpaste">コピーしたものを貼り付けて探す</button><a class="btn s" style="text-decoration:none;display:inline-flex;align-items:center" href="https://www.google.com/maps" target="_blank" rel="noopener">Googleマップを開く ›</a></div>' +
      (s.busy ? '<p class="note">探しています…</p>' : '') + (s.msg ? '<p style="white-space:pre-line;background:#FCE8E6;color:#8C1D18;border-radius:10px;padding:12px;font-size:15px;font-weight:700;line-height:1.6;margin:0">' + esc(s.msg) + '</p>' : '') +
      (s.info && (s.res || []).length ? '<p style="background:#F1F1F1;border-radius:10px;padding:10px;font-size:14px;line-height:1.6;margin:0">' + esc(s.info) + '</p>' : '') +
      (s.res || []).map((r, i) => '<button class="item" data-a="findpick" data-i="' + i + '"><span class="box">›</span><span><span class="t">' + esc(r.title) + '</span><br><span class="m">' + r.lat.toFixed(5) + ', ' + r.lon.toFixed(5) + '</span></span></button>').join('') +
      '<p class="note" style="margin:0">Googleマップでは、場所を長押し →「共有」→「コピー」でリンクを取れます。住所の検索には国土地理院の検索を使います。</p>';
  }
  if (s.k === 'newmark') {
    return hd(esc(markDef(s.kind).label) + 'を置く') + '<div class="row"><input class="inp" id="mnote" maxlength="20" placeholder="ひとこと（例：分岐を左、2台まで）" aria-label="ひとこと"></div>' + (liveAreas().length ? (() => { const near = /駐車/.test(markDef(s.kind).label) ? nearArea(s.lat, s.lon) : ''; return '<div class="row" style="justify-content:space-between"><b style="font-size:14px">罠場とひも付ける</b><select class="inp" style="flex:none;width:190px;height:44px" id="marea" aria-label="ひも付ける罠場"><option value="">なし</option>' + liveAreas().map((a) => '<option value="' + a.id + '"' + (near === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></div>' + (near ? '<p class="note" style="margin:0">いちばん近い罠場を選んであります。違う場合は選び直してください。</p>' : ''); })() : '') + '<div class="row" style="justify-content:space-between"><span style="font-size:14px">色</span>' + swatches(ui.mcol, 'mcol') + '</div><p class="note"><b style="color:#B3261E">⚠ 実名は書かない</b></p><button class="btn p" data-a="savemark">この場所に置く</button>';
  }
  if (s.k === 'mark') {
    const m = S.marks.find((x) => x.id === s.m);
    return hd(esc(markDef(m.kind).label)) + '<div class="row"><input class="inp" id="mnote2" maxlength="20" value="' + esc(m.note || '') + '" placeholder="ひとこと（例：分岐を左、2台まで）" aria-label="ひとこと"><button class="btn s" style="height:44px" data-a="marknote" data-v="' + m.id + '">保存</button></div>' + (liveAreas().length ? '<div class="row" style="justify-content:space-between"><b style="font-size:14px">罠場とひも付ける</b><select class="inp" style="flex:none;width:190px;height:44px" data-c="markarea" data-id="' + m.id + '" aria-label="ひも付ける罠場"><option value="">なし</option>' + liveAreas().map((a) => '<option value="' + a.id + '"' + (m.area === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></div>' + (m.area && areaOf(m.area) ? '<p class="note" style="margin:0">「' + esc(areaOf(m.area).name) + '」の' + esc(markDef(m.kind).label) + 'として、ホームの配車に道案内が出ます。</p>' : '') : '') + fold('edit', 'この目印を編集', '<div class="row" style="justify-content:space-between"><span style="font-size:14px">種類</span><select class="inp" style="flex:none;width:170px;height:40px" data-c="markkind" data-id="' + m.id + '" aria-label="種類">' + mkGroupsU().map((g) => { const ds = markDefsU().filter((d) => mkGrp(d) === g[0]); return ds.length ? '<optgroup label="' + g[1] + '">' + ds.map((d) => '<option value="' + d.id + '"' + (!s.ren && d.id === m.kind ? ' selected' : '') + '>' + esc(d.label) + '</option>').join('') + '</optgroup>' : ''; }).join('') + '<option value="__ren"' + (s.ren ? ' selected' : '') + '>✎ 名前を書き換える</option></select></div>' + (s.ren ? '<div class="row"><input class="inp" id="mkname" maxlength="10" value="' + esc(markDef(m.kind).label) + '" aria-label="種類の新しい名前"><button class="btn p s" style="height:44px" data-a="mkrename" data-v="' + m.id + '">書き換える</button></div><p class="note" style="margin:0">「' + esc(markDef(m.kind).label) + '」の目印すべて（' + S.marks.filter((x) => x.kind === m.kind).length + 'か所）の名前が変わります。</p>' : '') + '<div class="row" style="justify-content:space-between"><span style="font-size:14px">色</span>' + swatches(m.color, 'markcol', m.id) + '</div>' + trapShapeRow(m.shape || markDef(m.kind).shape || (m.kind === 'warn' ? 'd' : 's'), 'mshape', m.id) + '<button class="btn s" data-a="markmove" data-v="' + m.id + '">地図の場所を変える</button>', '種類・色・形・場所') + '<p class="note" style="margin:0">置いた人：' + esc(m.by) + '</p><a class="btn s" style="text-align:center;text-decoration:none;display:flex;align-items:center;justify-content:center" href="' + geoUrl([m.lat, m.lon]) + '" target="_blank" rel="noopener">ジオグラフィカで開く</a>' + fromHere([m.lat, m.lon]) + llRow([m.lat, m.lon]) + '<div class="g2"><a class="btn p" href="' + gmap([m.lat, m.lon]) + '" target="_blank" rel="noopener">Googleマップで案内</a><button class="btn warn" data-a="delmark" data-v="' + m.id + '">この記号を消す</button></div>';
  }
  if (s.k === 'route') {
    const r = S.routes.find((x) => x.id === s.r);
    return hd('歩く道筋') + '<div class="kv"><span>描いた人</span><span>' + esc(r.by) + '</span><span>点の数</span><span>' + r.pts.length + '</span></div><button class="btn warn" data-a="delroute" data-v="' + r.id + '">この道筋を消す</button>';
  }
  if (s.k === 'pin') {
    const a = areaOf(s.a), ts = liveTraps(a.id), left = ts.filter((t) => trapState(t) === 'todo').length;
    const ll = areaPos(a).map((v) => v.toFixed(6));
    return hd(esc(a.name)) + '<p class="sub" style="margin:0">罠 ' + ts.length + '基 ・ 今日まだ ' + left + '基</p><div class="g2"><button class="btn p" data-a="openarea" data-v="' + a.id + '">罠の位置を見る</button><a class="btn" href="' + gmap(ll) + '" target="_blank" rel="noopener" style="font-size:13px">Googleマップで案内</a></div><button class="btn s" data-a="tab" data-v="set" data-g="trap">圏外用の地図の保存は「設定」へ ›</button>';
  }
  if (s.k === 'areas') {
    let h = hd('罠場を編集') + '<p class="note">名前の変更、統合（ほかの罠場にまとめる）、分割（罠を選んで新しい罠場へ）、非表示ができます。</p>';
    S.areas.forEach((a) => {
      if (a.hidden) { h += '<div class="row" style="border-top:1px solid #EEE;padding-top:8px"><span style="flex:1;color:#666">' + esc(a.name) + '（非表示）</span><button class="btn s" data-a="unhide" data-v="' + a.id + '">戻す</button></div>'; return; }
      const others = liveAreas().filter((o) => o.id !== a.id);
      h += '<div style="border-top:1px solid #EEE;padding-top:8px;display:flex;flex-direction:column;gap:6px"><div class="row"><input class="inp" id="an_' + a.id + '" maxlength="10" value="' + esc(a.name) + '" aria-label="罠場の名前"><button class="btn s" style="height:44px" data-a="arename" data-v="' + a.id + '">名前変更</button></div><div class="row wrap">' +
        (others.length ? '<select class="inp" id="am_' + a.id + '" aria-label="統合先" style="height:40px">' + others.map((o) => '<option value="' + o.id + '">' + esc(o.name) + ' へ</option>').join('') + '</select><button class="btn s" data-a="amerge" data-v="' + a.id + '">統合</button>' : '') + '<button class="btn s" data-a="asplit" data-v="' + a.id + '">分割</button><button class="btn s" data-a="ahide" data-v="' + a.id + '">非表示</button></div>';
      if (s.split === a.id) h += '<div style="background:#F5F5F5;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px"><span class="note">新しい罠場へ移す罠を選ぶ</span>' + liveTraps(a.id).map((t) => '<label class="row" style="min-height:40px"><input type="checkbox" data-sp="' + t.id + '" style="width:22px;height:22px"> ' + esc(t.name) + '</label>').join('') + '<div class="row"><input class="inp" id="spname" maxlength="10" placeholder="新しい罠場の名前" aria-label="新しい罠場の名前"><button class="btn p s" style="height:44px" data-a="dosplit" data-v="' + a.id + '">分ける</button></div></div>';
      h += '</div>';
    });
    return h + '<div class="row" style="border-top:1px solid #EEE;padding-top:8px"><input class="inp" id="newarea" maxlength="10" placeholder="新しい罠場の名前" aria-label="新しい罠場の名前"><button class="btn p s" style="height:44px" data-a="addarea">地図で場所を選ぶ</button></div>';
  }
  return '';
}
function render() {
  const app = document.getElementById('app');
  if (!document.getElementById('view')) app.innerHTML = '<div id="mapbox"></div><div id="mapui"></div><div id="view"></div><div id="sheetbox"></div><div id="toastbox"></div><nav id="nav"></nav>';
  const $ = (id) => document.getElementById(id), view = $('view');
  const vals = {}; if (ui.keep) app.querySelectorAll('input[id],select[id],textarea[id]').forEach((e) => { vals[e.id] = e.value; }); ui.keep = false;
  const back = () => Object.keys(vals).forEach((id) => { const e = document.getElementById(id); if (e) e.value = vals[id]; });
  const keep = {}; view.querySelectorAll('[data-keep]').forEach((e) => { keep[e.id] = [e.scrollLeft, e.scrollTop]; });
  const vTop = view.scrollTop, vTab = view.dataset.tab;
  $('toastbox').innerHTML = (ui.toast ? '<div class="toast" role="status"' + (UNDO ? ' style="bottom:132px"' : '') + '>' + esc(ui.toast) + '</div>' : '') + (UNDO ? '<div class="toast" role="status" style="display:flex;align-items:center;justify-content:space-between;gap:10px"><span>消しました</span><button class="btn s" style="height:40px;background:#fff;color:#1A1A1A;flex:none" data-a="undo">元に戻す</button></div>' : '');
  const meM = S.me && member(S.me); if (!S.me || !meM || meM.pending || (API && SY.status === 'out')) { view.innerHTML = API && SY.step === 'code' && !SY.token ? vCode() : !S.me ? vOnboard() : SY.status !== 'out' && (SY.status === 'pending' || (meM && meM.pending)) ? vPending() : vWait(); view.style.display = ''; $('mapbox').style.visibility = 'hidden'; $('mapui').innerHTML = ''; $('nav').style.display = 'none'; back(); return; }
  const V = { home: vHome, check: vCheck, join: vJoin, assign: vAssign, list: vLists, set: vSet };
  const tabs = [['home', 'ホーム'], ['map', '地図'], ['check', '見回り'], ['join', '参加'], ['list', 'リスト'], ['set', '設定']];
  const cur = ui.tab === 'assign' ? 'join' : ui.tab, isMap = ui.tab === 'map';
  $('nav').style.display = ''; $('nav').innerHTML = tabs.map((t) => '<button class="' + (cur === t[0] ? 'on' : '') + '" data-a="tab" data-v="' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + NAV_IC[t[0]] + '</svg><span>' + t[1] + '</span></button>').join('');
  // 下から出る画面は、同じ画面を描き直すあいだ、スクロールの位置を保つ
  const shOld = $('sheetbox').firstElementChild, shKey = ui.sheet ? [ui.sheet.k, ui.sheet.t || ui.sheet.m || ''].join(':') : '', shTop = shOld && shOld.dataset.key === shKey ? shOld.scrollTop : 0;
  $('sheetbox').innerHTML = ui.sheet ? '<div class="sheet" data-key="' + esc(shKey) + '">' + vSheet() + '</div>' : '';
  if (shTop && $('sheetbox').firstElementChild) $('sheetbox').firstElementChild.scrollTop = shTop;
  view.style.display = isMap ? 'none' : ''; $('mapbox').style.visibility = isMap ? 'visible' : 'hidden';
  if (isMap) {
    initMap();
    if (map) { map.invalidateSize(); if (ui.goto) { map.setView(ui.goto.ll, ui.goto.z, { animate: false }); ui.goto = null; } drawMap(); drawHere(); drawDraft(); drawHunt(); drawTrk(); drawAim(); }
    $('mapui').innerHTML = vMap() + (window.L ? '' : '<div class="mt" style="top:70px"><span class="mchip">地図を読み込めませんでした</span></div>');
    view.dataset.tab = 'map'; back(); return;
  }
  $('mapui').innerHTML = ''; view.dataset.tab = ui.tab; view.innerHTML = V[ui.tab]();
  view.scrollTop = vTab === ui.tab ? vTop : 0;
  view.querySelectorAll('[data-keep]').forEach((e) => { if (keep[e.id]) { e.scrollLeft = keep[e.id][0]; e.scrollTop = keep[e.id][1]; } else if (e.dataset.keep === 'r') e.scrollLeft = e.scrollWidth; });
  back();
}
// 下の帯の絵（線だけの簡単な絵）
const NAV_IC = {
  home: '<path d="M4 11l8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z"/>',
  map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l3 3 5.5-6.5"/>',
  join: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14.6c2.6.2 4.5 2 4.5 4.6"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
};
// ---------- 操作 ----------
const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
// 振り分け：罠場と「やること」も、人と同じように組へ入れる・外す（1つの組にだけ入る）
function moveArea(id, gid) { const A = getAssign(ui.adate); A.groups.forEach((g) => { g.areas = g.areas.filter((x) => x !== id); }); const g = A.groups.find((x) => x.id === gid); if (g) g.areas.push(id); ui.selA = null; }
function moveTask(n, gid) { const A = getAssign(ui.adate); A.groups.forEach((g) => { g.tasks = gTasks(g).filter((x) => x !== n); delete g.dest; }); const g = A.groups.find((x) => x.id === gid); if (g) g.tasks.push(n); A.tasks = [...new Set((A.tasks || []).concat([n]))]; ui.selT = null; }
function moveMember(name, gid) {
  const A = getAssign(ui.adate);
  A.groups.forEach((g) => { g.members = g.members.filter((n) => n !== name); });
  const g = A.groups.find((x) => x.id === gid); if (g) g.members.push(name);
  ui.sel = null;
}
const act = {
  fb() { ui.tab = 'list'; ui.list = 'fb'; },
  past() { ui.past = !ui.past; },
  ns1() { if (!isRep()) return fail('猟期を変えられるのは、代表とアドミンだけです'); ui.ns = true; }, ns0() { ui.ns = false; },
  ns2() {
    if (!isRep()) return fail('猟期を変えられるのは、代表とアドミンだけです'); const n = val('nsn'), a = val('nss'), b = val('nse'); if (!n) return fail('次の猟期の名前を入れてください'); if (!a || !b || a > b) return fail('開始日と終了日を正しく入れてください');
    S.archive.unshift({ name: S.season.name, start: S.season.start, end: S.season.end, traps: S.traps.map((t) => ({ name: t.name, type: t.type, area: t.area, lat: t.lat, lon: t.lon, by: t.by, date: t.date, note: t.note })) });
    S.traps = []; S.checks = {}; S.join = {}; S.assign = {}; S.lists.forEach((l) => { if (l.id !== 'fb') l.items = []; });
    S.season = { name: n, start: a, end: b }; if (!S.seasons.some((y) => y.name === n)) S.seasons.push({ name: n, start: a, end: b }); ui.ns = false; log('猟期「' + n + '」を開始'); toast('「' + n + '」を始めました。前の猟期の罠の位置は記録に残っています');
  },
  zin() { if (map) map.zoomIn(); }, zout() { if (map) map.zoomOut(); },
  cspan(el) { ui.cspan = +el.dataset.v; chkRight(); },
  approvemode() { S.approve = !S.approve; log(S.approve ? '参加を許可制にした' : '参加を、許可なしで入れる形にした'); toast(S.approve ? '許可制にしました。これから登録する人は、許可されるまで入れません' : '許可なしで入れる形にしました'); },
  approver(el) { const m = member(el.dataset.n); m.approver = !m.approver; log(m.name + (m.approver ? ' に参加の許可を任せた' : ' の参加の許可を取り消し')); toast(m.name + (m.approver ? ' が参加を許可できるようになりました' : ' は参加を許可できなくなりました')); },
  minfo(el) { ui.sheet = { k: 'member', n: el.dataset.n }; },
  menu() { ui.sheet = ui.sheet && ui.sheet.k === 'menu' ? null : { k: 'menu' }; ui.place = null; ui.rpts = []; ui.rstk = []; ui.rbrk = []; },
  markplace(el) { ui.place = { mark: el.dataset.v }; ui.toast = ''; ui.sheet = { k: 'how', pl: ui.place }; },
  marknote(el) { const m = S.marks.find((x) => x.id === el.dataset.v); m.note = val('mnote2'); log('記号のひとことを変更'); toast('ひとことを保存しました'); },
  markmove(el) { ui.place = { move: el.dataset.v }; ui.toast = ''; ui.sheet = { k: 'how', pl: ui.place }; },
  dvhere() { if (!ui.place || !ui.place.drv || !map) return; if (!here) { startHere(); return toast('現在地が出たら、もう一度「現在地に置く」を押してください'); } const ll = L.latLng(+here.lat.toFixed(6), +here.lon.toFixed(6)); map.setView(ll, Math.max(map.getZoom(), ZT), { animate: false }); map.fire('click', { latlng: ll }); accWarn(); },
  movehere() { accWarn(); if (here && ui.place && ui.place.move) moveMark(ui.place.move, +here.lat.toFixed(6), +here.lon.toFixed(6)); },
  delx0() { ui.delq = null; ui.keep = true; },
  deltog(el) { const k = el.dataset.k; ui.del = ui.del && ui.del.kind === k ? null : { kind: k, sel: [] }; ui.keep = true; },
  delpick(el) { const s = ui.del.sel, i = s.indexOf(el.dataset.v); if (i < 0) s.push(el.dataset.v); else s.splice(i, 1); ui.keep = true; },
  delgo() {
    const k = ui.del.kind, sel = ui.del.sel.slice(), bad = [], done = []; ui.keep = true;
    sel.forEach((v) => {
      if (k === 'markdef') { const d = S.markDefs.find((x) => x.id === v); if (!d) return; const n = S.marks.filter((m) => m.kind === v).length; if (n) return bad.push('「' + d.label + '」は地図に' + n + '個あります'); if (S.markDefs.length < 2) return bad.push('「' + d.label + '」は最後の1つなので消せません'); S.markDefs = S.markDefs.filter((x) => x !== d); done.push(d.label); log('地図記号の種類「' + d.label + '」を消した'); }
      if (k === 'type') { const d = S.types.find((x) => x.id === v); if (!d) return; const n = S.traps.filter((t) => t.type === v && !t.gone).length; if (n) return bad.push('「' + d.label + '」の罠が' + n + '基あります'); if (S.types.length < 2) return bad.push('「' + d.label + '」は最後の1つなので消せません'); S.types = S.types.filter((x) => x !== d); done.push(d.label); log('罠の種類「' + d.label + '」を消した'); }
      if (k === 'trap') { const t = S.traps.find((x) => x.id === v); if (!t) return; if (!canDelTrap(t)) return bad.push('「' + t.name + '」は置いた人（' + t.by + '）か代表・副代表だけが消せます'); dropTraps([v]); done.push(t.name); }
      if (k === 'route') { const r = S.routes.find((x) => x.id === v); if (!r) return; S.routes = S.routes.filter((x) => x !== r); done.push('道筋'); log('歩く道筋を消した'); }
      if (k === 'list') { const l = S.lists.find((x) => x.id === v); if (!l || ['todo', 'shop', 'fb'].includes(v)) return; S.lists = S.lists.filter((x) => x !== l); if (ui.list === v) ui.list = 'todo'; done.push(l.name); log('リスト「' + l.name + '」を消した'); }
    });
    ui.del = null;
    if (bad.length) return fail((done.length ? done.length + '件を消しました。' : '') + '消せなかったもの：' + bad.join('、'));
    toast(done.length + '件を消しました');
  },
  delx(el) {
    const k = el.dataset.k, v = el.dataset.v, key = k + ':' + v; ui.keep = true;
    const stop = (m) => { ui.delq = null; fail(m); };
    if (k === 'markdef') { const n = S.marks.filter((m) => m.kind === v).length; if (n) return stop('この種類の記号が地図に' + n + '個あります。先に記号を消すか、種類を変えてください'); if (S.markDefs.length < 2) return stop('最後の1つは消せません'); }
    if (k === 'type') { const n = S.traps.filter((t) => t.type === v && !t.gone).length; if (n) return stop('この種類の罠が' + n + '基あります。先に罠の種類を変えてください'); if (S.types.length < 2) return stop('最後の1つは消せません'); }
    if (k === 'role') { const n = S.members.filter((m) => m.role === v).length; if (v === '代表') return stop('代表は消せません'); if (n) return stop('この役職の人が' + n + '人います。先に役職を外してください'); }
    if (ui.delq !== key) { ui.delq = key; return; }
    ui.delq = null;
    if (k === 'markdef') { const d = S.markDefs.find((x) => x.id === v); S.markDefs = S.markDefs.filter((x) => x !== d); log('地図記号の種類「' + d.label + '」を消した'); }
    else if (k === 'type') { const d = S.types.find((x) => x.id === v); S.types = S.types.filter((x) => x !== d); log('罠の種類「' + d.label + '」を消した'); }
    else if (k === 'role') { S.roles = S.roles.filter((r) => r !== v); S.leadRoles = S.leadRoles.filter((r) => r !== v); log('役職「' + v + '」を消した'); }
    else if (k === 'list') { const l = S.lists.find((x) => x.id === v); S.lists = S.lists.filter((x) => x !== l); if (ui.list === v) ui.list = 'todo'; log('リスト「' + l.name + '」を消した'); }
    else if (k === 'done') { const l = S.lists.find((x) => x.id === v), n = l.items.filter((i) => i.done).length; l.items = l.items.filter((i) => !i.done); log('リスト「' + l.name + '」の完了した' + n + '件を消した'); }
    toast('消しました');
  },
  hunt() { ui.hunt = !ui.hunt; ui.toast = ''; if (ui.hunt && map && !map.getBounds().intersects([[34.88, 139.72], [36.12, 140.90]])) toast('ハンターマップは千葉県の分だけ入っています'); },
  setg(el) { ui.setg = ui.setg === el.dataset.v || (ui.setg === undefined && el.dataset.v === 'acct') ? '' : el.dataset.v; },
  savelinks() { const a = val('lksheet'), b = val('lkdoc'), ok = (u) => !u || /^https:\/\/(docs|drive)\.google\.com\//.test(u); if (!ok(a) || !ok(b)) return fail('https://docs.google.com/ で始まるURLを入れてください'); S.links = { sheet: a, doc: b }; log('スプレッドシート・ドキュメントのリンクを変更'); toast('リンクを保存しました'); },
  headoff() { headHide = true; ui.keep = true; drawHere(); },
  headon() { ui.keep = true; headHide = false; if (HEAD != null) { drawHere(); return; } headStart(true); toast('方位を調べています…'); setTimeout(() => { if (HEAD == null && !(ui.sheet && ui.sheet.k === 'info')) { toast('方位を受け取れませんでした。スマホを少し動かしてから、もう一度押してください'); } else if (HEAD != null) { ui.toast = ''; render(); } }, 3000); },
  more() { ui.toast = ''; ui.place = null; ui.sheet = ui.sheet && ui.sheet.k === 'more' ? null : { k: 'more' }; },
  geo() { ui.toast = ''; ui.sheet = ui.sheet && ui.sheet.k === 'geo' ? null : { k: 'geo' }; },
  fold(el) { const s = ui.sheet; if (!s) return; s.open = s.open === el.dataset.v ? null : el.dataset.v; ui.del = null; ui.delq = null; ui.keep = true; },
  mshape(el) { const m = S.marks.find((x) => x.id === el.dataset.id); if (!m) return; m.shape = el.dataset.v; ui.keep = true; log('目印の記号の形を変更'); },
  solo() { try { if (SOLO) localStorage.removeItem('hc-solo'); else { localStorage.setItem('hc-solo', '1'); if (S.me) localStorage.setItem('hc-solo-nick', S.me); } } catch (e) { return fail('このブラウザでは切り替えられません'); } save(); location.reload(); },
  drv() { ui.toast = ''; ui.sheet = ui.sheet && ui.sheet.k === 'drv' ? null : { k: 'drv' }; },
  drvnew() { const n = val('drvname'), dt = val('drvdate') || D(0); if (!n) return fail('計画の名前を入れてください'); const id = uid(); S.drives.push({ id: id, name: n, date: dt, by: S.me, pts: [], lines: [] }); drvSet(id); ui.sheet = { k: 'drv', open: 'put' }; log('巻狩りの計画「' + n + '」を作成'); toast('計画を作りました。足跡やタツを置いていきましょう'); },
  drvopen(el) { drvSet(el.dataset.v); ui.sheet = { k: 'drv' }; const d = drvCur(), ps = d ? d.pts.map((p) => [p.lat, p.lon]).concat(...d.lines.map((l) => l.pts)) : []; if (map && ps.length) map.fitBounds(ps, { padding: [60, 60], maxZoom: 16 }); },
  drvclose() { drvSet(''); ui.sheet = { k: 'drv' }; },
  drvdel() { const d = drvCur(); if (!d) return; if (ui.delq !== 'drv:' + d.id) { ui.delq = 'drv:' + d.id; return; } ui.delq = null; S.drives = S.drives.filter((x) => x !== d); drvSet(''); ui.sheet = { k: 'drv' }; log('巻狩りの計画「' + d.name + '」を削除'); toast('計画を削除しました'); },
  dvmultidone() { const n = (ui.place && ui.place.n) || 0; ui.place = null; ui.sheet = { k: 'drv', open: 'tatsu' }; toast(n ? 'タツを ' + n + 'か所 置きました。立つ人は、下の一覧で決められます' : 'タツは置きませんでした'); },
  dvmove(el) { const d = drvCur(), q = d && d.pts.find((x) => x.id === el.dataset.v); if (!q) return; ui.place = { drv: q.k, mv: q.id }; if (map) map.setView([q.lat, q.lon], Math.max(map.getZoom(), ZT), { animate: false }); ui.sheet = { k: 'how', pl: ui.place }; },
  dvput(el) { ui.place = { drv: el.dataset.v, who: el.dataset.v === 'tatsu' ? val('dvnewwho') : '', multi: el.dataset.m === '1' }; ui.toast = ''; ui.sheet = { k: 'how', pl: ui.place }; },
  dropdrv(el) { const s = ui.sheet; if (!s || s.k !== 'drop') return; ui.sheet = { k: 'drvpt', nw: el.dataset.v, lat: s.lat, lon: s.lon }; },
  dvrec() { const d = drvCur(); if (!d) return;
    if (DVREC) { const r = DVREC, dv = S.drives.find((x) => x.id === r.id); DVREC = null; dvRecSave(); dvRecDraw(); if (dv && r.pts.length >= 2) { const st = Math.ceil(r.pts.length / 300); dv.lines.push({ id: uid(), k: 'walk', pts: r.pts.filter((p, i) => i % st === 0 || i === r.pts.length - 1), by: S.me }); log('巻狩りの計画「' + dv.name + '」に、見切りで歩いた道を追加'); toast('歩いた道を保存しました'); } else toast('動いた記録がなかったので、保存しませんでした'); ui.keep = true; return; }
    DVREC = { id: d.id, pts: [] }; dvRecSave(); ui.sheet = null; if (!here) act.here(); else dvRecFix(); toast('歩いた道の記録を始めました。止めるときは「巻狩り編集」から'); },
  dvlredo(el) { const d = drvCur(), l = d && d.lines.find((x) => x.id === el.dataset.v); if (!l) return; act.dvline({ dataset: { v: l.k } }); ui.redo = l.id; toast('新しい線を指でなぞって描き、「完了」を押します。前の線は、完了を押すまで残ります'); },
  dvline(el) { ui.redo = null; ui.rkind = el.dataset.v; ui.place = 'route'; ui.rpts = []; ui.rstk = []; ui.rbrk = []; ui.free = true; ui.sheet = null; toast(dvL(ui.rkind)[1] + '：指でなぞって描き、「完了」を押します'); },
  dvq(el) { const s = ui.sheet; s.note = el.dataset.v; const w = document.getElementById('dvwho'); if (w) s.who = w.value; },
  dvsave(el) { const s = ui.sheet, d = drvCur(); if (!d) return; const next = el && el.dataset && el.dataset.next === '1' && !s.p; const w = document.getElementById('dvwho'), note = val('dvnote'); let p = s.p && d.pts.find((x) => x.id === s.p); if (!p) { p = { id: uid(), k: s.nw, lat: s.lat, lon: s.lon, by: S.me }; d.pts.push(p); log('巻狩りの計画「' + d.name + '」に' + dvP(p.k)[1] + 'を追加'); } p.note = note; if (w) p.who = val('dvwho2') || w.value; ui.sheet = null; if (next) { ui.place = { drv: p.k, who: '' }; toast(dvName(d, p) + ' を置きました。次のタツの場所に＋を合わせてください'); } else if (!s.p && p.k === 'tatsu') { ui.sheet = { k: 'drv', open: 'tatsu' }; toast(dvName(d, p) + ' を置きました'); } else toast(dvName(d, p) + ' を保存しました'); },
  dvpdel(el) { const d = drvCur(); if (!d) return; if (ui.delq !== 'dvp:' + el.dataset.v) { ui.delq = 'dvp:' + el.dataset.v; return; } ui.delq = null; d.pts = d.pts.filter((x) => x.id !== el.dataset.v); ui.sheet = null; toast('地点を消しました'); },
  dvldel(el) { const d = drvCur(); if (!d) return; if (ui.delq !== 'dvl:' + el.dataset.v) { ui.delq = 'dvl:' + el.dataset.v; return; } ui.delq = null; d.lines = d.lines.filter((x) => x.id !== el.dataset.v); ui.sheet = null; toast('線を消しました'); },
  dvlq(el) { const d = drvCur(), l = d && d.lines.find((x) => x.id === el.dataset.id); if (!l) return; l.note = l.note === el.dataset.v ? '' : el.dataset.v; ui.keep = true; },
  dvlopen(el) { const d = drvCur(), l = d && d.lines.find((x) => x.id === el.dataset.v); if (!l) return; if (map && l.pts.length) map.fitBounds(L.latLngBounds(l.pts).pad(0.3), { animate: false, maxZoom: 17 }); ui.sheet = { k: 'drvln', l: l.id }; },
  dvgo(el) { const d = drvCur(), p = d && d.pts.find((x) => x.id === el.dataset.v); if (!p) return; if (map) map.setView([p.lat, p.lon], Math.max(map.getZoom(), 16), { animate: false }); ui.sheet = { k: 'drvpt', p: p.id }; },
  dvgpx(el) { const d = drvCur(); if (!d) return; if (!d.pts.length && !d.lines.length) return fail('まだ何も置かれていません'); const f = el.dataset.v === 'kml' ? 'kml' : 'gpx'; shareText(drvFile(d, f), 'makigari-' + d.date + '.' + f, f === 'kml' ? ['application/vnd.google-earth.kml+xml', 'application/xml', 'text/xml', 'application/octet-stream'] : ['application/gpx+xml', 'application/xml', 'text/xml', 'application/octet-stream']); },
  gpxpick() { ui.keep = true; gpxPick(); },
  trapcol(el) { const t = S.traps.find((x) => x.id === el.dataset.id); if (!t) return; t.color = el.dataset.v; ui.keep = true; log('罠「' + t.name + '」の色を変更'); },
  tshape(el) { const t = S.traps.find((x) => x.id === el.dataset.id); if (!t) return; t.shape = el.dataset.v; ui.keep = true; log('罠「' + t.name + '」の記号の形を変更'); },
  ntcol(el) { act.newshape(el, 'col'); },
  newshape(el, key) { const s = ui.sheet; if (!s) return; const keep = { tarea: val('tarea'), tareanew: val('tareanew'), ttype: val('ttype'), tnote: val('tnote') }; s[key === 'col' ? 'col' : 'shape'] = el.dataset.v; s.newa = keep.tarea === '__new'; ui.keep = true; setTimeout(() => { ['tareanew', 'ttype', 'tnote'].forEach((k) => { const e = document.getElementById(k); if (e && keep[k]) e.value = keep[k]; }); const a = document.getElementById('tarea'); if (a && keep.tarea) a.value = keep.tarea; }, 0); },
  shape(el) { const d = (el.dataset.k === 'type' ? S.types : S.markDefs).find((x) => x.id === el.dataset.id); if (!d || d.shape === el.dataset.v) return; d.shape = el.dataset.v; ui.keep = true; log('「' + d.label + '」の記号の形を変更'); },
  dropgo(el) { const s = ui.sheet; if (!s || s.k !== 'drop') return; ui.sheet = el.dataset.v ? { k: 'newmark', kind: el.dataset.v, lat: s.lat, lon: s.lon } : { k: 'newtrap', lat: s.lat, lon: s.lon }; },
  untrash(el) { const t = restoreTrap(el.dataset.v); if (!t) return fail('戻せませんでした'); toast('罠「' + t.name + '」を戻しました。現地の状態も確かめてください'); },
  hist(el) { ui.sheet = { k: 'hist', t: el.dataset.t, f: false }; }, histf() { ui.sheet.f = !ui.sheet.f; },
  aimok() { if (!map) return; if (map.getZoom() < ZT) return fail('もう少し地図を拡大してから決めてください'); map.fire('click', { latlng: map.getCenter() }); },
  huntop(el) { try { localStorage.setItem('hc-huntop', el.dataset.v); } catch (e) { /* 保存できない環境 */ } drawHunt(); },
  copyll(el) { const v = el.dataset.v, ok = () => { toast('座標をコピーしました'); render(); }; try { navigator.clipboard.writeText(v).then(ok, () => { ui.sheet = { k: 'text', t: v }; render(); }); } catch (e) { ui.sheet = { k: 'text', t: v }; } },
  jimp() { ui.sheet = { k: 'jimp', step: 1 }; ui.toast = ''; },
  jread() { joinRead(val('jtxt')); },
  jgo() {
    const k = ui.sheet; let cells = 0, ppl = 0;
    k.people.forEach((p, i) => { const nick = val('jm_' + i); if (!nick || !member(nick)) return; let any = 0; p.dates.filter(inSeason).forEach((d) => { const j = S.join[d] = S.join[d] || {}; if (!j[nick]) { j[nick] = true; cells++; } any++; }); if (any) ppl++; });
    if (!ppl) return fail('だれも選ばれていません。右の欄でニックネームを選んでください');
    log('スプレッドシートから参加表を取り込み（' + ppl + '人・' + cells + 'マス）'); ui.sheet = null; ui.jall = true; toast('参加表に入れました：' + ppl + '人、新しく ' + cells + ' マス');
  },
  howtap() { ui.sheet = null; if (map && map.getZoom() < ZT) toast('地図を拡大してから、置く場所をタップしてください'); },
  howhere() { if (ui.place && ui.place.drv) { ui.sheet = null; return act.dvhere(); } if (here) return ui.place === 'trap' ? act.placehere() : ui.place.move ? act.movehere() : act.markhere(); ui.sheet = null; startHere(); toast('現在地が出たら、上の「現在地に置く」を押してください'); },
  howfind() { ui.sheet = { k: 'find', pl: ui.sheet.pl, res: [] }; },
  addmark2() { const n = val('newmark2'); if (!n) return fail('新しい種類の名前を書いてください（例：水場）'); let d = S.markDefs.find((x) => norm(x.label) === norm(n)); if (!d) { d = { id: uid(), label: n, ch: n.slice(0, 1) }; S.markDefs.push(d); log('地図記号「' + n + '」を追加'); } (ui.sheet && ui.sheet.k === 'drop' ? act.dropgo : act.markplace)({ dataset: { v: d.id } }); },
  addmarkdef() { const n = val('newmarkdef'); if (!n) return; S.markDefs.push({ id: uid(), label: n, ch: n.slice(0, 1) }); log('地図記号「' + n + '」を追加'); },
  savemark() { const k = ui.sheet; S.marks.push({ id: uid(), kind: k.kind, lat: k.lat, lon: k.lon, note: val('mnote'), color: ui.mcol || '', by: S.me }); if (val('marea')) S.marks[S.marks.length - 1].area = val('marea'); ui.mcol = ''; log(markDef(k.kind).label + 'の記号を追加'); ui.sheet = null; },
  delmark(el) { S.marks = S.marks.filter((m) => m.id !== el.dataset.v); log('地図記号を消した'); ui.sheet = null; },
  routestart() { ui.rkind = ''; ui.place = 'route'; ui.rpts = []; ui.rstk = []; ui.rbrk = []; ui.free = true; ui.sheet = null; toast('指でなぞると線が引けます。地図を動かすときは「地図を動かす」を押すか、2本指で操作します'); },
  routeundo() { if (ui.rstk.length) ui.rpts.length = ui.rstk.pop(); else ui.rpts.pop(); ui.rbrk = (ui.rbrk || []).filter((i) => i < ui.rpts.length); },
  routemode() { ui.free = !ui.free; },
  routedone() { if (ui.rpts.length < 2) return fail(ui.free ? '指でなぞって線を描いてください' : '2点以上タップしてください');
    const thin = (a) => { const st = Math.ceil(a.length / 300); return a.filter((p, i) => i % st === 0 || i === a.length - 1); }, segs = rSegs().filter((a) => a.length >= 2).map(thin), dv = ui.rkind && drvCur(); if (!segs.length) return fail('線が短すぎます。もう少し長くなぞってください');
    const old = dv && ui.redo && dv.lines.find((x) => x.id === ui.redo && x.k === ui.rkind); ui.redo = null;
    if (old) { old.pts = segs[0]; segs.slice(1).forEach((pts) => dv.lines.push({ id: uid(), k: old.k, pts: pts, by: S.me, note: old.note })); log('巻狩りの計画「' + dv.name + '」の線を描き直した'); ui.sheet = { k: 'drvln', l: old.id }; toast('線を描き直しました'); }
    else if (dv) { segs.forEach((pts) => dv.lines.push({ id: uid(), k: ui.rkind, pts: pts, by: S.me })); log('巻狩りの計画「' + dv.name + '」に線を追加'); ui.sheet = ui.rkind === 'ashil' && segs.length === 1 ? { k: 'drvln', l: dv.lines[dv.lines.length - 1].id } : { k: 'drv', open: ui.rkind === 'walk' || ui.rkind === 'ashil' ? 'ashi' : 'line' }; if (segs.length > 1) toast(segs.length + '本の線として保存しました'); }
    else { segs.forEach((pts) => S.routes.push({ id: uid(), name: '', by: S.me, pts: pts })); log('歩く道筋を追加'); }
    ui.rkind = ''; ui.place = null; ui.rpts = []; ui.rstk = []; ui.rbrk = []; },
  undo() { if (!UNDO) return; Object.keys(UNDO.ch).forEach((k) => { S[k] = UNDO.ch[k] === undefined ? undefined : JSON.parse(UNDO.ch[k]); }); UNDO = null; clearTimeout(undoTimer); log('消したものを元に戻した'); toast('元に戻しました'); },
  delroute(el) { S.routes = S.routes.filter((r) => r.id !== el.dataset.v); log('歩く道筋を消した'); ui.sheet = null; },
  placecancel() { ui.rkind = ''; ui.place = null; ui.rpts = []; ui.rstk = []; ui.rbrk = []; },
  fitall() { ui.sheet = null; ui.pin = null; ui.trap = null; if (map) fitAll(); },
  markhere() { if (!here) return; accWarn(); ui.sheet = { k: 'newmark', kind: ui.place.mark, lat: +here.lat.toFixed(6), lon: +here.lon.toFixed(6) }; ui.place = null; },
  placehere() { if (!here) return; accWarn(); ui.sheet = { k: 'newtrap', lat: +here.lat.toFixed(6), lon: +here.lon.toFixed(6) }; ui.place = null; },
  offtog() { ui.off = !ui.off; },
  gopen(el) { const cur = ui.gopen === undefined ? (() => { const A = S.assign[D(0)], g = A && A.groups.find((x) => x.members.includes(S.me)); return g ? D(0) + '/' + g.id : ''; })() : ui.gopen; ui.gopen = cur === el.dataset.v ? '' : el.dataset.v; },
  gck(el) { const A = S.assign[el.dataset.d], g = A && A.groups.find((x) => x.id === el.dataset.g), k = el.dataset.v; if (!g) return; if (!g.members.includes(S.me) && !isLead()) return fail('チェックできるのは、その組の人と、代表・副代表です');
    if (k.indexOf('a:') === 0) { const ts = liveTraps(k.slice(2)); if (ts.length && ts.every((t) => (S.checks[t.id] || {})[el.dataset.d])) return fail('この罠場は、全部の罠が見回り済みです'); }
    g.ck = g.ck || {}; if (g.ck[k]) delete g.ck[k]; else g.ck[k] = S.me; },
  savemap() { saveChiba(); }, savestop() { mapSaving = false; },
  seasonuse(el) { const x = (S.seasons || []).find((y) => y.name === el.dataset.v); if (!x || !isRep() || x.name === S.season.name) return; S.season = { name: x.name, start: x.start, end: x.end }; ui.delq = null; log('猟期を「' + x.name + '」に切り替え'); toast('猟期を「' + x.name + '」に切り替えました'); },
  seasondel(el) { const n = el.dataset.v; if (!isRep() || n === S.season.name) return; if (ui.delq !== 'sn:' + n) { ui.delq = 'sn:' + n; return; } ui.delq = null; S.seasons = S.seasons.filter((y) => y.name !== n); log('猟期「' + n + '」を一覧から削除'); },
  saveseason() { if (!isRep()) return fail('猟期を変えられるのは、代表とアドミンだけです'); const a = val('ps'), b = val('pe'), n = val('pn') || S.season.name || '今の猟期'; if (!a || !b || a > b) return fail('開始日と終了日を正しく入れてください'); if (S.season.name !== '今の猟期' && !S.seasons.some((y) => y.name === S.season.name)) S.seasons.push({ name: S.season.name, start: S.season.start, end: S.season.end }); S.season = { name: n, start: a, end: b }; const ex = S.seasons.find((y) => y.name === n); if (ex) { ex.start = a; ex.end = b; } else S.seasons.push({ name: n, start: a, end: b }); log('猟期の期間を ' + md(a) + '〜' + md(b) + ' に変更'); toast('猟期の期間を決めました' + (dayDiff(a, b) > 62 ? '（2か月を超えています）' : '')); },
  hand1() { if (!val('handto')) return; const c = document.getElementById('handadm'); ui.handadm = !!(c && c.checked); ui.handover = val('handto'); }, hand0() { ui.handover = false; },
  hand2() { if (!isRep()) return fail('代表かアドミンだけができます'); const to = member(ui.handover); if (!to) return; const adm = isAdmin(); S.members.forEach((m) => { if (m.role === '代表') m.role = ''; }); if (!adm) member(S.me).role = ui.handadm ? ADMIN : ''; to.role = '代表'; log('代表を ' + to.name + ' に引き継いだ' + (!adm && ui.handadm ? '（' + S.me + ' はアドミンに）' : '')); ui.handover = false; toast('代表を ' + to.name + ' に引き継ぎました' + (!adm && ui.handadm ? '。あなたはアドミンです' : '')); ui.handadm = false; },
  filt() { ui.toast = ''; ui.sheet = ui.sheet && ui.sheet.k === 'filt' ? null : { k: 'filt' }; },
  filtt(el) { const k = el.dataset.v; HIDE = shown(k) ? HIDE.concat([k]) : HIDE.filter((x) => x !== k); hideSave(); },
  filta(el) { HIDE = el.dataset.v === '1' ? [] : filtKeys().map((k) => k[0]); hideSave(); },
  mkrename2(el) { const d = S.markDefs.find((x) => x.id === el.dataset.v), n = val('mkn_' + el.dataset.v); if (!d) return; ui.keep = true; if (!n) return fail('新しい名前を入れてください'); if (n === d.label) return; if (S.markDefs.some((x) => x !== d && norm(x.label) === norm(n))) return fail('その名前の種類は、すでにあります'); log('記号の種類「' + d.label + '」を「' + n + '」に変更'); if (d.ch === d.label.slice(0, 1)) d.ch = n.slice(0, 1); d.label = n; ui.keep = false; toast('種類の名前を「' + n + '」に変えました'); },
  mkrename(el) { const m = S.marks.find((x) => x.id === el.dataset.v), d = m && S.markDefs.find((x) => x.id === m.kind), n = val('mkname'); if (!d) return; if (!n) return fail('新しい名前を入れてください'); if (n !== d.label) { if (S.markDefs.some((x) => x !== d && norm(x.label) === norm(n))) return fail('その名前の種類は、すでにあります'); log('記号の種類「' + d.label + '」を「' + n + '」に変更'); d.label = n; toast('種類の名前を「' + n + '」に書き換えました'); } ui.sheet.ren = false; },
  base() { ui.toast = ''; ui.sheet = { k: 'base' }; },
  shade() { try { localStorage.setItem('hc-shade', shadeOn() ? '0' : '1'); } catch (e) { /* 保存できない環境 */ } setBase(); ui.keep = true; },
  trapown() { const t = S.traps.find((x) => x.id === ui.sheet.t); if (!t) return; const v = val('town').slice(0, 16); if (v && S.traps.some((x) => x !== t && !x.gone && norm(x.name) === norm(v))) return fail('同じ名前の罠があります。別の名前にしてください'); const old = t.name; if (v) t.own = v; else delete t.own; fixNames(); ui.keep = false; log('罠「' + old + '」の名前を「' + t.name + '」に変更'); toast('名前を「' + t.name + '」にしました'); },
  bait() { const t = S.traps.find((x) => x.id === ui.sheet.t); if (!t) return; t.bait = t.bait ? 0 : 1; ui.keep = true; log('罠「' + t.name + '」：' + (t.bait ? 'エサをまいている' : 'エサをまいていない')); },
  bare() { ui.bare = !ui.bare; ui.sheet = null; ui.toast = ''; },
  trap2mark() { const k = ui.sheet; if (!k || k.k !== 'newtrap') return; ui.sheet = { k: 'drop', lat: k.lat, lon: k.lon, open: 'mark' }; },
  baseset(el) { const n = BASES.find((x) => x[0] === el.dataset.v); if (!n) return; try { localStorage.setItem('hc-base', n[0]); } catch (e) { /* 保存できない環境 */ } setBase(); ui.sheet = null; toast('地図を「' + n[1] + '」に切り替えました' + (n[0] !== 'std' && navigator.onLine === false ? '（圏外では、一度見た場所だけ出ます）' : '')); },
  trk() { if (ui.sheet && ui.sheet.k === 'trk') { ui.sheet = null; return; } ui.delq = null; ui.place = null; ui.trap = null; ui.pin = null; ui.sheet = { k: 'trk' }; if (!ui.trkD) ui.trkD = D(0); if (myTg().length && ui.trkShow === undefined) ui.trkShow = true; },
  trkshow() { ui.trkShow = !ui.trkShow; if (ui.trkShow && typeof syncNow === 'function') syncNow(); },
  trkstart() { const g = tgOf(ui.trkG); if (!g || !g.members.includes(S.me)) return; if (!navigator.geolocation) return fail('このスマホでは現在地を取得できません'); ui.trkD = D(0); ui.trkShow = true; trkStart(g.id); log('「' + g.name + '」で位置の共有を始めた'); toast('位置の共有を始めました'); },
  trkstop() { trkStop(); toast('位置の共有を止めました'); },
  trkgo(el) { const p = trkPaths(ui.trkG, ui.trkD)[el.dataset.v]; if (!p || !map) return; ui.trkShow = true; const e = p[p.length - 1]; map.setView([e[0] - 0.0012, e[1]], Math.max(map.getZoom(), 16)); },
  trkdel() { if (ui.delq !== 'trk') { ui.delq = 'trk'; return; } ui.delq = null; const pre = 'tk/' + ui.trkG + '/' + ui.trkD + '/' + S.me + '/'; if (TRK.on === ui.trkG && ui.trkD === D(0)) trkStop(); Object.keys(PH.d).filter((k) => k.indexOf(pre) === 0).forEach((k) => { phPut(k, null); phQueue(k, null); }); trkLast = null; if (typeof syncSoon === 'function') syncSoon(0); toast('この日の自分の記録を消しました'); },
  tgedit(el) { ui.tgEdit = ui.tgEdit === el.dataset.v ? null : el.dataset.v; ui.delq = null; },
  tgsave() { const ms = Array.from(document.querySelectorAll('[data-tg]')).filter((c) => c.checked).map((c) => c.dataset.tg), e = ui.tgEdit && tgOf(ui.tgEdit); if (ms.length < 2) return fail('2人以上を選んでください'); if (e) { e.members = ms; ui.tgEdit = null; log('トラッキングのグループ「' + e.name + '」のメンバーを変更'); toast('メンバーを保存しました'); return; } const n = val('tgname'); if (!n) return fail('グループの名前を入れてください'); if ((S.tgroups || []).some((g) => norm(g.name) === norm(n))) return fail('その名前のグループは、すでにあります'); (S.tgroups = S.tgroups || []).push({ id: uid(), name: n, members: ms, by: S.me }); log('トラッキングのグループ「' + n + '」を作成'); toast('グループ「' + n + '」を作りました'); },
  tgdel(el) { const g = tgOf(el.dataset.v); if (!g) return; if (!(g.by === S.me || isLead())) return fail('作った人か、代表・副代表だけが消せます'); if (ui.delq !== 'tg:' + g.id) { ui.delq = 'tg:' + g.id; return; } ui.delq = null; if (TRK.on === g.id) trkStop(); Object.keys(PH.d).filter((k) => k.indexOf('tk/' + g.id + '/') === 0).forEach((k) => { phPut(k, null); phQueue(k, null); }); S.tgroups = S.tgroups.filter((x) => x !== g); if (ui.tgEdit === g.id) ui.tgEdit = null; log('トラッキングのグループ「' + g.name + '」を削除'); toast('グループを消しました（記録も消えます）'); },
  admon() { if (!isAdmin()) return fail('アドミンだけができます'); const m = member(val('admwho')); if (!m || m.role === '代表') return; m.role = ADMIN; log(m.name + ' をアドミンにした'); toast(m.name + ' をアドミンにしました'); },
  admoff(el) { if (!isAdmin()) return fail('アドミンだけができます'); const m = member(el.dataset.v); if (!m || m.role !== ADMIN) return; if (ui.delq !== 'adm:' + m.name) { ui.delq = 'adm:' + m.name; return; } ui.delq = null; m.role = ''; log(m.name + ' のアドミンを外した'); toast(m.name + ' のアドミンを外しました'); },
  setme() { if (API) return syncRegister(); const n = val('nick'), mail = val('mail'); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fail('メールアドレスを正しく入れてください'); if (!n) return fail('ニックネームを入れてください'); if (S.members.some((m) => norm(m.name) === norm(n))) return fail('その名前はほかの人が使っています。別の名前にしてください'); S.me = n; S.members.unshift({ name: n, role: '', attrs: {}, pending: true }); },
  approveme() { delete member(S.me).pending; (S.join[D(0)] = S.join[D(0)] || {})[S.me] = true; toast('参加が許可されました'); },
  approve(el) { const m = member(el.dataset.n); delete m.pending; log(m.name + ' の参加を許可'); toast(m.name + ' の参加を許可しました'); },
  reject(el) { if (ui.tab === 'home' && ui.delq !== 'rej:' + el.dataset.n) { ui.delq = 'rej:' + el.dataset.n; return; } ui.delq = null; if (typeof syRm === 'function') syRm(el.dataset.n); S.members = S.members.filter((m) => m.name !== el.dataset.n); log(el.dataset.n + ' の参加を断った'); },
  tab(el) { ui.tab = el.dataset.v; if (el.dataset.g) ui.setg = el.dataset.g; ui.sheet = null; ui.place = null; ui.rpts = []; ui.sel = null; ui.trap = null; ui.pin = null; ui.reset = false; ui.handover = false; ui.ns = false; },
  close() { ui.sheet = null; ui.trap = null; ui.pin = null; ui.optEdit = false; ui.optSel = null; },
  tick(el) { const it = S.lists.find((l) => l.id === el.dataset.l).items.find((i) => i.id === el.dataset.i); it.done = !it.done; it.doneBy = it.done ? S.me : ''; },
  additem(el) { const t = val('add_' + el.dataset.l); if (!t) return; const l = S.lists.find((x) => x.id === el.dataset.l); if (l.id === 'fb' && l.items.some((i) => norm(i.text) === norm(t))) return fail('同じ要望がすでにあります。下の一覧で「私も」を押してください'); l.items.push({ id: uid(), text: t, by: S.me, at: D(0), done: false }); },
  fbaddopen(el) { ui.fbAdd = ui.fbAdd === el.dataset.i ? null : el.dataset.i; setTimeout(() => { const i = document.getElementById('fbadd'); if (i) i.focus(); }, 0); },
  fbaddsave(el) { const t = val('fbadd'); if (!t) return fail('追記の内容を書いてください'); const it = S.lists.find((x) => x.id === 'fb').items.find((i) => i.id === el.dataset.i); if (!it) return; it.adds = (it.adds || []).concat([{ t: t.slice(0, 200), by: S.me, at: D(0) }]).slice(-20); ui.fbAdd = null; toast('追記しました'); },
  vote(el) { const it = S.lists.find((x) => x.id === 'fb').items.find((i) => i.id === el.dataset.i); it.votes = it.votes || []; if (it.votes.includes(S.me)) it.votes = it.votes.filter((n) => n !== S.me); else it.votes.push(S.me); },
  list(el) { ui.list = el.dataset.v; },
  addlist() { const n = val('newlist'); if (!n) return; const id = uid(); S.lists.push({ id: id, name: n, items: [] }); ui.list = id; log('リスト「' + n + '」を追加'); },
  cell(el) { ui.sheet = { k: 'cell', t: el.dataset.t, d: el.dataset.d }; },
  opt(el) {
    const o = optOf(el.dataset.v), s = ui.sheet;
    if (!ui.optEdit && !inSeason(s.d)) return fail('猟期の外の日には入力できません');
    if (ui.optEdit) { ui.optSel = ui.optSel === o.id ? null : o.id; ui.delq = null; return; }
    const c = S.checks[s.t] = S.checks[s.t] || {}, prev = c[s.d];
    c[s.d] = { o: o.id, by: S.me, with: companions(s.d), at: Date.now(), hist: prev ? [{ o: prev.o, by: prev.by, with: prev.with, at: prev.at }].concat(prev.hist || []).slice(0, 5) : [] };
    const co = c[s.d].with; ui.sheet = null; if (co.length) toast('同じ組の ' + co.join('、') + ' の分としても記録しました');
  },
  clearcell() { const s = ui.sheet; delete S.checks[s.t][s.d]; ui.sheet = null; },
  who() { ui.sheet = { k: 'who', t: ui.sheet.t, d: ui.sheet.d }; },
  optedit() { ui.optEdit = !ui.optEdit; ui.optSel = null; ui.delq = null; },
  optcol(el) { const o = optOf(ui.optSel); if (!o) return; o.color = el.dataset.v; log('見回りの項目「' + o.label + '」の色を変更'); },
  opthide() { const o = optOf(ui.optSel); if (!o) return; o.hidden = !o.hidden; log('見回りの項目「' + o.label + '」を' + (o.hidden ? '使わないに' : '使うに') + '変更'); },
  optdel() {
    const o = optOf(ui.optSel); if (!o) return;
    if (o.id === 'set') return fail('「設置」は削除できません。「使わないにする」を使ってください');
    if (Object.keys(S.checks).some((t) => Object.keys(S.checks[t]).some((d) => S.checks[t][d] && S.checks[t][d].o === o.id))) return fail('すでに記録で使われているため、削除できません。「使わないにする」を使ってください');
    if (ui.delq !== 'opt:' + o.id) { ui.delq = 'opt:' + o.id; return; }
    ui.delq = null; S.opts = S.opts.filter((x) => x !== o); ui.optSel = null; log('見回りの項目「' + o.label + '」を削除'); toast('削除しました');
  },
  optgrp(el) { const o = optOf(ui.optSel); if (!o) return; o.grp = el.dataset.v; ui.keep = true; },
  addopt() { const n = val('newopt'); if (!n) return; const id = uid(); S.opts.push({ id: id, label: n, color: '#6B716E', kind: 'ok', grp: 'etc' }); ui.optSel = id; log('見回りの項目「' + n + '」を追加'); toast('追加しました。下で色を選べます'); },
  trapinfo(el) { ui.sheet = { k: 'trap', t: el.dataset.t }; },
  tomap(el) { const t = S.traps.find((x) => x.id === el.dataset.t); ui.tab = 'map'; ui.trap = t.id; ui.sheet = { k: 'trap', t: t.id }; ui.goto = { ll: [t.lat, t.lon], z: 17 }; },
  tocheck(el) { ui.tab = 'check'; ui.sheet = { k: 'cell', t: el.dataset.t, d: D(0) }; ui.trap = null; },
  join(el) { if (!inSeason(el.dataset.d)) return fail('猟期の外の日です'); const j = S.join[el.dataset.d] = S.join[el.dataset.d] || {}; j[el.dataset.n] = !j[el.dataset.n]; },
  attr(el) { const m = member(S.me); m.attrs[el.dataset.v] = !m.attrs[el.dataset.v]; },
  fbcopy() { const l = S.lists.find((x) => x.id === 'fb'), t = l.items.map((i) => (i.done ? '[済] ' : '[未] ') + i.text + '（' + i.by + (i.at ? ' ' + md(i.at) : '') + ((i.votes || []).length ? ' ・ 私も' + i.votes.length + '人' : '') + '）').join('\n') || '（要望はまだありません）'; const ok = () => toast('コピーしました。貼り付けて送れます'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => { ok(); render(); }, () => { ui.sheet = { k: 'text', t: t }; render(); }); else ui.sheet = { k: 'text', t: t }; },
  fbopen() { S.fbOpen = Date.now() + 3600 * 1000; log('要望を開発担当に1時間見せる'); toast('1時間だけ開きました'); },
  fbclose() { S.fbOpen = 0; toast('閉じました'); },
  findloc() { ui.toast = ''; ui.sheet = { k: 'find', pl: ui.place, res: [] }; },
  findgo() {
    const s = ui.sheet, q = val('findq'); if (!q) return; s.q = q; s.res = []; s.msg = ''; s.info = ''; s.busy = true;
    const done = (res, msg) => { if (ui.sheet !== s) return; s.busy = false; s.res = res || []; s.msg = s.res.length ? '' : (msg || '見つかりませんでした。書き方を変えて試してください'); if (s.res.length === 1 && s.res[0].exact) return pickLoc(s.res[0]); render(); };
    const c = coordsIn(q);
    if (c) return done([{ title: '指定した場所', lat: c[0], lon: c[1], exact: true }]);
    const u = (q.match(/https?:\/\/\S+/) || [])[0];
    if (u) {
      if (!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|(www\.)?google\.[a-z.]+|maps\.google\.[a-z.]+)([\/?#]|$)/.test(u)) return done([], 'Googleマップのリンクを入れてください');
      if (!API || !SY.token) return done([], 'このリンクからは場所を読み取れませんでした。座標か住所を入れてください');
      api({ a: 'resolve', token: SY.token, url: u }).then((r) => {
        if (r.err && /permission|権限|UrlFetch|Authoriz|承認/i.test(r.err)) return done([], 'リンクを調べる許可が、スプレッドシート側のスクリプトにまだ出ていません。\n\n代表の方へ：スクリプトの編集画面で allowLinks を選んで「実行」を押し、出てきた画面で許可してください。\n\n（' + String(r.err).slice(0, 120) + '）');
        if (r.err === 'auth') return done([], 'ログインし直してから、もう一度試してください');
        if (r.err === 'Googleマップのリンクではありません') return done([], 'このリンクを読むには、スプレッドシート側のスクリプトの更新が必要です（代表に伝えてください）。\n\n今すぐ使う方法：Googleマップで場所を長押し → 出てきた数字（座標）をコピー → 貼り付けます。');
        if (r.err && r.err !== '不明な操作です') return done([], 'リンクを調べられませんでした（' + String(r.err).slice(0, 80) + '）。座標か住所を入れてください');
        const k = coordsIn(r.url || '');   // ページの中身から拾った座標は見る人の地域になることがあるので使わない
        const words = k ? [] : placeWords(r.url || '');
        if (words.length) { s.info = 'このリンクには座標が入っていなかったので、リンクの中の名前・住所（' + words[0].slice(0, 30) + '）から候補を出しました。合うものを選んでください。'; return gsiSearch(words).then((res) => done(res, 'リンクの中の住所（' + words[0].slice(0, 30) + '）では見つかりませんでした。Googleマップで場所を長押しして出る数字（座標）をコピーして、貼り付けてください')); }
        done(k ? [{ title: 'Googleマップの場所', lat: +k[0], lon: +k[1], exact: true }] : [], r.err === '不明な操作です' ? 'このリンク（短い形）は、まだ読み取れません。スプレッドシート側のスクリプトの更新が必要です。\n\n今すぐ使う方法：Googleマップで場所を長押し → 画面に出る数字（例：35.2075, 140.0325）をタップしてコピー → ここに貼り付けます。' : 'このリンクからは場所を読み取れませんでした（転送先：' + String(r.url || 'なし').replace(/^https?:\/\//, '').slice(0, 60) + '）。座標か住所を入れてください'); }).catch(() => done([], '電波のよい所でもう一度試してください'));
      return;
    }
    gsiSearch([q]).then((res) => done(res)).catch(() => done([], '検索できませんでした。電波のよい所でもう一度試してください'));
  },
  findpaste() { const s = ui.sheet; if (!navigator.clipboard || !navigator.clipboard.readText) return fail('この端末では自動で貼り付けられません。欄を長押しして「貼り付け」を選んでください'); navigator.clipboard.readText().then((t) => { if (ui.sheet !== s) return; t = (t || '').trim(); if (!t) { ui.keep = true; toast('コピーされたものがありません'); render(); return; } s.q = t; render(); act.findgo(); }, () => { ui.keep = true; toast('貼り付けが許可されませんでした。欄を長押しして「貼り付け」を選んでください'); render(); }); },
  findpick(el) { pickLoc(ui.sheet.res[+el.dataset.i]); },
  gpxout(el) {
    const fmt = (el && el.dataset.v) || 'gpx', x = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const one = el && el.dataset.one, traps = S.traps.filter((t) => (one ? t.id === one : !t.gone && t.lat)), MK = S.marks.filter((m) => !one || m.id === one), RT = one ? [] : S.routes, areaName = (t) => (S.areas.find((a) => a.id === t.area) || {}).name || '', typeName = (t) => (S.types.find((k) => k.id === t.type) || {}).label || '', defName = (m) => (S.markDefs.find((k) => k.id === m.kind) || { label: '記号' }).label;
    let g, mimes;
    if (fmt === 'csv') {
      const q = (v) => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
      g = '\ufeff' + [['区分', '名前', '罠場', '種類', '緯度', '経度', 'メモ', '設置日', '登録した人']].concat(traps.map((t) => ['罠', t.name, areaName(t), typeName(t), t.lat, t.lon, t.note || '', t.date || '', t.by || '']), MK.map((m) => ['目印', m.note || defName(m), '', defName(m), m.lat, m.lon, m.note || '', '', m.by || ''])).map((r) => r.map(q).join(',')).join('\r\n') + '\r\n';
      mimes = ['text/csv', 'text/plain'];
    } else if (fmt === 'kml') {
      const pm = (lat, lon, name, desc) => '<Placemark><name>' + x(name) + '</name>' + (desc ? '<description>' + x(desc) + '</description>' : '') + '<Point><coordinates>' + lon + ',' + lat + ',0</coordinates></Point></Placemark>';
      g = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>wana</name>\n' + traps.map((t) => pm(t.lat, t.lon, t.name, '罠 ' + typeName(t) + (t.note ? ' ' + t.note : ''))).concat(MK.map((m) => pm(m.lat, m.lon, m.note || defName(m), defName(m))), RT.map((r) => '<Placemark><name>' + x(r.name || '道筋') + '</name><LineString><coordinates>' + r.pts.map((p) => p[1] + ',' + p[0] + ',0').join(' ') + '</coordinates></LineString></Placemark>')).join('\n') + '\n</Document></kml>\n';
      mimes = ['application/vnd.google-earth.kml+xml', 'application/xml', 'text/xml', 'application/octet-stream'];
    } else {
      const w = (lat, lon, name, desc) => '<wpt lat="' + lat + '" lon="' + lon + '"><name>' + x(name) + '</name>' + (desc ? '<desc>' + x(desc) + '</desc>' : '') + '</wpt>';
      g = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="hunting-circle-app" xmlns="http://www.topografix.com/GPX/1/1">\n' +
        traps.map((t) => w(t.lat, t.lon, t.name, '罠 ' + typeName(t) + (t.note ? ' ' + t.note : ''))).concat(MK.map((m) => w(m.lat, m.lon, m.note || defName(m), defName(m)))).join('\n') + '\n' +
        RT.map((r) => '<trk><name>' + x(r.name || '道筋') + '</name><trkseg>' + r.pts.map((p) => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"/>').join('') + '</trkseg></trk>').join('\n') + '\n</gpx>\n';
      mimes = ['application/gpx+xml', 'application/xml', 'text/xml', 'application/octet-stream'];
    }
    const name = (one ? 'point-' + String((traps[0] || {}).name || (MK[0] && (MK[0].note || defName(MK[0]))) || 'p').replace(/[\\/:*?"<>| ]/g, '_') : 'wana-' + D(0)) + '.' + fmt, dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([g], { type: mimes[0] })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); render(); };
    if (fmt === 'csv') { ui.sheet = null; toast('CSVファイルを保存しました（罠 ' + traps.length + '件・目印 ' + MK.length + '件）'); return dl(); }
    try {
      const f = mimes.map((t) => new File([g], name, { type: t })).find((x) => navigator.canShare && navigator.canShare({ files: [x] }));
      if (f) { navigator.share({ files: [f], title: name }).then(() => {}, (e) => { if (e && e.name !== 'AbortError') dl(); }); return; }
    } catch (e) { /* 共有できない端末は保存する */ }
    ui.sheet = { k: 'info', t: 'ファイルを保存しました', b: 'このブラウザからは、ジオグラフィカへ直接渡せませんでした。保存した「' + name + '」を、次のどちらかで開いてください。\n\n・画面に出る「ダウンロード完了」の通知をタップし、開くアプリにジオグラフィカを選ぶ\n・「ファイル」アプリでこのファイルを長押しし、「共有」からジオグラフィカを選ぶ' };
    dl();
  },
  impgo(el) {
    const k = ui.sheet, as = el.dataset.v; if (!k || k.k !== 'imp') return;
    const addMark = (p, kind) => S.marks.push({ id: uid(), kind: kind, lat: p.lat, lon: p.lon, note: (p.note || '').slice(0, 20), color: '', by: S.me }); let nt = 0, nm = 0;
    if (as === 'trap') {
      const an = val('impareanew'), type = val('imptype'), repl = !!k.rep && ['代表', '副代表', ADMIN].includes(myRole()); let sel = val('imparea'); const auto = sel === '__auto' && !an; if (auto) sel = '';
      if (repl) { k.pts = (k.all || k.pts).filter((p) => p.kd !== '目印'); k.routes = []; k.skip = 0; if (!k.pts.length) return fail('このファイルに罠がありません'); }
      if (!auto && !an && !sel && k.pts.some((p) => !p.area && p.kd !== '目印')) return fail('罠場を選ぶか、新しい罠場の名前を入れてください');
      if (repl) { const n0 = S.traps.length; dropTraps(S.traps.map((t) => t.id)); log('罠 ' + n0 + ' 基を、ファイルの内容に置き換えるため削除'); }
      // 自動：近いもの（およそ600m以内）を同じ罠場にまとめ、名前は最初の罠の名前から付ける
      if (auto) { const cl = []; k.pts.filter((p) => p.kd !== '目印' && !p.area).forEach((p) => { let c = cl.find((x) => Math.abs(x.lat - p.lat) < 0.0055 && Math.abs(x.lon - p.lon) < 0.0066); if (!c) { let nm = (p.note || '罠場').split('：')[0].replace(/[\s　]*[0-9０-９]+$/, '').slice(0, 10) || '罠場', i = 2; const base = nm; while (cl.some((x) => x.name === nm)) nm = base.slice(0, 8) + i++; c = { lat: p.lat, lon: p.lon, name: nm }; cl.push(c); } p.area = c.name; }); }
      const areaFor = (nm, p) => { const ex = liveAreas().find((a) => norm(a.name) === norm(nm)); if (ex) return ex.id; const id = uid(); S.areas.push({ id: id, name: nm, lat: p.lat, lon: p.lon }); log('罠場「' + nm + '」を追加'); return id; };
      k.pts.forEach((p) => { if (p.kd === '目印') { nm++; return addMark(p, (S.markDefs.find((d) => d.label === p.type) || { id: 'fork' }).id); } nt++; const ar = p.area ? areaFor(p.area, p) : an ? areaFor(an, p) : sel; const id = uid(), ty = (S.types.find((t) => t.label === p.type) || {}).id || type; S.traps.push({ id: id, name: '', type: ty, area: ar, lat: p.lat, lon: p.lon, by: S.me, date: D(0), note: (p.note || '').slice(0, 40) }); });   // 見回り表には何も付けない（「設置」は、押した時だけ）
      fixNames();
    } else {
      const kind = val('impkind') || 'fork';
      k.pts.forEach((p) => { nm++; addMark(p, kind); });
    }
    k.routes.forEach((r) => S.routes.push({ id: uid(), name: r.name, by: S.me, pts: r.pts }));
    log('ファイルから罠' + nt + '件・目印' + nm + '件・道筋' + k.routes.length + '件を取り込み'); ui.sheet = null;
    toast('取り込みました：' + [nt ? '罠 ' + nt + '件' : '', nm ? '目印 ' + nm + '件' : ''].filter(Boolean).join('、') + (k.routes.length ? '、道筋 ' + k.routes.length + '件' : '') + (k.skip ? '（同じ場所の ' + k.skip + '件は飛ばしました）' : '')); setTimeout(() => { if (map) fitAll(); }, 300);
  },
  refresh() { toast('更新しています…'); Promise.resolve(syncNow()).then(() => { ui.toast = (typeof syErr !== 'undefined' && syErr) ? '更新できませんでした。電波のよい所でもう一度押してください' : '更新しました'; render(); setTimeout(() => { ui.toast = ''; ui.keep = true; render(); }, 2500); checkVer(); }); },
  update() { toast('最新版を取りに行きます…'); doUpdate(Date.now()); },
  lochelp() { ui.sheet = { k: 'lochelp' }; },
  mcol(el) { ui.mcol = el.dataset.v; ui.keep = true; },
  markcol(el) { const m = S.marks.find((x) => x.id === el.dataset.id); m.color = el.dataset.v; },
  giverole() { const m = member(val('rolewho')), r = val('rolewhat'); if (!m || !r) return; m.role = r; log(m.name + ' の役職を「' + r + '」に変更'); toast(m.name + ' を「' + r + '」にしました'); },
  delmember1() { ui.sheet.cd = true; }, delmember0() { ui.sheet.cd = false; },
  delmember(el) { const n = el.dataset.n; if (typeof syRm === 'function') syRm(n); S.members = S.members.filter((m) => m.name !== n); Object.values(S.join).forEach((j) => { delete j[n]; }); Object.values(S.assign).forEach((A) => A.groups.forEach((g) => { g.members = g.members.filter((x) => x !== n); })); log(n + ' をメンバーから外した'); toast(n + ' を外しました'); ui.sheet = null; },
  jall() { ui.jall = !ui.jall; },
  logmode(el) { ui.login = !!el.dataset.v; ui.keep = true; },
  attredit() { ui.attrEdit = !ui.attrEdit; ui.attrDel = null; },
  newcol(el) { ui.newcol = el.dataset.v; ui.keep = true; },
  attrcol(el) { const a = S.attrDefs.find((x) => x.id === el.dataset.id); a.color = el.dataset.v; log('項目「' + a.label + '」の色を変更'); ui.keep = true; },
  delattr1(el) { ui.attrDel = el.dataset.v; ui.keep = true; }, delattr0() { ui.attrDel = null; ui.keep = true; },
  delattr(el) { const a = S.attrDefs.find((x) => x.id === el.dataset.v); S.attrDefs = S.attrDefs.filter((x) => x !== a); ui.attrDel = null; log('項目「' + a.label + '」を消した'); },
  addattr() { const n = val('newattr'); if (!n) return fail('項目の名前を入れてください'); S.attrDefs.push({ id: uid(), label: n, mark: n.slice(0, 1), color: ui.newcol || '' }); ui.newcol = ''; log('人の情報の項目「' + n + '」を追加'); },
  adate(el) { ui.adate = el.dataset.v; ui.sel = ui.selA = ui.selT = null; },
  pick(el) { ui.sel = ui.sel === el.dataset.n ? null : el.dataset.n; ui.selA = ui.selT = null; },
  asfold(el) { ui.asOff = ui.asOff || {}; ui.asOff[el.dataset.v] = !ui.asOff[el.dataset.v]; },
  apick(el) { ui.selA = ui.selA === el.dataset.v ? null : el.dataset.v; ui.sel = ui.selT = null; },
  tpick(el) { ui.selT = ui.selT === el.dataset.v ? null : el.dataset.v; ui.sel = ui.selA = null; },
  drop(el) { if (ui.sel) { moveMember(ui.sel, el.dataset.g); getAssign(ui.adate); } else if (ui.selA) moveArea(ui.selA, el.dataset.g); else if (ui.selT) moveTask(ui.selT, el.dataset.g); },
  taskadd() { const A = getAssign(ui.adate), n = val('newtask'); if (!n) return fail('足したい内容を書いてください（例：買い物）'); A.tasks = [...new Set((A.tasks || []).concat([n]))]; ui.selT = n; ui.sel = ui.selA = null; toast('「' + n + '」を足しました。入れたい組を押してください'); },
  toassign(el) { ui.adate = el.dataset.v; ui.tab = 'assign'; ui.sel = null; },
  gtask(el) { const A = getAssign(ui.adate), g = A.groups.find((x) => x.id === el.dataset.g), n = el.dataset.v; g.tasks = gTasks(g); delete g.dest; const i = g.tasks.indexOf(n); if (i < 0) g.tasks.push(n); else { g.tasks.splice(i, 1); if (!A.groups.some((x) => gTasks(x).includes(n))) A.tasks = (A.tasks || []).filter((x) => x !== n); } },
  gtaskadd(el) { const A = getAssign(ui.adate), g = A.groups.find((x) => x.id === el.dataset.g), n = val('gt-' + g.id); if (!n) return fail('足したい内容を書いてください（例：買い物）'); g.tasks = gTasks(g); delete g.dest; if (!g.tasks.includes(n)) g.tasks.push(n); A.tasks = [...new Set((A.tasks || []).concat([n]))]; const i = document.getElementById('gt-' + g.id); if (i) i.value = ''; },
  garea(el) { const g = getAssign(ui.adate).groups.find((x) => x.id === el.dataset.g), i = g.areas.indexOf(el.dataset.v); if (i < 0) g.areas.push(el.dataset.v); else g.areas.splice(i, 1); },
  gcap(el) { const g = getAssign(ui.adate).groups.find((x) => x.id === el.dataset.g); if (!g) return; const c = (g.cap || 0) + +el.dataset.v; g.cap = c < 2 ? (+el.dataset.v > 0 ? 2 : 0) : Math.min(c, 10); },
  addgrp() { getAssign(ui.adate).groups.push({ id: uid(), areas: [], members: [] }); },
  delgrp(el) { const A = getAssign(ui.adate); A.groups = A.groups.filter((g) => g.id !== el.dataset.g); },
  decide() { const A = getAssign(ui.adate); A.done = true; log(md(ui.adate) + ' の振り分けを決定'); toast('決定しました。組に入った人のホーム「やること」に入ります'); },
  rename() { const n = val('rename'); if (!n || n === S.me) return; if (API) return syncRename(n); if (S.members.some((m) => m.name !== S.me && norm(m.name) === norm(n))) return fail('その名前はほかの人が使っています'); const old = S.me; member(old).name = n; S.me = n; Object.values(S.join).forEach((j) => { if (j[old]) { j[n] = true; delete j[old]; } }); Object.values(S.assign).forEach((A) => A.groups.forEach((g) => { g.members = g.members.map((x) => (x === old ? n : x)); })); toast('ニックネームを変えました'); },
  addrole() { const n = val('newrole'), c = document.getElementById('newrolelead'); if (!n) return fail('役職の名前を入れてください'); if (S.roles.includes(n) || norm(n) === norm(ADMIN)) return fail('その役職はすでにあります'); S.roles.push(n); if (c && c.checked) S.leadRoles.push(n); log('役職「' + n + '」を追加' + (c && c.checked ? '（役職を付けられる）' : '')); },
  leadrole(el) { const r = el.dataset.v; if (S.leadRoles.includes(r)) { if (myRole() === r) return fail('自分の役職の権限は外せません'); S.leadRoles = S.leadRoles.filter((x) => x !== r); } else S.leadRoles.push(r); log('役職「' + r + '」の権限を変更'); },
  addtype2() { const n = val('newtype2'); ui.keep = true; if (!n) return fail('新しい種類の名前を書いてください'); let t = S.types.find((x) => norm(x.label) === norm(n)); if (!t) { t = { id: uid(), label: n, ch: n.slice(0, 1), shape: 'v', sh2: 1 }; S.types.push(t); log('罠の種類「' + n + '」を追加'); } if (ui.sheet) ui.sheet.ty = t.id; const e = document.getElementById('ttype'), i2 = document.getElementById('newtype2'); if (e) { if (![].some.call(e.options, (o) => o.value === t.id)) e.add(new Option(t.label, t.id)); e.value = t.id; } if (i2) i2.value = ''; toast('種類「' + t.label + '」を選びました'); },
  addtype() { const n = val('newtype'); if (!n) return; S.types.push({ id: uid(), label: n, ch: n.slice(0, 1), shape: 'v', sh2: 1 }); log('罠の種類「' + n + '」を追加'); },
  trapdel(el) { const id = el.dataset.t, t = S.traps.find((x) => x.id === id); if (!t) return; if (!canDelTrap(t)) return fail('置いた人か、代表・副代表だけが消せます'); if (ui.delq !== 'trap:' + id) { ui.delq = 'trap:' + id; return; } ui.delq = null; dropTraps([id]); ui.sheet = null; ui.trap = null; toast('罠を削除しました（30日以内なら、設定から戻せます）'); },
  photo(el) { ui.delq = null; ui.sheet = { k: 'photo', p: el.dataset.v }; },
  phback(el) { ui.delq = null; ui.sheet = S.traps.some((t) => t.id === el.dataset.v) ? { k: 'trap', t: el.dataset.v } : null; },
  phsave(el) { const p = (S.photos || []).find((x) => x.id === el.dataset.v); if (!p) return; p.note = val('phnote'); ui.sheet = { k: 'trap', t: p.trap }; toast('写真の説明を保存しました'); },
  phdel(el) { const p = (S.photos || []).find((x) => x.id === el.dataset.v); if (!p) return; if (!(isLead() || myRole() === '副代表' || p.by === S.me)) return fail('載せた人か、代表・副代表だけが消せます'); if (ui.delq !== 'ph:' + p.id) { ui.delq = 'ph:' + p.id; return; } ui.delq = null; phDrop([p]); log('写真を消した'); ui.sheet = { k: 'trap', t: p.trap }; toast('写真を消しました'); },
  wipe1() { ui.wipe = true; }, wipe0() { ui.wipe = false; },
  wipe2() { if (!['代表', '副代表', ADMIN].includes(myRole())) return fail('代表と副代表だけができます'); const n = S.traps.length; dropTraps(S.traps.map((t) => t.id), true); ui.wipe = false; ui.trap = null; log('今の猟期の罠 ' + n + ' 基をすべて削除'); toast('罠 ' + n + ' 基を削除しました（30日以内なら、設定から戻せます）'); },
  reset1() { ui.reset = true; }, reset0() { ui.reset = false; },
  reset2() { S = seed(); ui.tab = 'home'; ui.reset = false; },
  here() { headStart(); if (ui.sheet && ui.sheet.k === 'lochelp') ui.sheet = null; if (ui.tab === 'map' && map && here) { ui.follow = !ui.follow; if (ui.follow) { map.setView([here.lat, here.lon], Math.max(map.getZoom(), 16)); toast('現在地に地図が付いていきます。地図を指で動かすと止まります'); } else toast('追従を止めました'); return; } ui.follow = true; if (ui.tab !== 'map' || !map) { ui.tab = 'map'; setTimeout(() => { if (map) { startHere(); render(); } }, 400); return; } startHere(); },
  openarea(el) { const a = areaOf(el.dataset.v), ps = liveTraps(a.id).map((t) => [t.lat, t.lon]); ui.sheet = null; ui.pin = null; if (ps.length > 1) map.fitBounds(L.latLngBounds(ps).pad(0.4), { maxZoom: 17 }); else map.setView(ps[0] || areaPos(a), 16); if (map.getZoom() < ZT) map.setZoom(ZT); },
  place() { ui.place = ui.place ? null : 'trap'; ui.sheet = null; ui.trap = null; ui.toast = ''; if (ui.place) ui.sheet = { k: 'how', pl: 'trap' }; },
  savetrap() { const s = ui.sheet, n = '', id = uid(), isNew = val('tarea') === '__new', an = !document.getElementById('tarea') || isNew ? val('tareanew') : ''; let ar = isNew ? '' : val('tarea'); if (isNew && !an) return fail('新しい罠場の名前を入れてください'); if (an) { const ex = liveAreas().find((a) => norm(a.name) === norm(an)); if (ex) ar = ex.id; else { ar = uid(); S.areas.push({ id: ar, name: an, lat: s.lat, lon: s.lon }); log('罠場「' + an + '」を追加'); } } if (!ar) return fail('罠場（グループ）の名前を入れてください'); S.traps.push({ id: id, name: n, type: val('ttype'), area: ar, lat: s.lat, lon: s.lon, by: S.me, date: D(0), note: val('tnote') }); S.traps[S.traps.length - 1].shape = s.shape || 'v'; if (s.col) S.traps[S.traps.length - 1].color = s.col; fixNames(); log('罠「' + S.traps[S.traps.length - 1].name + '」を設置'); ui.sheet = { k: 'trap', t: id }; ui.trap = id; if (map && map.getZoom() < ZT) ui.goto = { ll: [s.lat, s.lon], z: 16 }; },
  arename2(el) { const t = S.traps.find((x) => x.id === el.dataset.t), a = t && areaOf(t.area), n = val('renarea'); if (!a) return; if (!n) return fail('新しい名前を入れてください'); if (n === a.name) { ui.sheet.ren = false; return; } if (S.areas.some((x) => x !== a && norm(x.name) === norm(n))) return fail('その名前のグループは、すでにあります'); log('罠場「' + a.name + '」を「' + n + '」に変更'); a.name = n; fixNames(); ui.sheet.ren = false; toast('グループの名前を「' + n + '」に変えました'); },
  mvtrap2(el) { const t = S.traps.find((x) => x.id === el.dataset.t); if (!t) return; let to = val('mvarea2'); if (to === '__new') { const n = val('mvnew2'); if (!n) return fail('新しい罠場の名前を入れてください'); const ex = liveAreas().find((a) => norm(a.name) === norm(n)); if (ex) to = ex.id; else { to = uid(); S.areas.push({ id: to, name: n, lat: t.lat, lon: t.lon }); log('罠場「' + n + '」を追加'); } } ui.sheet.newa2 = false; if (!to || to === t.area) return; t.area = to; fixNames(); log('罠「' + t.name + '」を' + areaOf(to).name + 'へ移動'); toast(areaOf(to).name + ' へ移しました。名前は「' + t.name + '」です'); },
  mvtrap(el) { const t = S.traps.find((x) => x.id === el.dataset.t), to = val('mvarea'); if (to === '__ren' || to === t.area) return; t.area = to; fixNames(); log('罠「' + t.name + '」を' + areaOf(to).name + 'へ移動'); toast(areaOf(to).name + ' へ移しました'); },
  gone(el) { const t = S.traps.find((x) => x.id === el.dataset.t); t.gone = D(0); log('罠「' + t.name + '」を地図から外した'); ui.sheet = null; ui.trap = null; toast(t.name + ' を外しました。今日からの見回りは「見回り不要」になります'); },
  gone1() { ui.sheet.cg = true; }, gone0() { ui.sheet.cg = false; },
  ungone(el) { const t = S.traps.find((x) => x.id === el.dataset.t); delete t.gone; log('罠「' + t.name + '」を地図に戻した'); },
  areas() { ui.sheet = ui.sheet && ui.sheet.k === 'areas' ? null : { k: 'areas' }; ui.pin = null; },
  arename(el) { const a = areaOf(el.dataset.v), n = val('an_' + a.id); if (!n || n === a.name) return; log('罠場「' + a.name + '」を「' + n + '」に変更'); a.name = n; },
  amerge(el) { const a = areaOf(el.dataset.v), to = areaOf(val('am_' + a.id)); S.traps.forEach((t) => { if (t.area === a.id) t.area = to.id; }); a.hidden = true; Object.values(S.assign).forEach((A) => A.groups.forEach((g) => { if (g.areas.includes(a.id)) { g.areas = g.areas.filter((x) => x !== a.id); if (!g.areas.includes(to.id)) g.areas.push(to.id); } })); log('罠場「' + a.name + '」を「' + to.name + '」へ統合'); toast(a.name + ' を ' + to.name + ' にまとめました'); },
  asplit(el) { ui.sheet.split = ui.sheet.split === el.dataset.v ? null : el.dataset.v; },
  dosplit(el) { const a = areaOf(el.dataset.v), n = val('spname'), ids = Array.from(document.querySelectorAll('[data-sp]:checked')).map((c) => c.dataset.sp); if (!n) return fail('新しい罠場の名前を入れてください'); if (!ids.length) return fail('移す罠を選んでください'); const id = uid(); const ap = areaPos(a); S.areas.push({ id: id, name: n, lat: ap[0], lon: ap[1] }); S.traps.forEach((t) => { if (ids.includes(t.id)) t.area = id; }); log('罠場「' + a.name + '」から「' + n + '」を分割'); ui.sheet.split = null; toast(n + ' を作りました'); },
  ahide(el) { const a = areaOf(el.dataset.v); if (liveTraps(a.id).length) return fail('罠が残っています。先に統合するか、罠を移してください'); a.hidden = true; log('罠場「' + a.name + '」を非表示'); },
  unhide(el) { areaOf(el.dataset.v).hidden = false; },
  addarea() { const n = val('newarea'); if (!n) return fail('新しい罠場の名前を入れてください'); ui.place = { name: n }; ui.sheet = null; },
};
let pressTimer = null, pressed = false;
// 消した直後の数秒だけ、「元に戻す」を出す（押し間違いの保険）
const UNDO_ACTS = ['delgo', 'drvdel', 'dvpdel', 'dvldel', 'delmark', 'delroute', 'clearcell', 'delgrp', 'trapdel'];
let UNDO = null, undoTimer = null;
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  // 枠の中の入力欄や選択欄を押したときは、枠のタップとして扱わない（書いている途中で画面を描き直さない）
  if (e.target.matches('input,select,textarea') && e.target !== el && !e.target.closest('label[data-a]')) return;
  if (pressed) { pressed = false; return; }
  const f = act[el.dataset.a]; if (!f) return;
  const an = el.dataset.a; if (S.me && member(S.me)) { if (LEAD_ACTS.includes(an) && !isLead()) { fail('この変更は、代表・副代表だけができます'); render(); return; } if (REP_ACTS.includes(an) && !isRep()) { fail('この変更は、代表とアドミンだけができます'); render(); return; } if (APPR_ACTS.includes(an) && !canApprove()) { fail('参加の許可は、代表・副代表と、任された人だけができます'); render(); return; } }
  const snap = UNDO_ACTS.includes(an) ? S : null, before = {}; if (snap) Object.keys(S).forEach((k) => { before[k] = JSON.stringify(S[k]); });
  try { f(el, e); } catch (x) { ui.toast = 'うまくいきませんでした（' + an + '：' + String(x && x.message || x).slice(0, 80) + '）。この画面の写真を送ってください'; try { render(); } catch (y) { /* 描き直せない時はそのまま */ } return; }
  if (snap) { const ch = {}; Object.keys(before).forEach((k) => { if (k !== 'log' && JSON.stringify(S[k]) !== before[k]) ch[k] = before[k]; }); if (Object.keys(ch).length) { UNDO = { ch: ch, at: Date.now() }; clearTimeout(undoTimer); undoTimer = setTimeout(() => { UNDO = null; ui.keep = true; render(); }, 8000); } }
  save(); render();
});
// 国土地理院の住所検索。言葉を順に試し、最初に見つかった候補を返す
function gsiSearch(words) {
  const one = (q) => fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q)).then((r) => r.json()).then((a) => (a || []).slice(0, 8).map((f) => ({ title: f.properties.title, lat: +f.geometry.coordinates[1], lon: +f.geometry.coordinates[0] })).filter((r) => isFinite(r.lat) && isFinite(r.lon)));
  return words.reduce((p, w) => p.then((res) => (res.length ? res : one(w))), Promise.resolve([]));
}
// Googleマップのリンクに入っている、場所の名前や住所を取り出す（検索に使う順に並べる）
function placeWords(url) {
  let m = url.match(/[?&]q=([^&#]+)/) || url.match(/\/maps\/place\/([^/?#]+)/); if (!m) return [];
  let t; try { t = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return []; }
  t = t.replace(/〒?\s*\d{3}-\d{4}/g, ' ').replace(/^日本[、,\s]*/, '').replace(/\s+/g, ' ').trim(); if (!t || /^-?\d+\.\d+/.test(t)) return [];
  const out = [], add = (x) => { x = (x || '').trim(); if (x.length > 1 && !out.includes(x)) out.push(x); };
  const ad = t.match(/(北海道|東京都|京都府|大阪府|[^\s、,]{2,3}県)[^、,]*/);
  if (ad) { add(ad[0].replace(/\s/g, '')); add(ad[0].replace(/\s/g, '').replace(/[0-9０-９][0-9０-９\-−ー‐丁目番地号の]*$/, '')); }
  add(t); t.split(/[、,]/).forEach(add);
  return out.slice(0, 5);
}
// Googleマップの場所ID（ftid）の前半は、その場所を表す格子の番号（S2セル）になっている。そこから緯度・経度を求める。
function s2ToLatLon(hex) {
  let id; try { id = BigInt(hex); } catch (e) { return null; }
  if (id <= 0n || id >> 64n) return null;
  const face = Number(id >> 61n); if (face > 5) return null;
  const lsb = id & -id; let level = 30; for (let x = lsb; x > 1n; x >>= 2n) level--;
  if (level < 14) return null;                         // 粗すぎる番号は使わない
  // ヒルベルト曲線をたどって、面の中の位置（i, j）を求める
  const POS_TO_IJ = [[0, 1, 3, 2], [0, 2, 3, 1], [3, 2, 0, 1], [3, 1, 0, 2]], POS_TO_OR = [1, 0, 0, 3];
  let i = 0, j = 0, or = face & 1;
  for (let k = 0; k < 30; k++) {
    const pos = Number((id >> BigInt(59 - 2 * k)) & 3n), ij = k < level ? POS_TO_IJ[or][pos] : 0;
    if (k < level) { i = (i << 1) | (ij >> 1); j = (j << 1) | (ij & 1); or ^= POS_TO_OR[pos]; }
  }
  const size = Math.pow(2, level), st = (v) => (v + 0.5) / size, uv = (s) => (s >= 0.5 ? (4 * s * s - 1) / 3 : (1 - 4 * (1 - s) * (1 - s)) / 3);
  const u = uv(st(i)), v = uv(st(j));
  const p = [[1, u, v], [-u, 1, v], [-u, -v, 1], [-1, -v, -u], [v, -1, -u], [v, u, -1]][face];
  const lat = Math.atan2(p[2], Math.sqrt(p[0] * p[0] + p[1] * p[1])) * 180 / Math.PI, lon = Math.atan2(p[1], p[0]) * 180 / Math.PI;
  return isFinite(lat) && isFinite(lon) ? [+lat.toFixed(6), +lon.toFixed(6)] : null;
}
// 文字やリンクの中から、緯度・経度を取り出す
function coordsIn(t) {
  const ok = (a, b) => (Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [+(+a).toFixed(6), +(+b).toFixed(6)] : null);
  let m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll|sll|center|destination|daddr)=(?:loc:)?(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/i) || t.match(/\/(?:search|place|dir)\/(-?\d+\.\d+),\+?(-?\d+\.\d+)/) || t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m) return ok(m[1], m[2]);
  m = t.match(/[?&]ftid=(0x[0-9a-f]+)(?::|%3A)/i) || t.match(/!1s(0x[0-9a-f]+)(?::|%3A)0x/i);   // 座標がなくても、場所IDから求められる
  if (m) { const p = s2ToLatLon(m[1]); if (p) return p; }
  if (/^https?:/i.test(t.trim())) return null;
  m = t.trim().match(/^\(?\s*(-?\d{1,2}\.\d{3,})\s*[,、\s]\s*(-?\d{1,3}\.\d{3,})\s*\)?$/);
  return m ? ok(m[1], m[2]) : null;
}
// 探した場所で、罠や記号を置く画面を開く
function moveMark(id, lat, lon) {
  const tr = S.traps.find((x) => x.id === id);
  if (tr) { ui.place = null; tr.lat = lat; tr.lon = lon; log('罠「' + tr.name + '」の場所を変更'); ui.trap = id; ui.sheet = { k: 'trap', t: id }; toast('罠の場所を変えました'); save(); render(); return; }
  const m = S.marks.find((x) => x.id === id); ui.place = null; if (!m) { ui.sheet = null; render(); return; }
  m.lat = lat; m.lon = lon; log('記号「' + markDef(m.kind).label + '」の場所を変更'); ui.sheet = { k: 'mark', m: id }; toast('場所を変えました'); save(); render();
}
function pickLoc(r) {
  const pl = ui.sheet.pl; ui.place = null;
  if (pl && pl.move) { moveMark(pl.move, r.lat, r.lon); if (map) map.setView([r.lat - 0.0012, r.lon], 17); return; }
  ui.sheet = pl === 'trap' ? { k: 'newtrap', lat: r.lat, lon: r.lon } : { k: 'newmark', kind: pl.mark, lat: r.lat, lon: r.lon };
  if (map) map.setView([r.lat - 0.0012, r.lon], 17);
  render();
  if (map && layer) { const pin = L.circleMarker([r.lat, r.lon], { radius: 9, color: '#B3261E', weight: 3, fillOpacity: 0.25, interactive: false }).addTo(map); setTimeout(() => { map.removeLayer(pin); }, 20000); }
}
// ジオグラフィカなどのファイル（GPX・KML）から、マーカーと道筋を取り込む
function gpxParse(txt) {
  const doc = new DOMParser().parseFromString(txt, 'text/xml'), marks = [], routes = [], q = (el, n) => Array.from(el.getElementsByTagName(n)), tx = (el, n) => { const c = q(el, n)[0]; return c ? c.textContent.trim() : ''; };
  const ok = (la, lo) => isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la || lo);
  q(doc, 'wpt').forEach((w) => { const la = +w.getAttribute('lat'), lo = +w.getAttribute('lon'); if (!ok(la, lo)) return; const m = { lat: la, lon: lo, note: tx(w, 'name') }, cat = tx(w, 'karureco:category') || tx(w, 'category'), tt = tx(w, 'karureco:trapType') || tx(w, 'trapType'), cm = tx(w, 'cmt') || tx(w, 'desc');
    if (cat) { m.kd = cat === 'trap' ? '罠' : '目印'; if (m.kd === '罠') m.type = (S.types.find((t) => norm(t.label).replace(/わな/g, '罠') === norm(tt).replace(/わな/g, '罠')) || S.types.find((t) => /箱/.test(tt) === /箱/.test(t.label) && tt) || {}).label || ''; else m.type = (S.markDefs.find((d) => m.note.indexOf(d.label) >= 0) || (/駐車/.test(m.note) ? S.markDefs.find((d) => d.id === 'park') : null) || {}).label || ''; }
    if (cm) m.note = (m.note + '：' + cm); marks.push(m); });
  q(doc, 'trk').concat(q(doc, 'rte')).forEach((t) => { const pts = q(t, 'trkpt').concat(q(t, 'rtept')).map((p) => [+p.getAttribute('lat'), +p.getAttribute('lon')]).filter((p) => ok(p[0], p[1])); if (pts.length > 1) routes.push({ name: tx(t, 'name'), pts: pts }); });
  q(doc, 'Placemark').forEach((p) => {
    const co = (el) => tx(el, 'coordinates').split(/\s+/).map((c) => c.split(',').map(Number)).filter((c) => c.length >= 2 && ok(c[1], c[0])).map((c) => [c[1], c[0]]);
    const pt = q(p, 'Point')[0], ln = q(p, 'LineString')[0];
    if (pt) { const c = co(pt)[0]; if (c) marks.push({ lat: c[0], lon: c[1], note: tx(p, 'name') }); }
    if (ln) { const pts = co(ln); if (pts.length > 1) routes.push({ name: tx(p, 'name'), pts: pts }); }
  });
  return { marks: marks, routes: routes };
}
function gpxIn(file) { toast('読み込んでいます…'); const r = new FileReader(); r.onload = () => { try { gpxText(String(r.result)); } catch (e) { toast('読み込めませんでした：' + String((e && e.message) || e).slice(0, 60)); } }; r.onerror = () => toast('ファイルを開けませんでした'); r.readAsText(file); }
// ファイルを選ぶ部品は、画面の描き直しで消えないよう、画面の外に1つだけ置く（選んでいる間に描き直されると、選んだことが伝わらないため）
let gpxEl = null;
function gpxPick() { if (!gpxEl) { gpxEl = document.createElement('input'); gpxEl.type = 'file'; gpxEl.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; gpxEl.addEventListener('change', () => { const f = gpxEl.files && gpxEl.files[0]; if (f) gpxIn(f); gpxEl.value = ''; }); document.body.appendChild(gpxEl); } gpxEl.click(); }
// CSV（表のファイル）から地点を読む。見出しに「緯度」「経度」（または lat / lon）があればそれを使い、なければ数字の並びから探す
function csvParse(txt) {
  const rows = []; let row = [], cur = '', inq = false; txt = txt.replace(/^\ufeff/, '');
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (inq) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else inq = false; } else cur += c; } else if (c === '"') inq = true; else if (c === ',' || c === '\t') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((v) => v.trim())) rows.push(row); row = []; } else cur += c; }
  row.push(cur); if (row.some((v) => v.trim())) rows.push(row);
  if (!rows.length) return [];
  const hd = rows[0].map((v) => v.trim().toLowerCase()), col = (re) => hd.findIndex((v) => re.test(v));
  let la = col(/^(緯度|lat|latitude|y)$/), lo = col(/^(経度|lon|lng|long|longitude|x)$/); const hasHead = la >= 0 && lo >= 0;
  const nm = hasHead ? col(/^(名前|名称|name|title|タイトル)$/) : -1, ar = hasHead ? col(/^(罠場|グループ|group|area)$/) : -1, ty = hasHead ? col(/^(種類|type)$/) : -1, me = hasHead ? col(/^(メモ|備考|説明|note|memo|desc|description|comment)$/) : -1, kd = hasHead ? col(/^(区分)$/) : -1;
  const out = [];
  rows.slice(hasHead ? 1 : 0).forEach((r) => {
    let lat, lon, name = '';
    if (hasHead) { lat = +r[la]; lon = +r[lo]; } else { const nums = r.map((v, i) => [i, +v]).filter((x) => r[x[0]].trim() !== '' && isFinite(x[1])); const a = nums.find((x) => x[1] >= 20 && x[1] <= 46), b = nums.find((x) => x[1] >= 122 && x[1] <= 154); if (!a || !b) return; lat = a[1]; lon = b[1]; name = (r.find((v) => v.trim() && !isFinite(+v)) || '').trim(); }
    if (!isFinite(lat) || !isFinite(lon) || !(lat || lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    const g = (i) => (i >= 0 && r[i] ? r[i].trim() : ''); if (hasHead) name = g(nm);
    out.push({ lat: lat, lon: lon, note: g(me) || name, area: g(ar), type: g(ty), kd: g(kd) });
  });
  return out;
}
// 参加表を、スプレッドシートからコピーした表（またはCSV）から読む。日付の並びと名前の並びを探し、印のあるマスを「参加」とみなす
function joinGrid(txt) {
  const rows = []; let row = [], cur = '', inq = false; const sep = txt.indexOf('\t') >= 0 ? '\t' : ','; txt = txt.replace(/^\ufeff/, '');
  for (let i = 0; i < txt.length; i++) { const c = txt[i]; if (inq) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else inq = false; } else cur += c; } else if (c === '"') inq = true; else if (c === sep) { row.push(cur.trim()); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur.trim()); cur = ''; rows.push(row); row = []; } else cur += c; }
  row.push(cur.trim()); rows.push(row);
  const ys = [+S.season.start.slice(0, 4), +S.season.end.slice(0, 4)], p2 = (n) => String(n).padStart(2, '0');
  const dateOf = (v) => { v = String(v || '').normalize('NFKC'); let m = v.match(/(\d{4})\s*[\/\-年.]\s*(\d{1,2})\s*[\/\-月.]\s*(\d{1,2})/); if (m) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]); m = v.match(/^\D{0,2}(\d{1,2})\s*[\/月.\-]\s*(\d{1,2})(?!\d)/); if (!m || +m[1] < 1 || +m[1] > 12 || +m[2] < 1 || +m[2] > 31) return ''; const c = ys.map((y) => y + '-' + p2(m[1]) + '-' + p2(m[2])); return c.find(inSeason) || c[0]; };
  const scan = (g) => { let best = { n: 0 }; g.slice(0, 8).forEach((r, ri) => { const ds = r.map(dateOf), n = ds.filter(Boolean).length; if (n > best.n) best = { n: n, ri: ri, ds: ds }; }); return best; };
  const tr = (g) => { const w = Math.max.apply(null, g.map((r) => r.length)); return Array.from({ length: w }, (x, j) => g.map((r) => r[j] || '')); };
  let g = rows, a = scan(g); const b = scan(tr(rows)); if (b.n > a.n) { g = tr(rows); a = b; }
  if (!a.n) return { people: [], days: 0 };
  const first = a.ds.findIndex(Boolean), body = g.slice(a.ri + 1), no = /^(×|✕|✖|x|ｘ|-|ー|―|–|不参加|欠席|欠|休み|休|0|false|no|いいえ|未定|\?|？)$/i;
  let nc = 0, bestN = -1; for (let j = 0; j < Math.max(first, 1); j++) { const n = body.filter((r) => r[j] && !dateOf(r[j]) && !/^\d+$/.test(r[j])).length; if (n > bestN) { bestN = n; nc = j; } }
  const people = []; body.forEach((r) => { const name = r[nc]; if (!name || /^(合計|計|人数|参加人数|備考|メモ)$/.test(name)) return; const dates = []; a.ds.forEach((d, j) => { if (d && j !== nc && r[j] && !no.test(r[j])) dates.push(d); }); const ex = people.find((p) => p.name === name); if (ex) dates.forEach((d) => { if (!ex.dates.includes(d)) ex.dates.push(d); }); else people.push({ name: name, dates: dates }); });
  return { people: people, days: a.n };
}
function joinRead(txt) {
  const lk = String(txt || '').trim().match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+\S*$/);
  if (lk) {   // スプレッドシートのリンク：サーバーに表を読んでもらう（読めるのは代表・副代表・アドミンだけ）
    if (typeof API === 'undefined' || !API || !SY.token) return fail('リンクからの読み込みは、サークルで使っているときだけ使えます。表をコピーして貼り付けてください');
    if (navigator.onLine === false) return fail('圏外では、リンクから読めません');
    ui.keep = true; toast('スプレッドシートを読んでいます…');
    api({ a: 'sheet', token: SY.token, url: lk[0] }).then((r) => { if (r.err) { ui.keep = true; toast(r.err === '不明な操作です' ? 'リンクからの読み込みは、スプレッドシート側の更新（第12版）がまだです。表をコピーして貼り付けてください' : r.err === 'auth' ? 'ログインし直してください' : r.err); render(); return; } joinRead(r.tsv || ''); }).catch(() => { ui.keep = true; toast('読み込めませんでした。電波を確かめてください'); render(); });
    return;
  }
  const g = joinGrid(String(txt || '')); if (!g.people.length) return fail('日付と名前の並びを見つけられませんでした。日付の行（例：12/28）と名前の列を含めてコピーしてください');
  ui.sheet = { k: 'jimp', step: 2, people: g.people, days: g.days }; ui.toast = ''; render();
}
function gpxText(txt) {
  let g; try { g = /^\s*</.test(txt) ? gpxParse(txt) : { marks: csvParse(txt), routes: [] }; } catch (e) { g = { marks: [], routes: [] }; }
  const near = (a, b) => Math.abs(a.lat - b.lat) < 0.00005 && Math.abs(a.lon - b.lon) < 0.00005, thin = (pts) => { const st = Math.ceil(pts.length / 200); return pts.filter((p, i) => i % st === 0 || i === pts.length - 1).map((p) => [+p[0].toFixed(6), +p[1].toFixed(6)]); };
  let skip = 0; const have = S.marks.concat(S.traps.filter((t) => !t.gone && t.lat)), pts = [], routes = [];
  const all = [];
  g.marks.forEach((m) => { m.lat = +m.lat.toFixed(6); m.lon = +m.lon.toFixed(6); if (!S.marks.concat(all).some((x) => near(x, m))) all.push(m); if (have.concat(pts).some((x) => near(x, m))) { skip++; return; } pts.push(m); });
  g.routes.forEach((t) => { const pp = thin(t.pts); if (S.routes.some((r) => r.pts.length === pp.length && near({ lat: r.pts[0][0], lon: r.pts[0][1] }, { lat: pp[0][0], lon: pp[0][1] }))) { skip++; return; } routes.push({ name: t.name.slice(0, 20), pts: pp }); });
  if (pts.length || all.length) { ui.tab = 'map'; ui.sheet = { k: 'imp', pts: pts, all: all, routes: routes, skip: skip }; ui.toast = ''; render(); return; }   // 地点は、罠か目印かを選んでから入れる
  ui.sheet = null;
  if (routes.length) { routes.forEach((r) => S.routes.push({ id: uid(), name: r.name, by: S.me, pts: r.pts })); log('ファイルから道筋' + routes.length + '件を取り込み'); toast('取り込みました：道筋 ' + routes.length + '件' + (skip ? '（同じ場所の ' + skip + '件は飛ばしました）' : '')); setTimeout(() => { if (map) fitAll(); }, 300); }
  else toast(skip ? 'すべて取り込み済みでした' : '取り込める地点や道筋が見つかりませんでした');
  save(); render();
}
// ほかのアプリの「共有」からこのアプリへ送られたファイルを受け取る（ホーム画面に追加した Android で使える）
if (/[?&]shared=1/.test(location.search) && window.caches) {
  caches.open('inbox-v1').then((c) => c.match('shared-file').then((r) => { if (!r) return; c.delete('shared-file'); return r.text().then((t) => { history.replaceState(null, '', location.pathname); const go = () => { if (S.me && typeof ui !== 'undefined') { ui.tab = 'map'; gpxText(t); } else setTimeout(go, 500); }; setTimeout(go, 800); }); })).catch(() => {});
}
// 入力を変えたら、次に押すボタンを目立たせる（説明がなくても、何を押せばよいか分かるように）
const GO_SKIP = ['deltog', 'delpick', 'delx', 'delx0', 'close', 'tab', 'findpaste', 'list', 'leadrole'];
function hintGo() {
  document.querySelectorAll('.btn.go[data-auto]').forEach((b) => { b.classList.remove('go'); b.removeAttribute('data-auto'); });
  document.querySelectorAll('#view input, #view select, #view textarea, #sheetbox input, #sheetbox select, #sheetbox textarea').forEach((f) => {
    if (f.dataset.c || f.type === 'file' || f.id === 'adate') return;                       // 変えた時点で反映されるものは対象外
    const dirty = f.type === 'checkbox' ? f.checked !== f.defaultChecked : f.tagName === 'SELECT' ? [].some.call(f.options, (o) => o.selected !== o.defaultSelected) && f.selectedIndex > 0 || [].some.call(f.options, (o) => o.defaultSelected && !o.selected) : f.value !== f.defaultValue;
    if (!dirty) return;
    for (let p = f.parentElement, i = 0; p && i < 4 && p.id !== 'view' && p.id !== 'sheetbox'; p = p.parentElement, i++) {
      const b = [].find.call(p.querySelectorAll('button[data-a]'), (x) => (f.compareDocumentPosition(x) & 4) && !GO_SKIP.includes(x.dataset.a) && !x.classList.contains('chip') && !x.classList.contains('warn') && !x.classList.contains('swc') && !x.hasAttribute('aria-pressed'));
      if (b) { if (!b.classList.contains('go')) { b.classList.add('go'); b.setAttribute('data-auto', '1'); } return; }
    }
  });
}
document.addEventListener('input', hintGo);
{ const r0 = render; render = function () { r0.apply(this, arguments); try { hintGo(); } catch (e) {} }; }
document.addEventListener('change', (e) => {
  const t = e.target; hintGo();
  if (t.dataset.c === 'role') { const m = member(t.dataset.n); if (!m || !isLead() || m.role === '代表' || m.role === ADMIN || t.value === '代表' || t.value === ADMIN) return; m.role = t.value; log(m.name + ' の役職を「' + (t.value || 'なし') + '」に変更'); save(); render(); }
  if (t.id === 'phin' && t.files && t.files[0]) phInMany(t.files, t.dataset.t);
  if (t.id === 'mvarea') { const on = t.value === '__ren', r = document.getElementById('renrow'), bt = document.getElementById('mvbtn'); if (ui.sheet) ui.sheet.ren = on; if (r) r.style.display = on ? '' : 'none'; if (bt) bt.style.display = on ? 'none' : ''; if (on) { const i = document.getElementById('renarea'); i.focus(); i.select(); } }
  if (t.id === 'tarea') { const r = document.getElementById('tareanewrow'), on = t.value === '__new'; if (ui.sheet) ui.sheet.newa = on; if (r) { r.style.display = on ? '' : 'none'; if (on) document.getElementById('tareanew').focus(); } }
  if (t.dataset.c === 'mkgrp') { const d = S.markDefs.find((x) => x.id === t.dataset.id); if (d) { d.grp = t.value; ui.keep = true; save(); render(); } return; }
  if (t.dataset.c === 'dvwho') { const d = drvCur(), p = d && d.pts.find((x) => x.id === t.dataset.id); if (p) { p.who = t.value; ui.keep = true; save(); render(); } return; }
  if (t.dataset.c === 'ttypechg') { const tr = S.traps.find((x) => x.id === t.dataset.id), ty = S.types.find((x) => x.id === t.value); if (tr && ty && tr.type !== ty.id) { const o = typeOf(tr.type).label; tr.type = ty.id; log('罠「' + tr.name + '」の種類を「' + o + '」から「' + ty.label + '」に変更'); ui.keep = true; save(); render(); toast('種類を「' + ty.label + '」に変えました'); } return; }
  if (t.dataset.c === 'imprep') { if (ui.sheet) ui.sheet.rep = t.checked; return; }
  if (t.dataset.c === 'gdest') { const g = getAssign(ui.adate).groups.find((x) => x.id === t.dataset.g); if (g) { g.dest = t.value.trim(); save(); } return; }
  if (t.dataset.c === 'gname') { const g = getAssign(ui.adate).groups.find((x) => x.id === t.dataset.g); if (g) { g.name = t.value.trim(); save(); } return; }
  if (t.dataset.c === 'gdrv') { const g = getAssign(ui.adate).groups.find((x) => x.id === t.dataset.g); if (g) { g.driver = t.value; save(); render(); } return; }
  if (t.id === 'adate' && t.value) { ui.adate = t.value; ui.sel = null; render(); }
  if (t.id === 'gpxin' && t.files && t.files[0]) gpxIn(t.files[0]);
  if (t.id === 'jfile' && t.files && t.files[0]) { const r = new FileReader(); r.onload = () => joinRead(String(r.result)); r.readAsText(t.files[0]); }
  if (t.dataset.c === 'wide') { const d = S.markDefs.find((x) => x.id === t.dataset.id); if (d) { d.wide = t.checked; log('記号「' + d.label + '」を広い地図で' + (t.checked ? '表示する' : '表示しない') + 'に変更'); save(); render(); } }
  if (t.dataset.c === 'trkg') { ui.trkG = t.value; ui.trkD = D(0); ui.delq = null; render(); return; }
  if (t.dataset.c === 'trkd') { ui.trkD = t.value; ui.delq = null; render(); return; }
  if (t.dataset.c === 'mvsel') { if (ui.sheet) { ui.sheet.newa2 = t.value === '__new'; render(); const i = document.getElementById('mvnew2'); if (i) i.focus(); } return; }
  if (t.dataset.c === 'markarea') { const m = S.marks.find((x) => x.id === t.dataset.id); if (m) { m.area = t.value; log('目印を罠場「' + ((areaOf(t.value) || {}).name || 'なし') + '」にひも付け'); ui.keep = true; save(); render(); } return; }
  if (t.dataset.c === 'markkind' && t.value === '__ren') { if (ui.sheet) ui.sheet.ren = true; render(); const i = document.getElementById('mkname'); if (i) { i.focus(); i.select(); } return; }
  if (t.dataset.c === 'markkind') { const m = S.marks.find((x) => x.id === t.dataset.id); if (ui.sheet) ui.sheet.ren = false; if (m) { m.kind = t.value; log('記号の種類を「' + markDef(m.kind).label + '」に変更'); save(); render(); } }
});
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.isComposing || e.keyCode === 229) return;   // 日本語の変換を決める Enter では押さない
  if (e.target.dataset.c) { e.target.blur(); return; }   // 書いた時点で反映される欄（組の名前など）は、キーボードを閉じるだけ
  const b = [].find.call(e.target.parentElement.querySelectorAll('button[data-a]'), (x) => !x.classList.contains('x') && !x.classList.contains('warn') && !/^del|close/.test(x.dataset.a)); if (b) b.click(); });
// マスの長押しで入力者を見る
['pointerup', 'pointercancel', 'pointermove'].forEach((n) => document.addEventListener(n, (e) => { if (n === 'pointermove' && Math.abs(e.movementX) + Math.abs(e.movementY) < 4) return; clearTimeout(pressTimer); }));
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.cell')) e.preventDefault(); });
// パソコンではドラッグでも振り分けられる
// 振り分け：名前の札を指でつかんで、組の枠まで動かす
let DG = null;
document.addEventListener('pointerdown', (e) => { const c = e.target.closest('[data-a="pick"],[data-a="apick"],[data-a="tpick"]'); if (!c || ui.tab !== 'assign') return; DG = { n: c.dataset.n, kind: c.dataset.a, v: c.dataset.v, el: c, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
document.addEventListener('pointermove', (e) => {
  if (!DG || e.pointerId !== DG.id) return;
  if (!DG.on) { if (Math.hypot(e.clientX - DG.x, e.clientY - DG.y) < 6) return; DG.on = true; const g = DG.el.cloneNode(true); g.className = 'chip on dragghost'; document.body.appendChild(g); DG.ghost = g; DG.el.style.opacity = '.3'; }
  e.preventDefault(); DG.ghost.style.left = e.clientX + 'px'; DG.ghost.style.top = e.clientY + 'px';
  const t = document.elementFromPoint(e.clientX, e.clientY), z = t && t.closest('[data-a="drop"]'); document.querySelectorAll('.grp.over').forEach((x) => { if (x !== z) x.classList.remove('over'); }); if (z) z.classList.add('over');
  const sc = document.getElementById('view'), h = window.innerHeight; if (e.clientY < 90) (sc && sc.scrollHeight > sc.clientHeight ? sc : document.scrollingElement).scrollTop -= 14; else if (e.clientY > h - 150) (sc && sc.scrollHeight > sc.clientHeight ? sc : document.scrollingElement).scrollTop += 14;
}, { passive: false });
const dgEnd = (e) => {
  if (!DG || e.pointerId !== DG.id) return; const d = DG; DG = null; if (!d.on) return;
  d.ghost.remove(); const t = e.type === 'pointerup' ? document.elementFromPoint(e.clientX, e.clientY) : null, z = t && t.closest('[data-a="drop"]');
  ui.noclick = Date.now(); ui.sel = ui.selA = ui.selT = null; if (z) { if (d.kind === 'apick') moveArea(d.v, z.dataset.g); else if (d.kind === 'tpick') moveTask(d.v, z.dataset.g); else moveMember(d.n, z.dataset.g); save(); } render();
};
document.addEventListener('pointerup', dgEnd); document.addEventListener('pointercancel', dgEnd);
document.addEventListener('click', (e) => { if (ui.noclick && Date.now() - ui.noclick < 80) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('dragstart', (e) => { const c = e.target.closest('[data-a="pick"]'); if (c) { ui.sel = c.dataset.n; e.dataTransfer.setData('text/plain', c.dataset.n); } });
document.addEventListener('dragover', (e) => { if (e.target.closest('[data-a="drop"]')) e.preventDefault(); });
document.addEventListener('drop', (e) => { const g = e.target.closest('[data-a="drop"]'); if (!g || !ui.sel) return; e.preventDefault(); moveMember(ui.sel, g.dataset.g); save(); render(); });
fixNames();
render();
if (API) syncInit();
phOpen();
document.addEventListener('visibilitychange', () => { if (!document.hidden && TRK.on) { trkWake(); if (watchId === null) startHere(); } });
setInterval(() => { if (ui.tab === 'map' && ui.trkShow && (ui.trkD || D(0)) === D(0) && !document.hidden && typeof syncNow === 'function') syncNow(); }, 15000);
