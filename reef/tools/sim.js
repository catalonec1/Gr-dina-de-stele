// Simulare de echilibru (fără browser): node reef/tools/sim.js [active|casual] [zile]
const fs = require('fs'), path = require('path'), vm = require('vm');
function load() {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Error, module: undefined };
  vm.createContext(ctx);
  const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const src = ['reef/src/data.js', 'kit/meta.js', 'reef/src/engine.js'].map(R).join('\n');
  const names = 'CLOCK,LIVE,HAB,GUP,PART,PERK,ABIL,CH,ACH,TRACK,resetState,tick,tap,rate,now,habOpen,costOf,habM,globalM,buyHab,gupVisible,buyGup,chObjDone,gateCost,buildGate,canTide,tidesFor,newTide,objDone,objVal,catchWhale,catchTok,tapCreature,tapBubble,stormChoose,wreckChoose,useAbil,buyPart,partCost,partLv,claimLogin,claimDaily,claimTrack,buyPerk,applyOffline,spCount,maxDepth,pearlRate,partTotal,spAt';
  vm.runInContext(src + '\n;this.__get=()=>S;' + names.split(',').map(n => `this.${n}=${n};`).join(''), ctx);
  return ctx;
}
function run(mode = 'active', days = 14, opt = {}) {
  const G = load(); const t0 = Date.UTC(2026, 11, 10, 8); G.CLOCK.fake = t0; G.resetState(); vm.runInContext('S.seed=12345;S.tut=4;', G);
  const S = () => G.__get(); const log = []; const chT = {};
  const END = days * 86400; const tapP = opt.tapP ?? 0.7;
  const decideBuy = () => {
    const s = S(); for (let guard = 0; guard < 400; guard++) {
      const r0 = G.rate(); let best = null;
      for (let i = 0; i < G.HAB.length; i++) {
        if (!G.habOpen(i)) continue; const c = G.costOf(i, s.own[i]);
        const sc = c / (G.HAB[i].r * G.habM(i) * G.globalM()); if (!best || sc < best.sc) best = { sc, c, f: () => G.buyHab(i, 1) };
      }
      for (const g of G.GUP) if (G.gupVisible(g)) { const sc = g.e === 'all' || /^z\d$/.test(g.e) ? g.c / (r0 * 0.5) : g.c / (r0 * 0.2 + 1); if (!best || sc < best.sc) best = { sc, c: g.c, f: () => G.buyGup(g.id) }; }
      if (!best) return;
      if (G.chObjDone(s.ch) && !s.won) { const b = G.gateCost(); if (b.c && b.c / Math.max(r0, 1) < 3600 && s.c - best.c < b.c) return; }
      if (best.c > s.c) return; if (!best.f()) return;
    }
  };
  const partPlan = () => {
    const s = S(); const gate = G.chObjDone(s.ch) ? G.gateCost().pearl || 0 : 0;
    for (let g = 0; g < 40; g++) {
      // prioritate: carena până la adâncimea zonei, apoi cea mai ieftină piesă
      let best = null; for (const p of G.PART) { const c = G.partCost(p.id); if (c == null) continue; let sc = c; if (p.id === 'hull' && G.maxDepth() < [60, 140, 260, 400, 600][Math.min(4, s.ch)]) sc /= 5; if (!best || sc < best.sc) best = { sc, c, id: p.id }; }
      if (!best || s.pearl - best.c < gate) return; if (!G.buyPart(best.id)) return;
    }
  };
  let offFrom = null;
  for (let t = 0; t < END; t++) {
    const active = mode === 'active' ? true : (t % (4 * 3600)) < 25 * 60;
    if (!active) { if (offFrom == null) offFrom = t; continue; }
    if (offFrom != null) { G.CLOCK.fake = t0 + t * 1000; G.applyOffline(t - offFrom); offFrom = null; }
    G.CLOCK.fake = t0 + t * 1000; G.tick(1);
    const s = S();
    for (let k = 0; k < (opt.taps ?? 3); k++) G.tap();
    for (let k = G.LIVE.cr.length - 1; k >= 0; k--) { const c = G.LIVE.cr[k]; if (!c.done && !c.auto && G.now() - c.t0 > 1500 && Math.random() < tapP) G.tapCreature(k); }
    for (let k = G.LIVE.bub.length - 1; k >= 0; k--) if (G.now() - G.LIVE.bub[k].t0 > 1500 && Math.random() < tapP * 0.6) G.tapBubble(k);
    if (G.LIVE.whale && G.now() - G.LIVE.whale.t0 > 2000) G.catchWhale();
    if (G.LIVE.tok) G.catchTok();
    if (s.storm && s.storm.ch == null) G.stormChoose(1);
    if (s.wreck) G.wreckChoose(1);
    for (const a of G.ABIL) G.useAbil(a.id);
    if (s.day) { G.claimLogin(); for (let i = 0; i < 3; i++) G.claimDaily(i); }
    if (s.ev) for (let i = 0; i < 10; i++) G.claimTrack(i);
    for (const r of G.PERK) G.buyPerk(r.id);
    if (t % 5 === 0) decideBuy();
    if (t % 20 === 0) partPlan();
    const ch = s.ch, bc = s.lantern;
    if (G.buildGate()) { chT[ch + (s.ch === ch ? '.' + bc : '')] = t; log.push(`${(t / 3600).toFixed(2)}h  zona ${ch}${s.ch === ch ? ' felinar ' + s.lantern : ''}  rate ${G.rate().toExponential(2)} specii ${G.spCount()} arg ${G.spAt(5)} aur ${G.spAt(15)} perle ${s.pearl.toFixed(0)} piese ${JSON.stringify(s.part)} tides ${s.tideEarned}`); }
    if (G.canTide()) {
      const n = G.tidesFor(s.total); const needObj = G.CH[s.ch].o.some((o, j) => o[0] === 'tides' && !G.objDone(s.ch, j) && G.objVal(o) < o[1]);
      if ((needObj && n >= Math.max(3, s.tideEarned * 0.5)) || n >= Math.max(10, s.tideEarned * 1.5)) { G.newTide(); log.push(`${(t / 3600).toFixed(2)}h  maree +${n} (total ${s.tideEarned})`); }
    }
    if (opt.trace && t % opt.trace === 0) log.push(`${(t / 60).toFixed(0)}m ch ${s.ch} obj ${s.obj[s.ch]} rate ${G.rate().toExponential(2)} specii ${G.spCount()} perle ${s.pearl.toFixed(0)} piese ${G.partTotal()} adânc ${G.maxDepth().toFixed(0)} pr ${G.pearlRate().toFixed(2)}`);
    if (s.won) { chT.end = t; log.push(`${(t / 3600).toFixed(2)}h  CAMPANIE TERMINATĂ`); break; }
  }
  const s = S();
  return { log, ch: s.ch, won: s.won, ach: s.ach.length, life: s.life, st: s.st, chT, obj: s.obj, sp: s.sp };
}
if (require.main === module) {
  const r = run(process.argv[2] || 'active', +(process.argv[3] || 14), { trace: +(process.argv[4] || 0) });
  console.log(r.log.join('\n')); console.log('zona', r.ch, 'won', r.won, 'trofee', r.ach, 'obj', r.obj.join(','), 'life', r.life.toExponential(2), 'specii', r.sp.join(','));
}
module.exports = { run };
