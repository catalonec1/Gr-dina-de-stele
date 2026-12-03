// ===== Ember Guild — motorul jocului (fără DOM, rulează și în Node pentru simulări) =====
function newState() {
  return {
    game: GAME_ID, v: VERSION, lang: null, created: now(), last: now(), seed: (Math.random() * 2 ** 31) | 0,
    gold: 10, total: 0, life: 0, ember: 0, souls: 0, soulsEarned: 0,
    lv: HERO.map(() => 0), stage: 1, wave: 0, maxStage: 1, best: 1, auto: 1, mon: null,
    relics: {}, guild: {}, perk: [], quests: [], ch: 0, won: 0, obj: [0, 0, 0, 0, 0],
    st: { taps: 0, kills: 0, boss: 0, lvl: 0, quest: 0, goblin: 0, rekindle: 0, crit: 0, abil: 0, chest: 0, moon: 0, fails: 0, streak: 0, away: 0, play: 0, best: 0, tok: 0 },
    buffs: [], cd: {}, chest: null, moon: null,
    next: { goblin: 0, chest: 0, moon: 0, quest: 0, tok: 0 },
    ach: [], ev: null, day: null, skin: 'classic', skins: ['classic'],
    tut: 0, story: -1, opts: { sfx: 1, mus: 1, vol: 0.6, sci: 0, motion: 1 }
  };
}
const LIVE = { goblin: null, tok: null, hit: 0 };

// ---------- multiplicatori ----------
function perkM(e) { let m = 1; for (const r of PERK) if (r.e === e && r.m && has(S.perk, r.id)) m *= r.m; return m; }
function perkHas(e) { return PERK.some(r => r.e === e && has(S.perk, r.id)); }
function relicSum(e) { let m = 0; for (const r of RELIC) if (r.e === e && S.relics[r.id]) m += r.m * S.relics[r.id]; return m; }
function guildLv(id) { return S.guild[id] || 0; }
function guildSum(e) { let m = 0; for (const g of GUILD) if (g.e === e) m += g.m * guildLv(g.id); return m; }
function frontier() { return S.won ? Math.max(0, Math.floor((S.best - FINAL_STAGE) / 10)) : 0; }
function dpsM() {
  return achM() * (1 + 0.06 * S.soulsEarned * (1 + relicSum('soul'))) * (1 + guildSum('dps')) * (1 + relicSum('dps')) * (1 + relicSum('all'))
    * perkM('all') * Math.pow(1.25, frontier()) * buffM('dps');
}
function heroMs(i) { let m = 1; for (const t of HERO_MS) if (S.lv[i] >= t) m *= 2; return m; }
function heroDps(i) { return HERO[i].d * S.lv[i] * heroMs(i) * dpsM(); }
function dps() { let r = 0; for (let i = 0; i < HERO.length; i++) if (S.lv[i]) r += HERO[i].d * S.lv[i] * heroMs(i); return r * dpsM(); }
function tapDmg() { return (2 + 0.04 * dps()) * (1 + guildSum('tap')) * (1 + relicSum('tap')) * perkM('tap') * weekM('tap') * buffM('tap'); }
function critCh() { return Math.min(0.5, 0.05 + guildSum('crit') + relicSum('crit')); }
function goldM() { return (1 + guildSum('gold')) * (1 + relicSum('gold')) * (1 + relicSum('all')) * perkM('gold') * weekM('gold') * buffM('gold') * (moonOn() ? 3 : 1); }
function bossTime() { return BOSS_T + guildSum('boss') + relicSum('boss'); }
function offCap() { return 3600 * (4 + guildSum('offline') + relicSum('offline') + (perkHas('offCap') ? 4 : 0)); }
function offEff() { return 0.5; }
function costMul() { return perkHas('cost') ? 0.9 : 1; }
function wavesN() { return perkHas('skip') ? 6 : WAVES; }
function earn(g) { S.gold += g; S.total += g; S.life += g; if (g) prog('gold', g); }

// ---------- monștri ----------
const isBoss = s => s % 5 === 0;
const region = s => Math.min(REGIONS - 1, Math.floor((s - 1) / STAGES_PER));
function baseHp(s) { return HP0 * Math.pow(HP_GROW, Math.min(s, HP_KNEE) - 1) * Math.pow(HP_GROW2, Math.max(0, s - HP_KNEE)); }
function hpOf(s) { return baseHp(s) * (isBoss(s) ? BOSS_HP * (s % STAGES_PER === 0 ? 1.5 : 1) : 1) * (moonOn() ? 2 : 1); }
function goldOf(s) { return baseHp(s) / GOLD_DIV * (isBoss(s) ? 4 : 1) * goldM(); }
function moonOn() { return S.buffs.some(b => b.src === 'moon' && b.end > now()); }
function spawnMon() {
  const s = S.stage, b = isBoss(s); const hp = hpOf(s);
  const w = now() + RESPAWN * 1000; S.mon = { hp, max: hp, boss: b, wait: w, end: b ? w + bossTime() * 1000 : 0, kind: b ? (s % STAGES_PER === 0 ? 'king' : 'boss') : Math.floor(rnd() * MON_N) };
}
function hit(dmg) {
  if (!S.mon) spawnMon(); const m = S.mon; if (m.wait > now()) return false; m.hp -= dmg;
  if (m.hp <= 0) { kill(); return true; } return false;
}
function kill() {
  const s = S.stage, b = S.mon.boss, king = S.mon.kind === 'king'; earn(goldOf(s)); S.st.kills++; prog('kill', 1);
  let drop = null;
  if (b) {
    S.st.boss++; prog('boss', 1); const e = Math.round((king ? 3 : 1) * (1 + relicSum('ember'))); S.ember += e; drop = { ember: e };
    if (king || rnd() < 0.25) drop.relic = rollRelic();
    evGain(king ? 5 : 2);
    S.stage++; S.wave = 0; if (S.stage > S.maxStage) S.maxStage = S.stage;
    if (S.stage > S.best) S.best = S.stage;
    if (king && s === FINAL_STAGE && !S.won) { S.won = 1; gainSkin('void'); emit('won'); }
    if (king && s < FINAL_STAGE) { const r = region(S.stage); if (r > S.ch) { S.ch = r; gainSkin(SKINS.find(k => k.ch === r - 1).id); emit('chapter', r); } }
    emit('bossKill', drop);
  } else {
    S.wave++;
    if (S.wave >= wavesN()) { S.wave = 0; if (S.auto && canEnter(S.stage + 1)) { S.stage++; if (S.stage > S.maxStage) S.maxStage = S.stage; if (S.stage > S.best) S.best = S.stage; } }
  }
  if (S.tut === 0 && S.st.kills >= 3 && S.lv[0] === 0) { }
  spawnMon(); emit('kill', b);
}
function canEnter(s) { return s % STAGES_PER !== 0 || s > FINAL_STAGE || chObjDone(region(s)); }
function blocked() { return !canEnter(S.stage + 1) && !isBoss(S.stage); }
function objVal(o) {
  switch (o[0]) {
    case 'heroes': return S.lv.filter(x => x > 0).length; case 'kills': return S.st.kills; case 'goblin': return S.st.goblin; case 'taps': return S.st.taps;
    case 'guild': return GUILD.reduce((a, g) => a + guildLv(g.id), 0); case 'quest': return S.st.quest; case 'relics': return relicCount(); case 'rekindle': return S.st.rekindle;
    case 'chest': return S.st.chest; case 'moon': return S.st.moon; case 'lvl': return totalLv(); case 'ach': return S.ach.length;
  }
  return 0;
}
function objDone(ch, j) { return !!(S.obj[ch] & (1 << j)); }
function chObjDone(ch) { return CH[ch].o.every((_, j) => objDone(ch, j)); }
function checkObj() { const ch = Math.min(S.ch, REGIONS - 1); if (S.won) return; CH[ch].o.forEach((o, j) => { if (!objDone(ch, j) && objVal(o) >= o[1]) { S.obj[ch] |= 1 << j; S.ember += 1; emit('obj', { ch, j }); } }); }
function bossFail() { S.st.fails++; S.stage = Math.max(1, S.stage - 1); S.wave = 0; S.auto = 0; spawnMon(); emit('bossFail'); }
function fightBoss() { if (S.auto) return false; S.auto = 1; if (S.stage < S.maxStage && canEnter(S.stage + 1)) { S.stage++; S.wave = 0; spawnMon(); } return true; }
function setStage(s) { if (s < 1 || s > S.maxStage) return false; S.stage = s; S.wave = 0; S.auto = s === S.maxStage ? 1 : 0; spawnMon(); return true; }

// ---------- eroi ----------
function heroOpen(i) { return S.best >= HERO_AT[i]; }
function costOf(i, k) { return HERO[i].c * Math.pow(HERO_GROW, k) * costMul(); }
function costN(i, k, n) { return HERO[i].c * costMul() * Math.pow(HERO_GROW, k) * (Math.pow(HERO_GROW, n) - 1) / (HERO_GROW - 1); }
function maxBuy(i, k, money) { const c = HERO[i].c * costMul() * Math.pow(HERO_GROW, k); return Math.max(0, Math.floor(Math.log(money * (HERO_GROW - 1) / c + 1) / Math.log(HERO_GROW) + 1e-9)); }
function buyHero(i, n) {
  if (!heroOpen(i)) return 0;
  if (n === 'max') n = maxBuy(i, S.lv[i], S.gold);
  if (n === 'ms') { const t = HERO_MS.find(x => x > S.lv[i]) || S.lv[i] + 1; n = t - S.lv[i]; }
  if (n < 1) return 0; const c = costN(i, S.lv[i], n); if (c > S.gold * (1 + 1e-9)) return 0;
  const was = heroMs(i);
  S.gold = Math.max(0, S.gold - c); S.lv[i] += n; S.st.lvl += n; prog('lvl', n);
  if (S.tut === 1 && i === 0) { S.tut = 2; emit('tut'); }
  emit('hero', { i, ms: heroMs(i) > was }); return n;
}
function totalLv() { return S.lv.reduce((a, b) => a + b, 0); }

// ---------- breasla și relicvele ----------
function guildOpen() { return S.ch >= 1 || S.ember > 0; }
function guildCost(id) { const l = guildLv(id); return l >= GUILD_COST.length ? null : GUILD_COST[l]; }
function buyGuild(id) { const c = guildCost(id); if (c == null || S.ember < c) return false; S.ember -= c; S.guild[id] = guildLv(id) + 1; emit('guild', id); return true; }
function relicCount() { return Object.keys(S.relics).length; }
function rollRelic() {
  const open = RELIC.filter(r => (S.relics[r.id] || 0) < RELIC_MAX); if (!open.length) { S.ember += 2; return null; }
  const r = pick(open); S.relics[r.id] = (S.relics[r.id] || 0) + 1; emit('relic', r.id); return r.id;
}

// ---------- prestigiu: reaprinde focul ----------
function soulOpen() { return S.ch >= 2; }
function soulsFor(s) { return s < 40 ? 0 : Math.floor(Math.pow((s - 35) / 8, 2)); }
function canRekindle() { return soulOpen() && soulsFor(S.maxStage) >= 1; }
function rekindle() {
  if (!canRekindle()) return 0;
  const n = soulsFor(S.maxStage); S.souls += n; S.soulsEarned += n; S.st.rekindle++;
  S.gold = perkHas('start') ? 1e4 : 0; S.total = 0; S.lv = HERO.map(() => 0); S.stage = 1; S.wave = 0; S.maxStage = 1; S.auto = 1; S.buffs = [];
  spawnMon(); emit('rekindle', n); return n;
}
function buyPerk(id) { const r = PERK.find(x => x.id === id); const i = PERK.indexOf(r); if (!r || has(S.perk, id) || S.souls < r.c) return false; if (i > 0 && !has(S.perk, PERK[i - 1].id)) return false; S.souls -= r.c; S.perk.push(id); emit('perk', id); return true; }

// ---------- atingere ----------
function tap(auto) {
  const crit = rnd() < critCh(); const d = tapDmg() * (crit ? 5 : 1); if (crit) S.st.crit++;
  const k = hit(d); LIVE.hit = 1;
  if (!auto) { S.st.taps++; prog('taps', 1); if (S.tut === 0 && S.st.taps >= 10) { S.tut = 1; emit('tut'); } }
  return { d, crit, k };
}

// ---------- abilități ----------
function abilOpen(a) { return S.ch >= a.unlock; }
function abilCd(a) { return a.cd * (perkHas('cd') ? 0.75 : 1) * 1000; }
function abilReady(id) { const a = ABIL.find(x => x.id === id); return abilOpen(a) && (S.cd[id] || 0) <= now(); }
function useAbil(id) {
  const a = ABIL.find(x => x.id === id); if (!a || !abilReady(id)) return false;
  S.cd[id] = now() + abilCd(a); const dur = a.dur * (1 + relicSum('abil'));
  if (id === 'rally') addBuff('dps', 3, dur, 'rally');
  if (id === 'storm') addBuff('tap', 3, dur, 'storm');
  if (id === 'midas') addBuff('gold', 3, dur, 'midas');
  S.st.abil++; prog('abil', 1); emit('abil', id); return true;
}

// ---------- spiridușul cu comoară ----------
function goblinFreq() { return weekM('goblinFreq') * (1 + relicSum('goblin')); }
function schedGoblin(first) { S.next.goblin = now() + (first ? 4000 : rr(55, 140) * 1000 / goblinFreq()); }
function spawnGoblin() { LIVE.goblin = { t0: now(), dur: 12000 }; emit('goblin'); }
function catchGoblin() {
  if (!LIVE.goblin) return null; LIVE.goblin = null; S.st.goblin++; prog('goblin', 1);
  const m = perkM('goblin'); const x = rnd(); let r;
  if (S.tut === 3) { S.tut = 4; emit('tut'); }
  if (x < 0.45) { const g = Math.max(30, goldOf(Math.max(1, S.stage - (isBoss(S.stage) ? 1 : 0))) * 30 * m); earn(g); r = { k: 'gold', n: g }; }
  else if (x < 0.75) { addBuff('dps', 3, 20 * Math.sqrt(m), 'goblin'); r = { k: 'boost' }; }
  else if (x < 0.88 && S.ch >= 1) { const n = 1; S.ember += n; r = { k: 'ember', n }; }
  else { addBuff('tap', 7, 25, 'goblinTap'); r = { k: 'taps' }; }
  schedGoblin(); emit('goblinCaught', r); return r;
}

// ---------- cufărul-mimic și luna sângerie ----------
function schedChest() { S.next.chest = now() + rr(240, 420) * 1000; }
function spawnChest() { S.chest = { end: now() + 30000 }; emit('chest'); }
function chestChoose(c) {
  if (!S.chest) return null; let out;
  if (c === 0) { const g = Math.max(50, goldOf(S.stage) * 25 * (1 + relicSum('chest'))); earn(g); out = { k: 'gold', n: g }; }
  else if (rnd() < 0.6 + relicSum('chest')) { S.ember += 2; out = { k: 'ember', n: 2, relic: rnd() < 0.35 ? rollRelic() : null }; }
  else { addBuff('dps', 0.5, 20, 'bite'); out = { k: 'bite' }; }
  S.chest = null; S.st.chest++; prog('chest', 1); schedChest(); emit('chestDone', out); return out;
}
function schedMoon() { S.next.moon = now() + rr(360, 540) * 1000; }
function spawnMoon() { S.moon = { end: now() + 25000 }; emit('moon'); }
function moonChoose(c) {
  if (!S.moon) return false; S.moon = null;
  if (c === 0) { addBuff('moonx', 1, 60, 'moon'); S.st.moon++; if (S.mon) { const f = S.mon.hp / S.mon.max; S.mon.max = hpOf(S.stage); S.mon.hp = S.mon.max * f; } }
  schedMoon(); emit('moonDone', c); return true;
}

// ---------- misiunile breslei ----------
function questOpen() { return S.tut >= 4; }
function newQuest() {
  let ts = QUEST_T.slice(); for (const q of S.quests) ts = ts.filter(x => x !== q.t); const t = pick(ts.length ? ts : ['kill']);
  const g = goldOf(Math.max(1, S.stage - 1));
  const D = { kill: 40 + 2 * S.stage, boss: 2, taps: 150, gold: Math.max(200, g * 60), lvl: 25, goblin: 1 }[t];
  return { t, n: D, p: 0, end: now() + rr(15, 30) * 60000, ember: t === 'boss' || t === 'goblin' ? 2 : 1, g: g * 40 };
}
function questReward(q) { return (1 + relicSum('quest')) * perkM('quest') * (perkHas('quest') ? 1.5 : 1) * weekM('quest'); }
function questTick() {
  if (!questOpen()) return; const t = now();
  for (let i = S.quests.length - 1; i >= 0; i--) if (S.quests[i].end <= t) S.quests.splice(i, 1);
  if (S.quests.length < 3 && t >= S.next.quest) { S.quests.push(newQuest()); S.next.quest = S.quests.length < 2 ? t : t + rr(60, 150) * 1000; }
}
function prog(k, n) {
  for (const q of S.quests.slice()) {
    if (q.t !== k || q.p >= q.n) continue; q.p += n;
    if (q.p >= q.n) { S.quests.splice(S.quests.indexOf(q), 1); const m = questReward(q); S.ember += Math.round(q.ember * m); earn(q.g * m); S.st.quest++; evGain(3); prog('quest', 1); emit('questDone', q); }
  }
  dayProg(k === 'gold' ? 'earn' : k, n);
}

// ---------- recompense, trofee, zilnic (pentru kit) ----------
function giveReward(r) {
  const [k, n] = r;
  if (k === 'ember') S.ember += n;
  else if (k === 'gold') earn(Math.max(n, goldOf(Math.max(1, S.stage - 1)) * n / 20));
  else if (k === 'soul') { S.souls += n; S.soulsEarned += n; }
  else if (k === 'relic') for (let i = 0; i < n; i++) rollRelic();
}
function achVal(a) {
  switch (a[0]) {
    case 'life': return S.life; case 'taps': return S.st.taps; case 'kills': return S.st.kills; case 'boss': return S.st.boss; case 'stage': return S.best;
    case 'lvl': return totalLv(); case 'heroes': return S.lv.filter(x => x > 0).length; case 'relics': return relicCount(); case 'guild': return GUILD.reduce((a, g) => a + guildLv(g.id), 0);
    case 'quest': return S.st.quest; case 'goblin': return S.st.goblin; case 'rekindle': return S.st.rekindle; case 'crit': return S.st.crit;
    case 'streak': return S.st.streak; case 'track': return S.ev ? S.ev.claimed : 0; case 'away': return S.st.away;
  }
  return 0;
}
function dailyOk(d) { return !(['quest', 'boss'].includes(d[0]) && S.best < 5) && !(d[0] === 'abil' && S.ch < 1); }
function dailyN(d) { return d[0] === 'earn' ? Math.max(500, goldOf(Math.max(1, S.stage - 1)) * d[1] * 4) : d[1]; }
function rate() { return farmGold(); }

// ---------- buclă ----------
function farmStage() { return isBoss(S.stage) ? Math.max(1, S.stage - 1) : S.stage; }
function farmKills() { const s = farmStage(); return Math.min(1 / RESPAWN, dps() / baseHp(s)); }
function farmGold() { const s = farmStage(); return farmKills() * baseHp(s) / GOLD_DIV * (1 + guildSum('gold')) * (1 + relicSum('gold')) * (1 + relicSum('all')) * perkM('gold') * weekM('gold'); }
function tickGame(dt) {
  const t = now();
  if (!S.mon) spawnMon();
  if (S.mon.boss && S.mon.end <= t) bossFail();
  if (S.mon.wait > t) return tickEvents(t, dt);
  hit(dps() * dt);
  return tickEvents(t, dt);
}
function tickEvents(t, dt) {
  if (S.buffs.some(b => b.src === 'storm' && b.end > t)) { S._sa = (S._sa || 0) + dt * 8; while (S._sa >= 1) { S._sa--; tap(true); } }
  const r = dps(); if (r > S.st.best) S.st.best = r;
  if (S.tut >= 3) {
    if (!S.next.goblin) schedGoblin(S.tut === 3);
    if (LIVE.goblin && t - LIVE.goblin.t0 > LIVE.goblin.dur) { LIVE.goblin = null; if (S.tut === 3) S.next.goblin = t + 1500; else schedGoblin(); }
    if (!LIVE.goblin && t >= S.next.goblin) spawnGoblin();
  }
  if (S.ch >= 1) { if (!S.next.chest) schedChest(); if (S.chest && S.chest.end <= t) { S.chest = null; schedChest(); } if (!S.chest && t >= S.next.chest) spawnChest(); }
  if (S.ch >= 2) { if (!S.next.moon) schedMoon(); if (S.moon && S.moon.end <= t) { S.moon = null; schedMoon(); } if (!S.moon && t >= S.next.moon) spawnMoon(); }
}
function tickSlow() { questTick(); checkObj(); }

// ---------- offline ----------
function offlineGain(sec) {
  const eff = Math.min(sec, offCap()), k = offEff(); const kills = Math.floor(farmKills() * eff * k);
  const g = farmGold() * eff * k; earn(g); S.st.kills += kills;
  if (isBoss(S.stage)) { S.stage = farmStage(); S.auto = 0; } spawnMon();
  return { sec, cap: offCap(), eff: k, g, kills };
}
function fixSave(d, b) { while (d.lv.length < HERO.length) d.lv.push(0); d.mon = null; d.obj = d.obj || b.obj; }
if (typeof module !== 'undefined') module.exports = {};
