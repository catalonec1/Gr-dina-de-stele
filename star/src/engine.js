// ===== Starhaven Colony — motorul jocului (fără DOM, rulează și în Node pentru simulări) =====
function newState() {
  return {
    game: GAME_ID, v: VERSION, lang: null, created: now(), last: now(), seed: (Math.random() * 2 ** 31) | 0,
    cr: 0, total: 0, life: 0, ore: 0, alloy: 0, data: 0, dm: 0, dmEarned: 0, relic: 0, smeltEff: 1,
    own: BLD.map(() => 0), bu: BLD.map(() => 0), gup: [], res: [], perk: [],
    ch: 0, obj: [0, 0, 0, 0, 0], beacon: 0, won: 0,
    crew: { n: 0, free: 0, mine: 0, eng: 0, lab: 0, hangar: 0 },
    sec: SECTORS.map(r => r.map(() => 0)), fleet: [null, null, null],
    st: { taps: 0, comet: 0, bought: 0, ups: 0, meteor: 0, scan: 0, patrol: 0, flare: 0, trade: 0, abil: 0, launch: 0, streak: 0, away: 0, play: 0, best: 0, alloyT: 0, tok: 0 },
    buffs: [], cd: {}, flare: null, trader: null, shower: null,
    next: { comet: 0, flare: 0, trader: 0, shower: 0, tok: 0 },
    ach: [], ev: null, day: null, skin: 'classic', skins: ['classic'],
    tut: 0, story: -1, opts: { sfx: 1, mus: 1, vol: 0.6, sci: 0, motion: 1 }
  };
}
const LIVE = { comet: null, tok: null, mets: [] };

// ---------- multiplicatori ----------
function resM(e) { let m = 1; for (const r of RES) if (r.e === e && r.m && has(S.res, r.id)) m *= r.m; return m; }
function resHas(e) { return RES.some(r => r.e === e && has(S.res, r.id)); }
function perkM(e) { let m = 1; for (const r of PERK) if (r.e === e && r.m && has(S.perk, r.id)) m *= r.m; return m; }
function perkHas(e) { return PERK.some(r => r.e === e && has(S.perk, r.id)); }
function gupM(e) { let m = 1; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m *= g.m; return m; }
function gupSum(e) { let m = 0; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m += g.m; return m; }
function frontier() { return S.won ? Math.max(0, Math.floor(Math.log10(Math.max(1, S.life))) - 21) : 0; }
function globalM() {
  return achM() * (1 + 0.04 * S.dmEarned) * gupM('all') * resM('all') * perkM('all') * Math.pow(1.25, S.ch) * (1 + S.relic)
    * (has(S.res, 'theory') ? 1 + 0.05 * S.res.length : 1) * Math.pow(1.25, frontier()) * (1 + 0.1 * S.crew.eng) * buffM('prod');
}
function bldM(i) { return Math.pow(2, S.bu[i]) * gupM('p' + Math.floor(i / 3)); }
function bldRate(i) { return BLD[i].r * S.own[i] * bldM(i) * globalM(); }
function rate() { let r = 0; for (let i = 0; i < BLD.length; i++) if (S.own[i]) r += BLD[i].r * S.own[i] * bldM(i); return r * globalM(); }
const lv = i => S.own[i] * Math.pow(1.5, S.bu[i]);
function oreM() { return gupM('ore') * resM('ore') * perkM('ore') * weekM('ore') * (1 + 0.25 * S.crew.mine); }
function oreRate() { let r = 0; for (let i = 0; i < BLD.length; i++) if (BLD[i].ore) r += BLD[i].ore * lv(i); return r * oreM(); }
function smeltNeed() { let r = 0; for (let i = 0; i < BLD.length; i++) if (BLD[i].smelt) r += BLD[i].smelt[0] * lv(i); return r; }
function alloyMax() { let r = 0; for (let i = 0; i < BLD.length; i++) if (BLD[i].smelt) r += BLD[i].smelt[1] * lv(i); return r * gupM('alloy') * resM('alloy'); }
function alloyRate() { return alloyMax() * S.smeltEff; }
function dataRate() { let r = 0.001 * S.crew.lab; for (let i = 0; i < BLD.length; i++) if (BLD[i].data) r += BLD[i].data * S.own[i] * (1 + S.bu[i] * 0.5); return r * gupM('data') * (1 + 0.3 * S.crew.lab); }
function tapPower() { return (gupM('tap') * resM('tap') * perkM('tap') * weekM('tap') * achM() + gupSum('tapPct') * rate()) * buffM('tap'); }
function cometFreq() { return gupM('cometFreq') * weekM('cometFreq'); }
function offCap() { return 3600 * (4 + (resHas('offCap') ? 4 : 0) + (perkHas('offCap') ? 4 : 0)); }
function offEff() { return resHas('offEff') ? 0.75 : 0.5; }
function costMul() { return perkHas('cost') ? 0.9 : 1; }
function earn(g) { S.cr += g; S.total += g; S.life += g; if (g) prog('earn', g); }

// ---------- module ----------
function costOf(i, k) { return BLD[i].c * Math.pow(COST_GROW, k) * costMul(); }
function costN(i, k, n) { return BLD[i].c * costMul() * Math.pow(COST_GROW, k) * (Math.pow(COST_GROW, n) - 1) / (COST_GROW - 1); }
function maxBuy(i, k, money) { const c = BLD[i].c * costMul() * Math.pow(COST_GROW, k); return Math.max(0, Math.floor(Math.log(money * (COST_GROW - 1) / c + 1) / Math.log(COST_GROW) + 1e-9)); }
function bldOpen(i) { return Math.floor(i / 3) <= S.ch; }
function buyBld(i, n) {
  if (!bldOpen(i)) return 0;
  if (n === 'max') n = maxBuy(i, S.own[i], S.cr);
  if (n < 1) return 0;
  const c = costN(i, S.own[i], n); if (c > S.cr * (1 + 1e-9)) return 0;
  S.cr = Math.max(0, S.cr - c); S.own[i] += n; S.st.bought += n; prog('buy', n);
  if (S.tut === 1 && i === 0) { S.tut = 2; emit('tut'); }
  emit('buy', i); return n;
}
function totalBld() { return S.own.reduce((a, b) => a + b, 0); }
function upCost(i) { const k = S.bu[i]; return { c: BLD[i].c * UP_COST[k] * costMul(), alloy: UP_ALLOY[k] * (1 + Math.floor(i / 3)) }; }
function upReady(i) { const k = S.bu[i]; return k < UP_AT.length && S.own[i] >= UP_AT[k]; }
function canPay(c) { return S.cr >= (c.c || 0) * (1 - 1e-9) && S.alloy >= (c.alloy || 0) * (1 - 1e-9) && S.ore >= (c.ore || 0) * (1 - 1e-9) && S.data >= (c.data || 0); }
function pay(c) { S.cr = Math.max(0, S.cr - (c.c || 0)); S.alloy = Math.max(0, S.alloy - (c.alloy || 0)); S.ore = Math.max(0, S.ore - (c.ore || 0)); S.data -= c.data || 0; }
function buyUp(i) { if (!upReady(i)) return false; const c = upCost(i); if (!canPay(c)) return false; pay(c); S.bu[i]++; S.st.ups++; emit('up', i); return true; }
function gupCost(g) { return { c: g.c * costMul(), alloy: g.alloy || 0 }; }
function gupVisible(g) { return !has(S.gup, g.id) && g.req(S); }
function buyGup(id) { const g = GUP.find(x => x.id === id); if (!g || !gupVisible(g)) return false; const c = gupCost(g); if (!canPay(c)) return false; pay(c); S.gup.push(id); S.st.ups++; emit('up', id); return true; }
function upsAvailable() { let n = 0; for (let i = 0; i < BLD.length; i++) if (upReady(i) && canPay(upCost(i))) n++; for (const g of GUP) if (gupVisible(g) && canPay(gupCost(g))) n++; return n; }

// ---------- laborator și materie întunecată ----------
function resOpen() { return S.ch >= 1; }
function buyRes(id) { const r = RES.find(x => x.id === id); if (!r || !resOpen() || has(S.res, id) || S.data < r.c) return false; S.data -= r.c; S.res.push(id); if (r.e === 'scout') S.fleet.length < fleetN() && S.fleet.push(null); emit('res', id); return true; }
function launchOpen() { return S.ch >= 3; }
function buyPerk(id) { const r = PERK.find(x => x.id === id); const i = PERK.indexOf(r); if (!r || has(S.perk, id) || S.dm < r.c) return false; if (i > 0 && !has(S.perk, PERK[i - 1].id)) return false; S.dm -= r.c; S.perk.push(id); emit('perk', id); return true; }

// ---------- echipaj ----------
function crewOpen() { return S.ch >= 1; }
function crewCap() { return 2 + 2 * S.ch + (resHas('crew') ? 3 : 0) + (perkHas('crew') ? 3 : 0); }
function crewCost() { return 500 * Math.pow(8, S.crew.n - S.crew.free) * costMul(); }
function crewIdle() { return S.crew.n - STATIONS.reduce((a, k) => a + S.crew[k], 0); }
function hireCrew() { if (!crewOpen() || S.crew.n >= crewCap()) return false; const c = crewCost(); if (S.cr < c) return false; S.cr -= c; S.crew.n++; S.crew.eng++; prog('crew', 1); emit('crew'); return true; }
function assign(k, d) { if (!STATIONS.includes(k)) return false; if (d > 0 && crewIdle() <= 0) return false; if (d < 0 && S.crew[k] <= 0) return false; S.crew[k] += d > 0 ? 1 : -1; return true; }

// ---------- atingere ----------
function tap(auto) {
  const g = tapPower(); earn(g);
  if (!auto) { S.st.taps++; prog('taps', 1); if (S.tut === 0 && S.st.taps >= 10) { S.tut = 1; emit('tut'); } }
  return g;
}

// ---------- prestigiu: lansează nava-colonie ----------
function dmFor(t) { return Math.floor(Math.pow(t / 1e10, 0.2)); }
function canLaunch() { return launchOpen() && dmFor(S.total) >= 1; }
function launch() {
  if (!canLaunch()) return 0;
  const n = dmFor(S.total); S.dm += n; S.dmEarned += n; S.st.launch++;
  S.cr = perkHas('start') ? 1e5 : 0; S.total = 0; S.ore = 0; S.alloy = perkHas('start') ? 1e3 : 0;
  S.own = BLD.map(() => 0); S.bu = BLD.map(() => 0); S.gup = []; S.buffs = [];
  emit('launch', n); return n;
}

// ---------- abilități ----------
function abilOpen(a) { return S.ch >= a.unlock; }
function abilCd(a) { return a.cd * (perkHas('cd') ? 0.75 : 1) * 1000; }
function abilReady(id) { const a = ABIL.find(x => x.id === id); return abilOpen(a) && (S.cd[id] || 0) <= now(); }
function useAbil(id) {
  const a = ABIL.find(x => x.id === id); if (!a || !abilReady(id)) return false;
  S.cd[id] = now() + abilCd(a); const dur = a.dur * (resHas('abil') ? 1.5 : 1);
  if (id === 'oc') addBuff('prod', 3, dur, 'oc');
  if (id === 'drone') addBuff('tap', 5, dur, 'drone');
  if (id === 'warp') earn(rate() * 120);
  S.st.abil++; prog('abil', 1); emit('abil', id); return true;
}

// ---------- cometa aurie ----------
function schedComet(first) { S.next.comet = now() + (first ? 4000 : rr(55, 140) * 1000 / cometFreq()); }
function spawnComet() { LIVE.comet = { t0: now(), dur: 14000, y: rr(0.12, 0.32) }; emit('comet'); }
function catchComet() {
  if (!LIVE.comet) return null; LIVE.comet = null; S.st.comet++; prog('comet', 1);
  const m = gupM('comet') * perkM('comet'); const x = rnd(); let r;
  if (S.tut === 3) { S.tut = 4; emit('tut'); }
  if (x < 0.42) { const g = Math.max(40, rate() * 75 + tapPower() * 30) * m; earn(g); r = { k: 'cr', n: g }; }
  else if (x < 0.75) { addBuff('prod', 3, 20 * Math.sqrt(m), 'comet'); r = { k: 'boost' }; }
  else if (x < 0.88 && S.ch >= 1) { const n = 2; S.data += n; r = { k: 'data', n }; }
  else if (S.ch >= 1) { const g = Math.max(30, alloyMax() * 240) * m; S.alloy += g; S.st.alloyT += g; r = { k: 'alloy', n: g }; }
  else { addBuff('tap', 7, 25, 'comet'); r = { k: 'taps' }; }
  schedComet(); emit('cometCaught', r); return r;
}

// ---------- ploaie de meteoriți (planeta 2+) ----------
function schedShower() { S.next.shower = now() + rr(180, 320) * 1000; }
function startShower() { S.shower = { end: now() + 20000, next: now() }; emit('shower'); }
function meteorTick(t) {
  if (!S.shower) return;
  if (t >= S.shower.end) { S.shower = null; schedShower(); return; }
  if (t >= S.shower.next) { LIVE.mets.push({ x: rr(0.08, 0.92), t0: t, dur: rr(3200, 4800), r: rr(0.8, 1.3) }); S.shower.next = t + rr(450, 900); }
  LIVE.mets = LIVE.mets.filter(m => t - m.t0 < m.dur);
}
function meteorGain() { return Math.max(25, oreRate() * 25 + smeltNeed() * 10) * perkM('ore'); }
function catchMeteor(k) {
  const m = LIVE.mets[k]; if (!m) return 0; LIVE.mets.splice(k, 1);
  const g = meteorGain(); S.ore += g; S.st.meteor++; prog('meteor', 1); if (rnd() < 0.1) { S.data += 1; } emit('meteor'); return g;
}

// ---------- erupție solară și negustor extraterestru (planeta 3+) ----------
function schedFlare() { S.next.flare = now() + rr(220, 380) * 1000; }
function spawnFlare() { S.flare = { end: now() + 30000 }; emit('flare'); }
function flareCost() { return Math.max(50, alloyMax() * 60); }
function flareChoose(c) {
  if (!S.flare) return false;
  if (c === 0) { const k = flareCost(); if (S.alloy < k) return false; S.alloy -= k; S.data += 1; }
  else { addBuff('prod', resHas('flare') ? 0.75 : 0.5, 40, 'flare'); S.data += 2; }
  S.flare = null; S.st.flare++; prog('flare', 1); schedFlare(); emit('flareDone', c); return true;
}
function schedTrader() { S.next.trader = now() + rr(380, 600) * 1000; }
function spawnTrader() {
  const r = rate(), a = Math.max(1, alloyMax()), o = Math.max(1, oreRate()), k = resHas('trade') ? 1.5 : 1;
  const all = [
    { give: { alloy: Math.max(80, a * 300) }, get: { data: Math.round(6 * k) } },
    { give: { c: Math.max(500, r * 180) }, get: { alloy: Math.max(100, a * 420 * k) } },
    { give: { data: 3 }, get: { c: Math.max(1000, r * 600 * k) } },
    { give: { c: Math.max(800, r * 300) }, get: { data: Math.round(3 * k) } },
    { give: { ore: Math.max(60, o * 200) }, get: { c: Math.max(1000, r * 400 * k) } }
  ];
  const offers = []; while (offers.length < 3) { const x = pick(all); if (offers.indexOf(x) < 0) offers.push(x); }
  S.trader = { offers, end: now() + 90000, done: [] }; emit('trader');
}
function trade(i) {
  const m = S.trader; if (!m || m.done.indexOf(i) >= 0) return false; const o = m.offers[i];
  if (!canPay(o.give)) return false;
  pay(o.give); earn(o.get.c || 0); S.alloy += o.get.alloy || 0; S.data += o.get.data || 0;
  m.done.push(i); S.st.trade++; prog('trade', 1); emit('trade', i); return true;
}

// ---------- flota: explorarea sectoarelor și patrule ----------
function fleetOpen() { return S.ch >= 1; }
function fleetN() { return 1 + (resHas('scout') ? 1 : 0) + (perkHas('scout') ? 1 : 0); }
function hangarM() { return Math.max(0.4, 1 - 0.08 * S.crew.hangar) / weekM('scout'); }
function secDur(ch, i) { return SECTOR_DUR[i] * (1 + 0.25 * ch) * hangarM(); }
function patrolOpen() { return S.ch >= 4 || resHas('patrol'); }
function sendScout(slot, ch, i) {
  if (!fleetOpen() || slot >= fleetN() || S.fleet[slot] || ch > S.ch || S.sec[ch][i] !== 0) return false;
  S.sec[ch][i] = 1; S.fleet[slot] = { ch, i, end: now() + secDur(ch, i) * 1000 }; emit('scout', slot); return true;
}
function sendPatrol(slot, id) {
  if (!patrolOpen() || slot >= fleetN() || S.fleet[slot]) return false; const p = PATROL.find(x => x.id === id); if (!p) return false;
  const k = perkHas('scout') ? 1.25 : 1;
  S.fleet[slot] = { pid: id, end: now() + p.dur * 1000 * hangarM(), c: rate() * p.dur * p.k * k, alloy: alloyMax() * p.dur * 0.3 * k, data: Math.round((p.dur / 900 + 2) * k), ev: Math.round(p.dur / 600) + 1 };
  emit('scout', slot); return true;
}
function scoutType(x) { return SECTORS[x.ch][x.i]; }
function needsChoice(x) { return x && !x.pid && ['derelict', 'pirates'].includes(scoutType(x)); }
function fightCost() { return Math.max(50, alloyMax() * 120); }
function collectScout(slot, c) {
  const x = S.fleet[slot]; if (!x || x.end > now()) return null; const out = { t: x.pid ? 'patrol' : scoutType(x) };
  if (x.pid) { earn(x.c); S.alloy += x.alloy; S.st.alloyT += x.alloy; S.data += x.data; evGain(x.ev); S.st.patrol++; prog('patrol', 1); Object.assign(out, { c: x.c, alloy: x.alloy, data: x.data }); }
  else {
    const t = out.t, k = 1 + x.ch * 0.5;
    if (t === 'nebula') { out.c = Math.max(500, rate() * 240); earn(out.c); }
    else if (t === 'asteroid') { out.ore = Math.max(300, oreRate() * 600); S.ore += out.ore; out.alloy = Math.max(20, alloyMax() * 60); S.alloy += out.alloy; }
    else if (t === 'signal') { out.data = Math.round(4 + 3 * x.ch); S.data += out.data; }
    else if (t === 'ruins') { S.relic += 0.05; out.relic = 0.05; out.data = Math.round(5 * k); S.data += out.data; }
    else if (t === 'derelict') { if (c === 1) { S.crew.n++; S.crew.free++; S.crew.eng++; out.crew = 1; } else { out.alloy = Math.max(100, alloyMax() * 600); S.alloy += out.alloy; S.st.alloyT += out.alloy; } }
    else if (t === 'pirates') {
      if (c === 1) { const f = fightCost(); if (S.alloy < f) return null; S.alloy -= f; out.c = Math.max(800, rate() * 600); earn(out.c); out.data = Math.round(3 * k); S.data += out.data; }
      else { const p = Math.min(S.cr, Math.max(200, rate() * 90)); S.cr -= p; out.data = Math.round(5 * k); S.data += out.data; }
    }
    S.sec[x.ch][x.i] = 2; S.st.scan++; evGain(3); prog('scan', 1);
  }
  S.fleet[slot] = null; emit('scoutDone', out); return out;
}
function scanned(ch) { return S.sec[ch].filter(v => v === 2).length; }

// ---------- campania ----------
function objVal(o) {
  switch (o[0]) {
    case 'own': return S.own[o[2]]; case 'life': return S.life; case 'up': return S.st.ups; case 'comet': return S.st.comet;
    case 'rate': return rate(); case 'alloy': return S.st.alloyT; case 'crew': return S.crew.n; case 'scan': return S.st.scan;
    case 'flare': return S.st.flare; case 'trade': return S.st.trade; case 'res': return S.res.length; case 'launch': return S.st.launch;
    case 'abil': return S.st.abil; case 'patrol': return S.st.patrol; case 'ach': return S.ach.length;
  }
  return 0;
}
function objDone(ch, j) { return !!(S.obj[ch] & (1 << j)); }
function chObjDone(ch) { return CH[ch].o.every((_, j) => objDone(ch, j)); }
function checkObj() {
  if (S.won) return; const ch = S.ch;
  CH[ch].o.forEach((o, j) => { if (!objDone(ch, j) && objVal(o) >= o[1]) { S.obj[ch] |= 1 << j; if (ch >= 1) S.data += 2; emit('obj', { ch, j }); } });
}
function gateCost() { const C = CH[S.ch]; return C.beacon ? { c: C.beacon[S.beacon], alloy: C.beaconAlloy[S.beacon] } : C.gate; }
function canGate() { return !S.won && chObjDone(S.ch) && canPay(gateCost()); }
function buildGate() {
  if (!canGate()) return false; pay(gateCost()); const C = CH[S.ch];
  if (C.beacon) { S.beacon++; emit('beacon', S.beacon); if (S.beacon >= C.beacon.length) { S.won = 1; S.data += 30; gainSkin('halo'); emit('won'); } return true; }
  gainSkin(SKINS.find(s => s.ch === S.ch).id); S.data += 5; S.ch++;
  if (S.ch === 1) schedShower(); if (S.ch === 2) { schedFlare(); schedTrader(); }
  emit('chapter', S.ch); return true;
}

// ---------- recompense, trofee, zilnic (pentru kit) ----------
function giveReward(r) {
  const [k, n] = r;
  if (k === 'data') S.data += n;
  else if (k === 'cr') earn(Math.max(n, rate() * n));
  else if (k === 'alloy') { const g = Math.max(n, alloyMax() * n); S.alloy += g; S.st.alloyT += g; }
  else if (k === 'dm') { S.dm += n; S.dmEarned += n; }
  else if (k === 'relic') S.relic += n;
}
function achVal(a) {
  switch (a[0]) {
    case 'life': return S.life; case 'taps': return S.st.taps; case 'comet': return S.st.comet; case 'meteor': return S.st.meteor; case 'bld': return totalBld();
    case 'ch': return S.ch + (S.won ? 1 : 0); case 'crew': return S.crew.n; case 'scan': return S.st.scan; case 'patrol': return S.st.patrol;
    case 'res': return S.res.length; case 'launch': return S.st.launch; case 'flare': return S.st.flare; case 'trade': return S.st.trade;
    case 'alloyT': return S.st.alloyT; case 'streak': return S.st.streak; case 'track': return S.ev ? S.ev.claimed : 0; case 'away': return S.st.away;
  }
  return 0;
}
function dailyOk(d) { return !(['scan', 'abil', 'meteor', 'crew'].includes(d[0]) && S.ch < 1); }
function dailyN(d) { return d[0] === 'earn' ? Math.max(2000, rate() * 60 * d[1]) : d[1]; }
function prog(k, n) { dayProg(k, n); }

// ---------- buclă ----------
function smeltStep(dt) {
  const need = smeltNeed() * dt; const oi = oreRate() * dt; S.ore += oi;
  if (need > 0) { const eff = Math.min(1, S.ore / need); S.smeltEff = eff; S.ore -= need * eff; const a = alloyMax() * eff * dt; S.alloy += a; S.st.alloyT += a; } else S.smeltEff = 1;
}
function tickGame(dt) {
  const t = now(); const r = rate();
  earn(r * dt); smeltStep(dt); S.data += dataRate() * dt;
  if (r > S.st.best) S.st.best = r;
  if (S.buffs.some(b => b.src === 'drone' && b.end > t)) { S._da = (S._da || 0) + dt * 6; while (S._da >= 1) { S._da--; tap(true); } }
  if (S.tut >= 3) {
    if (!S.next.comet) schedComet(S.tut === 3);
    if (LIVE.comet && t - LIVE.comet.t0 > LIVE.comet.dur) { LIVE.comet = null; if (S.tut === 3) S.next.comet = t + 1500; else schedComet(); }
    if (!LIVE.comet && t >= S.next.comet) spawnComet();
  }
  if (S.ch >= 1) { if (!S.next.shower) schedShower(); if (!S.shower && t >= S.next.shower) startShower(); meteorTick(t); }
  if (S.ch >= 2) {
    if (!S.next.flare) schedFlare(); if (!S.next.trader) schedTrader();
    if (S.flare && S.flare.end <= t) flareChoose(1);
    if (!S.flare && t >= S.next.flare) spawnFlare();
    if (S.trader && S.trader.end <= t) { S.trader = null; schedTrader(); }
    if (!S.trader && t >= S.next.trader) spawnTrader();
  }
}
function tickSlow() { while (S.fleet.length < fleetN()) S.fleet.push(null); checkObj(); }

// ---------- offline ----------
function offlineGain(sec) {
  const eff = Math.min(sec, offCap()), k = offEff();
  const need = smeltNeed(), oi = oreRate(); const se = need > 0 ? Math.min(1, oi / need) : 1; S.smeltEff = se;
  const g = rate() * eff * k, og = Math.max(0, oi - need * se) * eff * k, ag = alloyMax() * se * eff * k, dg = dataRate() * eff * k;
  earn(g); S.ore += og; S.alloy += ag; S.st.alloyT += ag; S.data += dg;
  return { sec, cap: offCap(), eff: k, g, og, ag, dg };
}

function fixSave(d, b) {
  while (d.own.length < BLD.length) d.own.push(0); while (d.bu.length < BLD.length) d.bu.push(0);
  d.crew = Object.assign(b.crew, d.crew);
}
if (typeof module !== 'undefined') module.exports = {};
