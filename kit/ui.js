// ===== kit comun: interfața (meniu, file, listă, ferestre, setări, salvare, buclă) =====
// Jocul definește în ui.js: TABS, badge(id), RENDER{tab:(it,T)}, toolsHtml(), ACT{a:(i,el)}, hudUpdate(), bannerHtml(),
// tipState(), sceneTap(x,y), keyTap(), onStart(), ICO, rewText(r), skinSwatch(s), statVal(k), PORT, onEmit(k,d).
const $ = id => document.getElementById(id);
for (const l of LANGS) TX[l] = Object.assign({}, TXC[l], TX[l]);
let tab = 'main', buyN = 1, playing = false, lastWall = 0, accUi = 0, accSave = 0;
const LIST = { tab: null, map: {} }; const MQ = []; let modalOpen = false; let bannerH = '';
const L = () => TX[S.lang] || TX.en;
function fs(s, ...a) { return String(s).replace(/\{(\d)\}/g, (_, i) => a[i]); }
const SUF = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid'];
function fmt(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 > 0.05 ? n.toFixed(1) : String(Math.floor(n));
  if (S.opts.sci && n >= 1e6) return n.toExponential(2).replace('e+', 'e');
  const e = Math.floor(Math.log10(n) / 3); if (e - 1 >= SUF.length) return n.toExponential(2).replace('e+', 'e');
  const v = n / Math.pow(10, e * 3); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + SUF[e - 1];
}
function fmtT(sec) {
  sec = Math.max(0, Math.ceil(sec)); const T = L(), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  if (d) return d + T.d + ' ' + h + T.h; if (h) return h + T.h + ' ' + String(m).padStart(2, '0') + T.m; if (m) return m + T.m + ' ' + String(s).padStart(2, '0') + T.s; return s + T.s;
}
function toast(msg, gold) { const d = document.createElement('div'); d.className = 'toast' + (gold ? ' gold' : ''); d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => d.remove(), 2600); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
function float(x, y, s, col) { SC.floats.push({ x, y, s, t: 0, col }); if (SC.floats.length > 30) SC.floats.shift(); }
const btn = (a, i, inner, cls, dis) => `<button class="${cls || ''}" data-a="${a}"${i != null ? ` data-i="${i}"` : ''}${dis ? ' disabled' : ''}>${inner}</button>`;

// ---------- listă cu actualizare pe bucăți ----------
function setList(items) {
  const Lr = $('list');
  if (LIST.tab !== tab) { Lr.innerHTML = ''; LIST.map = {}; LIST.tab = tab; Lr.scrollTop = 0; }
  const seen = {}; let prev = null;
  for (const it of items) {
    let e = LIST.map[it.k]; if (!e) { e = document.createElement('div'); e.dataset.k = it.k; LIST.map[it.k] = e; e._h = null; }
    if (e._h !== it.h) { e.innerHTML = it.h; e._h = it.h; }
    const nx = prev ? prev.nextSibling : Lr.firstChild; if (nx !== e) Lr.insertBefore(e, nx); prev = e; seen[it.k] = 1;
  }
  for (const k in LIST.map) if (!seen[k]) { LIST.map[k].remove(); delete LIST.map[k]; }
  updateLive(Lr);
}
const LV = {
  cd: ts => fmtT((+ts - now()) / 1000),
  day: i => { const d = S.day && S.day.ch[i]; return d ? fmt(Math.min(d.p, d.n)) + ' / ' + fmt(d.n) : ''; },
  dayB: i => { const d = S.day && S.day.ch[i]; return d ? Math.min(100, d.p / d.n * 100) : 0; },
  evt: () => S.ev ? fmt(S.ev.tot) : '0',
  stat: k => statVal(k)
};
function updateLive(root) {
  for (const e of root.querySelectorAll('[data-lv]')) { const [f, x] = e.dataset.lv.split('|'); const v = String(LV[f](x)); if (e.textContent !== v) e.textContent = v; }
  for (const e of root.querySelectorAll('[data-bar]')) { const [f, x] = e.dataset.bar.split('|'); e.style.width = Math.max(0, Math.min(100, LV[f](x))).toFixed(1) + '%'; }
}

// ---------- file ----------
let tabsH = '';
function renderTabs() {
  const wide = $('panel').clientWidth > 560; const z = S.tut >= 4 ? season() : null;
  const h = TABS.filter(x => !x.show || x.show()).map(x => {
    const ico = x.id === 'event' && z ? SEASON_ICO[z.s.id] : x.ico; const b = x.id === 'event' ? eventBadge() : badge(x.id);
    return `<button data-tab="${x.id}" class="${x.id === tab ? 'on' : ''}${tabHl(x.id) ? ' hl' : ''}">${ico}${wide || x.id === tab ? ' ' + L().tabs[x.id] : ''}${b ? '<em>' + b + '</em>' : ''}</button>`;
  }).join('');
  if (h !== tabsH) { $('tabs').innerHTML = h; tabsH = h; }
}
function eventBadge() { return (S.ev && !S.ev.ended && (TRACK.some((_, i) => trackReady(i)) || bonusReady())) || (S.day && (S.day.login || S.day.ch.some(d => d.done && !d.got))) ? '!' : 0; }
function setTab(id) { tab = id; LIST.tab = null; renderTabs(); renderPanel(); if (typeof onTab === 'function') onTab(id); }
function renderPanel() {
  const th = toolsHtml(); if ($('tools')._h !== th) { $('tools').innerHTML = th; $('tools')._h = th; }
  const it = []; const f = RENDER[tab]; if (f) f(it, L()); setList(it);
}
function renderEvent(it, T) {
  const z = S.tut >= 4 ? season() : null;
  if (z) {
    const N = T.sea[z.s.id], ico = SEASON_ICO[z.s.id];
    it.push({ k: 'eh' + z.key, h: `<div class="h3"><span>${ico} ${N[0]}</span><span class="small">${T.evEnds} <b data-lv="cd|${z.endTs}"></b></span></div><div class="note">${N[2]}</div><div class="card"><b>${ico} ${N[1]}: <span data-lv="evt|0"></span></b></div><div class="h3">${T.evTrack}</div>` });
    TRACK.forEach((tr, i) => {
      const got = S.ev && S.ev.claimed > i, rd = trackReady(i), r = tr.r;
      const txt = r[0] === 'skin' ? '🎨 ' + T.skinN[SKINS.findIndex(s => s.id === z.s.id + r[1])] : rewText(r);
      it.push({ k: 't' + i + got + rd, h: `<div class="trk ${got ? 'got' : ''}"><div class="at">${tr.at}</div><div class="tx">${txt}</div>${got ? '✅' : btn('tr', i, T.claim, rd ? 'pri' : '', !rd)}</div>` });
    });
    if (S.ev && S.ev.claimed >= TRACK.length) it.push({ k: 'bo' + bonusReady() + (S.ev.bonus || 0), h: `<div class="trk"><div class="at">${bonusAt()}</div><div class="tx">${T.evBonus}: ${rewText(BONUS_REW)}</div>${btn('bo', null, T.claim, bonusReady() ? 'pri' : '', !bonusReady())}</div>` });
  } else { const n = nextSeasonStart(); it.push({ k: 'none', h: `<div class="note">${fs(T.evNone, n.st.toLocaleDateString(S.lang))}</div>` }); }
  if (S.day) {
    it.push({ k: 'lg' + S.day.key + S.day.login, h: `<div class="h3">📅 ${T.login}<span class="small">${fs(T.streak, S.day.streak)}</span></div><div class="trk ${S.day.login ? '' : 'got'}"><div class="at">${fs(T.loginT, S.day.streak)}</div><div class="tx">${rewText(loginReward())}</div>${S.day.login ? btn('lg', null, T.claim, 'pri') : '✅'}</div><div class="h3">${T.daily}</div>` });
    S.day.ch.forEach((d, i) => it.push({ k: 'd' + S.day.key + i + d.done + d.got, h: `<div class="obj ${d.got ? 'done' : ''}"><div class="ck">${d.got ? '✅' : '🎯'}</div><div class="tx"><div>${fs(T.dch[d.k], fmt(d.n))}</div>${d.done ? '' : `<div class="small" data-lv="day|${i}"></div><div class="bar"><i data-bar="dayB|${i}"></i></div>`}</div>${d.done && !d.got ? btn('dl', i, T.claim + ' ' + rewText(DAILY_REW), 'pri') : ''}</div>` }));
  }
  it.push({ k: 'wk' + weekly().id, h: `<div class="note">📆 ${fs(T.week, T.weekN[weekly().id])}</div>` });
}
function renderMore(it, T) {
  it.push({ k: 'set', h: `<div class="row" style="display:flex;gap:8px">${btn('set', null, '⚙️ ' + T.settings, '', 0).replace('<button', '<button style="flex:1"')}</div>` });
  it.push({ k: 'achh' + S.ach.length, h: `<div class="h3">🏆 ${T.ach}<span class="small">${fs(T.achInfo, S.ach.length, ACH.length, Math.round(ACH_BONUS * 100 * S.ach.length))}</span></div><div class="grid">${ACH.map((a, i) => `<div class="ach ${has(S.ach, i) ? '' : 'off'}"><div class="i">${has(S.ach, i) ? '🏆' : '🔒'}</div><b>${T.achN[i]}</b>${fs(T.achD[a[0]], fmt(a[1]))}</div>`).join('')}</div>` });
  it.push({ k: 'sk' + S.skin + S.skins.length, h: `<div class="h3">🎨 ${T.skins}</div>` + SKINS.map((s, i) => has(S.skins, s.id) ? `<div class="trk">${skinSwatch(s)}<div class="tx">${T.skinN[i]}</div>${S.skin === s.id ? `<span class="small">${T.inUse}</span>` : btn('sk', s.id, T.use)}</div>` : '').join('') + `<div class="small">${S.skins.length}/${SKINS.length}</div>` });
  it.push({ k: 'st', h: `<div class="h3">📊 ${T.stats}</div>` + Object.keys(T.st).map(k => `<div class="stat"><span>${T.st[k]}</span><b data-lv="stat|${k}"></b></div>`).join('') });
}
function renderBanner() {
  const h = bannerHtml() || '';
  if (h !== bannerH) { bannerH = h; $('banner').innerHTML = h; $('banner').classList.toggle('on', !!h); }
  if (h) updateLive($('banner'));
}
function updateTip() {
  const s = tipState(); const tip = $('tip'); const on = playing && !modalOpen && !!s;
  tip.classList.toggle('on', on); if (on) { tip.textContent = s.text; tip.style.top = s.top || '44%'; }
}

// ---------- ferestre ----------
function openModal(h, onClose) { modalOpen = true; $('mbox').innerHTML = h; $('modal').classList.add('on'); $('modal')._close = onClose; $('modal').scrollTop = 0; updateTip(); }
function closeModal() { $('modal').classList.remove('on'); modalOpen = false; const f = $('modal')._close; $('modal')._close = null; if (f) f(); if (MQ.length) MQ.shift()(); updateTip(); }
function queue(f) { if (modalOpen) MQ.push(f); else f(); }
function showStory(k) { const T = L(); openModal(`<h2>${fs(T.chapter, k + 1)} · ${T.chN[k]}</h2><div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`, () => { if (S.story < k) S.story = k; }); }
function showEnding() { const T = L(); openModal(`<h2>${T.ending[0]}</h2><div class="story"><div class="pt">🎆</div><div>${T.ending[1]}</div></div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`); }
function showAway(r) { const T = L(); openModal(`<h2>${T.away}</h2><div class="note" style="text-align:center">${fs(T.awayT, fmtT(r.sec))}</div><div style="text-align:center;font-size:22px;font-weight:900;color:var(--acc)">${(r.lines || awayLines(r)).join('<br>')}</div><div class="small" style="text-align:center">${fs(T.awayCap, fmtT(r.cap), Math.round(r.eff * 100))}</div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`); }
function showLogin() { const T = L(); openModal(`<h2>📅 ${T.login}</h2><div class="note" style="text-align:center">${fs(T.loginT, S.day.streak)}</div><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">${LOGIN.map((r, i) => `<div class="ach ${i === (S.day.streak - 1) % LOGIN.length ? '' : 'off'}" style="min-width:52px">${i + 1}<br>${rewText(r).split(' ')[0]}</div>`).join('')}</div><div class="row"><button class="pri" data-m="login">${T.claim}: ${rewText(loginReward())}</button></div>`); }
function showSettings() {
  const T = L(), o = S.opts, tg = v => v ? T.on : T.off;
  openModal(`<h2>⚙️ ${T.settings}</h2>
  <div class="set"><span>${T.lang}</span><button data-m="lang">🌐 ${S.lang.toUpperCase()}</button></div>
  <div class="set"><span>${T.sfx}</span><button data-m="sfx">${tg(o.sfx)}</button></div>
  <div class="set"><span>${T.music}</span><button data-m="mus">${tg(o.mus)}</button></div>
  <div class="set"><span>${T.vol}</span><input type="range" id="vol" min="0" max="1" step="0.05" value="${o.vol}"></div>
  <div class="set"><span>${T.sci}</span><button data-m="sci">${tg(o.sci)}</button></div>
  <div class="set"><span>${T.motion}</span><button data-m="motion">${tg(o.motion)}</button></div>
  <div class="set"><button data-m="export">${T.exp}</button><button data-m="import">${T.imp}</button></div>
  <div class="set"><span></span><button data-m="reset" style="color:var(--bad)">${T.reset}</button></div>
  <div id="ioBox"></div><div class="small" style="text-align:center;margin-top:8px">${fs(T.ver, VERSION)}</div>
  <div class="row"><button class="pri" data-m="close">${T.close}</button></div>`);
  $('vol').oninput = e => { S.opts.vol = +e.target.value; auVol(); };
}
function confirmBox(q, yes) { const T = L(); openModal(`<h2>❓</h2><div class="note" style="text-align:center">${q}</div><div class="row"><button data-m="close">${T.cancel}</button><button class="pri" data-m="yes">${T.confirm}</button></div>`); $('modal')._yes = yes; }
function modalAct(a) {
  const T = L();
  if (a === 'close') return closeModal();
  if (a === 'yes') { const f = $('modal')._yes; $('modal')._yes = null; closeModal(); if (f) f(); return; }
  if (a === 'login') { claimLogin(); sfx('up'); return closeModal(); }
  if (a === 'lang') { S.lang = LANGS[(LANGS.indexOf(S.lang) + 1) % LANGS.length]; applyLang(); return showSettings(); }
  if (['sfx', 'mus', 'sci', 'motion'].includes(a)) { S.opts[a] = S.opts[a] ? 0 : 1; auVol(); LIST.tab = null; return showSettings(); }
  if (a === 'export') { const code = btoa(unescape(encodeURIComponent(serialize()))); $('ioBox').innerHTML = `<textarea id="ioT" style="width:100%;height:80px;font-size:11px" readonly>${code}</textarea>`; try { navigator.clipboard.writeText(code).then(() => toast(T.copied), () => { }); } catch (e) { } return; }
  if (a === 'import') { $('ioBox').innerHTML = `<div class="small">${T.impQ}</div><textarea id="ioT" style="width:100%;height:80px;font-size:11px"></textarea><div class="row"><button class="pri" data-m="doImport">${T.imp}</button></div>`; return; }
  if (a === 'doImport') { try { S = deserialize(decodeURIComponent(escape(atob($('ioT').value.trim())))); save(); location.reload(); } catch (e) { toast(T.impBad); sfx('err'); } return; }
  if (a === 'reset') return confirmBox(T.resetQ, () => { resetState(true); save(); location.reload(); });
}

// ---------- acțiuni ----------
const ACT_COMMON = {
  mode: i => { buyN = i === 'max' ? 'max' : +i; return true; },
  tr: i => { const ok = !!claimTrack(+i); if (ok) sfx('ev'); return ok; },
  bo: () => { const ok = claimBonus(); if (ok) sfx('ev'); return ok; },
  lg: () => { const ok = !!claimLogin(); if (ok) sfx('up'); return ok; },
  dl: i => { const ok = claimDaily(+i); if (ok) sfx('up'); return ok; },
  sk: i => { if (has(S.skins, i)) S.skin = i; return true; },
  set: () => { showSettings(); return null; },
  story: i => { showStory(+i); return null; }
};
function act(a, i, el) {
  const f = ACT[a] || ACT_COMMON[a]; if (!f) return; const ok = f(i, el);
  if (ok === null) return; if (!ok) sfx('err');
  renderPanel(); hudUpdate(); renderBanner(); renderTabs();
}
LISTEN.push((k, d) => {
  const T = L();
  if (k === 'ach') { toast('🏆 ' + fs(T.achGot, T.achN[d]), true); sfx('ach'); }
  else if (k === 'skin') toast('🎨 ' + fs(T.skinGot, T.skinN[SKINS.findIndex(s => s.id === d)]), true);
  else if (k === 'dailyDone') { toast('🎯 ' + T.dailyDone); sfx('up'); }
  else if (k === 'won') queue(showEnding);
  if (typeof onEmit === 'function') onEmit(k, d);
});

// ---------- buclă, salvare, pornire ----------
function save() { try { localStorage.setItem(SAVE_KEY, serialize()); } catch (e) { } }
function refresh() { renderTabs(); renderPanel(); hudUpdate(); renderBanner(); updateTip(); }
function loop() {
  const wall = Date.now(); let dt = lastWall ? (wall - lastWall) / 1000 : 0; lastWall = wall;
  if (playing) {
    if (dt > 60) { const r = applyOffline(dt); if (r) queue(() => showAway(r)); dt = 0; }
    let left = Math.min(dt, 5); while (left > 0) { const s = Math.min(0.25, left); tick(s); left -= s; }
    accUi += dt; accSave += dt;
    if (accUi >= 0.25) { accUi = 0; refresh(); if (S.story < S.ch && !S.won && !modalOpen && S.tut >= 4) queue(() => showStory(S.ch)); }
    if (accSave >= 5) { accSave = 0; save(); }
  }
  draw(Math.min(dt, 0.1)); musicTick();
  requestAnimationFrame(loop);
}
function applyLang() {
  const T = L(); document.documentElement.lang = S.lang; $('mSub').textContent = T.sub; $('bPlay').textContent = hasSave ? T.cont : T.play;
  $('bNew').textContent = T.newGame; $('bNew').style.display = hasSave ? '' : 'none'; $('bMSet').textContent = '⚙️ ' + T.settings; $('bLang').textContent = '🌐 ' + S.lang.toUpperCase();
  $('ver').textContent = fs(T.ver, VERSION); LIST.tab = null; tabsH = ''; bannerH = ''; for (const id of ['res', 'abils', 'tools']) $(id)._h = null;
  if (playing) refresh();
}
let hasSave = false, pendingAway = null;
function boot() {
  S = newState();
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { S = deserialize(raw); hasSave = true; } } catch (e) { hasSave = false; S = newState(); }
  if (!S.lang) { const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); S.lang = LANGS.includes(n) ? n : 'en'; }
  if (hasSave) pendingAway = applyOffline((now() - S.last) / 1000);
  sceneInit(); applyLang(); $('menu').classList.add('on');
  $('bPlay').onclick = start; $('bNew').onclick = () => confirmBox(L().resetQ, () => { resetState(true); hasSave = false; start(); });
  $('bMSet').onclick = () => { auInit(); showSettings(); }; $('bLang').onclick = () => { S.lang = LANGS[(LANGS.indexOf(S.lang) + 1) % LANGS.length]; applyLang(); };
  $('bSet').onclick = showSettings;
  $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { setTab(b.dataset.tab); sfx('tap'); } };
  const clickAct = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset.i, b); };
  for (const id of ['list', 'tools', 'banner', 'abils']) $(id).onclick = clickAct;
  $('mbox').onclick = e => { const b = e.target.closest('[data-m]'); if (b) modalAct(b.dataset.m); };
  $('sc').addEventListener('pointerdown', e => { auInit(); if (!playing) return; const r = SC.cv.getBoundingClientRect(); sceneTap(e.clientX - r.left, e.clientY - r.top); refresh(); });
  addEventListener('keydown', e => { if (e.code === 'Space' && playing && !modalOpen) { e.preventDefault(); sceneTap(SC.w / 2, SC.h / 2, true); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  addEventListener('pagehide', save);
  requestAnimationFrame(loop);
}
function start() {
  auInit(); $('menu').classList.remove('on'); playing = true; lastWall = Date.now(); daySync(); sceneResize();
  if (S.story < 0) queue(() => showStory(0));
  if (pendingAway) { const r = pendingAway; pendingAway = null; queue(() => showAway(r)); }
  if (S.day && S.day.login && S.tut >= 4) queue(showLogin);
  onStart(); refresh(); save();
}
