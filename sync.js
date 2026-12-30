// スプレッドシートとの送受信。圏外のあいだの変更はスマホにためておき、つながったら送る。
const SOLO = (() => { try { return localStorage.getItem('hc-solo') === '1'; } catch (e) { return false; } })();
// 個人用のあいだは、スプレッドシートにつながない
const API = SOLO ? '' : (window.HC_API || '');
const SKEY = 'hc-sync-v2';
let SY = { token: '', trust: true, email: '', nick: '', step: '', rev: 0, pulled: false, base: {}, out: [], status: '' };
try { SY = Object.assign(SY, JSON.parse(localStorage.getItem(SKEY)) || {}); } catch (e) { /* 初回 */ }
// 「ログインしたままにする」を外した端末では、合言葉をタブを閉じるまでしか持たない
if (!SY.token) { try { SY.token = sessionStorage.getItem('hc-tok') || ''; } catch (e) { /* 使えない環境 */ } }
const sySave = () => { try { const o = Object.assign({}, SY); if (!SY.trust) { o.token = ''; sessionStorage.setItem('hc-tok', SY.token); } localStorage.setItem(SKEY, JSON.stringify(o)); } catch (e) { /* 保存できない環境 */ } };
const api = (q) => fetch(API, { method: 'POST', body: JSON.stringify(q) }).then((r) => r.json());
const ARR = ['members', 'areas', 'traps', 'marks', 'routes', 'photos', 'tgroups', 'trash', 'drives'], CFG = ['season', 'roles', 'leadRoles', 'opts', 'attrDefs', 'types', 'markDefs', 'fbOpen', 'links', 'seasons', 'approve'];

function flat(s) {
  const o = {}, put = (k, v) => { if (v !== undefined) o[k] = JSON.stringify(v); };   // 中身のない項目は送らない
  CFG.forEach((k) => put('cfg/' + k, s[k]));
  ARR.forEach((a) => (s[a] || []).forEach((x) => put(a + '/' + (a === 'members' ? x.name : x.id), x)));
  Object.keys(s.checks).forEach((t) => Object.keys(s.checks[t]).forEach((d) => put('checks/' + t + '/' + d, s.checks[t][d])));
  Object.keys(s.join).forEach((d) => Object.keys(s.join[d]).forEach((n) => { if (s.join[d][n]) put('join/' + d + '/' + n, true); }));
  Object.keys(s.assign).forEach((d) => { const A = s.assign[d]; if (A.done || (A.tasks || []).length || A.groups.some((g) => g.members.length || g.areas.length || (g.tasks || []).length || g.dest || g.name)) put('assign/' + d, A); });
  s.lists.forEach((l) => { put('lists/' + l.id, { id: l.id, name: l.name }); l.items.forEach((i) => put('items/' + l.id + '/' + i.id, i)); });
  s.archive.forEach((a) => put('archive/' + a.start, a));
  return o;
}
function unflat(b, old) {
  const s = { me: old.me, log: old.log || [], checks: {}, join: {}, assign: {}, lists: [], archive: [] }, P = {}, items = [];
  ARR.forEach((a) => { s[a] = []; });
  Object.keys(b).forEach((k) => { if (b[k] === undefined || b[k] === null || b[k] === '') return; try { P[k] = JSON.parse(b[k]); } catch (e) { /* 読めない1件は飛ばす。全体は止めない */ } });
  CFG.forEach((k) => { s[k] = P['cfg/' + k] !== undefined ? P['cfg/' + k] : old[k]; });
  Object.keys(P).sort().forEach((k) => {
    const v = P[k], p = k.split('/'), r = p.slice(2).join('/');
    if (ARR.includes(p[0])) s[p[0]].push(v);
    else if (p[0] === 'checks') (s.checks[p[1]] = s.checks[p[1]] || {})[r] = v;
    else if (p[0] === 'join') (s.join[p[1]] = s.join[p[1]] || {})[r] = true;
    else if (p[0] === 'assign') s.assign[p[1]] = v;
    else if (p[0] === 'lists') s.lists.push({ id: v.id, name: v.name, items: [] });
    else if (p[0] === 'items') items.push([p[1], v]);
    else if (p[0] === 'archive') s.archive.unshift(v);
  });
  old.lists.forEach((l) => { if (!s.lists.some((x) => x.id === l.id)) s.lists.push({ id: l.id, name: l.name, items: [] }); });
  items.forEach((x) => { const l = s.lists.find((y) => y.id === x[0]); if (l) l.items.push(x[1]); });
  // 並び順は、今の画面の順を保つ（新しく届いたものは後ろ）
  const ord = (arr, oldArr, f) => { const ix = {}; oldArr.forEach((x, i) => { ix[f(x)] = i; }); return arr.map((x, i) => [x, ix[f(x)] === undefined ? 1e9 + i : ix[f(x)]]).sort((a, c) => a[1] - c[1]).map((x) => x[0]); };
  ARR.forEach((a) => { s[a] = ord(s[a], old[a] || [], (x) => (a === 'members' ? x.name : x.id)); });
  s.lists = ord(s.lists, old.lists, (x) => x.id);
  s.lists.forEach((l) => { const o = old.lists.find((x) => x.id === l.id); if (o) l.items = ord(l.items, o.items, (x) => x.id); });
  return s;
}
// 画面の中身と、前回までに送った内容を比べ、変わった所を「未送信」にためる
function syncDiff() {
  if (!API || !SY.pulled) return;
  const cur = flat(S), t = Date.now(); let heal = false;
  new Set(Object.keys(cur).concat(Object.keys(SY.base))).forEach((k) => {
    if (cur[k] === SY.base[k]) return;
    // メンバーは、「外す」「断る」を押した時だけ消す。端末の中の記録が古かったり欠けていたりしても、ほかの人を消さない
    if (k.indexOf('members/') === 0 && cur[k] === undefined && !(SY.rm || []).includes(k.slice(8))) { heal = true; return; }   // 送らない。手元の控えからも外しておき、受け取り直した時に画面へ戻す
    SY.out = SY.out.filter((o) => o.k !== k); const op = { k: k, v: cur[k] === undefined ? null : cur[k], t: t }; if (k.indexOf('members/') === 0 && cur[k] === undefined) op.x = 1; SY.out.push(op);
  });
  SY.rm = [];
  if (heal) SY.rev = 0;   // 欠けていた人を、次の送受信で全部受け取り直す
  SY.base = cur; sySave();
}
function syRm(n) { (SY.rm = SY.rm || []).push(n); }
let syBusy = false, syTimer = null, syErr = '', syFail = 0;
function syncSoon(ms) { clearTimeout(syTimer); syTimer = setTimeout(syncNow, ms === undefined ? 1200 : ms); }
function syncAfterSave() { if (!API || !SY.token) return; syncDiff(); syncUI(); if (SY.out.length) syncSoon(); }
function syncUI() {
  const el = document.getElementById('syncbar'); if (!el) return;
  const n = SY.out.length + (typeof PH !== 'undefined' ? PH.out.length : 0), off = navigator.onLine === false;
  el.textContent = (n ? (off ? '圏外 ・ ' : '') + '未送信 ' + n + '件（つながると自動で送ります）' : off ? '圏外' : '') + (syErr && !off ? (n ? ' ・ ' : '') + '送受信エラー：' + syErr : '');
  el.style.display = API && SY.token && el.textContent ? '' : 'none';
}
function syncNow() {
  if (!API || !SY.token || syBusy) return Promise.resolve();
  if (navigator.onLine === false) { syncUI(); return Promise.resolve(); }
  syBusy = true; syncDiff();
  const sent = SY.pulled ? SY.out.slice() : [], psent = SY.pulled && typeof PH !== 'undefined' ? PH.out.slice(0, 4) : [];   // 写真は大きいので、少しずつ送る
  return api({ a: 'sync', token: SY.token, since: SY.rev, ops: sent.concat(psent) }).then((r) => {
    syBusy = false;
    if (r.err === 'busy') throw new Error('混み合っています');
    if (r.err === 'auth') { SY.token = ''; SY.status = ''; S.me = null; sySave(); save(); render(); return; }
    if (r.err) throw new Error(r.err);
    syErr = ''; syFail = 0;
    if (r.pending || r.out) { SY.status = r.out ? 'out' : 'pending'; sySave(); render(); return; }
    SY.status = 'ok'; SY.at = Date.now();
    if (r.denied && typeof toast === 'function') toast('権限のない変更が ' + r.denied + '件あり、元に戻しました');
    SY.out = SY.out.filter((o) => !sent.some((x) => x.k === o.k && x.t === o.t));
    if (psent.length) phSent(psent);
    const wait = {}; SY.out.forEach((o) => { wait[o.k] = 1; }); if (typeof PH !== 'undefined') PH.out.forEach((o) => { wait[o.k] = 1; });
    let changed = !SY.pulled, pchg = false;
    (r.recs || []).forEach((x) => { if (wait[x.k]) return; if (x.k.indexOf('pd/') === 0 || x.k.indexOf('tk/') === 0) { if (typeof PH !== 'undefined' && PH.d[x.k] !== (x.v == null ? undefined : x.v)) { phPut(x.k, x.v); pchg = true; if (x.k[0] === 'p' && x.v && x.v[0] !== '"') phQueue(x.k, JSON.stringify(x.v)); } return; } const was = SY.base[x.k]; if (x.v == null) delete SY.base[x.k]; else SY.base[x.k] = x.v; if (was !== SY.base[x.k]) changed = true; });
    SY.rev = r.rev; const first = !SY.pulled; SY.pulled = true;
    if (changed) {
      const me = S.me; S = unflat(SY.base, S); S.me = me; fixNames();
      if (ui.sheet && ((ui.sheet.t && !S.traps.some((t) => t.id === ui.sheet.t)) || (ui.sheet.n && !member(ui.sheet.n)))) ui.sheet = null;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できない環境 */ }
      ui.keep = true; render();
    }
    if (pchg && !changed) { ui.keep = true; render(); }
    syncDiff(); sySave(); syncUI();
    if (SY.out.length || (typeof PH !== 'undefined' && PH.out.length)) syncSoon(first ? 0 : 1500);
  }).catch((e) => { syBusy = false; syFail++; const m = String((e && e.message) || e).slice(0, 80); syErr = (/Load failed|Failed to fetch|NetworkError/i.test(m) ? 'つながりませんでした' : m) + (syFail <= 4 ? '（自動でやり直します）' : ''); syncUI(); if (syFail <= 4) syncSoon(4000 * syFail + Math.random() * 3000); });   // 失敗したら、間をあけて自動でやり直す
}
// 登録の画面（スプレッドシートにつないだとき）
function vCode() {
  return '<div class="pad"><h1>確認コードを入れる</h1><p class="sub">' + esc(SY.email) + ' に6けたの数字を送りました。届かないときは、迷惑メールも見てください。</p>' +
    '<div class="row"><input class="inp" id="code" inputmode="numeric" maxlength="6" placeholder="6けたの数字" aria-label="確認コード"><button class="btn p" data-a="verify">確認</button></div>' +
    '<label class="row" style="margin-top:14px;font-size:15px;gap:10px"><input type="checkbox" id="trust" checked style="width:22px;height:22px"><span>このスマホではログインしたままにする（約1か月。使っているあいだは延びます）</span></label><p class="note">ほかの人と共用のスマホやパソコンでは、チェックを外してください。</p>' +
    '<button class="btn s" style="margin-top:16px" data-a="relogin">メールアドレスからやり直す</button></div>';
}
function vWait() {
  const o = SY.status === 'out';
  return '<div class="pad"><h1>' + (o ? '参加が認められませんでした' : '読み込み中です') + '</h1><p class="sub">' + (o ? '代表に確かめてください。' : '少し待っても変わらないときは、電波を確かめて「更新」を押してください。') + '</p><div class="row wrap"><button class="btn p" data-a="syncnow">更新</button><button class="btn s" data-a="relogin">登録からやり直す</button></div></div>';
}
function syncInit() {
  Object.assign(act, {
    verify() { const c = val('code'), tr = document.getElementById('trust'); if (!c) return fail('確認コードを入れてください'); SY.trust = !tr || tr.checked; ui.keep = true; toast('確認しています…'); api({ a: 'verify', email: SY.email, code: c }).then((r) => { if (r.err) { toast(r.err); render(); return; } SY.token = r.token; SY.nick = r.nick; SY.step = ''; SY.rev = 0; SY.pulled = false; SY.base = {}; SY.out = []; S.me = r.nick; sySave(); save(); ui.toast = ''; render(); syncNow(); }).catch(() => { toast('つながりませんでした。電波を確かめてください'); render(); }); },
    relogin() { try { sessionStorage.removeItem('hc-tok'); } catch (e) { /* 使えない環境 */ } SY = { token: '', trust: true, email: '', nick: '', step: '', rev: 0, pulled: false, base: {}, out: [], status: '' }; S.me = null; sySave(); },
    syncnow() { syncNow(); toast('更新しています…'); },
  });
  if (!SY.token && S.me) { S.me = null; render(); }
  window.addEventListener('online', () => syncSoon(0)); window.addEventListener('offline', syncUI);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSoon(0); });
  setInterval(() => { if (!document.hidden) syncNow(); }, 45000);
  syncUI(); if (SY.token) syncNow();
}
function syncRegister() {
  const n = val('nick'), mail = val('mail');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return fail('メールアドレスを正しく入れてください');
  if (!n && !ui.login) return fail('ニックネームを入れてください');
  ui.keep = true; toast('確認コードを送っています…');
  api({ a: 'register', email: mail, nick: ui.login ? '' : n }).then((r) => { if (r.err) { ui.keep = true; toast(ui.login && r.err.indexOf('ニックネーム') >= 0 ? 'このメールアドレスは登録されていません。「はじめて登録」から登録してください' : r.err); render(); return; } SY.email = mail; SY.nick = r.nick; SY.step = 'code'; sySave(); ui.toast = ''; render(); }).catch(() => { ui.keep = true; toast('つながりませんでした。電波を確かめてください'); render(); });
}

// ニックネームの変更は、サーバーで一括して行う（会員表と、これまでの記録の名前をそろえて直すため）
function syncRename(n) {
  if (navigator.onLine === false) return fail('圏外では名前を変えられません');
  if (S.members.some((m) => m.name !== S.me && norm(m.name) === norm(n))) return fail('その名前はほかの人が使っています');
  ui.keep = true; toast('名前を変えています…');
  syncNow().then(() => api({ a: 'rename', token: SY.token, nick: n })).then((r) => {
    if (r.err) { ui.keep = true; toast(r.err === 'auth' ? 'ログインし直してください' : r.err === '不明な操作です' ? '名前の変更には、スプレッドシート側のスクリプトの更新が必要です（代表に伝えてください）' : r.err); render(); return; }
    S.me = r.nick; SY.nick = r.nick; sySave(); localStorage.setItem(KEY, JSON.stringify(S));
    return syncNow().then(() => { toast('ニックネームを「' + r.nick + '」に変えました'); render(); });
  }).catch(() => { ui.keep = true; toast('名前を変えられませんでした。電波のよい所でもう一度試してください'); render(); });
}
