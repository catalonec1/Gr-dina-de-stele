// ===== Starhaven Colony — interfața proprie jocului (peste kit/ui.js) =====
const ICO = { cr: '💠', ore: '🪨', alloy: '🔩', data: '💾', dm: '🌌' };
const PORT = ['🤖', '👨‍🔧', '👩‍🔬', '👩‍🚀', '🤖'];
tab = 'main';
const TABS = [
  { id: 'main', ico: '🏗️' }, { id: 'ups', ico: '⬆️' }, { id: 'camp', ico: '📜' },
  { id: 'crew', ico: '👩‍🚀', show: () => crewOpen() }, { id: 'fleet', ico: '🛰️', show: () => fleetOpen() },
  { id: 'lab', ico: '🔬', show: () => resOpen() }, { id: 'launch', ico: '🌌', show: () => launchOpen() },
  { id: 'event', ico: '📅' }, { id: 'more', ico: '⋯' }
];
let fleetPl = null;
function costH(c) {
  const p = (k, v, okv) => `<span class="cost ${okv ? '' : 'no'}">${ICO[k]} ${fmt(v)}</span> `;
  let h = '';
  if (c.c) h += p('cr', c.c, S.cr >= c.c * (1 - 1e-9)); if (c.ore) h += p('ore', c.ore, S.ore >= c.ore * (1 - 1e-9));
  if (c.alloy) h += p('alloy', c.alloy, S.alloy >= c.alloy * (1 - 1e-9)); if (c.data) h += p('data', c.data, S.data >= c.data); if (c.dm) h += p('dm', c.dm, S.dm >= c.dm);
  return h;
}
function rewText(r) {
  const T = L(); const [k, n] = r;
  if (k === 'data') return ICO.data + ' ' + n; if (k === 'dm') return ICO.dm + ' ' + n; if (k === 'relic') return '🗿 +' + Math.round(n * 100) + '%';
  if (k === 'alloy') return ICO.alloy + ' ' + T.alloy; return ICO.cr + ' ' + T.cr;
}
function skinSwatch(s) { return `<span class="sw" style="background:linear-gradient(90deg,${s.b} 70%,${s.a} 70%)"></span>`; }
function statVal(k) { return k === 'play' ? fmtT(S.st.play) : k === 'life' ? fmt(S.life) : k === 'best' ? fmt(S.st.best) + L().perSec : fmt(S.st[k] || 0); }
function effText(e, m) {
  const E = L().eff; if (e[0] === 'p' && e.length === 2) return fs(E.p, L().pl[+e[1]], m);
  if (e === 'tapPct') return fs(E.tapPct, Math.round(m * 100)); if (e === 'cometFreq') return fs(E.cometFreq, Math.round((m - 1) * 100));
  return fs(E[e], String(m).replace('.', S.lang === 'en' ? '.' : ','));
}
function awayLines(r) { return [ICO.cr + ' ' + fmt(r.g), r.ag > 0.5 && ICO.alloy + ' ' + fmt(r.ag), r.og > 0.5 && ICO.ore + ' ' + fmt(r.og), r.dg >= 1 && ICO.data + ' ' + fmt(r.dg)].filter(Boolean); }
Object.assign(LV, {
  obj: j => { const o = CH[S.ch].o[j]; return fmt(Math.min(objVal(o), o[1])) + ' / ' + fmt(o[1]); },
  objB: j => { const o = CH[S.ch].o[j]; return objVal(o) / o[1] * 100; },
  gateB: () => { const c = gateCost(); return Math.min(S.cr / c.c, c.alloy ? S.alloy / c.alloy : 1) * 100; },
  dmNext: () => fmt(1e10 * Math.pow(dmFor(S.total) + 1, 5)),
  fl: s => { const x = S.fleet[s]; return x ? fmtT((x.end - now()) / 1000) : ''; }
});
function badge(id) {
  if (id === 'ups') return upsAvailable();
  if (id === 'camp') return canGate() ? '!' : 0;
  if (id === 'lab') return RES.some(r => !has(S.res, r.id) && S.data >= r.c) ? '!' : 0;
  if (id === 'crew') return crewIdle() > 0 || (S.crew.n < crewCap() && S.cr >= crewCost()) ? '!' : 0;
  if (id === 'fleet') return S.fleet.some(x => x && x.end <= now()) ? '!' : S.fleet.slice(0, fleetN()).some(x => !x) && (S.sec.some((r, c) => c <= S.ch && r.includes(0)) || patrolOpen()) ? '+' : 0;
  if (id === 'launch') return PERK.some((r, i) => !has(S.perk, r.id) && S.dm >= r.c && (i === 0 || has(S.perk, PERK[i - 1].id))) ? '!' : 0;
  return 0;
}
function tabHl(id) { return S.tut === 2 && id === 'camp'; }
function onTab(id) { if (id === 'camp' && S.tut === 2) { S.tut = 3; S.next.comet = 0; updateTip(); } }
function toolsHtml() {
  if (tab === 'main') return `${L().buyX}: ` + [1, 10, 'max'].map(n => btn('mode', n, n === 'max' ? 'Max' : '×' + n, buyN === n ? 'on' : '')).join('');
  if (tab === 'fleet') { const p = fleetPl == null ? S.ch : fleetPl; return S.ch ? L().pl.slice(0, S.ch + 1).map((n, i) => btn('pl', i, n, i === p ? 'on' : '')).join('') : ''; }
  return '';
}
const RENDER = {
  main(it, T) {
    if (S.smeltEff < 0.98 && smeltNeed() > 0) it.push({ k: 'warn', h: `<div class="note warn">⚠️ ${fs(T.smeltLow, Math.round(S.smeltEff * 100))}</div>` });
    for (let i = 0; i < BLD.length; i++) {
      const p = Math.floor(i / 3), B = BLD[i];
      if (p > S.ch + 1) break;
      if (p === S.ch + 1) { it.push({ k: 'b' + i, h: `<div class="it lock"><div class="ic">🔒</div><div class="tx"><div class="nm">${T.bld[i]}</div><div class="ds">${fs(T.locked, T.pl[p])}</div></div></div>` }); continue; }
      const n = buyN === 'max' ? Math.max(1, maxBuy(i, S.own[i], S.cr)) : buyN; const c = costN(i, S.own[i], n); const can = S.cr >= c * (1 - 1e-9);
      const m = Math.pow(1.5, S.bu[i]); let x = '';
      if (B.ore) x = ' · ' + fs(T.bldX.ore, fmt(B.ore * m * oreM()));
      if (B.smelt) x = ' · ' + fs(T.bldX.smelt, fmt(B.smelt[0] * m), fmt(B.smelt[1] * m * gupM('alloy') * resM('alloy')));
      if (B.data) x = ' · ' + fs(T.bldX.data, (B.data * m * gupM('data') * (1 + 0.3 * S.crew.lab)).toFixed(2));
      it.push({ k: 'b' + i, h: `<button class="it ${can ? 'can' : ''}${S.tut === 1 && i === 0 ? ' hl' : ''}" data-a="b" data-i="${i}"><div class="ic">${BLD_ICO[i]}</div><div class="tx"><div class="nm">${T.bld[i]}${n > 1 ? ' <span class="pill">×' + n + '</span>' : ''}</div><div class="ds">+${fmt(B.r * bldM(i) * globalM())}${T.perSec} ${T.each}${x}</div></div><div class="rt">${costH({ c })}</div><div class="cnt">${S.own[i]}</div></button>` });
    }
  },
  ups(it, T) {
    const ups = [];
    for (let i = 0; i < BLD.length; i++) if (upReady(i)) { const c = upCost(i); ups.push({ c, k: 'u' + i, h: `<button class="it ${canPay(c) ? 'can' : ''}" data-a="u" data-i="${i}"><div class="ic">${BLD_ICO[i]}</div><div class="tx"><div class="nm">${fs(T.upB, T.bld[i])}</div><div class="ds">${fs(T.upBd, T.bld[i])}</div></div><div class="rt">${costH(c)}</div></button>` }); }
    GUP.forEach((g, gi) => { if (gupVisible(g)) { const c = gupCost(g); ups.push({ c, k: 'g' + g.id, h: `<button class="it ${canPay(c) ? 'can' : ''}" data-a="g" data-i="${g.id}"><div class="ic">✨</div><div class="tx"><div class="nm">${T.gup[gi]}</div><div class="ds">${effText(g.e, g.m)}</div></div><div class="rt">${costH(c)}</div></button>` }); } });
    ups.sort((a, b) => a.c.c - b.c.c); for (const u of ups) it.push(u);
    if (!ups.length) it.push({ k: 'none', h: `<div class="note">${T.noUps}</div>` });
  },
  camp(it, T) {
    if (S.won) it.push({ k: 'end', h: `<div class="story"><div class="pt">🌟</div><div><b>${T.ending[0]}</b><br>${T.ending[1]}<br><br><b>${fs(T.frontier, frontier())}</b></div></div>` });
    else {
      const k = S.ch, C = CH[k];
      it.push({ k: 'hd' + k, h: `<div class="h3"><span>${fs(T.chapter, k + 1)}/5 · ${T.pl[k]}</span>${btn('story', k, '💬')}</div><div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div>` });
      C.o.forEach((o, j) => {
        const d = objDone(k, j); const txt = o[0] === 'own' ? fs(T.obj.own, fmt(o[1]), T.bld[o[2]]) : fs(T.obj[o[0]], fmt(o[1]));
        it.push({ k: 'o' + k + j + d, h: `<div class="obj ${d ? 'done' : ''}"><div class="ck">${d ? '✅' : '⬜'}</div><div class="tx"><div>${txt}</div>${d ? '' : `<div class="small" data-lv="obj|${j}"></div><div class="bar"><i data-bar="objB|${j}"></i></div>`}</div></div>` });
      });
      const gc = gateCost(), ready = chObjDone(k), title = C.beacon ? fs(T.beaconB, S.beacon + 1) : fs(T.gate, T.pl[k + 1]);
      it.push({ k: 'gt' + k + S.beacon + ready + canGate(), h: `<div class="h3">${C.beacon ? '🗼' : '🌀'} ${title}</div><div class="card"><div>${costH(gc)}</div>${ready ? `<div class="bar"><i data-bar="gateB|0"></i></div>` : `<div class="small">${T.gateNeed}</div>`}<div class="small" style="margin-top:4px">${C.beacon ? '' : T.chRew}</div><div class="row">${btn('gate', null, T.gateBtn, 'pri', !canGate())}</div></div>` });
    }
    if (S.ch > 0) it.push({ k: 'past' + S.ch + S.won, h: `<div class="h3">🗺️</div>` + T.pl.slice(0, S.ch + (S.won ? 1 : 0)).map((n, i) => `<div class="obj done"><div class="ck">✅</div><div class="tx">${fs(T.chapter, i + 1)} · ${n}</div>${btn('story', i, '💬')}</div>`).join('') });
  },
  crew(it, T) {
    const full = S.crew.n >= crewCap(), c = crewCost();
    it.push({ k: 'ci', h: `<div class="note">${T.crewInfo}</div>` });
    it.push({ k: 'hire' + full, h: `<button class="it ${!full && S.cr >= c ? 'can' : ''}" data-a="hire" ${full ? 'disabled' : ''}><div class="ic">🧑‍🚀</div><div class="tx"><div class="nm">${T.hire}</div><div class="ds">${fs(T.crewCap, S.crew.n, crewCap())} · ${fs(T.idle, crewIdle())}</div></div><div class="rt">${full ? '' : costH({ c })}</div></button>` });
    for (const k of STATIONS) {
      const N = T.stN[k];
      it.push({ k: 's' + k + S.crew[k] + crewIdle(), h: `<div class="obj"><div class="ck">${STATION_ICO[k]}</div><div class="tx"><b>${N[0]}</b><div class="small">${N[1]}</div></div>${btn('as', k + ':-1', '−', '', S.crew[k] <= 0)}<b class="cnt" style="min-width:28px;text-align:center">${S.crew[k]}</b>${btn('as', k + ':1', '+', crewIdle() > 0 ? 'pri' : '', crewIdle() <= 0)}</div>` });
    }
  },
  fleet(it, T) {
    it.push({ k: 'fi', h: `<div class="note">${T.fleetInfo}</div>` });
    for (let s = 0; s < fleetN(); s++) {
      const x = S.fleet[s];
      if (!x) { it.push({ k: 'f' + s, h: `<div class="obj"><div class="ck">🛰️</div><div class="tx"><b>${fs(T.slot, s + 1)}</b><div class="small">${T.idleSlot}</div></div></div>` }); continue; }
      const nm = x.pid ? T.patrolN[PATROL.findIndex(p => p.id === x.pid)][0] : T.pl[x.ch] + ' · ' + (x.i + 1);
      if (x.end > now()) { it.push({ k: 'f' + s + x.end, h: `<div class="obj"><div class="ck">🚀</div><div class="tx"><b>${fs(T.slot, s + 1)}</b><div class="small">${T.scouting}: ${nm} · ${T.back} <b data-lv="fl|${s}"></b></div></div></div>` }); continue; }
      if (needsChoice(x)) {
        const t = scoutType(x), Q = T.secQ[t]; const fc = fightCost();
        it.push({ k: 'f' + s + 'q' + x.end, h: `<div class="card"><b>${SECTOR_ICO[t]} ${T.secT[t]}</b><div class="small">${Q[0]}</div><div class="row">${btn('fc', s + ':0', Q[1], 'pri')}${btn('fc', s + ':1', fs(Q[2], fmt(fc)), '', t === 'pirates' && S.alloy < fc)}</div></div>` });
      } else it.push({ k: 'f' + s + 'd' + x.end, h: `<button class="it can" data-a="fc" data-i="${s}:0"><div class="ic">🎁</div><div class="tx"><div class="nm">${T.collect}: ${x.pid ? T.secT.patrol : T.secT[scoutType(x)]}</div><div class="ds">${nm}</div></div></button>` });
    }
    const p = fleetPl == null ? S.ch : fleetPl, free = S.fleet.slice(0, fleetN()).some(x => !x);
    it.push({ k: 'map' + p, h: `<div class="h3">${fs(T.planet, T.pl[p])}<span class="small">${fs(T.explored, scanned(p))}</span></div>` });
    it.push({ k: 'grid' + p + S.sec[p].join('') + free, h: `<div class="sec">${S.sec[p].map((v, i) => { const t = SECTORS[p][i]; return v === 2 ? `<div class="sc done">${SECTOR_ICO[t]}<br><span>${T.secT[t]}</span></div>` : v === 1 ? `<div class="sc go">🚀<br><span>${T.scouting}</span></div>` : `<button class="sc" data-a="go" data-i="${p}:${i}" ${free ? '' : 'disabled'}>❔<br><span>${fmtT(secDur(p, i))}</span></button>`; }).join('')}</div>${free ? '' : `<div class="small">${T.noSlot}</div>`}` });
    if (patrolOpen()) {
      it.push({ k: 'ph', h: `<div class="h3">🛡️ ${T.secT.patrol}</div><div class="note">${T.patrolInfo}</div>` });
      it.push({ k: 'pt' + free, h: `<div class="card" style="display:flex;gap:6px;flex-wrap:wrap">${PATROL.map((x, j) => `<button style="flex:1;min-width:100px" data-a="pa" data-i="${x.id}" ${free ? '' : 'disabled'}><b>${T.patrolN[j][0]}</b><br><span class="small">${fmtT(x.dur * hangarM())}</span></button>`).join('')}</div>` });
    }
  },
  lab(it, T) {
    it.push({ k: 'info' + Math.floor(S.data), h: `<div class="note">${T.labInfo}<br><b>${ICO.data} ${fmt(Math.floor(S.data))}</b> · +${dataRate().toFixed(3)}${T.perSec}</div>` });
    RES.forEach((r, i) => { const own = has(S.res, r.id); it.push({ k: 'r' + i + own, h: `<button class="it ${!own && S.data >= r.c ? 'can' : ''}" data-a="r" data-i="${r.id}" ${own ? 'disabled' : ''}><div class="ic">${own ? '✅' : '🔬'}</div><div class="tx"><div class="nm">${T.resN[i][0]}</div><div class="ds">${T.resN[i][1]}</div></div><div class="rt">${own ? '' : costH({ data: r.c })}</div></button>` }); });
  },
  launch(it, T) {
    it.push({ k: 'hd' + S.dm + S.dmEarned, h: `<div class="h3">🌌 ${fs(T.dmHave, S.dm, 4 * S.dmEarned)}</div><div class="note">${T.launchInfo}</div>` });
    const n = dmFor(S.total);
    it.push({ k: 'btn' + n, h: `<div class="card">${n >= 1 ? '' : `<div class="small">${fs(T.launchNo, fmt(1e10))}</div>`}<div class="small">${T.launchNext}<span data-lv="dmNext|0"></span></div><div class="row">${btn('la', null, fs(T.launchBtn, n), 'pri', n < 1)}</div></div>` });
    it.push({ k: 'ph', h: `<div class="h3">${T.perks}</div>` });
    PERK.forEach((r, i) => { const own = has(S.perk, r.id), open = i === 0 || has(S.perk, PERK[i - 1].id); it.push({ k: 'p' + i + own + open, h: `<button class="it ${!own && open && S.dm >= r.c ? 'can' : ''} ${open || own ? '' : 'lock'}" data-a="pk" data-i="${r.id}" ${own || !open ? 'disabled' : ''}><div class="ic">${own ? '✅' : open ? '🌌' : '🔒'}</div><div class="tx"><div class="nm">${T.perkN[i][0]}</div><div class="ds">${T.perkN[i][1]}</div></div><div class="rt">${own ? '' : costH({ dm: r.c })}</div></button>` }); });
  },
  event: renderEvent, more: renderMore
};
const ACT = {
  b: i => buyBld(+i, buyN) > 0,
  u: i => { const ok = buyUp(+i); if (ok) sfx('up'); return ok; },
  g: i => { const ok = buyGup(i); if (ok) sfx('up'); return ok; },
  r: i => { const ok = buyRes(i); if (ok) toast(L().resDone + ': ' + L().resN[RES.findIndex(r => r.id === i)][0], true); return ok; },
  pk: i => { const ok = buyPerk(i); if (ok) sfx('up'); return ok; },
  gate: () => buildGate(),
  la: () => { confirmBox(fs(L().launchQ, dmFor(S.total)), () => { const n = launch(); if (n) { sfx('big'); toast('🌌 +' + n, true); LIST.tab = null; refresh(); } }); return null; },
  hire: () => { const ok = hireCrew(); if (ok) sfx('buy'); return ok; },
  as: i => { const [k, d] = i.split(':'); return assign(k, +d); },
  pl: i => { fleetPl = +i; LIST.tab = null; return true; },
  go: i => { const [p, j] = i.split(':').map(Number); const s = S.fleet.slice(0, fleetN()).findIndex(x => !x); const ok = s >= 0 && sendScout(s, p, j); if (ok) sfx('abil'); return ok; },
  pa: i => { const s = S.fleet.slice(0, fleetN()).findIndex(x => !x); const ok = s >= 0 && sendPatrol(s, i); if (ok) sfx('abil'); return ok; },
  fc: i => { const [s, c] = i.split(':').map(Number); const r = collectScout(s, c); if (r) { sfx('bonus'); toast(foundText(r), true); } return !!r; },
  fl: i => flareChoose(+i),
  td: i => { const ok = trade(+i); if (ok) sfx('buy'); return ok; },
  ab: i => useAbil(i)
};
function foundText(r) {
  const T = L(); const p = [];
  if (r.c) p.push(ICO.cr + ' ' + fmt(r.c)); if (r.ore) p.push(ICO.ore + ' ' + fmt(r.ore)); if (r.alloy) p.push(ICO.alloy + ' ' + fmt(r.alloy)); if (r.data) p.push(ICO.data + ' ' + r.data);
  if (r.relic) p.push('🗿 ' + T.relicT); if (r.crew) p.push('🧑‍🚀 ' + T.crewT);
  return (SECTOR_ICO[r.t] || '🛡️') + ' ' + T.found + ': ' + p.join(' · ');
}
const BUFF_L = { oc: '⚡×3', comet: '☄️×3', flare: '☀️×½', drone: '🤖👆×5' };
function hudUpdate() {
  const T = L(); $('coins').textContent = ICO.cr + ' ' + fmt(S.cr); $('rate').textContent = '+' + fmt(rate()) + T.perSec + '  ·  👆 ' + fmt(tapPower());
  const z = S.tut >= 4 ? season() : null;
  const r = [(S.ch >= 1 || S.ore > 0) && `${ICO.ore} ${fmt(S.ore)}`, (S.ch >= 1 || S.alloy > 0) && `<i class="${S.smeltEff < 0.98 && smeltNeed() > 0 ? 'lowx' : ''}">${ICO.alloy} ${fmt(S.alloy)}</i>`, (S.ch >= 1 || S.data > 0) && `${ICO.data} ${fmt(Math.floor(S.data))}`, S.dmEarned > 0 && `${ICO.dm} ${S.dm}`, z && S.ev && `${SEASON_ICO[z.s.id]} ${fmt(S.ev.cur)}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  if ($('res')._h !== r) { $('res').innerHTML = r; $('res')._h = r; }
  const t0 = now(); const b = S.buffs.filter(x => x.end > t0).map(x => `<span class="${x.m < 1 ? 'neg' : ''}">${x.src === 'comet' && x.k === 'tap' ? '☄️👆×7' : BUFF_L[x.src] || ''} ${Math.ceil((x.end - t0) / 1000)}s</span>`).join('');
  if ($('buffs')._h !== b) { $('buffs').innerHTML = b; $('buffs')._h = b; }
  const ab = ABIL.filter(abilOpen).map(a => { const j = ABIL.indexOf(a); const cd = (S.cd[a.id] || 0) - t0; const N = T.abil[j]; return `<button data-a="ab" data-i="${a.id}" class="${cd <= 0 ? 'rdy' : ''}" title="${N[0]}: ${N[1]}" aria-label="${N[0]}">${a.ico}<i>${cd <= 0 ? T.abilReady : Math.floor(Math.ceil(cd / 1000) / 60) + ':' + String(Math.ceil(cd / 1000) % 60).padStart(2, '0')}</i></button>`; }).join('');
  if ($('abils')._h !== ab) { $('abils').innerHTML = ab; $('abils')._h = ab; }
}
function bannerHtml() {
  const T = L();
  if (S.flare) { const W = T.flare, fc = flareCost(); return `<b>${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.flare.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn('fl', 0, fs(W[2], fmt(fc)), 'pri', S.alloy < fc)}${btn('fl', 1, W[3])}</div>`; }
  if (S.trader) {
    const m = S.trader; const part = o => [o.c && ICO.cr + ' ' + fmt(o.c), o.ore && ICO.ore + ' ' + fmt(o.ore), o.alloy && ICO.alloy + ' ' + fmt(o.alloy), o.data && ICO.data + ' ' + o.data].filter(Boolean).join(' ');
    return `<b>${T.trader}</b> <span class="small">${T.traderInfo} <span data-lv="cd|${m.end}"></span></span>` + m.offers.map((o, i) => { const done = m.done.indexOf(i) >= 0; return `<div class="row" style="align-items:center;margin-top:5px"><span style="flex:2;font-size:13px">${part(o.give)} → <b>${part(o.get)}</b></span>${btn('td', i, done ? T.traded : T.trade, '', done || !canPay(o.give)).replace('<button', '<button style="flex:1;min-width:80px"')}</div>`; }).join('');
  }
  if (S.shower && S.tut >= 4) return `<b>${T.shower}</b> <span class="small">⏳ <span data-lv="cd|${S.shower.end}"></span></span>`;
  return '';
}
function tipState() { if (S.tut >= 4 || (S.tut === 3 && !LIVE.comet)) return null; return { text: L().tut[S.tut], top: S.tut === 3 ? '62%' : '44%' }; }
function sceneTap(x, y, key) {
  const T = L(); const hit = key ? null : sceneHit(x, y);
  if (hit && hit.t === 'comet') { const rw = catchComet(); sfx('bonus'); float(x, y, rw.k === 'cr' ? '+' + fmt(rw.n) : rw.k === 'data' ? '+' + rw.n + ' ' + ICO.data : rw.k === 'alloy' ? '+' + fmt(rw.n) + ' ' + ICO.alloy : rw.k === 'boost' ? '×3!' : '👆×7', '#ffd36b'); toast('☄️ ' + fs(T.cometR[rw.k], rw.n ? fmt(rw.n) : ''), true); updateTip(); }
  else if (hit && hit.t === 'met') { const g = catchMeteor(hit.i); sfx('buy'); float(x, y, '+' + fmt(g) + ' ' + ICO.ore, '#ffb37a'); }
  else if (hit && hit.t === 'tok') { const n = catchTok(); const z = season(); sfx('ev'); float(x, y, '+' + n + ' ' + (z ? SEASON_ICO[z.s.id] : ''), '#bfe6ff'); }
  else { const g = tap(); sfx('tap'); float(x, y, '+' + fmt(g)); }
}
function onStart() { }
function onEmit(k, d) {
  const T = L();
  if (k === 'buy') sfx('buy');
  else if (k === 'obj') { toast('✅ ' + T.objDone); sfx('up'); }
  else if (k === 'chapter') { sfx('big'); toast('🌀 ' + fs(T.newCh, T.pl[d]), true); fleetPl = null; queue(() => showStory(d)); }
  else if (k === 'beacon') { sfx('big'); toast('🗼 ' + fs(T.beaconDone, d), true); }
  else if (k === 'flare') sfx('bad'); else if (k === 'trader' || k === 'shower') sfx('ev');
  else if (k === 'tut') updateTip(); else if (k === 'res' || k === 'perk') sfx('up'); else if (k === 'abil') sfx('abil');
}
