// 狩猟サークルアプリ：スプレッドシート側のスクリプト
// 「会員」シート＝メールアドレスとニックネーム（アプリには出しません）
// 「データ」シート＝アプリの中身（さわらないでください）
// 「見回りチェック」「参加表」「リスト」＝アプリを持たない人が見るための表（自動で書き直されます）
var NORM = function (s) { return String(s).normalize('NFKC').replace(/\s/g, '').toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); }); };
// スプレッドシートの「拡張機能」から開いた場合は空のままで動きます。
// script.new から作った場合は、スプレッドシートのURLの /d/ と /edit のあいだの文字を入れてください。
var SHEET_ID = '';
// アプリの設定（メンバー・役職 → 参加の申請）で、代表・アドミンが許可制に切り替えます。
// ここは、アプリでまだ一度も切り替えていないあいだの決まりです（true ＝ 許可なしで入れる）。
var AUTO_APPROVE = true;
function auto_(d) { var v = get_(d, 'cfg/approve'); return v === null || v === undefined ? AUTO_APPROVE : !v; }
// 役職の確かめ（アプリを改造して送ってきても、ここで止める）
var ADMIN_ = 'アドミン';
function isRep_(r) { return r === '代表' || r === ADMIN_; }
function isLead_(d, r) { var L = get_(d, 'cfg/leadRoles') || ['代表', '副代表']; return isRep_(r) || (!!r && L.indexOf(r) >= 0); }
// この人が、この行をこの中身に変えてよいか。ふだんの入力（罠・見回り・参加・配車・目印・巻狩り）は全員ができる
function may_(d, k, v, nick, role, appr, x) {
  if (k === 'cfg/season' || k === 'cfg/seasons' || k === 'cfg/approve') return isRep_(role);
  if (k === 'cfg/roles' || k === 'cfg/leadRoles' || k === 'cfg/types' || k === 'cfg/opts' || k === 'cfg/attrDefs' || k === 'cfg/links') return isLead_(d, role);
  if (k.indexOf('members/') !== 0) return true;
  var old = get_(d, k), nw = null; try { nw = v ? JSON.parse(v) : null; } catch (e) { return false; }
  var lead = isLead_(d, role), mine = k === 'members/' + nick;
  if (!old) return lead && !!nw && !isRep_(nw.role) || (isRep_(role) && !!nw);          // 新しく足す（ふつうは登録の時にサーバーが作る）
  if (!nw && !x) return false;   // メンバーを消すのは、「外す」「断る」を押した時だけ（端末の古い記録のせいで消えるのを防ぐ）
  if (!nw) return mine ? !isRep_(old.role) || isRep_(role) : (old.pending ? lead || appr : lead && (!isRep_(old.role) || isRep_(role)));   // 外す・断る
  if ((old.role || '') !== (nw.role || '')) { if (!lead) return false; if ((isRep_(old.role) || isRep_(nw.role)) && !isRep_(role)) return false; }
  if (!!old.pending !== !!nw.pending) { if (nw.pending || !(lead || appr)) return false; }
  if (!!old.approver !== !!nw.approver && !lead) return false;
  return mine || lead || appr;
}

function ss_() { return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive(); }
function sheet_(name, head) {
  var ss = ss_(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.getRange(1, 1, 1000, head.length).setNumberFormat('@'); s.appendRow(head); }
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doPost(e) {
  // 同時に来たら順番を待つ。待ちきれないときは、エラーの画面ではなく「busy」を返す（アプリが少し待ってやり直す）
  var lock = LockService.getScriptLock(), got = false;
  try { got = lock.tryLock(20000); if (!got) return out_({ err: 'busy' }); var q = JSON.parse(e.postData.contents); return out_(API_[q.a] ? API_[q.a](q) : { err: '不明な操作です' }); }
  catch (err) { return out_({ err: String(err) }); }
  finally { if (got) lock.releaseLock(); }
}
// Googleマップのリンクを調べる許可を出すためのもの。編集画面でこれを選んで「実行」を押すと、許可の画面が出ます（1回だけ）。
// ほかのスプレッドシートを読む許可を出すためのもの（参加表をリンクから読むとき）。編集画面でこれを選んで「実行」を押すと、許可の画面が出ます（1回だけ）。
function allowSheets() { SpreadsheetApp.openById(ss_().getId()); Logger.log('許可できました。'); }
function allowLinks() { UrlFetchApp.fetch('https://www.google.com/generate_204', { muteHttpExceptions: true }); Logger.log('許可できました。アプリでもう一度リンクを試してください。'); }
// 開発の担当が要望を読むための窓口。ふだんは閉じていて、アプリの設定で「要望を開発担当に見せる」を押してから1時間だけ開く。
// 返すのは、要望の文・追記の文・日付・「私も」の人数・対応済みかだけ（名前やメールは返さない）
function doGet(e) {
  if (!e || !e.parameter || e.parameter.a !== 'feedback') return out_({ ok: true });
  var d = data_(), a = [], k, x, until = Number(get_(d, 'cfg/fbOpen')) || 0;
  if (until < Date.now() || until > Date.now() + 2 * 3600 * 1000) return out_({ closed: true });
  for (k in d.idx) if (k.indexOf('items/fb/') === 0) { x = get_(d, k); if (x) a.push({ text: String(x.text || ''), at: x.at || '', votes: (x.votes || []).length, done: !!x.done, adds: (x.adds || []).map(function (y) { return String(y.t || ''); }) }); }
  return out_({ feedback: a, until: until });
}
var MH = ['メール', 'ニックネーム', '確認コード', '合言葉', '失敗回数', '登録日時'], DH = ['key', 'json', 't', 'by', 'rev'];
function members_() { var s = sheet_('会員', MH); return { s: s, v: s.getDataRange().getValues() }; }
function data_() {
  var s = sheet_('データ', DH), v = s.getDataRange().getValues(), idx = {}, rev = 0;
  for (var i = 1; i < v.length; i++) { v[i][1] = v[i][1] === true ? 'true' : String(v[i][1]); v[i][2] = Number(v[i][2]) || 0; v[i][4] = Number(v[i][4]) || 0; idx[v[i][0]] = i; if (v[i][4] > rev) rev = v[i][4]; }
  return { s: s, v: v, idx: idx, rev: rev };
}
function put_(d, k, json, t, by) {
  var i = d.idx[k];
  if (i !== undefined) { if (d.v[i][2] > t) return false; d.v[i] = [k, json, t, by, ++d.rev]; }
  else { d.v.push([k, json, t, by, ++d.rev]); d.idx[k] = d.v.length - 1; i = d.v.length - 1; }
  d.lo = d.lo === undefined ? i : Math.min(d.lo, i); d.hi = d.hi === undefined ? i : Math.max(d.hi, i);   // 変わった行の範囲を覚えておく
  return true;
}
// 変わった行の範囲だけを書く（表全体を毎回書き直すと遅く、混み合う原因になるため）
function flush_(d) {
  if (d.lo === undefined) return;
  var n = d.hi - d.lo + 1; d.s.getRange(d.lo + 1, 1, n, 2).setNumberFormat('@'); d.s.getRange(d.lo + 1, 1, n, 5).setValues(d.v.slice(d.lo, d.hi + 1));
  d.lo = d.hi = undefined;
}
// 人が見るための表の書き直しは、多くても約1分半に1回にする。飛ばした分は、次の送受信で書き直す。
function viewsSoon_(d, changed) {
  var c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties();
  if (changed) p.setProperty('vwDirty', '1'); else if (p.getProperty('vwDirty') !== '1') return;
  if (c.get('vwWait')) return;
  c.put('vwWait', '1', 90); p.setProperty('vwDirty', '0');
  try { views_(d); } catch (err) { /* 表の書き直しに失敗しても、データは保存済み */ }
}
function get_(d, k) { var i = d.idx[k]; return i === undefined || !d.v[i][1] ? null : JSON.parse(d.v[i][1]); }

// ログインの合言葉は、端末ごとに1つ。5台まで、最後に使ってから約1か月有効。
var KEEP_MS = 35 * 24 * 3600 * 1000;
var RENAME_MS = 24 * 3600 * 1000;   // 名前の変更は、この時間に1回まで
function toks_(cell) {
  var now = Date.now(), a = [];
  String(cell || '').split('\n').forEach(function (l) { if (!l) return; var p = l.split('|'), exp = p[1] ? Number(p[1]) : now + KEEP_MS; if (exp > now) a.push([p[0], exp]); });
  return a;
}
function toksStr_(a) { return a.slice(-5).map(function (x) { return x[0] + '|' + x[1]; }).join('\n'); }

var API_ = {
  // 登録：確認コードをメールで送る
  register: function (q) {
    var email = String(q.email || '').trim().toLowerCase(), nick = String(q.nick || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { err: 'メールアドレスを正しく入れてください' };
    var m = members_(), row = -1, i;
    for (i = 1; i < m.v.length; i++) if (String(m.v[i][0]).toLowerCase() === email) row = i;
    // 登録済みの人は、いつも同じ名前で入り直す（1つのメールアドレスに名前は1つ）
    if (row > 0 && m.v[row][1] && (m.v[row][3] || get_(data_(), 'members/' + String(m.v[row][1])))) nick = String(m.v[row][1]);
    else {
      if (!nick || nick.length > 8 || nick.indexOf('/') >= 0) return { err: 'ニックネームは8文字までで入れてください' };
      for (i = 1; i < m.v.length; i++) if (i !== row && NORM(m.v[i][1]) === NORM(nick)) return { err: 'その名前はほかの人が使っています。別の名前にしてください' };
    }
    var code = String(Math.floor(100000 + Math.random() * 900000));
    var line = [email, nick, code, row > 0 ? m.v[row][3] : '', 0, new Date().toISOString()];
    if (row > 0) m.s.getRange(row + 1, 1, 1, 6).setValues([line]); else m.s.appendRow(line);
    MailApp.sendEmail(email, '【狩猟サークルアプリ】確認コード', '確認コード： ' + code + '\n\nアプリの画面にこの数字を入れてください。\n心当たりがない場合は、このメールを捨ててください。');
    return { ok: true, nick: nick };
  },
  // 確認コードの照合
  verify: function (q) {
    var email = String(q.email || '').trim().toLowerCase(), m = members_(), row = -1, i;
    for (i = 1; i < m.v.length; i++) if (String(m.v[i][0]).toLowerCase() === email) row = i;
    if (row < 0 || !m.v[row][2]) return { err: '先に登録してください' };
    if (Number(m.v[row][4]) >= 5) return { err: '間違いが続きました。登録からやり直してください' };
    if (String(m.v[row][2]) !== String(q.code || '').trim()) { m.s.getRange(row + 1, 5).setValue(Number(m.v[row][4]) + 1); return { err: '確認コードが違います' }; }
    var token = Utilities.getUuid() + Utilities.getUuid(), nick = String(m.v[row][1]), ts = toks_(m.v[row][3]);
    ts.push([token, Date.now() + KEEP_MS]);
    m.s.getRange(row + 1, 3, 1, 3).setValues([['', toksStr_(ts), 0]]);
    var d = data_();
    if (!get_(d, 'members/' + nick)) {
      var first = true; for (var k in d.idx) if (k.indexOf('members/') === 0) { var x = get_(d, k); if (x && !x.pending) first = false; }
      var me = { name: nick, role: first ? '代表' : '', attrs: {} }; if (!first && !auto_(d)) me.pending = true;   // 最初の1人が代表になる
      put_(d, 'members/' + nick, JSON.stringify(me), Date.now(), nick); flush_(d);
    }
    return { token: token, nick: nick };
  },
  // ニックネームの変更：会員表と、これまでの記録に入っている古い名前を、まとめて新しい名前に直す（1日1回まで）
  rename: function (q) {
    var m = members_(), row = -1, i, j, k;
    for (i = 1; i < m.v.length && row < 0; i++) { var ts = toks_(m.v[i][3]); for (j = 0; j < ts.length; j++) if (q.token && ts[j][0] === String(q.token)) row = i; }
    if (row < 0) return { err: 'auth' };
    var old = String(m.v[row][1]), nick = String(q.nick || '').trim(), d = data_(), me = get_(d, 'members/' + old), now = Date.now();
    if (!me) return { err: 'メンバーが見つかりません' };
    if (!nick || nick.length > 8 || nick.indexOf('/') >= 0) return { err: 'ニックネームは8文字までで入れてください' };
    if (nick === old) return { ok: true, nick: old };
    if (me.renamedAt && now - Number(me.renamedAt) < RENAME_MS) return { err: 'ニックネームの変更は1日1回までです。明日また試してください' };
    for (i = 1; i < m.v.length; i++) if (i !== row && NORM(m.v[i][1]) === NORM(nick)) return { err: 'その名前はほかの人が使っています。別の名前にしてください' };
    for (k in d.idx) if (k.indexOf('members/') === 0 && k !== 'members/' + old && get_(d, k) && NORM(k.slice(8)) === NORM(nick)) return { err: 'その名前はほかの人が使っています。別の名前にしてください' };
    // 記録の中身に入っている名前を直す（本文やメモの文字は変えない）
    var walk = function (x, key, isMember) {
      if (typeof x === 'string') return x === old && key !== 'text' && key !== 'note' && key !== 'label' && (key !== 'name' || isMember) ? nick : x;
      if (Array.isArray(x)) return x.map(function (y) { return walk(y, '', isMember); });
      if (x && typeof x === 'object') { var o = {}; for (var p in x) o[p === old && key !== '' ? nick : p] = walk(x[p], p, isMember); return o; }
      return x;
    };
    var keys = []; for (k in d.idx) keys.push(k);
    for (i = 0; i < keys.length; i++) {
      k = keys[i]; var raw = d.v[d.idx[k]][1]; if (!raw) continue;
      var p = k.split('/'), nk = k;
      if (p[0] === 'members' && p.slice(1).join('/') === old) nk = 'members/' + nick;
      else if (p[0] === 'join' && p.slice(2).join('/') === old) nk = 'join/' + p[1] + '/' + nick;
      var v = walk(JSON.parse(raw), 'root', p[0] === 'members'); if (nk === 'members/' + nick) v.renamedAt = now;
      var js = JSON.stringify(v);
      if (nk !== k) { put_(d, k, '', now, nick); put_(d, nk, js, now, nick); } else if (js !== raw) put_(d, k, js, now, nick);
    }
    m.s.getRange(row + 1, 2).setValue(nick);
    flush_(d); try { views_(d); } catch (err) { /* 表の書き直しに失敗しても、データは保存済み */ }
    return { ok: true, nick: nick };
  },
  // Googleマップの短い共有リンクをたどって、場所（緯度・経度）を調べる。Googleのリンク以外は受け付けない。
  // スプレッドシートのリンクから、表の中身（見えている文字）を読む。参加表の読み込み用。
  // このスクリプトの持ち主が開けるシートを読むので、使えるのは代表・副代表・アドミンだけにしている。
  sheet: function (q) {
    var m = members_(), nick = '', i, j;
    for (i = 1; i < m.v.length && !nick; i++) { var ts = toks_(m.v[i][3]); for (j = 0; j < ts.length; j++) if (q.token && ts[j][0] === String(q.token)) nick = String(m.v[i][1]); }
    if (!nick) return { err: 'auth' };
    var me = get_(data_(), 'members/' + nick);
    if (!me || ['代表', '副代表', 'アドミン'].indexOf(me.role) < 0) return { err: 'リンクから読めるのは、代表・副代表・アドミンだけです。表をコピーして貼り付けてください' };
    var u = String(q.url || ''), x = u.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/), gid = (u.match(/[#&?]gid=(\d+)/) || [])[1];
    if (!x) return { err: 'スプレッドシートのリンクではありません' };
    var ss, sh = null;
    try { ss = SpreadsheetApp.openById(x[1]); } catch (err) { return { err: 'このスプレッドシートを開けませんでした。アプリを設置した人が見られる表か、確かめてください' }; }
    if (gid) { var all = ss.getSheets(); for (i = 0; i < all.length; i++) if (String(all[i].getSheetId()) === gid) sh = all[i]; }
    if (!sh) sh = ss.getSheets()[0];
    var rows = Math.min(sh.getLastRow(), 300), cols = Math.min(sh.getLastColumn(), 120);
    if (rows < 1 || cols < 1) return { err: 'このシートは空です' };
    var v = sh.getRange(1, 1, rows, cols).getDisplayValues();
    return { tsv: v.map(function (r) { return r.map(function (c) { return String(c).replace(/[\t\r\n]+/g, ' '); }).join('\t'); }).join('\n') };
  },
  resolve: function (q) {
    var m = members_(), okTok = false, i, j;
    for (i = 1; i < m.v.length && !okTok; i++) { var ts = toks_(m.v[i][3]); for (j = 0; j < ts.length; j++) if (q.token && ts[j][0] === String(q.token)) okTok = true; }
    if (!okTok) return { err: 'auth' };
    var G = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co|(www\.)?google\.[a-z.]+|maps\.google\.[a-z.]+)([\/?#]|$)/, u = String(q.url || ''), body = '';
    var find = function (t) { var x = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/) || t.match(/\/(?:search|place)\/(-?\d+\.\d+),\+?(-?\d+\.\d+)/) || t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); return x ? { lat: Number(x[1]), lon: Number(x[2]), url: u } : null; };
    for (i = 0; i < 5; i++) {
      if (!G.test(u)) return { err: 'Googleマップのリンクではありません' };
      var hit = find(u); if (hit) return hit;
      var r = UrlFetchApp.fetch(u, { followRedirects: false, muteHttpExceptions: true }), h = r.getHeaders(), loc = h.Location || h.location;
      if (!loc) { body = r.getContentText().slice(0, 400000); break; }
      u = String(loc); if (u.charAt(0) === '/') u = 'https://www.google.com' + u;
    }
    return find(u) || { url: u };   // ページの中身の座標は、見る人の地域になることがあるので使わない
  },
  // 送受信：ためてあった変更を受け取り、前回より後に変わったものを返す
  sync: function (q) {
    var m = members_(), nick = '', i;
    for (i = 1; i < m.v.length && !nick; i++) {
      var ts = toks_(m.v[i][3]);
      for (var j = 0; j < ts.length; j++) if (q.token && ts[j][0] === String(q.token)) {
        nick = String(m.v[i][1]);
        if (ts[j][1] - Date.now() < KEEP_MS - 7 * 24 * 3600 * 1000) { ts[j][1] = Date.now() + KEEP_MS; m.s.getRange(i + 1, 4).setValue(toksStr_(ts)); }   // 使っているあいだは期限を延ばす
      }
    }
    if (!nick) return { err: 'auth' };
    var d = data_(), me = get_(d, 'members/' + nick);
    if (!me) return { out: true };
    if (me.pending) {
      if (!auto_(d)) return { pending: true };
      delete me.pending; put_(d, 'members/' + nick, JSON.stringify(me), Date.now(), nick); flush_(d);   // 許可待ちだった人もそのまま入れる
    }
    var now = Date.now(), n = 0, ops = q.ops || [];
    var role0 = me.role || '', appr0 = !!me.approver, no = [];
    for (i = 0; i < ops.length; i++) { var o = ops[i]; if (typeof o.k !== 'string' || !o.k) continue; if (!may_(d, o.k, o.v == null ? '' : String(o.v), nick, role0, appr0, o.x)) { no.push(o.k); continue; } if (put_(d, o.k, o.v == null ? '' : String(o.v), Math.min(Number(o.t) || now, now + 60000), nick)) n++; }
    var seen = false; for (i = 0; i < ops.length; i++) if (ops[i] && typeof ops[i].k === 'string' && ops[i].k.indexOf('tk/') !== 0 && ops[i].k.indexOf('pd/') !== 0) seen = true;   // 軌跡と写真だけなら、表は書き直さない
    if (n) flush_(d);
    viewsSoon_(d, n > 0 && seen);
    var since = Number(q.since) || 0, recs = [];
    for (i = 1; i < d.v.length; i++) if (d.v[i][4] > since) recs.push({ k: d.v[i][0], v: d.v[i][1] || null });
    // 断った変更は、今の正しい中身を送り返して、その人の端末を元に戻す
    for (i = 0; i < no.length; i++) { var ix = d.idx[no[i]]; if (ix === undefined || d.v[ix][4] <= since) recs.push({ k: no[i], v: ix === undefined ? null : d.v[ix][1] || null }); }
    return { rev: d.rev, recs: recs, denied: no.length };
  }
};

// アプリを持たない人が見るための表を書き直す
function views_(d) {
  var P = {}, k; for (k in d.idx) { var x = get_(d, k); if (x !== null) P[k] = x; }
  var pick = function (pre) { var a = []; for (var k in P) if (k.indexOf(pre) === 0) a.push([k.slice(pre.length), P[k]]); a.sort(function (x, y) { return x[0] < y[0] ? -1 : 1; }); return a; };
  var write = function (name, rows, bg) {
    var ss = ss_(), s = ss.getSheetByName(name) || ss.insertSheet(name); s.clear();
    var w = 0, i; for (i = 0; i < rows.length; i++) w = Math.max(w, rows[i].length);
    for (i = 0; i < rows.length; i++) { while (rows[i].length < w) rows[i].push(''); if (bg) while (bg[i].length < w) bg[i].push(null); }
    var r = s.getRange(1, 1, rows.length, w); r.setNumberFormat('@'); r.setValues(rows); if (bg) r.setBackgrounds(bg);
  };
  var opts = {}, types = {}, areas = {};
  (P['cfg/opts'] || []).forEach(function (o) { opts[o.id] = o; }); (P['cfg/types'] || []).forEach(function (t) { types[t.id] = t.label; });
  pick('areas/').forEach(function (a) { areas[a[0]] = a[1].name; });
  // 見回りチェック
  var checks = pick('checks/'), dates = {}, byTrap = {};
  checks.forEach(function (c) { var p = c[0].split('/'); dates[p[1]] = 1; (byTrap[p[0]] = byTrap[p[0]] || {})[p[1]] = c[1]; });
  var ds = Object.keys(dates).sort(), rows = [['わなの名前', '罠場', 'わなの種類', '設置日', '設置者', 'その他'].concat(ds.map(function (x) { return x.slice(5).replace('-', '/'); }))], bg = [rows[0].map(function () { return '#EEEEEE'; })];
  var traps = pick('traps/').map(function (t) { return t[1]; }); traps.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  traps.forEach(function (t) {
    var r = [t.name, areas[t.area] || '', types[t.type] || '', t.date || '', t.by || '', (t.gone ? '（' + t.gone + ' に外した）' : '') + (t.note || '')], b = [null, null, null, null, null, null];
    ds.forEach(function (x) { var c = (byTrap[t.id] || {})[x], o = c && opts[c.o]; r.push(o ? o.label : (t.gone && x >= t.gone ? '見回り不要' : '')); b.push(o ? o.color : null); });
    rows.push(r); bg.push(b);
  });
  write('見回りチェック', rows, bg);
  // 参加表
  var mem = pick('members/').map(function (x) { return x[1]; }).filter(function (x) { return !x.pending; }), join = {};
  pick('join/').forEach(function (j) { var p = j[0].split('/'); (join[p[0]] = join[p[0]] || {})[p.slice(1).join('/')] = 1; });
  rows = [['日付', '人数'].concat(mem.map(function (x) { return x.name; }))]; bg = [rows[0].map(function () { return '#EEEEEE'; })];
  Object.keys(join).sort().forEach(function (x) {
    var r = [x.slice(5).replace('-', '/'), 0], b = [null, null];
    mem.forEach(function (p) { var on = join[x][p.name]; if (on) r[1]++; r.push(on ? '○' : ''); var col = null; (P['cfg/attrDefs'] || []).forEach(function (a) { if (!col && a.color && p.attrs && p.attrs[a.id]) col = a.color; }); b.push(on ? col : null); });
    r[1] = String(r[1]); rows.push(r); bg.push(b);
  });
  write('参加表', rows, bg);
  // リスト
  rows = [['リスト', '内容', '済', '追加した人']];
  pick('lists/').forEach(function (l) { pick('items/' + l[0] + '/').forEach(function (it) { rows.push([l[1].name, it[1].text || '', it[1].done ? '済' : '', it[1].by || '']); }); });
  write('リスト', rows, null);
}
