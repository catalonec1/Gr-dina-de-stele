// ===== interfața =====
const $ = id => document.getElementById(id);
let tab = 'build', buyN = 1, playing = false, lastWall = 0, accUi = 0, accSave = 0;
const LIST = { tab: null, map: {} }; const MQ = []; let modalOpen = false; let bannerH = '';
const PORT = ['👩‍✈️', '🧑‍🔧', '👩‍✈️', '🧑‍🔧', '🐈', '👩‍✈️'];
const ICO = { coins: '🪙', ore: '🪨', bp: '📐', seals: '⚜️' };
const L = () => TX[S.lang] || TX.en;
function fs(s, ...a) { return String(s).replace(/\{(\d)\}/g, (_, i) => a[i]); }
function t(k, ...a) { return fs(L()[k], ...a); }
const SUF = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid'];
function fmt(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 > 0.05 ? n.toFixed(1) : String(Math.floor(n));
  if (S.opts.sci && n >= 1e6) return n.toExponential(2).replace('e+', 'e');
  const e = Math.floor(Math.log10(n) / 3); if (e - 1 >= SUF.length) return n.toExponential(2).replace('e+', 'e');
  const v = n / Math.pow(10, e * 3); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + SUF[e - 1];
}
function fmtT(sec) {
  sec = Math.max(0, Math.ceil(sec)); const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  if (d) return d + L().d + ' ' + h + L().h; if (h) return h + L().h + ' ' + String(m).padStart(2, '0') + L().m; if (m) return m + L().m + ' ' + String(s).padStart(2, '0') + L().s; return s + L().s;
}
function costH(c) {
  let h = '';
  if (c.c) h += `<span class="cost ${S.coins >= c.c * (1 - 1e-9) ? '' : 'no'}">${ICO.coins} ${fmt(c.c)}</span> `;
  if (c.ore) h += `<span class="cost ${S.ore >= c.ore * (1 - 1e-9) ? '' : 'no'}">${ICO.ore} ${fmt(c.ore)}</span> `;
  if (c.bp) h += `<span class="cost ${S.bp >= c.bp ? '' : 'no'}">${ICO.bp} ${c.bp}</span>`;
  if (c.seals) h += `<span class="cost ${S.seals >= c.seals ? '' : 'no'}">${ICO.seals} ${c.seals}</span>`;
  return h;
}
function effText(e, m) {
  const E = L().eff;
  if (e.startsWith('isl')) return fs(E.isl, L().isl[+e.slice(3)], m);
  if (e === 'tapPct') return fs(E.tapPct, Math.round(m * 100)); if (e === 'airFreq') return fs(E.airFreq, Math.round((m - 1) * 100));
  return fs(E[e], String(m).replace('.', S.lang === 'en' ? '.' : ','));
}
function toast(msg, gold) { const d = document.createElement('div'); d.className = 'toast' + (gold ? ' gold' : ''); d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => d.remove(), 2600); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
function float(x, y, s, col) { SC.floats.push({ x, y, s, t: 0, col }); if (SC.floats.length > 30) SC.floats.shift(); }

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
  obj: j => { const o = CH[S.isl].o[j]; return fmt(Math.min(objVal(o), o[1])) + ' / ' + fmt(o[1]); },
  objB: j => { const o = CH[S.isl].o[j]; return Math.min(100, objVal(o) / o[1] * 100); },
  cd: ts => fmtT((+ts - now()) / 1000),
  con: i => { const c = S.cons[i]; return c ? fmt(Math.min(c.p, c.n)) + ' / ' + fmt(c.n) : ''; },
  conB: i => { const c = S.cons[i]; return c ? Math.min(100, c.p / c.n * 100) : 0; },
  day: i => { const d = S.day && S.day.ch[i]; return d ? fmt(Math.min(d.p, d.n)) + ' / ' + fmt(d.n) : ''; },
  dayB: i => { const d = S.day && S.day.ch[i]; return d ? Math.min(100, d.p / d.n * 100) : 0; },
  evc: () => S.ev ? fmt(S.ev.cur) : '0', evt: () => S.ev ? fmt(S.ev.tot) : '0',
  seal: () => fmt(1e10 * Math.pow(sealsFor(S.total) + 1, 5)), sealN: () => fmt(sealsFor(S.total)),
  bridgeB: () => { const c = bridgeCost(); return Math.min(100, S.coins / c.c * 100); },
  stat: k => k === 'play' ? fmtT(S.st.play) : k === 'life' ? fmt(S.life) : k === 'best' ? fmt(S.st.best) + L().perSec : fmt(S.st[k])
};
function updateLive(root) {
  for (const e of root.querySelectorAll('[data-lv]')) { const [f, x] = e.dataset.lv.split('|'); const v = LV[f](x); if (e.textContent !== v) e.textContent = v; }
  for (const e of root.querySelectorAll('[data-bar]')) { const [f, x] = e.dataset.bar.split('|'); e.style.width = LV[f](x).toFixed(1) + '%'; }
}

// ---------- file ----------
const TABS = [
  { id: 'build', ico: '🏗️' }, { id: 'ups', ico: '⬆️' }, { id: 'camp', ico: '📜' },
  { id: 'con', ico: '📋', show: () => conOpen() }, { id: 'work', ico: '🔧', show: () => resOpen() },
  { id: 'charter', ico: '⚜️', show: () => treeOpen() }, { id: 'exp', ico: '🎈', show: () => expOpen() },
  { id: 'event', ico: '📅' }, { id: 'more', ico: '⋯' }
];
function badge(id) {
  if (id === 'ups') return upsAvailable();
  if (id === 'camp') return canBridge() ? '!' : 0;
  if (id === 'work') return RES.some(r => !has(S.res, r.id) && S.bp >= r.c) ? '!' : 0;
  if (id === 'exp') return S.exps.some(x => x && x.end <= now()) ? '!' : S.exps.some(x => !x) ? '+' : 0;
  if (id === 'event') return (S.ev && !S.ev.ended && (TRACK.some((_, i) => trackReady(i)) || bonusReady())) || (S.day && (S.day.login || S.day.ch.some(d => d.done && !d.got))) ? '!' : 0;
  if (id === 'charter') return SEAL.some((r, i) => !has(S.tree, r.id) && S.seals >= r.c && (i === 0 || has(S.tree, SEAL[i - 1].id))) ? '!' : 0;
  return 0;
}
let tabsH = '';
function renderTabs() {
  const wide = $('panel').clientWidth > 560; const z = season();
  const h = TABS.filter(x => !x.show || x.show()).map(x => {
    const ico = x.id === 'event' && z && S.tut >= 4 ? z.s.ico : x.ico; const b = badge(x.id);
    return `<button data-tab="${x.id}" class="${x.id === tab ? 'on' : ''}${S.tut === 2 && x.id === 'camp' ? ' hl' : ''}">${ico}${wide || x.id === tab ? ' ' + L().tabs[x.id] : ''}${b ? '<em>' + b + '</em>' : ''}</button>`;
  }).join('');
  if (h !== tabsH) { $('tabs').innerHTML = h; tabsH = h; }
}
function setTab(id) {
  tab = id; LIST.tab = null; renderTabs(); renderPanel();
  if (id === 'camp' && S.tut === 2) { S.tut = 3; S.next.air = 0; updateTip(); }
}
function renderTools() {
  const h = tab === 'build' ? `${t('buyX')}: ` + [1, 10, 'max'].map(n => `<button data-a="mode" data-i="${n}" class="${buyN === n ? 'on' : ''}">${n === 'max' ? 'Max' : '×' + n}</button>`).join('') : '';
  if ($('tools')._h !== h) { $('tools').innerHTML = h; $('tools')._h = h; }
}
function renderPanel() {
  renderTools(); const T = L(), it = [];
  if (tab === 'build') {
    for (let i = 0; i < BLD.length; i++) {
      const isl = Math.floor(i / 3);
      if (isl > S.isl + 1) break;
      if (isl === S.isl + 1) { it.push({ k: 'b' + i, h: `<div class="it lock"><div class="ic">🔒</div><div class="tx"><div class="nm">${T.bld[i]}</div><div class="ds">${fs(T.locked, T.isl[isl])}</div></div></div>` }); continue; }
      let n = buyN === 'max' ? Math.max(1, maxBuy(i, S.own[i], S.coins)) : buyN; const c = costN(i, S.own[i], n); const can = S.coins >= c * (1 - 1e-9);
      const ore = BLD[i].ore ? ` · ${ICO.ore} ${fmt(BLD[i].ore * Math.pow(1.5, S.bu[i]) * oreM())}${T.perSec}` : '';
      it.push({ k: 'b' + i, h: `<button class="it ${can ? 'can' : ''}${S.tut === 1 && i === 0 ? ' hl' : ''}" data-a="b" data-i="${i}"><div class="ic">${BLD_ICO[i]}</div><div class="tx"><div class="nm">${T.bld[i]}${n > 1 ? ' <span class="pill">×' + n + '</span>' : ''}</div><div class="ds">+${fmt(BLD[i].r * bldM(i) * globalM())}${T.perSec} ${T.each}${ore}</div></div><div class="rt">${costH({ c })}</div><div class="cnt">${S.own[i]}</div></button>` });
    }
  } else if (tab === 'ups') {
    const ups = [];
    for (let i = 0; i < BLD.length; i++) if (upReady(i)) { const c = upCost(i); ups.push({ c, h: `<button class="it ${canPay(c) ? 'can' : ''}" data-a="u" data-i="${i}"><div class="ic">${BLD_ICO[i]}</div><div class="tx"><div class="nm">${fs(T.upB, T.bld[i])}</div><div class="ds">${fs(T.upBd, T.bld[i])}</div></div><div class="rt">${costH(c)}</div></button>`, k: 'u' + i }); }
    GUP.forEach((g, gi) => { if (gupVisible(g)) { const c = { c: g.c * costMul(), ore: g.ore || 0 }; ups.push({ c, k: 'g' + g.id, h: `<button class="it ${canPay(c) ? 'can' : ''}" data-a="g" data-i="${g.id}"><div class="ic">✨</div><div class="tx"><div class="nm">${T.gup[gi]}</div><div class="ds">${effText(g.e, g.m)}</div></div><div class="rt">${costH(c)}</div></button>` }); } });
    ups.sort((a, b) => a.c.c - b.c.c); for (const u of ups) it.push(u);
    if (!ups.length) it.push({ k: 'none', h: `<div class="note">${T.noUps}</div>` });
  } else if (tab === 'camp') renderCamp(it, T);
  else if (tab === 'con') {
    it.push({ k: 'info', h: `<div class="note">${T.conInfo}</div>` });
    S.cons.forEach((c, i) => it.push({ k: 'c' + c.end + c.t, h: `<div class="obj"><div class="ck">📋</div><div class="tx"><div>${fs(T.con[c.t], fmt(c.n))}</div><div class="small"><span data-lv="con|${i}"></span> · ⏳ <span data-lv="cd|${c.end}"></span> · ${T.reward}: ${ICO.coins} ${fmt(c.c * conReward(c))}${c.bp ? ' + ' + ICO.bp + ' ' + Math.round(c.bp * conReward(c)) : ''}</div><div class="bar"><i data-bar="conB|${i}"></i></div></div></div>` }));
    if (S.cons.length < slots()) it.push({ k: 'wait', h: `<div class="note">${T.conNone} ⏳ <span data-lv="cd|${S.next.con}"></span></div>` });
  } else if (tab === 'work') {
    it.push({ k: 'info', h: `<div class="note">${T.workInfo}<br><b>${ICO.bp} ${S.bp}</b></div>` });
    RES.forEach((r, i) => { const own = has(S.res, r.id); it.push({ k: 'r' + i, h: `<button class="it ${!own && S.bp >= r.c ? 'can' : ''}" data-a="r" data-i="${r.id}" ${own ? 'disabled' : ''}><div class="ic">${own ? '✅' : '🔧'}</div><div class="tx"><div class="nm">${T.res[i][0]}</div><div class="ds">${T.res[i][1]}</div></div><div class="rt">${own ? '' : costH({ bp: r.c })}</div></button>` }); });
  } else if (tab === 'charter') renderCharter(it, T);
  else if (tab === 'exp') {
    it.push({ k: 'info', h: `<div class="note">${T.expInfo}</div>` });
    S.exps.forEach((x, s) => {
      if (!x) it.push({ k: 'e' + s, h: `<div class="h3">🎈 ${fs(T.expSlot, s + 1)}</div><div class="card" style="display:flex;gap:6px;flex-wrap:wrap">${EXP.map((e, j) => `<button style="flex:1;min-width:110px" data-a="ex" data-i="${s}:${e.id}"><b>${T.expN[j][0]}</b><br><span class="small">${T.expN[j][1]}</span></button>`).join('')}</div>` });
      else if (x.end > now()) it.push({ k: 'e' + s + x.end, h: `<div class="h3">🎈 ${fs(T.expSlot, s + 1)}</div><div class="obj"><div class="ck">☁️</div><div class="tx">${T.expN[EXP.findIndex(e => e.id === x.id)][0]} · ${T.expBack} <b data-lv="cd|${x.end}"></b></div></div>` });
      else it.push({ k: 'e' + s + 'd' + x.end, h: `<div class="h3">🎈 ${fs(T.expSlot, s + 1)}</div><button class="it can" data-a="ec" data-i="${s}"><div class="ic">🎁</div><div class="tx"><div class="nm">${T.expCollect}</div><div class="ds">${ICO.coins} ${fmt(x.c)} · ${ICO.ore} ${fmt(x.ore)} · ${ICO.bp} ${x.bp}</div></div></button>` });
    });
  } else if (tab === 'event') renderEvent(it, T);
  else if (tab === 'more') renderMore(it, T);
  setList(it);
}
function renderCamp(it, T) {
  if (S.won) {
    it.push({ k: 'end', h: `<div class="story"><div class="pt">🌉</div><div><b>${T.ending[0]}</b><br>${T.ending[1]}<br><br><b>${fs(T.frontier, frontier())}</b></div></div>` });
  } else {
    const k = S.isl, C = CH[k];
    it.push({ k: 'hd' + k, h: `<div class="h3"><span>${fs(T.chapter, k + 1)}/6 · ${T.isl[k]}</span><button data-a="story" data-i="${k}">💬</button></div><div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div>` });
    C.o.forEach((o, j) => {
      const d = objDone(k, j); const txt = o[0] === 'own' ? fs(T.obj.own, fmt(o[1]), T.bld[o[2]]) : fs(T.obj[o[0]], fmt(o[1]));
      it.push({ k: 'o' + k + j + d, h: `<div class="obj ${d ? 'done' : ''}"><div class="ck">${d ? '✅' : '⬜'}</div><div class="tx"><div>${txt}</div>${d ? '' : `<div class="small" data-lv="obj|${j}"></div><div class="bar"><i data-bar="objB|${j}"></i></div>`}</div></div>` });
    });
    const bc = bridgeCost(), ready = chObjDone(k);
    const title = C.sky ? fs(T.skyB, S.sky + 1) : fs(T.bridge, T.isl[k + 1]);
    it.push({ k: 'br' + k + S.sky + ready + canBridge(), h: `<div class="h3">🌉 ${title}</div><div class="card"><div>${costH(bc)}</div>${ready ? `<div class="bar"><i data-bar="bridgeB|0"></i></div>` : `<div class="small">${T.bridgeNeed}</div>`}<div class="small" style="margin-top:4px">${C.sky ? '' : T.chRew}</div><div class="row"><button class="pri" data-a="br" ${canBridge() ? '' : 'disabled'}>${T.bridgeBtn}</button></div></div>` });
  }
  if (S.isl > 0) it.push({ k: 'past' + S.isl, h: `<div class="h3">🗺️</div>` + T.isl.slice(0, S.isl + (S.won ? 1 : 0)).map((n, i) => `<div class="obj done"><div class="ck">✅</div><div class="tx">${fs(T.chapter, i + 1)} · ${n}</div><button data-a="story" data-i="${i}">💬</button></div>`).join('') });
}
function renderCharter(it, T) {
  it.push({ k: 'hd' + S.seals + S.sealsEarned, h: `<div class="h3">⚜️ ${fs(T.sealsHave, S.seals, Math.round(3 * S.sealsEarned))}</div><div class="note">${T.charterInfo}</div>` });
  const n = sealsFor(S.total);
  it.push({ k: 'btn' + n, h: `<div class="card">${n >= 1 ? '' : `<div class="small">${fs(T.charterNo, fmt(1e10))}</div>`}<div class="small">${fs(T.charterNext, '')}<span data-lv="seal|0"></span></div><div class="row"><button class="pri" data-a="ch" ${n >= 1 ? '' : 'disabled'}>${fs(T.charterBtn, n)}</button></div></div>` });
  it.push({ k: 'ph', h: `<div class="h3">${T.perks}</div>` });
  SEAL.forEach((r, i) => { const own = has(S.tree, r.id), open = i === 0 || has(S.tree, SEAL[i - 1].id); it.push({ k: 's' + i + own + open, h: `<button class="it ${!own && open && S.seals >= r.c ? 'can' : ''} ${open || own ? '' : 'lock'}" data-a="s" data-i="${r.id}" ${own || !open ? 'disabled' : ''}><div class="ic">${own ? '✅' : open ? '⚜️' : '🔒'}</div><div class="tx"><div class="nm">${T.seal[i][0]}</div><div class="ds">${T.seal[i][1]}</div></div><div class="rt">${own ? '' : costH({ seals: r.c })}</div></button>` }); });
}
function nextSeasonStart() {
  const d = new Date(now()); let best = null;
  for (const s of SEASONS) { let y = d.getFullYear(); let st = new Date(y, s.from[0] - 1, s.from[1]); if (st < d) st = new Date(y + 1, s.from[0] - 1, s.from[1]); if (!best || st < best.st) best = { s, st }; }
  return best;
}
function renderEvent(it, T) {
  const z = S.tut >= 4 ? season() : null;
  if (z) {
    const N = T.sea[z.s.id];
    it.push({ k: 'eh' + z.key, h: `<div class="h3"><span>${z.s.ico} ${N[0]}</span><span class="small">${fs(T.evEnds, '')}<b data-lv="cd|${z.endTs}"></b></span></div><div class="note">${N[2]}</div><div class="card"><b>${z.s.ico} ${N[1]}: <span data-lv="evt|0"></span></b></div><div class="h3">${T.evTrack}</div>` });
    TRACK.forEach((tr, i) => {
      const got = S.ev && S.ev.claimed > i, rd = trackReady(i); const r = tr.r;
      const txt = r[0] === 'skin' ? fs(T.trk.skin, T.skinN[SKINS.findIndex(s => s.id === z.s.id + r[1])]) : r[0] === 'coins' ? fs(T.trk.coins, r[1] / 60) : r[0] === 'relic' ? fs(T.trk.relic, r[1] * 100) : fs(T.trk[r[0]], r[1]);
      it.push({ k: 't' + i + got + rd, h: `<div class="trk ${got ? 'got' : ''}"><div class="at">${tr.at}</div><div class="tx">${txt}</div>${got ? '✅' : `<button class="${rd ? 'pri' : ''}" data-a="tr" data-i="${i}" ${rd ? '' : 'disabled'}>${T.claim}</button>`}</div>` });
    });
    if (S.ev && S.ev.claimed >= TRACK.length) it.push({ k: 'bo' + bonusReady() + (S.ev.bonus || 0), h: `<div class="trk"><div class="at">${bonusAt()}</div><div class="tx">${T.evBonus}</div><button class="${bonusReady() ? 'pri' : ''}" data-a="bo" ${bonusReady() ? '' : 'disabled'}>${T.claim}</button></div>` });
  } else { const n = nextSeasonStart(); it.push({ k: 'none', h: `<div class="note">${fs(T.evNone, n.st.toLocaleDateString(S.lang))}</div>` }); }
  if (S.day) {
    const r = loginReward();
    it.push({ k: 'lg' + S.day.key + S.day.login, h: `<div class="h3">📅 ${T.login}<span class="small">${fs(T.streak, S.day.streak)}</span></div><div class="trk ${S.day.login ? '' : 'got'}"><div class="at">${fs(T.loginT, S.day.streak)}</div><div class="tx">${rewText(r)}</div>${S.day.login ? `<button class="pri" data-a="lg">${T.claim}</button>` : '✅'}</div><div class="h3">${T.daily}</div>` });
    S.day.ch.forEach((d, i) => it.push({ k: 'd' + S.day.key + i + d.done + d.got, h: `<div class="obj ${d.got ? 'done' : ''}"><div class="ck">${d.got ? '✅' : '🎯'}</div><div class="tx"><div>${fs(T.dch[d.k], fmt(d.n))}</div>${d.done ? '' : `<div class="small" data-lv="day|${i}"></div><div class="bar"><i data-bar="dayB|${i}"></i></div>`}</div>${d.done && !d.got ? `<button class="pri" data-a="dl" data-i="${i}">${T.claim} ${T.dailyR}</button>` : ''}</div>` }));
  }
  it.push({ k: 'wk' + weekly().id, h: `<div class="note">📆 ${fs(T.week, T.weekN[weekly().id])}</div>` });
}
function rewText(r) { const T = L(); if (r[0] === 'bp') return ICO.bp + ' ' + r[1]; if (r[0] === 'seals') return ICO.seals + ' ' + r[1]; if (r[0] === 'ore') return ICO.ore + ' ' + T.ore; return ICO.coins + ' ' + T.coins; }
function renderMore(it, T) {
  it.push({ k: 'set', h: `<div class="row" style="display:flex;gap:8px"><button style="flex:1" data-a="set">⚙️ ${T.settings}</button></div>` });
  it.push({ k: 'achh' + S.ach.length, h: `<div class="h3">🏆 ${T.ach}<span class="small">${fs(T.achInfo, S.ach.length, ACH.length, Math.round(ACH_BONUS * 100 * S.ach.length))}</span></div><div class="grid">${ACH.map((a, i) => `<div class="ach ${has(S.ach, i) ? '' : 'off'}"><div class="i">${has(S.ach, i) ? '🏆' : '🔒'}</div><b>${T.achN[i]}</b>${fs(T.achD[a[0]], fmt(a[1]))}</div>`).join('')}</div>` });
  it.push({ k: 'sk' + S.skin + S.skins.length, h: `<div class="h3">🚂 ${T.skins}</div>` + SKINS.map((s, i) => has(S.skins, s.id) ? `<div class="trk"><span class="sw" style="background:linear-gradient(90deg,${s.b} 60%,${s.r} 60% 80%,${s.a} 80%)"></span><div class="tx">${T.skinN[i]}</div>${S.skin === s.id ? `<span class="small">${T.inUse}</span>` : `<button data-a="sk" data-i="${s.id}">${T.use}</button>`}</div>` : '').join('') + `<div class="small">${S.skins.length}/${SKINS.length}</div>` });
  it.push({ k: 'st', h: `<div class="h3">📊 ${T.stats}</div>` + Object.keys(T.st).map(k => `<div class="stat"><span>${T.st[k]}</span><b data-lv="stat|${k}"></b></div>`).join('') });
}

// ---------- HUD, abilități, banner ----------
const BUFF_L = { od: '⚡×3', air: '🎈', aurora: '🌌×3', storm: '⛈️×½', fog: '🌫️👆×5', tail: '💨×1.5', gust: '🌀👆×10' };
function updateHud() {
  $('coins').textContent = ICO.coins + ' ' + fmt(S.coins); $('rate').textContent = '+' + fmt(rate()) + L().perSec + '  ·  👆 ' + fmt(tapPower());
  const z = S.tut >= 4 ? season() : null;
  const r = [(S.isl >= 1 || S.ore > 0) && ICO.ore + ' ' + fmt(S.ore), (S.isl >= 1 || S.bp > 0) && ICO.bp + ' ' + S.bp, S.sealsEarned > 0 && ICO.seals + ' ' + S.seals, z && S.ev && z.s.ico + ' ' + fmt(S.ev.cur)].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  if ($('res')._h !== r) { $('res').innerHTML = r; $('res')._h = r; }
  const t0 = now(); const b = S.buffs.filter(x => x.end > t0).map(x => `<span class="${x.m < 1 ? 'neg' : ''}">${x.src === 'air' ? (x.k === 'tap' ? '🎈👆×' : '🎈×') + x.m : BUFF_L[x.src] || ''} ${Math.ceil((x.end - t0) / 1000)}s</span>`).join('');
  if ($('buffs')._h !== b) { $('buffs').innerHTML = b; $('buffs')._h = b; }
  const ab = ABIL.filter(abilOpen).map((a, i) => { const j = ABIL.indexOf(a); const cd = (S.cd[a.id] || 0) - t0; const N = L().abil[j]; return `<button data-a="ab" data-i="${a.id}" class="${cd <= 0 ? 'rdy' : ''}" title="${N[0]}: ${N[1]}" aria-label="${N[0]}">${['⚡', '🚄', '🌀'][j]}<i>${cd <= 0 ? L().abilReady : Math.floor(Math.ceil(cd / 1000) / 60) + ':' + String(Math.ceil(cd / 1000) % 60).padStart(2, '0')}</i></button>`; }).join('');
  if ($('abils')._h !== ab) { $('abils').innerHTML = ab; $('abils')._h = ab; }
  renderBanner();
}
function renderBanner() {
  const T = L(); let h = '';
  if (S.wx) {
    const W = T.wx[S.wx.t]; const btn = S.wx.t === 'storm' || S.wx.t === 'aurora' ? `<button class="pri" data-a="wx" data-i="0" ${S.wx.t === 'storm' && S.ore < wxStormCost() ? 'disabled' : ''}>${fs(W[2], fmt(wxStormCost()))}</button><button data-a="wx" data-i="1">${W[3]}</button>` : `<button class="pri" data-a="wx" data-i="0">${W[2]}</button>`;
    h = `<b>${{ storm: '⛈️', aurora: '🌌', fog: '🌫️', tail: '💨' }[S.wx.t]} ${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.wx.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn}</div>`;
  } else if (S.merch) {
    const m = S.merch; const part = o => [o.c && ICO.coins + ' ' + fmt(o.c), o.ore && ICO.ore + ' ' + fmt(o.ore), o.bp && ICO.bp + ' ' + o.bp].filter(Boolean).join(' ');
    h = `<b>🧳 ${T.merch}</b> <span class="small">${T.merchInfo} <span data-lv="cd|${m.end}"></span></span>` + m.offers.map((o, i) => { const done = m.done.indexOf(i) >= 0; const can = !done && canPay(o.give) && (o.give.bp || 0) <= S.bp; return `<div class="row" style="align-items:center;margin-top:5px"><span style="flex:2;font-size:13px">${part(o.give)} → <b>${part(o.get)}</b></span><button style="flex:1;min-width:80px" data-a="md" data-i="${i}" ${can ? '' : 'disabled'}>${done ? T.traded : T.trade}</button></div>`; }).join('');
  }
  if (h !== bannerH) { bannerH = h; $('banner').innerHTML = h; $('banner').classList.toggle('on', !!h); }
  if (h) updateLive($('banner'));
}
function updateTip() {
  const tip = $('tip'); const on = playing && !modalOpen && S.tut < 4 && !(S.tut === 3 && !LIVE.air);
  tip.classList.toggle('on', on); if (on) tip.textContent = L().tut[S.tut];
  tip.style.top = S.tut === 3 ? '62%' : '44%';
}

// ---------- ferestre ----------
function openModal(h, onClose) { modalOpen = true; $('mbox').innerHTML = h; $('modal').classList.add('on'); $('modal')._close = onClose; updateTip(); }
function closeModal() { $('modal').classList.remove('on'); modalOpen = false; const f = $('modal')._close; $('modal')._close = null; if (f) f(); if (MQ.length) MQ.shift()(); updateTip(); }
function queue(f) { if (modalOpen) MQ.push(f); else f(); }
function showStory(k) { const T = L(); openModal(`<h2>${fs(T.chapter, k + 1)} · ${T.isl[k]}</h2><div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`, () => { if (S.story < k) S.story = k; }); }
function showEnding() { const T = L(); openModal(`<h2>🌉 ${T.ending[0]}</h2><div class="story"><div class="pt">🎆</div><div>${T.ending[1]}</div></div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`); }
function showAway(r) { const T = L(); openModal(`<h2>${T.away}</h2><div class="note" style="text-align:center">${fs(T.awayT, fmtT(r.sec))}</div><div style="text-align:center;font-size:24px;font-weight:900;color:var(--acc)">${ICO.coins} ${fmt(r.g)}</div>${r.og ? `<div style="text-align:center;font-size:18px">${ICO.ore} ${fmt(r.og)}</div>` : ''}<div class="small" style="text-align:center">${fs(T.awayCap, fmtT(offCap()), Math.round(offEff() * 100))}</div><div class="row"><button class="pri" data-m="close">${T.ok}</button></div>`); }
function showLogin() { const T = L(); openModal(`<h2>📅 ${T.login}</h2><div class="note" style="text-align:center">${fs(T.loginT, S.day.streak)}</div><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">${LOGIN.map((r, i) => `<div class="ach ${i === (S.day.streak - 1) % 7 ? '' : 'off'}" style="min-width:52px">${i + 1}<br>${rewText(r).split(' ')[0]}</div>`).join('')}</div><div class="row"><button class="pri" data-m="login">${T.claim}: ${rewText(loginReward())}</button></div>`); }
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
  if (a === 'doImport') { try { const d = deserialize(decodeURIComponent(escape(atob($('ioT').value.trim())))); S = d; save(); location.reload(); } catch (e) { toast(T.impBad); sfx('err'); } return; }
  if (a === 'reset') return confirmBox(T.resetQ, () => { resetState(true); save(); location.reload(); });
}

// ---------- acțiuni ----------
function act(a, i, el) {
  const T = L(); let ok = true;
  switch (a) {
    case 'mode': buyN = i === 'max' ? 'max' : +i; break;
    case 'b': ok = buyBld(+i, buyN) > 0; break;
    case 'u': ok = buyUp(+i); if (ok) sfx('up'); break;
    case 'g': ok = buyGup(i); if (ok) sfx('up'); break;
    case 'r': ok = buyRes(i); if (ok) toast(T.resDone + ': ' + T.res[RES.findIndex(r => r.id === i)][0], true); break;
    case 's': ok = buySeal(i); if (ok) sfx('up'); break;
    case 'br': ok = buildBridge(); break;
    case 'ch': confirmBox(fs(T.charterQ, sealsFor(S.total)), () => { const n = charter(); if (n) { sfx('bridge'); toast('⚜️ +' + n, true); LIST.tab = null; } }); return;
    case 'ex': { const [s, id] = i.split(':'); ok = sendExp(+s, id); if (ok) sfx('whistle'); break; }
    case 'ec': { const x = collectExp(+i); ok = !!x; if (ok) { sfx('air'); toast('🎁 ' + ICO.coins + ' ' + fmt(x.c) + ' · ' + ICO.bp + ' ' + x.bp, true); } break; }
    case 'tr': { const r = claimTrack(+i); ok = !!r; if (ok) sfx('ev'); break; }
    case 'bo': ok = claimBonus(); if (ok) sfx('ev'); break;
    case 'lg': ok = !!claimLogin(); if (ok) sfx('up'); break;
    case 'dl': ok = claimDaily(+i); if (ok) sfx('up'); break;
    case 'sk': if (has(S.skins, i)) S.skin = i; break;
    case 'wx': ok = wxChoose(+i); break;
    case 'md': ok = trade(+i); if (ok) sfx('buy'); break;
    case 'ab': ok = useAbil(i); break;
    case 'set': showSettings(); return;
    case 'story': showStory(+i); return;
  }
  if (!ok) sfx('err');
  renderPanel(); updateHud(); renderTabs();
}

// ---------- evenimente din motor ----------
LISTEN.push((k, d) => {
  const T = L();
  if (k === 'buy') sfx('buy');
  else if (k === 'ach') { toast('🏆 ' + fs(T.achGot, T.achN[d]), true); sfx('ach'); }
  else if (k === 'obj') { toast('✅ ' + T.objDone); sfx('up'); }
  else if (k === 'chapter') { sfx('bridge'); toast('🌉 ' + fs(T.newCh, T.isl[d]), true); SC.pathKey = ''; queue(() => showStory(d)); }
  else if (k === 'sky') { sfx('bridge'); toast('🌉 ' + fs(T.skyB, d), true); }
  else if (k === 'won') { queue(showEnding); }
  else if (k === 'conDone') { toast('📋 ' + T.conDone); sfx('up'); }
  else if (k === 'wx') sfx(d.t === 'storm' ? 'storm' : 'ev');
  else if (k === 'merch') sfx('ev');
  else if (k === 'skin') toast('🚂 ' + fs(T.skinGot, T.skinN[SKINS.findIndex(s => s.id === d)]), true);
  else if (k === 'tut') updateTip();
  else if (k === 'res' || k === 'seal') sfx('up');
  else if (k === 'abil') sfx('whistle');
  else if (k === 'charter') SC.pathKey = '';
});

// ---------- buclă, salvare, pornire ----------
function save() { try { localStorage.setItem(SAVE_KEY, serialize()); } catch (e) { } }
function loop(ts) {
  const wall = Date.now(); let dt = lastWall ? (wall - lastWall) / 1000 : 0; lastWall = wall;
  if (playing) {
    if (dt > 60) { const r = applyOffline(dt); if (r) queue(() => showAway(r)); dt = 0; }
    let left = Math.min(dt, 5); while (left > 0) { const s = Math.min(0.25, left); tick(s); left -= s; }
    accUi += dt; accSave += dt;
    if (accUi >= 0.25) { accUi = 0; renderTabs(); renderPanel(); updateHud(); updateTip(); if (S.story < S.isl && !modalOpen && S.tut >= 4) queue(() => showStory(S.isl)); }
    if (accSave >= 5) { accSave = 0; save(); }
  }
  draw(Math.min(dt, 0.1)); musicTick();
  requestAnimationFrame(loop);
}
function applyLang() {
  const T = L(); document.documentElement.lang = S.lang; $('mSub').textContent = T.sub; $('bPlay').textContent = hasSave ? T.cont : T.play;
  $('bNew').textContent = T.newGame; $('bNew').style.display = hasSave ? '' : 'none'; $('bMSet').textContent = '⚙️ ' + T.settings; $('bLang').textContent = '🌐 ' + S.lang.toUpperCase();
  $('ver').textContent = fs(T.ver, VERSION); LIST.tab = null; tabsH = ''; bannerH = ''; $('res')._h = ''; $('abils')._h = ''; $('tools')._h = null;
  if (playing) { renderTabs(); renderPanel(); updateHud(); updateTip(); }
}
let hasSave = false, pendingAway = null;
function boot() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { S = deserialize(raw); hasSave = true; } } catch (e) { hasSave = false; }
  if (!S.lang) { const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); S.lang = LANGS.includes(n) ? n : 'en'; }
  if (hasSave) pendingAway = applyOffline((now() - S.last) / 1000);
  sceneInit(); applyLang(); $('menu').classList.add('on');
  $('bPlay').onclick = start; $('bNew').onclick = () => confirmBox(L().resetQ, () => { resetState(true); hasSave = false; start(); });
  $('bMSet').onclick = () => { auInit(); showSettings(); }; $('bLang').onclick = () => { S.lang = LANGS[(LANGS.indexOf(S.lang) + 1) % LANGS.length]; applyLang(); };
  $('bSet').onclick = showSettings;
  $('tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { setTab(b.dataset.tab); sfx('tap'); } };
  const clickAct = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset.i, b); };
  $('list').onclick = clickAct; $('tools').onclick = clickAct; $('banner').onclick = clickAct; $('abils').onclick = clickAct;
  $('mbox').onclick = e => { const b = e.target.closest('[data-m]'); if (b) modalAct(b.dataset.m); };
  $('sc').addEventListener('pointerdown', e => {
    auInit(); if (!playing) return; const r = SC.cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; const hit = sceneHit(x, y);
    if (hit === 'air') { const rw = catchAir(); sfx('air'); const T = L(); float(x, y, rw.k === 'coins' ? '+' + fmt(rw.n) : rw.k === 'bp' ? '+' + rw.n + ' ' + ICO.bp : rw.k === 'ore' ? '+' + fmt(rw.n) + ' ' + ICO.ore : rw.k === 'parade' ? '×3!' : '👆×7', '#ffd36b'); toast('🎈 ' + fs(T.airR[rw.k], rw.n ? fmt(rw.n) : '', ''), true); updateTip(); }
    else if (hit === 'snow') { const n = catchSnow(); const z = season(); sfx('ev'); float(x, y, '+' + n + ' ' + (z ? z.s.ico : ''), '#bfe6ff'); }
    else { const g = tap(); sfx('tap'); float(x, y, '+' + fmt(g)); }
  });
  addEventListener('keydown', e => { if (e.code === 'Space' && playing && !modalOpen) { e.preventDefault(); const g = tap(); sfx('tap'); float(SC.w / 2, SC.h / 2, '+' + fmt(g)); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  addEventListener('pagehide', save);
  requestAnimationFrame(loop);
}
function start() {
  auInit(); $('menu').classList.remove('on'); playing = true; lastWall = Date.now(); daySync(); sceneResize();
  if (S.story < 0) queue(() => showStory(0));
  if (pendingAway) { const r = pendingAway; pendingAway = null; queue(() => showAway(r)); }
  if (S.day && S.day.login && S.tut >= 4) queue(showLogin);
  renderTabs(); renderPanel(); updateHud(); updateTip(); save();
}
boot();
