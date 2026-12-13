// Teste automate Ember Guild: node ember/tests/run.js  (necesită playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
let fails = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function fresh(b, locale = 'ro-RO', vp = { width: 390, height: 844 }, store) {
  const ctx = await b.newContext({ viewport: vp, locale }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  if (store) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', 1); } }, ['ember-guild-v1', JSON.stringify(store)]);
  await p.goto(URL); await p.waitForTimeout(250); return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
async function closeModals(p) { for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(120); } }

(async () => {
  // 0. fișierul construit e la zi cu sursele
  const before = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  cp.execSync('node ' + path.join(ROOT, '..', 'kit', 'build.js') + ' ember', { cwd: path.join(ROOT, '..') });
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === before, 'index.html este construit din kit/ + ember/src/ (node kit/build.js ember)');

  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  // 1. meniu, limbi, texte
  let p = await fresh(b);
  ok(await ev(p, () => VERSION === '1.0' && document.title === 'Ember Guild'), 'VERSION 1.0 și titlul paginii');
  ok(await p.isVisible('#menu') && (await p.textContent('#bPlay')) === 'Joacă', 'meniul apare în română după limba browserului');
  ok(!(await p.isVisible('#bNew')), 'fără salvare nu apare „Joc nou”');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Играть', 'limba trece în rusă');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Play', 'apoi în engleză');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Joacă', 'și înapoi în română');
  ok(await ev(p, () => {
    const same = (a, b) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return true; };
    return ['ro', 'ru'].every(l => same(TX.en, TX[l]));
  }), 'i18n: RO/EN/RU au exact aceleași texte (structură identică)');
  ok(await ev(p, () => { const T = TX.en; return T.heroN.length === HERO.length && T.perkN.length === PERK.length && T.achN.length === ACH.length && T.skinN.length === SKINS.length && T.story.length === CH.length && T.rg.length === REGIONS && T.mon.length === REGIONS && T.abil.length === ABIL.length && RELIC.every(r => T.relicN[r.id] && T.relicE[r.e]) && GUILD.every(g => T.guildN[g.id]) && QUEST_T.every(q => T.qT[q]) && Object.keys(T.achD).every(k => ACH.some(a => a[0] === k)) && ACH.every(a => T.achD[a[0]]) && SEASONS.every(s => T.sea[s.id]) && WEEKLY.every(w => T.weekN[w.id]) && DAILY.every(d => T.dch[d[0]]) && CH.every(c => c.o.every(o => T.obj[o[0]])); }), 'texte pentru eroi, relicve, breaslă, misiuni, avantaje, trofee, stiluri, regiuni, obiective, festivaluri');
  ok(await ev(p, () => HERO.length === 10 && GUILD.length === 6 && RELIC.length === 20 && PERK.length === 12 && ACH.length === 36 && CH.length === 5 && SKINS.length === 18 && FINAL_STAGE === 100), 'conținut: 10 eroi, 6 clădiri, 20 relicve, 12 avantaje, 36 trofee, 5 regiuni, 100 de etape, 18 stiluri');

  // 2. poveste + tutorial cu acțiuni reale
  await p.click('#bPlay'); await p.waitForTimeout(250);
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('Cinder'), 'la start apare povestea regiunii 1 (Cinder)');
  await p.click('#mbox [data-m=close]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.story === 0) && (await p.textContent('#tip')).includes('1/4'), 'povestea e citită; tutorial pas 1');
  const box = await p.locator('#sc').boundingBox();
  for (let i = 0; i < 10; i++) { await p.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5); await p.waitForTimeout(60); }
  ok(await ev(p, () => S.st.taps === 10 && S.st.kills >= 1 && S.gold >= 10 && S.tut === 1), '10 atingeri reale pe monștri → aur, pasul 2');
  await p.waitForTimeout(300);
  ok(await p.isVisible('[data-k=h0] button.hl'), 'pasul 2 evidențiază eroul Tom');
  await p.click('[data-k=h0] button');
  ok(await ev(p, () => S.lv[0] === 1 && S.tut === 2 && dps() > 0), 'clic pe erou îl angajează → daune automate, pasul 3');
  await p.waitForTimeout(300); await p.click('#tabs [data-tab=camp].hl');
  ok(await ev(p, () => S.tut === 3) && (await p.$$('#list .obj')).length === 4, 'fila Hartă arată 4 obiective pentru bossul regiunii');
  ok((await p.$$('#list .stg button')).length === 20, 'harta arată cele 20 de etape ale regiunii');
  await p.waitForFunction(() => !!LIVE.goblin, null, { timeout: 9000 }); await p.waitForTimeout(800);
  const gp = await ev(p, () => { const a = goblinPos(); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(gp.x, gp.y);
  ok(await ev(p, () => S.tut === 4 && S.st.goblin === 1 && !LIVE.goblin) && !(await p.isVisible('#tip')), 'clic real pe spiridușul cu comoară → tutorial terminat');

  // 3. eroi și economie
  ok(await ev(p, () => Math.abs(costOf(0, 1) / costOf(0, 0) - HERO_GROW) < 1e-12 && Math.abs(costN(0, 0, 10) - [...Array(10)].reduce((a, _, i) => a + costOf(0, i), 0)) < 1e-6), 'cost ×1.075 pe nivel; ×10 = suma costurilor');
  ok(await ev(p, () => { const m = maxBuy(0, 3, 5000); return costN(0, 3, m) <= 5000 && costN(0, 3, m + 1) > 5000; }), '„Max” cumpără exact cât îți permiți');
  ok(await ev(p, () => { S.best = 3; return !heroOpen(1) && buyHero(1, 1) === 0 && (S.best = 4, heroOpen(1)); }), 'Lia arcașa vine abia la etapa 4');
  ok(await ev(p, () => { S.buffs = []; S.gold = 1e9; S.lv[0] = 9; const d9 = heroDps(0); buyHero(0, 1); return S.lv[0] === 10 && Math.abs(heroDps(0) / d9 - 20 / 9) < 1e-9; }), 'la nivelul 10 daunele eroului se dublează');
  ok(await ev(p, () => { S.gold = 1e9; S.lv[0] = 12; buyHero(0, 'ms'); return S.lv[0] === 25; }), 'butonul ×2↑ cumpără până la următorul prag');
  ok(await ev(p, () => { S.ach = []; S.buffs = []; S.lv = HERO.map(() => 0); S.lv[0] = 5; S.relics = {}; S.guild = {}; S.perk = []; S.soulsEarned = 0; return Math.abs(dps() - 5) < 1e-9 && Math.abs(tapDmg() - (2 + 0.2)) < 1e-9; }), 'daune: 5 niveluri × 1; atingerea = 2 + 4% din daunele eroilor');
  ok(await ev(p, () => { let g = 0, bo = 0, t = 0; for (let i = 0; i < 60; i++) { S.buffs = []; spawnGoblin(); const r = catchGoblin(); if (r.k === 'gold') g++; else if (r.k === 'boost') bo++; else if (r.k === 'taps') t++; } return g > 5 && bo > 5 && t > 2; }), 'spiridușul dă aur, daune ×3 sau atingeri ×7');

  // 4. luptă, bossi, regiuni
  ok(await ev(p, () => { S.stage = 3; S.wave = 0; S.auto = 1; S.maxStage = 3; S.best = 4; spawnMon(); S.mon.wait = 0; const g0 = S.gold; for (let i = 0; i < WAVES; i++) { S.mon.wait = 0; hit(1e12); } return S.stage === 4 && S.gold > g0; }), '10 valuri învinse → etapa următoare');
  ok(await ev(p, () => { S.stage = 5; S.maxStage = 5; S.wave = 0; spawnMon(); return S.mon.boss && Math.abs(S.mon.max / baseHp(5) - BOSS_HP) < 1e-9; }), 'la etapa 5 vine un boss cu viață ×8');
  ok(await ev(p, () => { S.mon.end = now() - 1; S.mon.wait = 0; tickGame(0.01); return S.stage === 4 && S.auto === 0 && S.st.fails >= 1; }), 'bossul neînvins la timp → înapoi o etapă, eroii strâng aur');
  await p.click('#tabs [data-tab=camp]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=fb]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.auto === 1 && S.stage === 5 && S.mon.boss), 'butonul „Provoacă bossul” reia lupta');
  ok(await ev(p, () => { const e0 = S.ember; S.mon.wait = 0; hit(1e15); return S.stage === 6 && S.ember > e0 && S.st.boss >= 1; }), 'bossul învins dă jar 🔥 și deschide etapa 6');
  ok(await ev(p, () => { S.obj[0] = 0; S.stage = 19; S.maxStage = 19; S.wave = WAVES - 1; S.auto = 1; spawnMon(); S.mon.wait = 0; hit(1e15); return S.stage === 19 && blocked(); }), 'regele regiunii e blocat până se îndeplinesc obiectivele');
  ok(await ev(p, () => { S.lv = HERO.map(() => 0); S.lv[0] = 1; S.lv[1] = 1; S.lv[2] = 1; S.st.kills = 200; S.st.taps = 400; S.st.goblin = Math.max(1, S.st.goblin); const e0 = S.ember; checkObj(); return chObjDone(0) && S.ember === e0 + 4 && !blocked(); }), 'obiectivele se bifează (+1 jar fiecare) și deblochează regele');
  ok(await ev(p, () => { S.stage = 20; S.wave = 0; spawnMon(); S.mon.wait = 0; hit(1e18); return S.ch === 1 && S.stage === 21 && has(S.skins, 'woods') && relicCount() >= 1; }), 'regele învins → regiunea 2, stindard nou și o relicvă');
  await p.waitForTimeout(400);
  ok((await p.textContent('#mbox')).includes(await ev(p, () => L().rg[1])), 'apare povestea regiunii 2');
  await closeModals(p);
  ok(await p.isVisible('#tabs [data-tab=guild]') && await p.isVisible('#tabs [data-tab=relic]') && await p.isVisible('#tabs [data-tab=quest]'), 'apar filele Breaslă, Relicve și Misiuni');
  ok(await ev(p, () => { S.stage = 21; return setStage(3) && S.stage === 3 && S.auto === 0 && setStage(S.maxStage) && S.auto === 1 && !setStage(999); }), 'poți reveni la etape vechi pentru aur; ultima reia avansul');

  // 5. breasla, relicve
  ok(await ev(p, () => { S.ember = 3; const d0 = dps(); return buyGuild('forge') && buyGuild('forge') && !buyGuild('forge') && S.ember === 0 && Math.abs(dps() / d0 - 1.3) < 1e-9; }), 'Forja: 1+2 jar, +15% daune pe nivel');
  ok(await ev(p, () => { S.guild.forge = 10; return guildCost('forge') === null && !buyGuild('forge'); }), 'clădirile se opresc la nivelul 10');
  ok(await ev(p, () => { S.relics = {}; for (let i = 0; i < 200; i++) rollRelic(); return relicCount() === 20 && RELIC.every(r => S.relics[r.id] <= RELIC_MAX); }), 'cele 20 de relicve se adună, maxim nivel 5');
  ok(await ev(p, () => { S.relics = {}; S.guild = {}; S.buffs = []; S.relics.hourglass = 2; return bossTime() === BOSS_T + 2; }), 'Clepsidra dă +1s la timpul bossului pe nivel');
  await p.click('#tabs [data-tab=relic]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 20, 'fila Relicve arată colecția de 20');

  // 6. misiuni
  ok(await ev(p, () => { S.quests = []; S.next.quest = 0; questTick(); questTick(); return S.quests.length === 2; }), 'panoul breslei dă misiuni');
  ok(await ev(p, () => { S.quests = [{ t: 'taps', n: 5, p: 0, end: now() + 6e5, ember: 1, g: 100 }]; const e0 = S.ember, q0 = S.st.quest; for (let i = 0; i < 5; i++) prog('taps', 1); return S.quests.length === 0 && S.ember === e0 + Math.round(1 * questReward(S.quests[0] || {})) && S.st.quest === q0 + 1; }), 'misiunea terminată dă jar și aur');
  ok(await ev(p, () => { S.quests = [{ t: 'kill', n: 5, p: 0, end: now() - 1, ember: 1, g: 1 }]; S.next.quest = now() + 1e6; questTick(); return S.quests.length === 0; }), 'misiunea expirată dispare');

  // 7. cufărul-mimic și luna sângerie
  ok(await ev(p, () => { spawnChest(); const r = chestChoose(0); return r.k === 'gold' && !S.chest; }), 'cufărul: alegerea sigură dă aur');
  ok(await ev(p, () => { let e = 0, bt = 0; for (let i = 0; i < 60; i++) { S.buffs = []; spawnChest(); const r = chestChoose(1); if (r.k === 'ember') e++; else bt++; } return e > 20 && bt > 8; }), 'cufărul: riscul dă jar (uneori relicvă) sau mimicul mușcă');
  await ev(p, () => { S.buffs = []; spawnChest(); }); await p.waitForTimeout(400);
  ok(await p.isVisible('#banner.on'), 'bannerul cufărului apare peste scenă');
  await p.click('#banner [data-a=ch][data-i="0"]'); await p.waitForTimeout(300);
  ok(await ev(p, () => !S.chest) && !(await p.isVisible('#banner.on')), 'clic în banner → cufărul se închide');
  ok(await ev(p, () => { S.buffs = []; spawnMon(); const g = goldOf(S.stage), h = hpOf(S.stage); spawnMoon(); moonChoose(0); return Math.abs(goldOf(S.stage) / g - 3) < 1e-9 && Math.abs(hpOf(S.stage) / h - 2) < 1e-9 && S.st.moon >= 1; }), 'luna sângerie acceptată: monștri ×2 viață, aur ×3');
  ok(await ev(p, () => { S.buffs = []; spawnMoon(); moonChoose(1); return !S.moon && !moonOn(); }), 'luna refuzată nu schimbă nimic');

  // 8. reaprinde focul (prestigiu)
  ok(await ev(p, () => { S.ch = 1; S.maxStage = 60; return !canRekindle(); }), 'reaprinderea e blocată înainte de regiunea 3');
  ok(await ev(p, () => soulsFor(39) === 0 && soulsFor(43) === 1 && soulsFor(75) === 25 && soulsFor(100) === 66), 'suflete = ((etapa − 35) / 8)²');
  await ev(p, () => { S.story = 4; S.ch = 2; S.maxStage = 51; S.stage = 51; S.gold = 1e9; S.lv[0] = 50; S.souls = 0; S.soulsEarned = 0; S.st.rekindle = 0; S.ember = 7; S.guild = { forge: 2 }; S.relics = { fang: 1 }; LIST.tab = null; });
  await p.waitForTimeout(400); await closeModals(p);
  await p.click('#tabs [data-tab=soul]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=rk]'); await p.waitForTimeout(150); await p.click('#mbox [data-m=yes]'); await p.waitForTimeout(200);
  ok(await ev(p, () => S.souls === 4 && S.soulsEarned === 4 && S.gold === 0 && S.lv.every(x => x === 0) && S.stage === 1 && S.ch === 2 && S.ember >= 7 && S.guild.forge === 2 && S.relics.fang === 1 && S.st.rekindle === 1), 'Reaprinde: +4 suflete; eroii și etapele de la zero; regiunile, breasla, relicvele și jarul rămân');
  ok(await ev(p, () => !buyPerk('fists') && buyPerk('kindle') && S.souls === 3 && buyPerk('fists') && S.souls === 1), 'avantajele se cumpără în ordine');
  ok(await ev(p, () => { S.lv[0] = 1; S.buffs = []; const d4 = dps(); S.soulsEarned = 0; const d0 = dps(); S.soulsEarned = 4; return Math.abs(d4 / d0 - 1.24) < 1e-9; }), 'fiecare suflet dă +6% daune pentru totdeauna');

  // 9. abilități
  ok(await ev(p, () => { S.ch = 3; S.cd = {}; S.buffs = []; const a = dps(); useAbil('rally'); return Math.abs(dps() / a - 3) < 1e-9 && !abilReady('rally') && S.st.abil >= 1; }), 'Chemarea: daunele eroilor ×3 și reîncărcare');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; useAbil('storm'); spawnMon(); S.mon.wait = 0; const c0 = S.st.crit + S.st.kills, t0 = S.st.taps, h0 = S.mon.hp; for (let i = 0; i < 10; i++) tickEvents(now(), 0.1); return S.st.taps === t0 && (S.mon.hp < h0 || S.st.kills + S.st.crit > c0); }), 'Furtuna de jar atinge automat');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; const g = goldOf(S.stage); useAbil('midas'); return Math.abs(goldOf(S.stage) / g - 3) < 1e-9; }), 'Atingerea lui Midas: aur ×3');
  await p.waitForTimeout(300); ok((await p.$$('#abils button')).length === 3, 'cele 3 butoane de abilități apar pe scenă');

  // 10. festival + zilnic + săptămânal
  ok(await ev(p, () => { const d = (y, m, dd) => new Date(y, m - 1, dd, 12).getTime(); const a = seasonAt(d(2026, 12, 10)), c = seasonAt(d(2027, 1, 16)); return a.s.id === 'frost' && c === null; }), 'festivalul de iarnă ține 1 decembrie – 15 ianuarie');
  ok(await ev(p, () => { CLOCK.forceSeason = 'frost'; S.ev = null; evSync(); spawnTok(); const g = catchTok(); return g >= 1 && g <= 3 && S.ev.tot === g; }), 'fulgul de zăpadă dă 1–3 puncte de festival');
  ok(await ev(p, () => { S.ev.tot = 30; return trackReady(0) && !claimTrack(1) && !!claimTrack(0) && !!claimTrack(1) && has(S.skins, 'frost0'); }), 'recompensele festivalului se iau în ordine (stil la 25)');
  ok(await ev(p, () => { S.ev.tot = 2000; while (claimTrack(S.ev.claimed)); const e = S.ember; return S.ev.claimed === 10 && claimBonus() && S.ember === e + 2 && has(S.skins, 'frost2'); }), 'toată pista + cufărul bonus');
  ok(await ev(p, () => { const e0 = S.ev.tot; S.stage = 10; S.wave = 0; spawnMon(); S.mon.wait = 0; hit(1e30); return S.ev.tot === e0 + 2; }), 'bossii dau puncte de festival');
  await closeModals(p); await p.click('#tabs [data-tab=event]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes(await ev(p, () => L().sea.frost[0])), 'fila Evenimente arată festivalul de iarnă');
  await ev(p, () => { CLOCK.forceSeason = null; });
  ok(await ev(p, () => { S.day = null; daySync(); const s1 = S.day.streak; CLOCK.skew = 864e5; daySync(); const s2 = S.day.streak; CLOCK.skew = 0; S.day = null; daySync(); return s1 === 1 && s2 === 2 && S.day.ch.length === 3; }), 'seria zilnică și 3 provocări');
  ok(await ev(p, () => { const r = claimLogin(); const d = S.day.ch[0]; d.p = d.n; d.done = 1; const x = S.ember; return r && !claimLogin() && claimDaily(0) && S.ember === x + 2 && !claimDaily(0); }), 'recompensa zilei și provocarea zilnică se iau o singură dată');
  ok(await ev(p, () => { const ids = new Set(); for (let w = 0; w < 8; w++) { CLOCK.skew = w * 7 * 864e5; ids.add(weekly().id); } CLOCK.skew = 0; return ids.size === 4; }), 'bonusul săptămânal se rotește prin 4 variante');
  await closeModals(p); await p.click('#tabs [data-tab=more]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 36, 'fila Mai mult: 36 de trofee');

  // 11. toate filele în toate regiunile, finalul
  ok(await ev(p, () => { const out = []; for (const ch of [0, 1, 2, 3, 4]) { S.ch = ch; for (const tb of TABS) if (!tb.show || tb.show()) { setTab(tb.id); out.push(document.getElementById('list').children.length > 0); } } return out.every(Boolean); }), 'toate filele se afișează în toate cele 5 regiuni');
  ok(await ev(p, () => { S.ch = 4; S.obj[4] = 15; S.stage = 100; S.maxStage = 100; S.wave = 0; S.auto = 1; spawnMon(); S.mon.wait = 0; hit(1e60); return S.won === 1 && has(S.skins, 'void') && S.stage === 101; }), 'Regele Hăului învins la etapa 100 → finalul campaniei');
  await p.waitForTimeout(400); ok(await p.isVisible('#modal.on'), 'apare fereastra de final');
  await closeModals(p);
  ok(await ev(p, () => { S.best = 131; setTab('camp'); return frontier() === 3 && document.getElementById('list').textContent.includes(fs(L().frontier, 3)); }), 'după final: ranguri de Frontieră (+25% daune fiecare)');
  ok(await ev(p, () => fmt(999) === '999' && fmt(1234) === '1.23K' && fmt(5.5e6) === '5.50M'), 'formatul numerelor');
  ok(await ev(p, () => document.documentElement.scrollWidth <= innerWidth + 1), 'fără derulare orizontală pe telefon');

  // 12. salvare
  await ev(p, () => { S.gold = 777; save(); });
  const st = await ev(p, () => JSON.parse(localStorage.getItem(SAVE_KEY)));
  ok(st.gold === 777 && st.game === 'emberguild' && st.ch === 4, 'progresul se salvează în localStorage');
  ok(await ev(p, () => { const d = deserialize(JSON.stringify({ game: 'emberguild', lv: [3], ach: [2] })); return d.lv.length === 10 && d.lv[0] === 3 && d.st.taps === 0 && d.opts.sfx === 1 && d.mon === null; }), 'salvările incomplete se completează');
  ok(await ev(p, () => { try { deserialize('{"lv":[1]}'); return false; } catch (e) { return true; } }), 'salvarea altui joc este respinsă');
  ok(p.errs.length === 0, 'fără erori în consolă (' + p.errs.join(' | ') + ')');
  await p.context().close();

  // 13. revenire după 2 ore (offline)
  const off = { game: 'emberguild', v: '1.0', lang: 'en', last: Date.now() - 2 * 3600 * 1000, lv: [30, 20, 0, 0, 0, 0, 0, 0, 0, 0], stage: 6, maxStage: 6, best: 6, gold: 0, tut: 4, story: 0, ch: 0, opts: { sfx: 0, mus: 0, vol: 0.5, sci: 0, motion: 1 } };
  const p2 = await fresh(b, 'en-US', undefined, off);
  const r2 = await ev(p2, () => rate());
  ok((await p2.textContent('#bPlay')) === 'Continue' && await p2.isVisible('#bNew'), 'cu salvare: „Continue” și „New game”');
  await p2.click('#bPlay'); await p2.waitForTimeout(300);
  ok((await p2.textContent('#mbox')).includes('Welcome back') && (await p2.textContent('#mbox')).includes('2h'), 'la revenire după 2 ore apare „Welcome back”');
  ok(await ev(p2, r => r > 0 && S.gold > r * 7200 * 0.49 && S.gold < r * 7200 * 0.52 && S.st.kills > 0, r2), 'câștig offline = 50% din aurul eroilor pentru 2 ore');
  ok(await ev(p2, () => applyOffline(48 * 3600).cap === 4 * 3600), 'offline limitat la 4 ore fără Tavernă');
  await closeModals(p2);
  await p2.click('#bSet'); await p2.waitForTimeout(200);
  await p2.click('#mbox [data-m=export]'); await p2.waitForTimeout(200);
  const code = await p2.inputValue('#ioT'); ok(await ev(p2, c => deserialize(decodeURIComponent(escape(atob(c)))).lv[0] === 30, code), 'exportul produce un cod de salvare valid');
  await p2.click('#mbox [data-m=close]');
  ok(p2.errs.length === 0, 'fără erori la revenire (' + p2.errs.join(' | ') + ')');
  await p2.context().close();

  // 14. desktop
  const p3 = await fresh(b, 'ru-RU', { width: 1280, height: 720 });
  await p3.click('#bPlay'); await closeModals(p3);
  ok(await ev(p3, () => { const a = document.getElementById('scene').getBoundingClientRect(), b2 = document.getElementById('panel').getBoundingClientRect(); return a.right <= b2.left + 1 && b2.width >= 400 && a.height > 600; }), 'desktop: scena în stânga, panoul în dreapta');
  ok((await p3.textContent('#tabs')).includes(await ev(p3, () => TX.ru.tabs.main)), 'desktop în rusă');
  ok(p3.errs.length === 0, 'fără erori pe desktop');
  await p3.context().close();
  await b.close();

  // 15. echilibru: simulare jucător ocazional + activ
  const { run } = require('../tools/sim.js');
  const c = run('casual', 30); const ord = Object.keys(c.chT);
  ok(c.won === 1, 'simulare: jucătorul ocazional (25 min la 4 ore) termină campania');
  const days = c.chT.end / 86400; ok(days > 5 && days < 20, 'campania durează între 5 și 20 de zile pentru jucătorul ocazional (' + days.toFixed(1) + ' zile)');
  ok(c.chT['0'] < 1800, 'prima regiune în mai puțin de 30 de minute (' + Math.round(c.chT['0'] / 60) + ' min)');
  ok(ord.indexOf('0') < ord.indexOf('1') && ord.indexOf('1') < ord.indexOf('2') && ord.indexOf('2') < ord.indexOf('3'), 'regiunile se termină în ordine');
  const a = run('active', 10);
  ok(a.won === 1 && a.chT.end > 8 * 3600, 'jucătorul activ non-stop are nevoie de peste 8 ore (' + (a.chT.end / 3600).toFixed(1) + ' h)');

  console.log(`\n${n - fails}/${n} teste trecute`); process.exit(fails ? 1 : 0);
})();
