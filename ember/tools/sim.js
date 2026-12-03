// Simulare de echilibru (fără browser): node ember/tools/sim.js [active|casual] [zile]
const fs = require('fs'), path = require('path'), vm = require('vm');
function load() {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Error, module: undefined };
  vm.createContext(ctx);
  const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const src = ['ember/src/data.js', 'kit/meta.js', 'ember/src/engine.js'].map(R).join('\n');
  const names = 'CLOCK,LIVE,HERO,HERO_MS,GUILD,PERK,ABIL,ACH,TRACK,resetState,tick,tap,dps,now,heroOpen,costN,heroDps,buyHero,buyGuild,guildCost,fightBoss,canRekindle,soulsFor,rekindle,chObjDone,blocked,catchGoblin,catchTok,chestChoose,moonChoose,useAbil,claimLogin,claimDaily,claimTrack,buyPerk,applyOffline,tapDmg,dpsM,heroMs,region';
  vm.runInContext(src + '\n;this.__get=()=>S;' + names.split(',').map(n => `this.${n}=${n};`).join(''), ctx);
  return ctx;
}
function run(mode = 'active', days = 14, opt = {}) {
  const G = load(); const t0 = Date.UTC(2026, 11, 17, 8); G.CLOCK.fake = t0; G.resetState(); vm.runInContext('S.seed=12345;S.tut=4;', G);
  const S = () => G.__get(); const log = []; const chT = {}; let lastBest = 0, lastProg = 0, lastFight = 0;
  const END = days * 86400;
  const decideBuy = () => {
    const s = S(); for (let guard = 0; guard < 200; guard++) {
      const d0 = G.dps(); let best = null;
      for (let i = 0; i < G.HERO.length; i++) {
        if (!G.heroOpen(i)) continue;
        const nx = G.HERO_MS.find(x => x > s.lv[i]); const ns = [1]; if (nx && nx - s.lv[i] <= 25) ns.push(nx - s.lv[i]);
        for (const n of ns) { const c = G.costN(i, s.lv[i], n); s.lv[i] += n; const d1 = G.dps(); s.lv[i] -= n; const sc = c / Math.max(1e-9, d1 - d0); if (!best || sc < best.sc) best = { sc, c, f: () => G.buyHero(i, n) }; }
      }
      if (!best || best.c > s.gold) return; if (!best.f()) return;
    }
  };
  let offFrom = null;
  for (let t = 0; t < END; t++) {
    const active = mode === 'active' ? true : (t % (4 * 3600)) < 25 * 60;
    if (!active) { if (offFrom == null) offFrom = t; continue; }
    if (offFrom != null) { G.CLOCK.fake = t0 + t * 1000; G.applyOffline(t - offFrom); offFrom = null; }
    G.CLOCK.fake = t0 + t * 1000; G.tick(0.5); G.CLOCK.fake += 500; G.tick(0.5);
    const s = S();
    for (let k = 0; k < (opt.taps ?? 3); k++) G.tap();
    if (G.LIVE.goblin && G.now() - G.LIVE.goblin.t0 > 2000) G.catchGoblin();
    if (G.LIVE.tok) G.catchTok();
    if (s.chest) G.chestChoose(1); if (s.moon) G.moonChoose(0);
    for (const a of G.ABIL) G.useAbil(a.id);
    if (s.day) { G.claimLogin(); for (let i = 0; i < 3; i++) G.claimDaily(i); }
    if (s.ev) for (let i = 0; i < 10; i++) G.claimTrack(i);
    for (const g of G.GUILD) G.buyGuild(g.id);
    for (const r of G.PERK) G.buyPerk(r.id);
    if (t % 3 === 0) decideBuy();
    if (!s.auto && t - lastFight > 90) { G.fightBoss(); lastFight = t; }
    if (s.best > lastBest) { lastBest = s.best; lastProg = t; }
    const ch = s.ch;
    if (s.ch !== (run.prevCh ?? 0)) { run.prevCh = s.ch; chT[s.ch - 1] = t; log.push(`${(t / 3600).toFixed(2)}h  regiunea ${s.ch}  best ${s.best} dps ${G.dps().toExponential(2)} souls ${s.soulsEarned} ember ${s.ember} relics ${Object.keys(s.relics).length}`); }
    if (G.canRekindle()) {
      const n = G.soulsFor(s.maxStage); const stalled = t - lastProg > 1800 && s.maxStage >= s.best - 2;
      if (n >= Math.max(4, s.soulsEarned * 1.5) || (stalled && n >= Math.max(2, s.soulsEarned * 0.5))) { G.rekindle(); log.push(`${(t / 3600).toFixed(2)}h  reaprinde +${n} (total ${s.soulsEarned}) best ${s.best}`); lastProg = t; }
    }
    if (opt.trace && t % opt.trace === 0) log.push(`${(t / 60).toFixed(0)}m stage ${s.stage}/${s.maxStage} best ${s.best} dps ${G.dps().toExponential(2)} tap ${G.tapDmg().toExponential(2)} gold ${s.gold.toExponential(2)} lv ${s.lv.join(',')} ember ${s.ember} fails ${s.st.fails}`);
    if (s.won) { chT.end = t; log.push(`${(t / 3600).toFixed(2)}h  CAMPANIE TERMINATĂ`); break; }
  }
  run.prevCh = 0; const s = S();
  return { log, ch: s.ch, won: s.won, best: s.best, ach: s.ach.length, life: s.life, st: s.st, chT };
}
if (require.main === module) {
  const r = run(process.argv[2] || 'active', +(process.argv[3] || 14), { trace: +(process.argv[4] || 0) });
  console.log(r.log.join('\n')); console.log('regiunea', r.ch, 'best', r.best, 'won', r.won, 'trofee', r.ach, 'life', r.life.toExponential(2));
}
module.exports = { run };
