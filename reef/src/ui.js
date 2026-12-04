// ===== Abyss Reef — interfața proprie jocului (peste kit/ui.js) =====
const ICO = { c: '🐚', pearl: '⚪', tide: '🌊' };
const PORT = ['👩‍✈️', '🤿', '👩‍🔬', '🤿', '👩‍✈️'];
tab = 'main';
let dexZ = null;
const TABS = [
  { id: 'main', ico: '🪸' }, { id: 'ups', ico: '⬆️' }, { id: 'sub', ico: '🚤', show: () => S.tut >= 2 }, { id: 'dex', ico: '📖', show: () => S.tut >= 3 },
  { id: 'camp', ico: '📜' }, { id: 'tide', ico: '🌊', show: () => tideOpen() }, { id: 'event', ico: '📅' }, { id: 'more', ico: '⋯' }
];
function costH(c) {
  const p = (k, v, okv) => `<span class="cost ${okv ? '' : 'no'}">${ICO[k]} ${fmt(v)}</span> `; let h = '';
  if (c.c) h += p('c', c.c, S.c >= c.c * (1 - 1e-9)); if (c.pearl) h += p('pearl', c.pearl, S.pearl >= c.pearl * (1 - 1e-9)); if (c.tide) h += p('tide', c.tide, S.tide >= c.tide);
  return h;
}
function rewText(r) { const T = L(); const [k, n] = r; if (k === 'pearl') return ICO.pearl + ' ' + T.pearl; if (k === 'tide') return ICO.tide + ' ' + n; if (k === 'scan') return '📖 +' + n * 3; return ICO.c + ' ' + T.c; }
function skinSwatch(s) { return `<span class="sw" style="background:linear-gradient(90deg,${s.b} 70%,${s.a} 70%)"></span>`; }
function statVal(k) { return k === 'play' ? fmtT(S.st.play) : k === 'life' ? fmt(S.life) : k === 'best' ? fmt(S.st.best) + L().perSec : fmt(S.st[k] || 0); }
const num = v => String(v).replace('.', S.lang === 'en' ? '.' : ',');
function effText(e, m) {
  const E = L().eff; if (e[0] === 'z' && e.length === 2) return fs(E.z, L().zn[+e[1]], m);
  if (e === 'tapPct' || e === 'scan') return fs(E[e], Math.round(m * 100));
  return fs(E[e], num(m));
}
function awayLines(r) { return [ICO.c + ' ' + fmt(r.g), r.p >= 1 && ICO.pearl + ' ' + fmt(r.p), r.dv >= 1 && '🚤 ' + fs(L().diveAway, fmt(r.dv))].filter(Boolean); }
Object.assign(LV, {
  obj: j => { const o = CH[S.ch].o[j]; return fmt(Math.min(objVal(o), o[1])) + ' / ' + fmt(o[1]); },
  objB: j => { const o = CH[S.ch].o[j]; return objVal(o) / o[1] * 100; },
  gateB: () => { const c = gateCost(); return Math.min(S.c / c.c, c.pearl ? S.pearl / c.pearl : 1) * 100; },
  tideNext: () => fmt(1e10 * Math.pow(tidesFor(S.total) + 1, 5)),
  pearls: () => ICO.pearl + ' ' + fmt(S.pearl)
});
function badge(id) {
  if (id === 'ups') return upsAvailable();
  if (id === 'camp') return canGate() ? '!' : 0;
  if (id === 'sub') return PART.some(p => { const c = partCost(p.id); return c != null && S.pearl >= c; }) ? '!' : 0;
  if (id === 'tide') return PERK.some((r, i) => !has(S.perk, r.id) && S.tide >= r.c && (i === 0 || has(S.perk, PERK[i - 1].id))) ? '!' : 0;
  return 0;
}
function tabHl() { return false; }
function onTab() { }
function toolsHtml() {
  if (tab === 'main') return `${L().buyX}: ` + [1, 10, 'max'].map(n => btn('mode', n, n === 'max' ? 'Max' : '×' + n, buyN === n ? 'on' : '')).join('');
  if (tab === 'dex') { const z = dexZ == null ? Math.min(4, S.ch) : dexZ; return L().zn.slice(0, Math.min(4, S.ch) + 1).map((n, i) => btn('dz', i, n, i === z ? 'on' : '')).join(''); }
  return '';
}
const RENDER = {
  main(it, T) {
    for (let i = 0; i < HAB.length; i++) {
      const z = Math.floor(i / 3);
      if (z > S.ch + 1) break;
      if (z === S.ch + 1) { it.push({ k: 'b' + i, h: `<div class="it lock"><div class="ic">🔒</div><div class="tx"><div class="nm">${T.hab[i]}</div><div class="ds">${fs(T.locked, T.zn[z])}</div></div></div>` }); continue; }
      const n = buyN === 'max' ? Math.max(1, maxBuy(i, S.own[i], S.c)) : buyN; const c = costN(i, S.own[i], n); const can = S.c >= c * (1 - 1e-9);
      const nx = HAB_MS.find(x => x > S.own[i]);
      it.push({ k: 'b' + i, h: `<button class="it ${can ? 'can' : ''}${S.tut === 1 && i === 0 ? ' hl' : ''}" data-a="b" data-i="${i}"><div class="ic">${HAB_ICO[i]}</div><div class="tx"><div class="nm">${T.hab[i]}${n > 1 ? ' <span class="pill">×' + n + '</span>' : ''}</div><div class="ds">+${fmt(HAB[i].r * habM(i) * globalM())}${T.perSec} ${T.each}${nx ? ' · ' + fs(T.msT, nx) : ''}</div></div><div class="rt">${costH({ c })}</div><div class="cnt">${S.own[i]}</div></button>` });
    }
  },
  ups(it, T) {
    const ups = [];
    GUP.forEach((g, gi) => { if (gupVisible(g)) { const c = { c: g.c * costMul() }; ups.push({ c, k: 'g' + g.id, h: `<button class="it ${canPay(c) ? 'can' : ''}" data-a="g" data-i="${g.id}"><div class="ic">✨</div><div class="tx"><div class="nm">${T.gup[gi]}</div><div class="ds">${effText(g.e, g.m)}</div></div><div class="rt">${costH(c)}</div></button>` }); } });
    ups.sort((a, b) => a.c.c - b.c.c); for (const u of ups) it.push(u);
    if (!ups.length) it.push({ k: 'none', h: `<div class="note">${T.noUps}</div>` });
  },
  sub(it, T) {
    const X = T.subStat, md = maxDepth();
    it.push({ k: 'si', h: `<div class="note">${T.partInfo}</div>` });
    it.push({ k: 'ss' + [md, speed(), o2Sec(), scanCh(), partTotal(), S.ch].map(v => Math.round(v * 100)).join(), h: `<div class="card"><div class="h3" style="margin:0"><span data-lv="pearls|0"></span></div><div class="small">${[fs(X.maxD, Math.round(md)) + (zoneMax() < hullMax() ? ' (' + fs(X.zone, zoneMax()) + ')' : ''), fs(X.spd, num(speed().toFixed(1))), fs(X.o2, Math.round(o2Sec())), fs(X.scan, Math.round(scanCh() * 100)), fs(X.spawn, num(spawnInt().toFixed(1))), fs(X.pr, num(pearlRate().toFixed(2)))].join('<br>')}</div></div>` });
    PART.forEach(p => { const l = partLv(p.id), c = partCost(p.id), N = T.partN[p.id]; it.push({ k: 'p' + p.id + l, h: `<button class="it ${c != null && S.pearl >= c ? 'can' : ''}" data-a="pt" data-i="${p.id}" ${c == null ? 'disabled' : ''}><div class="ic">${p.ico}</div><div class="tx"><div class="nm">${N[0]} <span class="pill">${fs(T.partLv, l, PART_MAX)}</span></div><div class="ds">${N[1]}</div></div><div class="rt">${c == null ? T.maxed : costH({ pearl: c })}</div></button>` }); });
  },
  dex(it, T) {
    const z = dexZ == null ? Math.min(4, S.ch) : dexZ;
    it.push({ k: 'di' + spCount(), h: `<div class="note">${T.dexInfo}</div><div class="h3">📖 ${spCount()}/${SPECIES.length}<span class="small">${fs(T.dexBonus, num(spM().toFixed(2)))}</span></div>` });
    it.push({ k: 'dg' + z + S.sp.slice(z * 8, z * 8 + 8).join() + Math.round(maxDepth()), h: `<div class="h3">${T.zn[z]}${zoneDone(z) ? ' ✅' : ''}</div><div class="grid">${SPECIES.slice(z * 8, z * 8 + 8).map((s, j) => { const i = z * 8 + j, n = S.sp[i], l = spLv(i); return `<div class="ach ${n ? '' : 'off'} lv${l}"><div class="i">${n ? s.ico : '❔'}</div><b>${n ? T.spN[i] : '???'}</b>${s.d} m · ${T.spLvN[l]}${n ? '<br>' + fs(T.scans, n) : s.d > maxDepth() ? '<br>' + T.deeper : ''}</div>`; }).join('')}</div>` });
  },
  camp(it, T) {
    if (S.won) it.push({ k: 'end', h: `<div class="story"><div class="pt">🐲</div><div><b>${T.ending[0]}</b><br>${T.ending[1]}<br><br><b>${fs(T.frontier, frontier())}</b></div></div>` });
    else {
      const k = S.ch, C = CH[k];
      it.push({ k: 'hd' + k, h: `<div class="h3"><span>${fs(T.chapter, k + 1)}/5 · ${T.zn[k]}</span>${btn('story', k, '💬')}</div><div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div>` });
      C.o.forEach((o, j) => {
        const d = objDone(k, j); const txt = o[0] === 'own' ? fs(T.obj.own, fmt(o[1]), T.hab[o[2]]) : fs(T.obj[o[0]], fmt(o[1]));
        it.push({ k: 'o' + k + j + d, h: `<div class="obj ${d ? 'done' : ''}"><div class="ck">${d ? '✅' : '⬜'}</div><div class="tx"><div>${txt}</div>${d ? '' : `<div class="small" data-lv="obj|${j}"></div><div class="bar"><i data-bar="objB|${j}"></i></div>`}</div></div>` });
      });
      const gc = gateCost(), ready = chObjDone(k), title = C.lantern ? fs(T.lanternB, S.lantern + 1) : fs(T.gate, T.zn[k + 1]);
      it.push({ k: 'gt' + k + S.lantern + ready + canGate(), h: `<div class="h3">${C.lantern ? '🏮' : '⚓'} ${title}</div><div class="card"><div>${costH(gc)}</div>${ready ? `<div class="bar"><i data-bar="gateB|0"></i></div>` : `<div class="small">${T.gateNeed}</div>`}<div class="small" style="margin-top:4px">${C.lantern ? '' : T.chRew}</div><div class="row">${btn('gate', null, T.gateBtn, 'pri', !canGate())}</div></div>` });
    }
    if (S.ch > 0) it.push({ k: 'past' + S.ch + S.won, h: `<div class="h3">🗺️</div>` + T.zn.slice(0, S.ch + (S.won ? 1 : 0)).map((n, i) => `<div class="obj done"><div class="ck">✅</div><div class="tx">${fs(T.chapter, i + 1)} · ${n}</div>${btn('story', i, '💬')}</div>`).join('') });
  },
  tide(it, T) {
    it.push({ k: 'hd' + S.tide + S.tideEarned, h: `<div class="h3">🌊 ${fs(T.tideHave, S.tide, 4 * S.tideEarned)}</div><div class="note">${T.tideInfo}</div>` });
    const n = tidesFor(S.total);
    it.push({ k: 'btn' + n, h: `<div class="card">${n >= 1 ? '' : `<div class="small">${fs(T.tideNo, fmt(1e10))}</div>`}<div class="small">${T.tideNext}<span data-lv="tideNext|0"></span></div><div class="row">${btn('td', null, fs(T.tideBtn, n), 'pri', n < 1)}</div></div>` });
    it.push({ k: 'ph', h: `<div class="h3">${T.perks}</div>` });
    PERK.forEach((r, i) => { const own = has(S.perk, r.id), open = i === 0 || has(S.perk, PERK[i - 1].id); it.push({ k: 'p' + i + own + open, h: `<button class="it ${!own && open && S.tide >= r.c ? 'can' : ''} ${open || own ? '' : 'lock'}" data-a="pk" data-i="${r.id}" ${own || !open ? 'disabled' : ''}><div class="ic">${own ? '✅' : open ? '🌊' : '🔒'}</div><div class="tx"><div class="nm">${T.perkN[i][0]}</div><div class="ds">${T.perkN[i][1]}</div></div><div class="rt">${own ? '' : costH({ tide: r.c })}</div></button>` }); });
  },
  event: renderEvent, more: renderMore
};
const ACT = {
  b: i => buyHab(+i, buyN) > 0,
  g: i => { const ok = buyGup(i); if (ok) sfx('up'); return ok; },
  pt: i => { const ok = buyPart(i); if (ok) sfx('up'); return ok; },
  pk: i => { const ok = buyPerk(i); if (ok) sfx('up'); return ok; },
  dz: i => { dexZ = +i; LIST.tab = null; return true; },
  gate: () => buildGate(),
  td: () => { confirmBox(fs(L().tideQ, tidesFor(S.total)), () => { const n = newTide(); if (n) { sfx('big'); toast('🌊 +' + n, true); LIST.tab = null; refresh(); } }); return null; },
  sm: i => stormChoose(+i),
  wk: i => { const r = wreckChoose(+i); if (r) { const T = L(); toast('⚓ ' + fs(T.wreckR[r.k], r.n ? fmt(r.n) : ''), r.k !== 'eel'); sfx(r.k === 'eel' ? 'bad' : 'bonus'); } return !!r; },
  ab: i => useAbil(i)
};
const BUFF_L = { tide: '🌊×3', whale: '🐋×3', whaleTap: '🐋👆×7', storm: '🌩️×½', stormP: '⚪×2', frenzy: '🐟👆×5', ping: '📡' };
function hudUpdate() {
  const T = L(); $('coins').textContent = ICO.c + ' ' + fmt(S.c); $('rate').textContent = '+' + fmt(rate()) + T.perSec + '  ·  👆 ' + fmt(tapPower());
  const z = S.tut >= 4 ? season() : null;
  const r = [(S.tut >= 2 || S.pearl > 0) && `${ICO.pearl} ${fmt(S.pearl)}`, S.tut >= 3 && `📖 ${spCount()}/40`, S.tideEarned > 0 && `${ICO.tide} ${S.tide}`, z && S.ev && `${SEASON_ICO[z.s.id]} ${fmt(S.ev.cur)}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  if ($('res')._h !== r) { $('res').innerHTML = r; $('res')._h = r; }
  const t0 = now(); const b = S.buffs.filter(x => x.end > t0 && BUFF_L[x.src]).map(x => `<span class="${x.m < 1 ? 'neg' : ''}">${BUFF_L[x.src]} ${Math.ceil((x.end - t0) / 1000)}s</span>`).join('');
  if ($('buffs')._h !== b) { $('buffs').innerHTML = b; $('buffs')._h = b; }
  const ab = ABIL.filter(abilOpen).map(a => { const j = ABIL.indexOf(a); const cd = (S.cd[a.id] || 0) - t0; const N = T.abil[j]; return `<button data-a="ab" data-i="${a.id}" class="${cd <= 0 ? 'rdy' : ''}" title="${N[0]}: ${N[1]}" aria-label="${N[0]}">${a.ico}<i>${cd <= 0 ? T.abilReady : Math.floor(Math.ceil(cd / 1000) / 60) + ':' + String(Math.ceil(cd / 1000) % 60).padStart(2, '0')}</i></button>`; }).join('');
  if ($('abils')._h !== ab) { $('abils').innerHTML = ab; $('abils')._h = ab; }
}
function bannerHtml() {
  const T = L();
  if (S.storm && S.storm.ch == null) { const W = T.storm; return `<b>${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.storm.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn('sm', 0, W[2], 'pri')}${btn('sm', 1, W[3])}</div>`; }
  if (S.wreck) { const W = T.wreck; return `<b>${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.wreck.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn('wk', 0, W[2], 'pri')}${btn('wk', 1, W[3])}</div>`; }
  return '';
}
function tipState() { if (S.tut >= 4 || (S.tut === 3 && !LIVE.whale) || (S.tut === 2 && !LIVE.cr.some(c => !c.done && !c.auto))) return null; return { text: L().tut[S.tut], top: S.tut >= 2 ? '70%' : '44%' }; }
function sceneTap(x, y, key) {
  const T = L(); const hit = key ? null : sceneHit(x, y);
  if (hit && hit.t === 'whale') { const rw = catchWhale(); sfx('bonus'); float(x, y, rw.k === 'c' ? '+' + fmt(rw.n) : rw.k === 'pearl' ? '+' + fmt(rw.n) + ' ' + ICO.pearl : rw.k === 'boost' ? '×3!' : '👆×7', '#ffd36b'); toast('🐋 ' + fs(T.whaleR[rw.k], rw.n ? fmt(rw.n) : ''), true); updateTip(); }
  else if (hit && hit.t === 'cr') { const r = tapCreature(hit.i); if (r) { sfx(r.up ? 'up' : 'buy'); float(x, y, '📖 ' + SPECIES[r.i].ico + ' ' + S.sp[r.i], '#7fffb0'); updateTip(); } }
  else if (hit && hit.t === 'bub') { const v = tapBubble(hit.i); sfx('air'); float(x, y, '+' + fmt(v) + ' ' + ICO.pearl, '#ffffff'); }
  else if (hit && hit.t === 'tok') { const n = catchTok(); const z = season(); sfx('ev'); float(x, y, '+' + n + ' ' + (z ? SEASON_ICO[z.s.id] : ''), '#bfe6ff'); }
  else { const g = tap(); sfx('tap'); float(x, y, '+' + fmt(g)); }
}
function onStart() { }
function onEmit(k, d) {
  const T = L();
  if (k === 'buy') sfx('buy');
  else if (k === 'obj') { toast('✅ ' + T.objDone); sfx('up'); }
  else if (k === 'chapter') { sfx('big'); toast('⚓ ' + fs(T.newCh, T.zn[d]), true); dexZ = null; queue(() => showStory(d)); }
  else if (k === 'lantern') { sfx('big'); toast('🏮 ' + fs(T.lanternDone, d), true); }
  else if (k === 'discover') { sfx('ach'); toast('📖 ' + fs(T.discover, SPECIES[d].ico + ' ' + T.spN[d]), true); }
  else if (k === 'spUp') toast('📖 ' + fs(T.spUp, T.spN[d.i], T.spLvN[d.l]));
  else if (k === 'storm') sfx('bad'); else if (k === 'wreck' || k === 'whale') sfx('ev');
  else if (k === 'tut') updateTip(); else if (k === 'part' || k === 'perk') sfx('up'); else if (k === 'abil') sfx('abil');
}
