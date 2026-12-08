// ===== Abyss Reef — motorul jocului (fără DOM, rulează și în Node pentru simulări) =====
function newState() {
  return {
    game: GAME_ID, v: VERSION, lang: null, created: now(), last: now(), seed: (Math.random() * 2 ** 31) | 0,
    c: 5, total: 0, life: 0, pearl: 0, tide: 0, tideEarned: 0,
    own: HAB.map(() => 0), gup: [], perk: [], part: { hull: 0, motor: 0, tank: 0, sonar: 0, lamp: 0 }, sp: SPECIES.map(() => 0),
    ch: 0, obj: [0, 0, 0, 0, 0], lantern: 0, won: 0, dive: null, maxD: 0,
    st: { taps: 0, whale: 0, bought: 0, ups: 0, dives: 0, scan: 0, pearlT: 0, storm: 0, wreck: 0, abil: 0, tides: 0, streak: 0, away: 0, play: 0, best: 0, tok: 0 },
    buffs: [], cd: {}, storm: null, wreck: null,
    next: { whale: 0, storm: 0, dive: 0, tok: 0 },
    ach: [], ev: null, day: null, skin: 'classic', skins: ['classic'],
    tut: 0, story: -1, opts: { sfx: 1, mus: 1, vol: 0.6, sci: 0, motion: 1 }
  };
}
const LIVE = { whale: null, tok: null, cr: [], bub: [] };

// ---------- multiplicatori ----------
function perkM(e) { let m = 1; for (const r of PERK) if (r.e === e && r.m && has(S.perk, r.id)) m *= r.m; return m; }
function perkHas(e) { return PERK.some(r => r.e === e && has(S.perk, r.id)); }
function gupM(e) { let m = 1; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m *= g.m; return m; }
function gupSum(e) { let m = 0; for (const g of GUP) if (g.e === e && has(S.gup, g.id)) m += g.m; return m; }
function frontier() { return S.won ? Math.max(0, Math.floor(Math.log10(Math.max(1, S.life))) - 21) : 0; }
function spLv(i) { let l = 0; for (const t of SCAN_LV) if (S.sp[i] >= t) l++; return l; }
function spCount() { return S.sp.filter(x => x > 0).length; }
function spAt(n) { return S.sp.filter(x => x >= n).length; }
function zoneDone(z) { for (let i = z * 8; i < z * 8 + 8; i++) if (!S.sp[i]) return false; return true; }
function spM() { let l = 0; for (let i = 0; i < SPECIES.length; i++) l += spLv(i); let m = 1 + SP_BONUS * l; for (let z = 0; z < 5; z++) if (zoneDone(z)) m *= 1.25; return m; }
function globalM() {
  return achM() * (1 + 0.04 * S.tideEarned) * gupM('all') * perkM('all') * Math.pow(1.25, S.ch) * spM() * Math.pow(1.25, frontier()) * buffM('prod');
}
function habM(i) { let m = 1; for (const t of HAB_MS) if (S.own[i] >= t) m *= 2; return m * gupM('z' + Math.floor(i / 3)); }
function habRate(i) { return HAB[i].r * S.own[i] * habM(i) * globalM(); }
function rate() { let r = 0; for (let i = 0; i < HAB.length; i++) if (S.own[i]) r += HAB[i].r * S.own[i] * habM(i); return r * globalM(); }
function tapPower() { return (gupM('tap') * perkM('tap') * weekM('tap') * achM() + gupSum('tapPct') * rate()) * buffM('tap'); }
function whaleFreq() { return weekM('whaleFreq'); }
function pearlM() { return gupM('pearl') * perkM('pearl') * weekM('pearl') * buffM('pearl'); }
function offCap() { return 3600 * (4 + (perkHas('offCap') ? 4 : 0)); }
function offEff() { return 0.5; }
function costMul() { return perkHas('cost') ? 0.9 : 1; }
function earn(g) { S.c += g; S.total += g; S.life += g; if (g) prog('earn', g); }
function addPearl(n) { S.pearl += n; S.st.pearlT += n; if (n) prog('pearl', n); }

// ---------- habitate ----------
function costOf(i, k) { return HAB[i].c * Math.pow(COST_GROW, k) * costMul(); }
function costN(i, k, n) { return HAB[i].c * costMul() * Math.pow(COST_GROW, k) * (Math.pow(COST_GROW, n) - 1) / (COST_GROW - 1); }
function maxBuy(i, k, money) { const c = HAB[i].c * costMul() * Math.pow(COST_GROW, k); return Math.max(0, Math.floor(Math.log(money * (COST_GROW - 1) / c + 1) / Math.log(COST_GROW) + 1e-9)); }
function habOpen(i) { return Math.floor(i / 3) <= S.ch; }
function buyHab(i, n) {
  if (!habOpen(i)) return 0;
  if (n === 'max') n = maxBuy(i, S.own[i], S.c);
  if (n < 1) return 0;
  const c = costN(i, S.own[i], n); if (c > S.c * (1 + 1e-9)) return 0;
  S.c = Math.max(0, S.c - c); S.own[i] += n; S.st.bought += n; prog('buy', n);
  if (S.tut === 1 && i === 0) { S.tut = 2; emit('tut'); }
  emit('buy', i); return n;
}
function totalHab() { return S.own.reduce((a, b) => a + b, 0); }
function gupVisible(g) { return !has(S.gup, g.id) && g.req(S); }
function buyGup(id) { const g = GUP.find(x => x.id === id); if (!g || !gupVisible(g)) return false; const c = g.c * costMul(); if (S.c < c * (1 - 1e-9)) return false; S.c = Math.max(0, S.c - c); S.gup.push(id); S.st.ups++; emit('up', id); return true; }
function upsAvailable() { return GUP.filter(g => gupVisible(g) && S.c >= g.c * costMul()).length; }

// ---------- submarinul ----------
function partLv(id) { return S.part[id] || 0; }
function partCost(id) { const p = PART.find(x => x.id === id), l = partLv(id); return l >= PART_MAX ? null : Math.ceil(p.c * Math.pow(PART_GROW, l)); }
function buyPart(id) { const c = partCost(id); if (c == null || S.pearl < c) return false; S.pearl -= c; S.part[id] = partLv(id) + 1; prog('part', 1); emit('part', id); return true; }
function partTotal() { return PART.reduce((a, p) => a + partLv(p.id), 0); }
function hullMax() { return 50 * Math.pow(1.32, partLv('hull')); }
function zoneMax() { return S.won ? ZONE_D[4] : ZONE_D[Math.min(S.ch, 4)]; }
function maxDepth() { return Math.min(hullMax(), zoneMax()); }
function speed() { return 3 * Math.pow(1.25, partLv('motor')) * buffM('speed'); }
function o2Sec() { return 40 * (1 + 0.2 * partLv('tank')) * (perkHas('o2') ? 1.5 : 1); }
function scanCh() { return Math.min(0.95, 0.08 * partLv('sonar') + gupSum('scan') + (perkHas('scan') ? 0.15 : 0)); }
function spawnInt() { return 2.5 * Math.pow(0.93, partLv('lamp')); }
const BUB_INT = 3;
function zoneOf(d) { for (let z = 0; z < 5; z++) if (d <= ZONE_D[z]) return z; return 4; }
function depthNow() { const d = S.dive; if (!d) return 0; return Math.min(d.max, d.v * Math.max(0, now() - d.t0) / 1000); }
function bubVal(d) { return (1 + d / 60) * pearlM(); }
function autoPearl() { return Math.min(0.9, 0.3 + 0.05 * partLv('sonar')); }
function startDive() {
  if (S.dive || S.storm && S.storm.shelter > now()) return false; const t = now();
  S.dive = { t0: t, end: t + o2Sec() * 1000 * (S.eel ? 0.5 : 1), max: maxDepth(), v: speed(), ns: t + 1200, nb: t + 1500, p: 0 }; S.eel = 0;
  S.st.dives++; prog('dives', 1); emit('dive'); return true;
}
function pickSpecies(d) {
  const top = Math.min(4, S.won ? 4 : S.ch); let c = [];
  for (let i = 0; i < SPECIES.length; i++) { const s = SPECIES[i]; if (s.d <= d + 2 && s.d >= d - 70 && Math.floor(i / 8) <= top) c.push(i); }
  if (!c.length) { for (let i = 0; i < SPECIES.length; i++) if (SPECIES[i].d <= d + 2 && Math.floor(i / 8) <= top) c.push(i); if (!c.length) c = [0]; }
  let tot = 0; for (const i of c) tot += SPECIES[i].w; let x = rnd() * tot; for (const i of c) { x -= SPECIES[i].w; if (x <= 0) return i; } return c[c.length - 1];
}
function scanSp(i, n = 1) {
  const was = S.sp[i], l0 = spLv(i); S.sp[i] += n; S.st.scan += n; prog('scan', n); const l1 = spLv(i);
  if (!was) { evGain(2); emit('discover', i); } else if (l1 > l0) emit('spUp', { i, l: l1 });
  return l1 > l0;
}
function spawnCreature(t) {
  const d = depthNow(), i = pickSpecies(d); const c = { i, t0: t, dur: 5200, y: rr(0.3, 0.8), dir: rnd() < 0.5 ? 1 : -1 };
  if (rnd() < scanCh() || S.buffs.some(b => b.src === 'ping' && b.end > t)) { scanSp(i); c.auto = 1; }
  LIVE.cr.push(c);
}
function tapCreature(k) { const c = LIVE.cr[k]; if (!c || c.done || c.auto) return null; c.done = 1; const up = scanSp(c.i); if (S.tut === 2) { S.tut = 3; emit("tut"); } return { i: c.i, up }; }
function tapBubble(k) { const b = LIVE.bub[k]; if (!b) return 0; LIVE.bub.splice(k, 1); addPearl(b.v); return b.v; }
function diveTick(t) {
  const D = S.dive;
  if (!D) { if (t >= S.next.dive && !(S.storm && S.storm.shelter > t)) startDive(); return; }
  const d = depthNow(); if (d > S.maxD) S.maxD = d;
  if (t >= D.ns) { spawnCreature(t); D.ns = t + spawnInt() * 1000 * rr(0.7, 1.3); }
  if (t >= D.nb) { LIVE.bub.push({ x: rr(0.15, 0.85), t0: t, dur: 4500, v: bubVal(d) }); D.nb = t + BUB_INT * 1000 * rr(0.7, 1.3); }
  for (let k = LIVE.bub.length - 1; k >= 0; k--) { const b = LIVE.bub[k]; if (t - b.t0 > b.dur) { LIVE.bub.splice(k, 1); const v = b.v * autoPearl(); addPearl(v); D.p += v; } }
  LIVE.cr = LIVE.cr.filter(c => t - c.t0 < c.dur);
  if (S.ch >= 2 && !S.wreck && !D.wk && d >= 100 && d >= D.max - 1) { D.wk = 1; if (rnd() < 0.3) spawnWreck(); }
  if (t >= D.end) { S.dive = null; LIVE.cr = []; S.next.dive = t + SURFACE_T * 1000; emit('surface', D); }
}
// estimare pentru offline și pentru interfață: perle/s și scanări/s cu scufundări automate
function pearlRate() { const o2 = o2Sec(), md = maxDepth(), v = speed(); const tReach = Math.min(o2, md / v); const avgD = (md * tReach / 2 + md * (o2 - tReach)) / o2; return (o2 / BUB_INT) * bubVal(avgD) * autoPearl() / (o2 + SURFACE_T); }

// ---------- atingere ----------
function tap(auto) {
  const g = tapPower(); earn(g);
  if (!auto) { S.st.taps++; prog('taps', 1); if (S.tut === 0 && S.st.taps >= 10) { S.tut = 1; emit('tut'); } }
  return g;
}

// ---------- prestigiu: maree (expediție nouă) ----------
function tideOpen() { return S.ch >= 3; }
function tidesFor(t) { return Math.floor(Math.pow(t / 1e10, 0.2)); }
function canTide() { return tideOpen() && tidesFor(S.total) >= 1; }
function newTide() {
  if (!canTide()) return 0;
  const n = tidesFor(S.total); S.tide += n; S.tideEarned += n; S.st.tides++;
  S.c = perkHas('start') ? 1e5 : 0; S.total = 0; S.own = HAB.map(() => 0); S.gup = []; S.buffs = [];
  emit('tide', n); return n;
}
function buyPerk(id) { const r = PERK.find(x => x.id === id); const i = PERK.indexOf(r); if (!r || has(S.perk, id) || S.tide < r.c) return false; if (i > 0 && !has(S.perk, PERK[i - 1].id)) return false; S.tide -= r.c; S.perk.push(id); emit('perk', id); return true; }

// ---------- abilități ----------
function abilOpen(a) { return S.ch >= a.unlock; }
function abilCd(a) { return a.cd * (perkHas('cd') ? 0.75 : 1) * 1000; }
function abilReady(id) { const a = ABIL.find(x => x.id === id); return abilOpen(a) && (S.cd[id] || 0) <= now(); }
function useAbil(id) {
  const a = ABIL.find(x => x.id === id); if (!a || !abilReady(id)) return false;
  S.cd[id] = now() + abilCd(a);
  if (id === 'ping') addBuff('none', 1, a.dur, 'ping');
  if (id === 'tide') addBuff('prod', 3, a.dur, 'tide');
  if (id === 'frenzy') addBuff('tap', 5, a.dur, 'frenzy');
  S.st.abil++; prog('abil', 1); emit('abil', id); return true;
}

// ---------- balena ----------
function schedWhale(first) { S.next.whale = now() + (first ? 4000 : rr(55, 140) * 1000 / whaleFreq()); }
function spawnWhale() { LIVE.whale = { t0: now(), dur: 14000, y: rr(0.16, 0.3) }; emit('whale'); }
function catchWhale() {
  if (!LIVE.whale) return null; LIVE.whale = null; S.st.whale++; prog('whale', 1);
  const m = gupM('whale') * perkM('whale'); const x = rnd(); let r;
  if (S.tut === 3) { S.tut = 4; emit('tut'); }
  if (x < 0.42) { const g = Math.max(40, rate() * 75 + tapPower() * 30) * m; earn(g); r = { k: 'c', n: g }; }
  else if (x < 0.75) { addBuff('prod', 3, 20 * Math.sqrt(m), 'whale'); r = { k: 'boost' }; }
  else if (x < 0.9) { const n = Math.max(5, bubVal(maxDepth()) * 6 * Math.sqrt(m)); addPearl(n); r = { k: 'pearl', n }; }
  else { addBuff('tap', 7, 25, 'whaleTap'); r = { k: 'taps' }; }
  schedWhale(); emit('whaleCaught', r); return r;
}

// ---------- furtuna și epava (zona 3+) ----------
function schedStorm() { S.next.storm = now() + rr(240, 400) * 1000; }
function spawnStorm() { S.storm = { end: now() + 30000 }; emit('storm'); }
function stormChoose(c) {
  if (!S.storm || S.storm.ch != null) return false; const t = now();
  if (c === 0) { S.storm = { ch: 0, shelter: t + 45000 }; if (S.dive) { S.dive.end = Math.min(S.dive.end, t); } }
  else { S.storm = null; schedStorm(); addBuff('prod', 0.5, 45, 'storm'); addBuff('pearl', 2, 45, 'stormP'); }
  S.st.storm++; prog('storm', 1); emit('stormDone', c); return true;
}
function spawnWreck() { S.wreck = { end: now() + 30000 }; emit('wreck'); }
function wreckChoose(c) {
  if (!S.wreck) return null; let out;
  if (c === 0) { out = { k: 'c', n: Math.max(500, rate() * 150) }; earn(out.n); }
  else if (rnd() < 0.7) { out = { k: 'pearl', n: Math.max(30, bubVal(maxDepth()) * 15) }; addPearl(out.n); }
  else { S.eel = 1; out = { k: 'eel' }; }
  S.wreck = null; S.st.wreck++; prog('wreck', 1); emit('wreckDone', out); return out;
}

// ---------- campania ----------
function objVal(o) {
  switch (o[0]) {
    case 'own': return S.own[o[2]]; case 'species': return spCount(); case 'dives': return S.st.dives; case 'whale': return S.st.whale;
    case 'rate': return rate(); case 'part': return partTotal(); case 'silver': return spAt(SCAN_LV[1]); case 'gold': return spAt(SCAN_LV[2]);
    case 'storm': return S.st.storm; case 'wreck': return S.st.wreck; case 'tides': return S.st.tides; case 'ach': return S.ach.length;
  }
  return 0;
}
function objDone(ch, j) { return !!(S.obj[ch] & (1 << j)); }
function chObjDone(ch) { return CH[ch].o.every((_, j) => objDone(ch, j)); }
function checkObj() {
  if (S.won) return; const ch = S.ch;
  CH[ch].o.forEach((o, j) => { if (!objDone(ch, j) && objVal(o) >= o[1]) { S.obj[ch] |= 1 << j; addPearl(5 * (ch + 1)); emit('obj', { ch, j }); } });
}
function gateCost() { const C = CH[S.ch]; return C.lantern ? { c: C.lantern[S.lantern], pearl: C.lanternP[S.lantern] } : C.gate; }
function canPay(c) { return S.c >= (c.c || 0) * (1 - 1e-9) && S.pearl >= (c.pearl || 0) * (1 - 1e-9); }
function pay(c) { S.c = Math.max(0, S.c - (c.c || 0)); S.pearl = Math.max(0, S.pearl - (c.pearl || 0)); }
function canGate() { return !S.won && chObjDone(S.ch) && canPay(gateCost()); }
function buildGate() {
  if (!canGate()) return false; pay(gateCost()); const C = CH[S.ch];
  if (C.lantern) { S.lantern++; emit('lantern', S.lantern); if (S.lantern >= C.lantern.length) { S.won = 1; if (!S.sp[39]) scanSp(39); gainSkin('leviathan'); emit('won'); } return true; }
  gainSkin(SKINS.find(s => s.ch === S.ch).id); S.ch++;
  if (S.ch === 2) schedStorm();
  emit('chapter', S.ch); return true;
}

// ---------- recompense, trofee, zilnic (pentru kit) ----------
function giveReward(r) {
  const [k, n] = r;
  if (k === 'pearl') addPearl(Math.max(n, bubVal(maxDepth()) * n / 4));
  else if (k === 'c') earn(Math.max(n, rate() * n));
  else if (k === 'tide') { S.tide += n; S.tideEarned += n; }
  else if (k === 'scan') for (let j = 0; j < n; j++) { const top = Math.min(4, S.ch) * 8 + 7; const c = []; for (let i = 0; i <= top; i++) if (SPECIES[i].d <= maxDepth() + 2) c.push(i); scanSp(c.length ? pick(c) : 0, 3); }
}
function achVal(a) {
  switch (a[0]) {
    case 'life': return S.life; case 'taps': return S.st.taps; case 'whale': return S.st.whale; case 'hab': return totalHab();
    case 'ch': return S.ch + (S.won ? 1 : 0); case 'species': return spCount(); case 'silver': return spAt(SCAN_LV[1]); case 'gold': return spAt(SCAN_LV[2]);
    case 'dives': return S.st.dives; case 'depth': return S.maxD + 1e-6; case 'part': return partTotal(); case 'tides': return S.st.tides;
    case 'storm': return S.st.storm; case 'wreck': return S.st.wreck; case 'streak': return S.st.streak; case 'track': return S.ev ? S.ev.claimed : 0; case 'away': return S.st.away;
  }
  return 0;
}
function dailyOk(d) { return !(d[0] === 'abil' && S.ch < 1) && !(d[0] === 'pearl' && S.ch < 1); }
function dailyN(d) { return d[0] === 'earn' ? Math.max(2000, rate() * 60 * d[1]) : d[0] === 'pearl' ? Math.max(30, Math.round(pearlRate() * 600)) : d[1]; }
function prog(k, n) { dayProg(k, n); }

// ---------- buclă ----------
function tickGame(dt) {
  const t = now(); const r = rate();
  earn(r * dt); if (r > S.st.best) S.st.best = r;
  if (S.buffs.some(b => b.src === 'frenzy' && b.end > t)) { S._fa = (S._fa || 0) + dt * 6; while (S._fa >= 1) { S._fa--; tap(true); } }
  if (S.tut >= 2) diveTick(t);
  if (S.tut >= 3) {
    if (!S.next.whale) schedWhale(S.tut === 3);
    if (LIVE.whale && t - LIVE.whale.t0 > LIVE.whale.dur) { LIVE.whale = null; if (S.tut === 3) S.next.whale = t + 1500; else schedWhale(); }
    if (!LIVE.whale && t >= S.next.whale) spawnWhale();
  }
  if (S.ch >= 2) {
    if (!S.next.storm) schedStorm();
    if (S.storm && S.storm.ch == null && S.storm.end <= t) stormChoose(1);
    if (S.storm && S.storm.ch === 0 && S.storm.shelter <= t) { S.storm = null; schedStorm(); }
    if (!S.storm && t >= S.next.storm) { spawnStorm(); }
    if (S.wreck && S.wreck.end <= t) wreckChoose(0);
  }
}
function tickSlow() { checkObj(); }

// ---------- offline ----------
function offlineGain(sec) {
  const eff = Math.min(sec, offCap()), k = offEff();
  const g = rate() * eff * k, p = pearlRate() * eff * k; const dv = Math.floor(eff * k / (o2Sec() + SURFACE_T));
  earn(g); addPearl(p); S.st.dives += dv; S.dive = null; LIVE.cr = []; LIVE.bub = [];
  return { sec, cap: offCap(), eff: k, g, p, dv };
}
function fixSave(d, b) {
  while (d.own.length < HAB.length) d.own.push(0); while (d.sp.length < SPECIES.length) d.sp.push(0);
  d.part = Object.assign(b.part, d.part); d.dive = null;
}
if (typeof module !== 'undefined') module.exports = {};
