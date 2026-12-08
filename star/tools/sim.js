// Simulare de echilibru (fără browser): node star/tools/sim.js [active|casual] [zile]
// Un bot joacă după reguli simple și raportează când termină fiecare capitol.
const fs = require('fs'), path = require('path'), vm = require('vm');
function load() {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Error, module: undefined };
  vm.createContext(ctx);
  const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const src = ['star/src/data.js', 'kit/meta.js', 'star/src/engine.js'].map(R).join('\n');
  const names = 'CLOCK,LIVE,BLD,GUP,RES,PERK,ABIL,CH,ACH,TRACK,STATIONS,PATROL,resetState,tick,tap,rate,oreRate,smeltNeed,alloyMax,now,bldOpen,costOf,bldM,globalM,buyBld,upReady,upCost,bldRate,buyUp,gupVisible,gupCost,buyGup,chObjDone,gateCost,buildGate,canLaunch,dmFor,launch,objDone,objVal,catchComet,catchTok,catchMeteor,flareChoose,flareCost,trade,useAbil,collectScout,sendScout,sendPatrol,patrolOpen,fleetN,needsChoice,scoutType,fightCost,hireCrew,crewCap,crewCost,crewOpen,claimLogin,claimDaily,claimTrack,buyRes,buyPerk,applyOffline,tapPower,achM,frontier,buffM,canPay';
  vm.runInContext(src + '\n;this.__get=()=>S;' + names.split(',').map(n => `this.${n}=${n};`).join(''), ctx);
  return ctx;
}
function run(mode = 'active', days = 14, opt = {}) {
  const G = load(); const t0 = Date.UTC(2026, 11, 10, 8); G.CLOCK.fake = t0; G.resetState(); vm.runInContext('S.seed=12345;S.tut=4;', G);
  const S = () => G.__get(); const log = []; const chT = {};
  const END = days * 86400;
  const decideBuy = () => {
    const s = S(); for (let guard = 0; guard < 400; guard++) {
      const r0 = G.rate(); let best = null; const starving = G.smeltNeed() > 0 && s.smeltEff < 0.95;
      for (let i = 0; i < G.BLD.length; i++) {
        if (!G.bldOpen(i)) continue; const c = G.costOf(i, s.own[i]);
        let sc = c / (G.BLD[i].r * G.bldM(i) * G.globalM()); if (starving && G.BLD[i].ore) sc /= 6; if (G.BLD[i].smelt && !starving && s.ch >= 1) sc /= 2;
        if (!best || sc < best.sc) best = { sc, c, f: () => G.buyBld(i, 1) };
      }
      for (let i = 0; i < G.BLD.length; i++) if (G.upReady(i)) { const c = G.upCost(i); const sc = c.c / Math.max(G.bldRate(i), 1e-9); if (s.alloy >= c.alloy && (!best || sc < best.sc)) best = { sc, c: c.c, f: () => G.buyUp(i) }; }
      for (const g of G.GUP) if (G.gupVisible(g) && s.alloy >= (g.alloy || 0)) { const sc = g.e === 'all' || /^p\d$/.test(g.e) ? g.c / (r0 * 0.5) : g.c / (r0 * 0.2 + 1); if (!best || sc < best.sc) best = { sc, c: g.c, f: () => G.buyGup(g.id) }; }
      if (!best) return;
      if (G.chObjDone(s.ch) && !s.won) { const b = G.gateCost(); if (b.c && b.c / Math.max(r0, 1) < 3600 && s.cr - best.c < b.c) return; }
      if (best.c > s.cr) return; if (!best.f()) return;
    }
  };
  const crewPlan = () => {
    const s = S(); while (G.hireCrew());
    const n = s.crew.n; const lab = Math.ceil(n * 0.25), mine = s.smeltEff < 0.95 && G.smeltNeed() > 0 ? Math.ceil(n * 0.25) : 0, hangar = n >= 4 ? 1 : 0;
    s.crew.lab = Math.min(n, lab); s.crew.mine = Math.min(n - s.crew.lab, mine); s.crew.hangar = Math.min(n - s.crew.lab - s.crew.mine, hangar); s.crew.eng = n - s.crew.lab - s.crew.mine - s.crew.hangar;
  };
  let offFrom = null;
  for (let t = 0; t < END; t++) {
    const active = mode === 'active' ? true : (t % (4 * 3600)) < 25 * 60;
    if (!active) { if (offFrom == null) offFrom = t; continue; }
    if (offFrom != null) { G.CLOCK.fake = t0 + t * 1000; G.applyOffline(t - offFrom); offFrom = null; }
    G.CLOCK.fake = t0 + t * 1000; G.tick(1);
    const s = S();
    for (let k = 0; k < (opt.taps ?? 3); k++) G.tap();
    if (G.LIVE.comet && G.now() - G.LIVE.comet.t0 > 2000) G.catchComet();
    if (G.LIVE.tok) G.catchTok();
    if (G.LIVE.mets.length && t % 2 === 0) G.catchMeteor(0);
    if (s.flare) G.flareChoose(s.alloy >= G.flareCost() * 3 ? 0 : 1);
    if (s.trader) for (let i = 0; i < 3; i++) G.trade(i);
    for (const a of G.ABIL) G.useAbil(a.id);
    for (let i = 0; i < G.fleetN(); i++) {
      const x = s.fleet[i]; if (x && x.end <= G.now()) { const c = G.needsChoice(x) ? (G.scoutType(x) === 'derelict' ? 1 : s.alloy >= G.fightCost() ? 1 : 0) : 0; G.collectScout(i, c); }
      if (!s.fleet[i]) { let sent = false; for (let c = 0; c <= s.ch && !sent; c++) for (let j = 0; j < 6 && !sent; j++) if (s.sec[c][j] === 0) sent = G.sendScout(i, c, j); if (!sent && G.patrolOpen()) G.sendPatrol(i, 'long'); }
    }
    if (s.day) { G.claimLogin(); for (let i = 0; i < 3; i++) G.claimDaily(i); }
    if (s.ev) for (let i = 0; i < 10; i++) G.claimTrack(i);
    for (const r of G.RES) G.buyRes(r.id);
    for (const r of G.PERK) G.buyPerk(r.id);
    if (t % 5 === 0) decideBuy();
    if (t % 60 === 0) crewPlan();
    const ch = s.ch, bc = s.beacon;
    if (G.buildGate()) { chT[ch + (s.ch === ch ? '.' + bc : '')] = t; log.push(`${(t / 3600).toFixed(2)}h  poartă ${ch}${s.ch === ch ? ' far ' + s.beacon : ''}  rate ${G.rate().toExponential(2)} dm ${s.dmEarned} crew ${s.crew.n} scan ${s.st.scan} alloy ${s.alloy.toExponential(1)} eff ${s.smeltEff.toFixed(2)} res ${s.res.length}`); }
    if (G.canLaunch()) {
      const n = G.dmFor(s.total); const needObj = G.CH[s.ch].o.some((o, j) => o[0] === 'launch' && !G.objDone(s.ch, j) && G.objVal(o) < o[1]);
      if ((needObj && n >= Math.max(3, s.dmEarned * 0.5)) || n >= Math.max(10, s.dmEarned * 1.5)) { G.launch(); log.push(`${(t / 3600).toFixed(2)}h  lansare +${n} (total ${s.dmEarned})`); }
    }
    if (opt.trace && t % opt.trace === 0) log.push(`${(t / 60).toFixed(0)}m ch ${s.ch} obj ${s.obj[s.ch]} rate ${G.rate().toExponential(2)} ore ${s.ore.toFixed(0)} alloy ${s.alloy.toFixed(0)} eff ${s.smeltEff.toFixed(2)} data ${s.data.toFixed(1)} crew ${s.crew.n} own ${s.own.join(',')}`);
    if (s.won) { chT.end = t; log.push(`${(t / 3600).toFixed(2)}h  CAMPANIE TERMINATĂ`); break; }
  }
  const s = S();
  return { log, ch: s.ch, won: s.won, ach: s.ach.length, res: s.res.length, perk: s.perk.length, life: s.life, st: s.st, ev: s.ev, chT, obj: s.obj };
}
if (require.main === module) {
  const r = run(process.argv[2] || 'active', +(process.argv[3] || 14), { trace: +(process.argv[4] || 0) });
  console.log(r.log.join('\n')); console.log('planeta', r.ch, 'won', r.won, 'trofee', r.ach, 'cercetări', r.res, 'avantaje', r.perk, 'obj', r.obj.join(','), 'life', r.life.toExponential(2), 'eveniment', r.ev && r.ev.tot);
}
module.exports = { run };
