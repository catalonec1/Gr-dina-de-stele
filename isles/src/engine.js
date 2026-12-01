// ===== Cloudrail Isles — motorul jocului (fără DOM, rulează și în Node pentru simulări) =====
const CLOCK = { skew: 0, fake: null };
function now() { return CLOCK.fake != null ? CLOCK.fake : Date.now() + CLOCK.skew; }
const LISTEN = [];
function emit(k, d) { for (const f of LISTEN) f(k, d); }

function newState() {
  return {
    v: VERSION, lang: null, created: now(), last: now(), seed: (Math.random() * 2 ** 31) | 0,
    coins: 0, total: 0, life: 0, ore: 0, bp: 0, seals: 0, sealsEarned: 0, relic: 0,
    own: BLD.map(() => 0), bu: BLD.map(() => 0), gup: [], res: [], tree: [],
    isl: 0, obj: [0, 0, 0, 0, 0, 0], sky: 0, won: 0,
    st: { taps: 0, air: 0, bought: 0, ore: 0, con: 0, wx: 0, trade: 0, abil: 0, charter: 0, exp: 0, streak: 0, away: 0, play: 0, best: 0, snow: 0 },
    buffs: [], cd: {}, cons: [], exps: [null, null, null], wx: null, merch: null,
    next: { air: 0, wx: 0, merch: 0, snow: 0, con: 0 },
    ach: [], ach_n: 0, ev: null, day: null, skin: 'classic', skins: ['classic'],
    tut: 0, story: -1, opts: { sfx: 1, mus: 1, vol: 0.6, sci: 0, motion: 1 }
  };
}
let S = newState();
const LIVE = { air: null, snow: null, objT: 0 };

// ---------- RNG determinist ----------
function rnd() { let t = (S.seed = (S.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }

// ---------- multiplicatori ----------
const has = (arr, id) => arr.indexOf(id) >= 0;
function resM(e) { let m = 1; for (const r of RES) if (r.e === e && r.m && has(S.res, r.id)) m *= r.m; return m; }
function resHas(e) { return RES.some(r => r.e === e && has(S.res, r.id)); }
function sealM(e) { let m = 1; for (const r of SEAL) if (r.e === e && r.m && has(S.tree, r.id)) m *= r.m; return m; }
function sealHas(e) { return SEAL.some(r => r.e === e && has(S.tree, r.id)); }
function gupM(e) { let m = 1; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m *= g.m; return m; }
function gupSum(e) { let m = 0; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m += g.m; return m; }
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); }
function weekly() { return WEEKLY[isoWeek(new Date(now())) % WEEKLY.length]; }
function weekM(e) { const w = weekly(); return w.e === e ? w.m : 1; }
function buffM(k) { let m = 1; const t = now(); for (const b of S.buffs) if (b.k === k && b.end > t) m *= b.m; return m; }
function achM() { return 1 + ACH_BONUS * S.ach_n; }
function frontier() { return S.won ? Math.max(0, Math.floor(Math.log10(Math.max(1, S.life))) - 21) : 0; }
function globalM() {
  return achM() * (1 + 0.03 * S.sealsEarned) * gupM('all') * resM('all') * sealM('all') * Math.pow(1.25, S.isl)
    * (1 + S.relic) * (has(S.res, 'grand') ? 1 + 0.05 * S.res.length : 1) * Math.pow(1.25, frontier()) * buffM('prod');
}
function bldM(i) { return Math.pow(2, S.bu[i]) * gupM('isl' + Math.floor(i / 3)); }
function bldRate(i) { return BLD[i].r * S.own[i] * bldM(i) * globalM(); }
function rate() { let r = 0; for (let i = 0; i < BLD.length; i++) if (S.own[i]) r += BLD[i].r * S.own[i] * bldM(i); return r * globalM(); }
function oreM() { return gupM('ore') * resM('ore') * sealM('ore') * weekM('ore'); }
function oreRate() { let r = 0; for (let i = 3; i < 6; i++) r += (BLD[i].ore || 0) * S.own[i] * Math.pow(1.5, S.bu[i]); return r * oreM(); }
function tapPower() { return (gupM('tap') * resM('tap') * sealM('tap') * weekM('tap') * achM() + gupSum('tapPct') * rate()) * buffM('tap'); }
function airFreq() { return gupM('airFreq') * resM('airFreq') * weekM('airFreq'); }
function offCap() { return 3600 * (4 + (resHas('offCap') ? 4 : 0) + (sealHas('offCap') ? 4 : 0)); }
function offEff() { return resHas('offEff') ? 0.75 : 0.5; }
function costMul() { return sealHas('cost') ? 0.9 : 1; }
function slots() { return resHas('slot') ? 4 : 3; }

// ---------- cumpărare clădiri ----------
function costOf(i, k) { return BLD[i].c * Math.pow(COST_GROW, k) * costMul(); }
function costN(i, k, n) { return BLD[i].c * costMul() * Math.pow(COST_GROW, k) * (Math.pow(COST_GROW, n) - 1) / (COST_GROW - 1); }
function maxBuy(i, k, money) { const c = BLD[i].c * costMul() * Math.pow(COST_GROW, k); return Math.max(0, Math.floor(Math.log(money * (COST_GROW - 1) / c + 1) / Math.log(COST_GROW) + 1e-9)); }
function bldOpen(i) { return Math.floor(i / 3) <= S.isl; }
function buyBld(i, n) {
  if (!bldOpen(i)) return 0;
  if (n === 'max') n = maxBuy(i, S.own[i], S.coins);
  if (n < 1) return 0;
  const c = costN(i, S.own[i], n); if (c > S.coins * (1 + 1e-9)) return 0;
  S.coins = Math.max(0, S.coins - c); S.own[i] += n; S.st.bought += n; prog('buy', n);
  if (S.tut === 1 && i === 0) { S.tut = 2; emit('tut'); }
  emit('buy', i); return n;
}
function totalBld() { return S.own.reduce((a, b) => a + b, 0); }

// îmbunătățiri pe clădire
function upCost(i) { const k = S.bu[i]; return { c: BLD[i].c * UP_COST[k] * costMul(), ore: UP_ORE[k] * (1 + Math.floor(i / 3)) }; }
function upReady(i) { const k = S.bu[i]; return k < UP_AT.length && S.own[i] >= UP_AT[k]; }
function canPay(c) { return S.coins >= (c.c || 0) * (1 - 1e-9) && S.ore >= (c.ore || 0) * (1 - 1e-9); }
function pay(c) { S.coins = Math.max(0, S.coins - (c.c || 0)); S.ore = Math.max(0, S.ore - (c.ore || 0)); }
function buyUp(i) { if (!upReady(i)) return false; const c = upCost(i); if (!canPay(c)) return false; pay(c); S.bu[i]++; S.st.ups = (S.st.ups || 0) + 1; emit('up', i); return true; }
// globale
function gupVisible(g) { return !has(S.gup, g.id) && g.req(S); }
function buyGup(id) { const g = GUP.find(x => x.id === id); if (!g || !gupVisible(g)) return false; const c = { c: g.c * costMul(), ore: g.ore || 0 }; if (!canPay(c)) return false; pay(c); S.gup.push(id); S.st.ups = (S.st.ups || 0) + 1; emit('up', id); return true; }
function upsAvailable() { let n = 0; for (let i = 0; i < BLD.length; i++) if (upReady(i) && canPay(upCost(i))) n++; for (const g of GUP) if (gupVisible(g) && canPay({ c: g.c * costMul(), ore: g.ore || 0 })) n++; return n; }

// atelier și arborele sigiliilor
function resOpen() { return S.isl >= 1; }
function buyRes(id) { const r = RES.find(x => x.id === id); if (!r || !resOpen() || has(S.res, id) || S.bp < r.c) return false; S.bp -= r.c; S.res.push(id); emit('res', id); return true; }
function treeOpen() { return S.isl >= 3; }
function buySeal(id) { const r = SEAL.find(x => x.id === id); const i = SEAL.indexOf(r); if (!r || has(S.tree, id) || S.seals < r.c) return false; if (i > 0 && !has(S.tree, SEAL[i - 1].id)) return false; S.seals -= r.c; S.tree.push(id); emit('seal', id); return true; }

// ---------- atingere ----------
function tap(auto) {
  const g = tapPower(); S.coins += g; S.total += g; S.life += g;
  if (!auto) { S.st.taps++; prog('taps', 1); if (S.tut === 0 && S.st.taps >= 10) { S.tut = 1; emit('tut'); } }
  prog('earn', g); return g;
}

// ---------- prestigiu (Reînnoiește charta) ----------
function sealsFor(t) { return Math.floor(Math.pow(t / 1e10, 0.2)); }
function canCharter() { return treeOpen() && sealsFor(S.total) >= 1; }
function charter() {
  if (!canCharter()) return 0;
  const n = sealsFor(S.total); S.seals += n; S.sealsEarned += n; S.st.charter++;
  S.coins = sealHas('start') ? 1e5 : 0; S.total = 0; S.ore = 0;
  S.own = BLD.map(() => 0); S.bu = BLD.map(() => 0); S.gup = []; S.buffs = S.buffs.filter(b => b.keep);
  S.cons = []; S.next.con = 0;
  emit('charter', n); return n;
}

// ---------- abilități ----------
function abilOpen(a) { return S.isl >= a.unlock; }
function abilCd(a) { return a.cd * (sealHas('cd') ? 0.75 : 1) * 1000; }
function abilReady(id) { const a = ABIL.find(x => x.id === id); return abilOpen(a) && (S.cd[id] || 0) <= now(); }
function useAbil(id) {
  const a = ABIL.find(x => x.id === id); if (!a || !abilReady(id)) return false;
  const t = now(); S.cd[id] = t + abilCd(a); const dur = a.dur * (resHas('abil') ? 1.5 : 1) * 1000;
  if (id === 'od') S.buffs.push({ k: 'prod', m: 3, end: t + dur, src: 'od' });
  if (id === 'ex') { const g = rate() * 120; S.coins += g; S.total += g; S.life += g; prog('earn', g); }
  if (id === 'gust') S.buffs.push({ k: 'tap', m: 10, end: t + dur, src: 'gust' });
  S.st.abil++; prog('abil', 1); emit('abil', id); return true;
}

// ---------- corabia aurie ----------
function schedAir(first) { S.next.air = now() + (first ? 4000 : rr(55, 140) * 1000 / airFreq()); }
function spawnAir() { LIVE.air = { t0: now(), dur: 14000, y: rr(0.12, 0.3) }; emit('air'); }
function catchAir() {
  if (!LIVE.air) return null; LIVE.air = null; S.st.air++; prog('air', 1);
  const m = gupM('air') * sealM('air'); const x = rnd(); let r;
  if (S.tut === 3) { S.tut = 4; emit('tut'); }
  if (x < 0.42) { const g = Math.max(40, rate() * 75 + tapPower() * 30) * m; S.coins += g; S.total += g; S.life += g; prog('earn', g); r = { k: 'coins', n: g }; }
  else if (x < 0.75) { S.buffs.push({ k: 'prod', m: 3, end: now() + 20000 * Math.sqrt(m), src: 'air' }); r = { k: 'parade' }; }
  else if (x < 0.88 && S.isl >= 1) { const n = 1; S.bp += n; r = { k: 'bp', n }; }
  else if (S.isl >= 1) { const g = Math.max(50, oreRate() * 240) * m; S.ore += g; S.st.ore += g; r = { k: 'ore', n: g }; }
  else { S.buffs.push({ k: 'tap', m: 7, end: now() + 25000, src: 'air' }); r = { k: 'taps' }; }
  schedAir(); emit('airCaught', r); return r;
}

// ---------- vreme (insula 3+) ----------
const WX = ['storm', 'aurora', 'fog', 'tail'];
function schedWx() { S.next.wx = now() + rr(200, 360) * 1000; }
function spawnWx(type) { S.wx = { t: type || WX[Math.floor(rnd() * WX.length)], end: now() + 30000 }; emit('wx', S.wx); }
function wxStormCost() { return Math.max(50, oreRate() * 60); }
function wxChoose(c) {
  if (!S.wx) return false; const w = S.wx.t, t = now(); const half = resHas('storm');
  if (w === 'storm') {
    if (c === 0) { const k = wxStormCost(); if (S.ore < k) return false; S.ore -= k; S.bp += 1; }
    else S.buffs.push({ k: 'prod', m: half ? 0.75 : 0.5, end: t + 45000, src: 'storm' });
  } else if (w === 'aurora') {
    if (c === 0) S.bp += half ? 2 : 1; else S.buffs.push({ k: 'prod', m: half ? 4 : 3, end: t + 30000, src: 'aurora' });
  } else if (w === 'fog') S.buffs.push({ k: 'tap', m: 5, end: t + 30000, src: 'fog' });
  else S.buffs.push({ k: 'prod', m: 1.5, end: t + 60000, src: 'tail' });
  S.wx = null; S.st.wx++; prog('wx', 1); schedWx(); emit('wxDone', { w, c }); return true;
}

// ---------- negustorul ----------
function schedMerch() { S.next.merch = now() + rr(380, 600) * 1000; }
function spawnMerch() {
  const r = rate(), o = Math.max(1, oreRate()), k = resHas('trade') ? 1.5 : 1;
  const all = [
    { give: { ore: Math.max(80, o * 300) }, get: { bp: Math.round(2 * k) } },
    { give: { c: Math.max(500, r * 180) }, get: { ore: Math.max(100, o * 420 * k) } },
    { give: { bp: 1 }, get: { c: Math.max(1000, r * 600 * k) } },
    { give: { c: Math.max(800, r * 300) }, get: { bp: 1 } },
    { give: { ore: Math.max(60, o * 200) }, get: { c: Math.max(1000, r * 400 * k) } }
  ];
  const offers = []; while (offers.length < 3) { const x = all[Math.floor(rnd() * all.length)]; if (offers.indexOf(x) < 0) offers.push(x); }
  S.merch = { offers, end: now() + 90000, done: [] }; emit('merch');
}
function trade(i) {
  const m = S.merch; if (!m || m.done.indexOf(i) >= 0) return false; const o = m.offers[i];
  if ((o.give.bp || 0) > S.bp || !canPay(o.give)) return false;
  pay(o.give); S.bp -= o.give.bp || 0; S.coins += o.get.c || 0; S.total += o.get.c || 0; S.life += o.get.c || 0; S.ore += o.get.ore || 0; S.bp += o.get.bp || 0;
  m.done.push(i); S.st.trade++; prog('trade', 1); emit('trade', i); return true;
}

// ---------- contracte ----------
const CON_T = ['earn', 'taps', 'buy', 'air', 'ore'];
function conOpen() { return S.isl >= 1; }
function newCon() {
  let ts = CON_T.slice(); if (oreRate() <= 0) ts = ts.filter(x => x !== 'ore');
  for (const c of S.cons) ts = ts.filter(x => x !== c.t); if (!ts.length) ts = ['earn'];
  const t = ts[Math.floor(rnd() * ts.length)], r = Math.max(5, rate());
  const D = { earn: [Math.max(500, r * 150), 300], taps: [150, 120], buy: [12, 600], air: [2, 900], ore: [Math.max(100, oreRate() * 200), 360] }[t];
  return { t, n: D[0], p: 0, end: now() + D[1] * 1000, dur: D[1], bp: t === 'air' || t === 'buy' ? 1 : 0, c: r * 90 };
}
function conTick() {
  if (!conOpen()) return; const t = now();
  for (let i = S.cons.length - 1; i >= 0; i--) if (S.cons[i].end <= t) { S.cons.splice(i, 1); emit('conLost'); }
  if (S.cons.length < slots() && t >= S.next.con) { S.cons.push(newCon()); S.next.con = S.cons.length < 2 ? t : t + rr(60, 120) * 1000; }
}
function conReward(c) { return (sealHas('conRew') ? 1.5 : 1) * weekM('conRew'); }
function prog(k, n) {
  for (let i = S.cons.length - 1; i >= 0; i--) {
    const c = S.cons[i]; if (c.t !== k) continue; c.p += n;
    if (c.p >= c.n) {
      const m = conReward(c); S.bp += Math.round(c.bp * m); const g = c.c * m; S.coins += g; S.total += g; S.life += g;
      S.cons.splice(i, 1); S.st.con++; evGain(3); prog('con', 1); emit('conDone', c);
    }
  }
  if (S.day) for (const d of S.day.ch) { if (d.k === k && !d.done) { d.p += n; if (d.p >= d.n) { d.done = 1; emit('dailyDone', d); } } }
}

// ---------- expediții ----------
function expOpen() { return S.isl >= 4; }
function expMul() { return (resHas('exp') ? 1.5 : 1) * (sealHas('exp') ? 1.25 : 1); }
function sendExp(slot, id) {
  if (!expOpen() || S.exps[slot]) return false; const e = EXP.find(x => x.id === id); if (!e) return false;
  const m = expMul(); const t = now();
  S.exps[slot] = { id, end: t + e.dur * 1000 / (sealHas('exp') ? 1.25 : 1), c: rate() * e.dur * e.k * m, ore: oreRate() * e.dur * 0.4 * m, bp: Math.round((e.dur / 3600 + 0.6) * m), ev: Math.round(e.dur / 600) + 1 };
  emit('exp', slot); return true;
}
function collectExp(slot) {
  const x = S.exps[slot]; if (!x || x.end > now()) return null;
  S.coins += x.c; S.total += x.c; S.life += x.c; S.ore += x.ore; S.st.ore += x.ore; S.bp += x.bp; evGain(x.ev); S.exps[slot] = null; S.st.exp++; prog('exp', 1); emit('expDone', x); return x;
}

// ---------- campania ----------
function objVal(o) {
  switch (o[0]) {
    case 'own': return S.own[o[2]]; case 'life': return S.life; case 'up': return S.st.ups || 0; case 'air': return S.st.air;
    case 'rate': return rate(); case 'ore': return S.st.ore; case 'con': return S.st.con; case 'res': return S.res.length;
    case 'wx': return S.st.wx; case 'trade': return S.st.trade; case 'abil': return S.st.abil; case 'charter': return S.st.charter;
    case 'exp': return S.st.exp; case 'ach': return S.ach_n;
  }
  return 0;
}
function objDone(ch, j) { return !!(S.obj[ch] & (1 << j)); }
function chObjDone(ch) { return CH[ch].o.every((_, j) => objDone(ch, j)); }
function checkObj() {
  if (S.won) return; const ch = S.isl, C = CH[ch];
  C.o.forEach((o, j) => { if (!objDone(ch, j) && objVal(o) >= o[1]) { S.obj[ch] |= 1 << j; if (ch >= 1) S.bp += 1; emit('obj', { ch, j }); } });
}
function bridgeCost() { const C = CH[S.isl]; if (C.sky) return { c: C.sky[S.sky] }; return C.bridge; }
function canBridge() { return !S.won && chObjDone(S.isl) && canPay(bridgeCost()); }
function buildBridge() {
  if (!canBridge()) return false; pay(bridgeCost()); const C = CH[S.isl];
  if (C.sky) { S.sky++; emit('sky', S.sky); if (S.sky >= C.sky.length) { S.won = 1; S.bp += 10; gainSkin('starlit'); emit('won'); } return true; }
  gainSkin(SKINS.find(s => s.ch === S.isl).id); S.bp += 3; S.isl++;
  if (S.isl === 1) S.next.con = 0; if (S.isl === 2) { schedWx(); schedMerch(); }
  emit('chapter', S.isl); return true;
}
function gainSkin(id) { if (!has(S.skins, id)) { S.skins.push(id); emit('skin', id); } }

// ---------- trofee ----------
function achVal(a) {
  switch (a[0]) {
    case 'life': return S.life; case 'taps': return S.st.taps; case 'air': return S.st.air; case 'bld': return totalBld();
    case 'ch': return S.isl + (S.won ? 1 : 0); case 'con': return S.st.con; case 'res': return S.res.length; case 'charter': return S.st.charter;
    case 'exp': return S.st.exp; case 'wx': return S.st.wx; case 'trade': return S.st.trade; case 'streak': return S.st.streak;
    case 'track': return S.ev ? S.ev.claimed : 0; case 'away': return S.st.away;
  }
  return 0;
}
function checkAch() { for (let i = 0; i < ACH.length; i++) if (!has(S.ach, i) && achVal(ACH[i]) >= ACH[i][1]) { S.ach.push(i); S.ach_n = S.ach.length; emit('ach', i); } }

// ---------- evenimente de sezon ----------
function md(d) { return (d.getMonth() + 1) * 100 + d.getDate(); }
function seasonAt(ts) {
  const d = new Date(ts), x = md(d);
  for (const s of SEASONS) {
    const a = s.from[0] * 100 + s.from[1], b = s.to[0] * 100 + s.to[1];
    const inside = a <= b ? x >= a && x <= b : x >= a || x <= b;
    if (inside) { const y = a <= b || x >= a ? d.getFullYear() : d.getFullYear() - 1; return { s, key: s.id + '-' + y, endTs: endOf(s, y) }; }
  }
  return null;
}
function endOf(s, y) { const ey = s.to[0] < s.from[0] ? y + 1 : y; return new Date(ey, s.to[0] - 1, s.to[1], 23, 59, 59).getTime(); }
function season() { if (CLOCK.forceSeason) { const s = SEASONS.find(x => x.id === CLOCK.forceSeason); return { s, key: s.id + '-x', endTs: now() + 864e5 * 10 }; } return seasonAt(now()); }
function evSync() {
  const z = season();
  if (!z) { if (S.ev && !S.ev.ended) { S.ev.ended = 1; emit('evEnd'); } return null; }
  if (!S.ev || S.ev.key !== z.key) { S.ev = { key: z.key, id: z.s.id, cur: 0, tot: 0, claimed: 0, play: 0 }; S.next.snow = now() + 20000; emit('evStart', z.s.id); }
  return z;
}
function evGain(n) { if (!season() || !S.ev || S.ev.ended) return; n = Math.round(n); S.ev.cur += n; S.ev.tot += n; S.st.snow += n; emit('evGain', n); }
function spawnSnow() { LIVE.snow = { t0: now(), dur: 9000 }; }
function catchSnow() { if (!LIVE.snow) return 0; LIVE.snow = null; const n = 1 + Math.floor(rnd() * 3); evGain(n); S.next.snow = now() + rr(35, 70) * 1000; return n; }
function trackReady(i) { return S.ev && S.ev.claimed === i && i < TRACK.length && S.ev.tot >= TRACK[i].at; }
function claimTrack(i) {
  if (!trackReady(i)) return null; const r = TRACK[i].r; S.ev.claimed++;
  if (r[0] === 'bp') S.bp += r[1];
  else if (r[0] === 'coins') { const g = Math.max(1000, rate() * r[1]); S.coins += g; S.total += g; S.life += g; }
  else if (r[0] === 'relic') S.relic += r[1];
  else if (r[0] === 'seals') { S.seals += r[1]; S.sealsEarned += r[1]; }
  else if (r[0] === 'skin') gainSkin(S.ev.id + r[1]);
  emit('track', i); return r;
}

function bonusAt() { return TRACK[TRACK.length - 1].at + 100 * ((S.ev.bonus || 0) + 1); }
function bonusReady() { return !!S.ev && S.ev.claimed >= TRACK.length && S.ev.tot >= bonusAt(); }
function claimBonus() { if (!bonusReady()) return false; S.ev.bonus = (S.ev.bonus || 0) + 1; S.bp += 1; emit('bonus'); return true; }

// ---------- zilnic ----------
function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function daySync() {
  const k = dayKey(now()); if (S.day && S.day.key === k) return;
  const y = dayKey(now() - 864e5); const streak = S.day && S.day.key === y ? S.day.streak + 1 : 1;
  const pool = DAILY.slice(); const ch = []; let sd = k.split('-').reduce((a, b) => a * 37 + +b, 7);
  while (ch.length < 3) { sd = (sd * 1103515245 + 12345) % 2147483648; const d = pool.splice(sd % pool.length, 1)[0]; if (d[0] === 'abil' && S.isl < 3) continue; if (d[0] === 'con' && S.isl < 1) continue; ch.push(d); }
  S.day = { key: k, streak, login: 1, ch: ch.map(d => ({ k: d[0] === 'earnMin' ? 'earn' : d[0] === 'bld' ? 'buy' : d[0], n: d[0] === 'earnMin' ? Math.max(2000, rate() * 60 * d[1]) : d[1], p: 0, done: 0, got: 0 })) };
  S.st.streak = Math.max(S.st.streak, streak); emit('day');
}
function loginReward() { return LOGIN[(S.day.streak - 1) % LOGIN.length]; }
function claimLogin() {
  if (!S.day || !S.day.login) return null; const r = loginReward(); S.day.login = 0;
  if (r[0] === 'bp') S.bp += r[1]; else if (r[0] === 'ore') S.ore += Math.max(r[1], oreRate() * 300);
  else if (r[0] === 'seals') { S.seals += r[1]; S.sealsEarned += r[1]; } else { const g = Math.max(r[1], rate() * 300); S.coins += g; S.total += g; S.life += g; }
  emit('login', r); return r;
}
function claimDaily(i) { const d = S.day && S.day.ch[i]; if (!d || !d.done || d.got) return false; d.got = 1; S.bp += 2; evGain(10); emit('dailyGot', i); return true; }

// ---------- buclă ----------
let acc1 = 0, accSnow = 0;
function tick(dt) {
  const t = now(); const r = rate(), o = oreRate();
  const g = r * dt; S.coins += g; S.total += g; S.life += g; if (g) prog('earn', g);
  if (o) { const og = o * dt; S.ore += og; S.st.ore += og; prog('ore', og); }
  S.st.play += dt; if (r > S.st.best) S.st.best = r;
  if (buffM('tap') >= 10 && S.buffs.some(b => b.src === 'gust' && b.end > t)) { S._ga = (S._ga || 0) + dt * 5; while (S._ga >= 1) { S._ga--; tap(true); } }
  // corabia aurie
  if (S.tut >= 3) {
    if (!S.next.air) schedAir(S.tut === 3);
    if (LIVE.air && t - LIVE.air.t0 > LIVE.air.dur) { LIVE.air = null; if (S.tut === 3) S.next.air = t + 1500; else schedAir(); }
    if (!LIVE.air && t >= S.next.air) spawnAir();
  }
  // vreme + negustor
  if (S.isl >= 2) {
    if (!S.next.wx) schedWx(); if (!S.next.merch) schedMerch();
    if (S.wx && S.wx.end <= t) { if (S.wx.t === 'storm') wxChoose(1); else S.wx = null, schedWx(); }
    if (!S.wx && t >= S.next.wx) spawnWx();
    if (S.merch && S.merch.end <= t) { S.merch = null; schedMerch(); }
    if (!S.merch && t >= S.next.merch) spawnMerch();
  }
  // eveniment de sezon
  const z = evSync();
  if (z && S.tut >= 4) {
    if (LIVE.snow && t - LIVE.snow.t0 > LIVE.snow.dur) { LIVE.snow = null; S.next.snow = t + rr(35, 70) * 1000; }
    if (!LIVE.snow && t >= S.next.snow) spawnSnow();
    accSnow += dt; if (accSnow >= 120) { accSnow -= 120; evGain(1); }
  }
  acc1 += dt;
  if (acc1 >= 0.5) {
    acc1 = 0; S.buffs = S.buffs.filter(b => b.end > t); conTick(); daySync(); checkObj(); checkAch();
  }
}

// ---------- offline ----------
function applyOffline(sec) {
  if (sec < 60) return null; const eff = Math.min(sec, offCap()); const k = offEff();
  const saved = S.buffs; S.buffs = []; const r = rate(), o = oreRate(); S.buffs = saved.filter(b => b.end > now());
  const g = r * eff * k, og = o * eff * k; S.coins += g; S.total += g; S.life += g; S.ore += og; S.st.ore += og; S.st.away++;
  return { sec, eff, g, og };
}

// ---------- salvare ----------
function serialize() { S.last = now(); return JSON.stringify(S); }
function deserialize(txt) {
  const d = JSON.parse(txt); if (!d || typeof d !== 'object' || !Array.isArray(d.own)) throw new Error('bad save');
  const b = newState();
  for (const k in b) if (!(k in d)) d[k] = b[k];
  d.st = Object.assign(b.st, d.st); d.opts = Object.assign(b.opts, d.opts); d.next = Object.assign(b.next, d.next);
  while (d.own.length < BLD.length) d.own.push(0); while (d.bu.length < BLD.length) d.bu.push(0);
  d.ach_n = d.ach.length; return d;
}
function resetState(keepOpts) { const o = S.opts, l = S.lang; S = newState(); if (keepOpts) { S.opts = o; S.lang = l; } }

if (typeof module !== 'undefined') module.exports = { get S() { return S; }, set S(v) { S = v; } };
