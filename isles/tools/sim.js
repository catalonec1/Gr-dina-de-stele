// Simulare de echilibru (fără browser): node isles/tools/sim.js [active|casual] [zile]
// Un bot joacă după reguli simple și raportează când termină fiecare capitol.
const fs = require('fs'), path = require('path'), vm = require('vm');
function load() {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Error, module: undefined };
  vm.createContext(ctx);
  const src = ['data.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  const names = 'CLOCK,LIVE,BLD,GUP,RES,SEAL,ABIL,CH,ACH,TRACK,resetState,tick,tap,rate,oreRate,now,bldOpen,costOf,bldM,globalM,buyBld,upReady,upCost,bldRate,buyUp,gupVisible,buyGup,chObjDone,bridgeCost,buildBridge,canCharter,sealsFor,charter,objDone,objVal,catchAir,catchSnow,wxChoose,wxStormCost,trade,useAbil,collectExp,sendExp,claimLogin,claimDaily,claimTrack,buyRes,buySeal,applyOffline,tapPower,achM,gupM,resM,sealM,frontier,buffM';
  vm.runInContext(src + '\n;this.__get=()=>S;' + names.split(',').map(n => `this.${n}=${n};`).join(''), ctx);
  return ctx;
}
function run(mode = 'active', days = 14, opt = {}) {
  const G = load(); const t0 = Date.UTC(2026, 11, 3, 8); G.CLOCK.fake = t0; G.resetState(); vm.runInContext('S.seed=12345;S.tut=4;', G);
  const S = () => G.__get(); const log = []; const chT = {}; let lastBridge = 0;
  const step = 1; const END = days * 86400;
  const decideBuy = () => {
    const s = S(); for (let guard = 0; guard < 400; guard++) {
      const r0 = G.rate(); let best = null;
      for (let i = 0; i < 18; i++) {
        if (!G.bldOpen(i)) continue; const c = G.costOf(i, s.own[i]);
        const d = G.BLD[i].r * G.bldM(i) * G.globalM(); const sc = c / d; if (!best || sc < best.sc) best = { sc, c, f: () => G.buyBld(i, 1) };
      }
      for (let i = 0; i < 18; i++) if (G.upReady(i)) { const c = G.upCost(i); const d = G.bldRate(i); const sc = c.c / Math.max(d, 1e-9); if (s.ore >= c.ore && (!best || sc < best.sc)) best = { sc, c: c.c, f: () => G.buyUp(i) }; }
      for (const g of G.GUP) if (G.gupVisible(g) && s.ore >= (g.ore || 0)) { const sc = g.e === 'all' || g.e.startsWith('isl') ? g.c / (r0 * 0.5) : g.c / (r0 * 0.2 + 1); if (!best || sc < best.sc) best = { sc, c: g.c, f: () => G.buyGup(g.id) }; }
      if (!best) return;
      // economisește pentru pod când obiectivele sunt gata
      if (G.chObjDone(s.isl) && !s.won) { const b = G.bridgeCost(); if (b.c && b.c / Math.max(r0, 1) < 3600 && s.coins - best.c < b.c) return; }
      if (best.c > s.coins) return; if (!best.f()) return;
    }
  };
  let activeLeft = 0, offFrom = null;
  for (let t = 0; t < END; t += step) {
    const hour = Math.floor(t / 3600);
    const active = mode === 'active' ? true : (t % (4 * 3600)) < 25 * 60;
    if (!active) { if (offFrom == null) { offFrom = t; G.CLOCK.fake = t0 + t * 1000; } continue; }
    if (offFrom != null) { G.CLOCK.fake = t0 + t * 1000; G.applyOffline(t - offFrom); offFrom = null; }
    G.CLOCK.fake = t0 + t * 1000; G.tick(step);
    const s = S();
    for (let k = 0; k < (opt.taps ?? 3); k++) G.tap();
    if (G.LIVE.air && G.now() - G.LIVE.air.t0 > 2000) G.catchAir();
    if (G.LIVE.snow) G.catchSnow();
    if (s.wx) G.wxChoose(s.wx.t === 'storm' && s.ore >= G.wxStormCost() ? 0 : 1);
    if (s.merch) for (let i = 0; i < 3; i++) G.trade(i);
    for (const a of G.ABIL) G.useAbil(a.id);
    for (let i = 0; i < 3; i++) { G.collectExp(i); G.sendExp(i, 'long'); }
    if (s.day) { G.claimLogin(); for (let i = 0; i < 3; i++) G.claimDaily(i); }
    if (s.ev) for (let i = 0; i < 10; i++) G.claimTrack(i);
    for (const r of G.RES) G.buyRes(r.id);
    for (const r of G.SEAL) G.buySeal(r.id);
    if (t % 5 === 0) decideBuy();
    const isl = s.isl, sky = s.sky;
    if (G.buildBridge()) { chT[isl + (s.isl === isl ? '.' + sky : '')] = t; lastBridge = t; log.push(`${(t / 3600).toFixed(2)}h  pod ${isl}${s.isl === isl ? ' etapa ' + s.sky : ''}  rate ${G.rate().toExponential(2)} seals ${s.sealsEarned}`); }
    // prestigiu: obiectiv „charter” în așteptare, sau câștig mare de sigilii
    if (G.canCharter()) {
      const n = G.sealsFor(s.total); const needObj = G.CH[s.isl].o.some((o, j) => o[0] === 'charter' && !G.objDone(s.isl, j) && G.objVal(o) < o[1]);
      if ((needObj && n >= Math.max(3, s.sealsEarned * 0.5)) || n >= Math.max(10, s.sealsEarned * 1.5)) { G.charter(); log.push(`${(t / 3600).toFixed(2)}h  charter +${n} (total ${s.sealsEarned})`); }
    }
    if (opt.trace && t % opt.trace === 0) log.push(`${(t/60).toFixed(0)}m rate ${G.rate().toExponential(2)} gm ${G.globalM().toFixed(1)} tap ${G.tapPower().toExponential(2)} own ${s.own.join(',')} [ach ${G.achM().toFixed(2)} seal ${(1+0.03*s.sealsEarned).toFixed(1)} gup ${G.gupM('all')} res ${G.resM('all')*(s.res.includes('grand')?1+0.05*s.res.length:1)} tree ${G.sealM('all')} relic ${(1+s.relic).toFixed(2)} buf ${G.buffM('prod')}] bu ${s.bu.join('')} gup ${s.gup.length} res ${s.res.length} bp ${s.bp} buffs ${s.buffs.map(b=>b.src+b.m).join(',')}`);
    if (s.won) { chT.end = t; log.push(`${(t / 3600).toFixed(2)}h  CAMPANIE TERMINATĂ`); break; }
  }
  const s = S();
  return { log, isl: s.isl, won: s.won, ach: s.ach.length, res: s.res.length, tree: s.tree.length, life: s.life, st: s.st, ev: s.ev, chT };
}
if (require.main === module) {
  const r = run(process.argv[2] || 'active', +(process.argv[3] || 14), { trace: +(process.argv[4] || 0) });
  console.log(r.log.join('\n')); console.log('insula', r.isl, 'won', r.won, 'trofee', r.ach, 'cercetări', r.res, 'sigilii-noduri', r.tree, 'life', r.life.toExponential(2), 'eveniment', r.ev && r.ev.tot);
}
module.exports = { run };
