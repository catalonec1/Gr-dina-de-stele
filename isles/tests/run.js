// Teste automate Cloudrail Isles: node isles/tests/run.js  (necesită playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
let fails = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function fresh(b, locale = 'ro-RO', vp = { width: 390, height: 844 }, store) {
  const ctx = await b.newContext({ viewport: vp, locale }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  if (store) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', 1); } }, ['cloudrail-isles-v1', JSON.stringify(store)]);
  await p.goto(URL); await p.waitForTimeout(250); return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
async function closeModals(p) { for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(120); } }

(async () => {
  // 0. fișierul construit e la zi cu sursele
  const before = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  cp.execSync('node ' + path.join(ROOT, 'tools', 'build.js'));
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === before, 'index.html este construit din src/ (node isles/tools/build.js)');

  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  // 1. meniu + limbă + texte
  let p = await fresh(b);
  ok(await ev(p, () => VERSION === '1.0' && document.title === 'Cloudrail Isles'), 'VERSION 1.0 și titlul paginii');
  ok(await p.isVisible('#menu') && (await p.textContent('#bPlay')) === 'Joacă', 'meniul apare în română după limba browserului');
  ok(!(await p.isVisible('#bNew')), 'fără salvare nu apare „Joc nou”');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Play' && (await p.textContent('#mSub')).includes('floating'), 'limba trece în engleză');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Играть', 'apoi în rusă');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Joacă', 'și înapoi în română');
  ok(await ev(p, () => {
    const same = (a, b) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return true; };
    return ['ro', 'ru'].every(l => same(TX.en, TX[l]));
  }), 'i18n: RO/EN/RU au exact aceleași texte (structură identică)');
  ok(await ev(p, () => { const T = TX.en; return T.bld.length === 18 && T.gup.length === GUP.length && T.res.length === RES.length && T.seal.length === SEAL.length && T.achN.length === ACH.length && T.skinN.length === SKINS.length && T.story.length === 6 && T.isl.length === 6 && Object.keys(T.achD).every(k => ACH.some(a => a[0] === k)) && ACH.every(a => T.achD[a[0]]) && SEASONS.every(s => T.sea[s.id]) && WEEKLY.every(w => T.weekN[w.id]); }), 'texte pentru toate clădirile, îmbunătățirile, cercetările, trofeele, culorile, capitolele, festivalurile');
  ok(await ev(p, () => ACH.length === 36 && GUP.length === 20 && RES.length === 12 && SEAL.length === 12 && CH.length === 6 && SKINS.length === 19), 'conținut: 18 clădiri, 20 îmbunătățiri globale, 12 cercetări, 12 avantaje, 36 trofee, 6 capitole, 19 culori');

  // 2. poveste + tutorial cu acțiuni reale
  await p.click('#bPlay'); await p.waitForTimeout(250);
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('Ilsa'), 'la start apare povestea capitolului 1 (Ilsa)');
  await p.click('#mbox [data-m=close]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.story === 0), 'povestea e marcată ca citită');
  ok(await p.isVisible('#tip') && (await p.textContent('#tip')).includes('1/4'), 'tutorial pas 1');
  const box = await p.locator('#sc').boundingBox();
  for (let i = 0; i < 10; i++) await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
  ok(await ev(p, () => S.st.taps === 10 && S.coins >= 10 && S.tut === 1), '10 atingeri reale pe scenă → 10 monede, pasul 2');
  for (let i = 0; i < 6; i++) await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
  await p.waitForTimeout(300);
  ok(await p.isVisible('[data-k=b0] button.hl'), 'pasul 2 evidențiază Linia de drezine');
  await p.click('[data-k=b0] button');
  ok(await ev(p, () => S.own[0] === 1 && S.tut === 2), 'clic pe listă cumpără o Linie de drezine (15 monede) → pasul 3');
  await p.waitForTimeout(300);
  ok(await p.isVisible('#tabs [data-tab=camp].hl'), 'pasul 3 evidențiază fila Campanie');
  await p.click('#tabs [data-tab=camp]');
  ok(await ev(p, () => S.tut === 3) && (await p.$$('#list .obj')).length === 5, 'fila Campanie arată 5 obiective ale capitolului 1');
  await p.waitForFunction(() => !!LIVE.air, null, { timeout: 8000 });
  ok(true, 'dirijabilul auriu apare în câteva secunde');
  await p.waitForTimeout(1200);
  const ap = await ev(p, () => { const a = airPos(); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(ap.x, ap.y);
  ok(await ev(p, () => S.tut === 4 && S.st.air === 1 && !LIVE.air), 'clic real pe dirijabil → tutorial terminat');
  ok(!(await p.isVisible('#tip')), 'tutorialul dispare');

  // 3. economie
  ok(await ev(p, () => Math.abs(costOf(0, 1) / costOf(0, 0) - 1.15) < 1e-12 && Math.abs(costN(0, 0, 10) - [...Array(10)].reduce((a, _, i) => a + costOf(0, i), 0)) < 1e-6), 'cost ×1.15 pe bucată; ×10 = suma costurilor');
  ok(await ev(p, () => { const m = maxBuy(1, 3, 5000); return costN(1, 3, m) <= 5000 && costN(1, 3, m + 1) > 5000; }), '„Max” cumpără exact cât îți permiți');
  ok(await ev(p, () => { S.coins = 1e6; const a = S.own[0]; buyBld(0, 10); return S.own[0] === a + 10; }), 'cumpărare ×10');
  ok(await ev(p, () => { S.coins = 0; return buyBld(1, 1) === 0; }), 'nu cumperi fără monede');
  ok(await ev(p, () => !bldOpen(3) && buyBld(3, 1) === 0 && bldOpen(2)), 'clădirile insulei 2 sunt blocate până la pod');
  ok(await ev(p, () => { S.own[0] = 9; S.bu[0] = 0; if (upReady(0)) return false; S.own[0] = 10; S.coins = 1e6; const r0 = bldRate(0); buyUp(0); return S.bu[0] === 1 && Math.abs(bldRate(0) / r0 - 2) < 1e-9; }), 'îmbunătățirea apare la 10 bucăți și dublează clădirea');
  ok(await ev(p, () => { S.ach = []; S.ach_n = 0; S.gup = []; S.res = []; S.buffs = []; S.isl = 0; const t0 = tapPower(); S.gup.push('lever'); const t1 = tapPower(); return Math.abs(t1 / t0 - 2) < 1e-9; }), 'Pârghia de alamă dublează atingerea');
  ok(await ev(p, () => { S.gup = ['whistle']; S.own = BLD.map(() => 0); S.own[2] = 100; S.bu = BLD.map(() => 0); const r = rate(); return Math.abs(tapPower() - (1 + 0.01 * r)) < 1e-6; }), 'Fluierul cu abur: atingerea dă și 1% din producție');
  ok(await ev(p, () => { S.gup = []; S.st.taps = 30; return gupVisible(GUP[0]) && !gupVisible(GUP[4]); }), 'îmbunătățirile globale apar după condiții (atingeri, insule)');
  ok(await ev(p, () => { S.ach = [0, 1, 2]; S.ach_n = 3; S.own = BLD.map(() => 0); S.own[0] = 10; S.bu = BLD.map(() => 0); S.gup = []; return Math.abs(rate() - 10 * 0.15 * 1.09) < 1e-9; }), 'producție: 10 drezine × 0.15 cu +3% din fiecare trofeu');
  ok(await ev(p, () => { S.buffs = []; const a = rate(); S.buffs.push({ k: 'prod', m: 3, end: now() + 5000, src: 'od' }); const r = rate() / a; S.buffs = []; return Math.abs(r - 3) < 1e-9; }), 'bonusurile temporare înmulțesc producția');
  ok(await ev(p, () => { S.seed = 42; const a = [rnd(), rnd()]; S.seed = 42; const b2 = [rnd(), rnd()]; return a.join() === b2.join(); }), 'RNG determinist');
  ok(await ev(p, () => { let par = 0, gift = 0, tp = 0; for (let i = 0; i < 60; i++) { S.buffs = []; spawnAir(); const r = catchAir(); if (r.k === 'parade') par++; else if (r.k === 'coins') gift++; else if (r.k === 'taps') tp++; } return par > 5 && gift > 5 && tp > 3; }), 'dirijabilul dă monede, paradă ×3 sau vânt norocos (insula 1)');

  // 4. campania: capitolul 1 → pod
  ok(await ev(p, () => { S.buffs = []; S.coins = 0; S.life = 0; S.own = BLD.map(() => 0); S.st.ups = 0; S.st.air = 0; S.obj = [0, 0, 0, 0, 0, 0]; S.isl = 0; checkObj(); return S.obj[0] === 0 && !canBridge(); }), 'fără progres obiectivele nu sunt bifate');
  ok(await ev(p, () => { S.own[0] = 10; S.own[1] = 10; S.life = 5000; S.st.ups = 1; S.st.air = 1; S.own[2] = 10; checkObj(); return chObjDone(0) && !canBridge(); }), 'obiectivele capitolului 1 se bifează; podul cere monede');
  await ev(p, () => { S.coins = 3e4; }); await p.click('#tabs [data-tab=camp]'); await p.waitForTimeout(350);
  await p.click('[data-a=br]'); await p.waitForTimeout(250);
  ok(await ev(p, () => S.isl === 1 && has(S.skins, 'meadow') && S.bp >= 3 && bldOpen(3)), 'butonul Construiește → insula 2, culoare de tren, 3 planuri, clădiri noi');
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('Tamsin'), 'apare povestea capitolului 2');
  await closeModals(p);
  ok(await ev(p, () => { S.buffs = []; const g1 = globalM(); S.isl = 0; const g0 = globalM(); S.isl = 1; return Math.abs(g1 / g0 - 1.25) < 1e-9; }), 'fiecare pod construit dă toată producția ×1.25');
  ok(await p.isVisible('#tabs [data-tab=con]') && await p.isVisible('#tabs [data-tab=work]'), 'apar filele Contracte și Atelier');

  // 5. contracte
  ok(await ev(p, () => { S.cons = []; S.next.con = 0; conTick(); conTick(); return S.cons.length === 2; }), 'contractele apar pe panou');
  ok(await ev(p, () => { S.cons = [{ t: 'taps', n: 5, p: 0, end: now() + 60000, dur: 60, bp: 1, c: 100 }]; const bp = S.bp, c = S.st.con; for (let i = 0; i < 5; i++) tap(); return S.cons.length === 0 && S.st.con === c + 1 && S.bp === bp + Math.round(1 * conReward(null)); }), 'contractul de atingeri se îndeplinește singur și dă plan + monede');
  ok(await ev(p, () => { S.cons = [{ t: 'earn', n: 1e12, p: 0, end: now() - 1, dur: 60, bp: 0, c: 1 }]; S.next.con = now() + 1e6; conTick(); return S.cons.length === 0; }), 'contractul expirat dispare');
  await p.click('#tabs [data-tab=con]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes('Contractele'), 'fila Contracte se afișează');

  // 6. atelier
  ok(await ev(p, () => { S.bp = 10; S.res = []; const t0 = tapPower(); buyRes('wheels'); return has(S.res, 'wheels') && S.bp === 8 && Math.abs(tapPower() / t0 - 2) < 1e-6; }), 'cercetarea Roți mai bune costă 2 📐 și dublează atingerea');
  ok(await ev(p, () => { S.bp = 0; return !buyRes('smelt'); }), 'fără planuri nu cercetezi');

  // 7. vreme și negustor (insula 3)
  ok(await ev(p, () => { S.story = 9; S.isl = 2; S.ore = 1e6; S.bp = 0; spawnWx('storm'); const k = wxStormCost(); const o = S.ore; wxChoose(0); return S.bp === 1 && Math.abs(o - S.ore - k) < 1e-6 && !S.wx && S.st.wx >= 1; }), 'furtună: asiguri liniile cu minereu → +1 plan');
  ok(await ev(p, () => { S.buffs = []; spawnWx('storm'); wxChoose(1); return Math.abs(buffM('prod') - 0.5) < 1e-9; }), 'furtună lăsată să treacă → producție ×0.5');
  ok(await ev(p, () => { S.buffs = []; S.res.push('station'); spawnWx('storm'); wxChoose(1); return Math.abs(buffM('prod') - 0.75) < 1e-9; }), 'Stația meteo înjumătățește pagubele');
  ok(await ev(p, () => { S.buffs = []; spawnWx('aurora'); wxChoose(1); return buffM('prod') === 4; }), 'aurora: spectacol de lumini (×4 cu Stația meteo)');
  ok(await ev(p, () => { S.buffs = []; spawnWx('storm'); S.wx.end = now() - 1; tick(0.6); return !S.wx && buffM('prod') < 1; }), 'furtuna neatinsă trece singură, cu pagube');
  await ev(p, () => { S.buffs = []; spawnWx('fog'); }); await p.waitForTimeout(400);
  ok(await p.isVisible('#banner.on') && (await p.textContent('#banner')).includes('Ceață'), 'bannerul meteo apare peste scenă');
  await p.click('#banner [data-a=wx]'); await p.waitForTimeout(300);
  ok(await ev(p, () => !S.wx && buffM('tap') === 5) && !(await p.isVisible('#banner.on')), 'clic în banner → ceață: atingeri ×5');
  ok(await ev(p, () => { S.buffs = []; S.coins = 1e9; S.ore = 1e9; S.bp = 5; spawnMerch(); const m = S.merch; const i = m.offers.findIndex(o => !o.give.bp); const g = m.offers[i]; const before = { c: S.coins, ore: S.ore, bp: S.bp }; const r = trade(i); const r2 = trade(i); return r && !r2 && S.st.trade >= 1 && (S.coins !== before.c || S.ore !== before.ore || S.bp !== before.bp); }), 'negustorul: schimb o singură dată pe ofertă');
  await p.waitForTimeout(300); ok((await p.textContent('#banner')).includes('Negustor'), 'bannerul negustorului apare');
  await ev(p, () => { S.merch = null; });

  // 8. charta (prestigiu)
  ok(await ev(p, () => { S.isl = 2; S.total = 1e12; return !canCharter(); }), 'charta e blocată înainte de capitolul 4');
  ok(await ev(p, () => { S.isl = 3; S.total = 5e9; return !canCharter() && sealsFor(1e10) === 1 && sealsFor(32e10) === 2 && sealsFor(1e15) === 10; }), 'sigilii = (monede în chartă / 10 mld)^0.2');
  await ev(p, () => { S.total = 3.2e11; S.coins = 1e11; S.own[0] = 50; S.res = ['wheels']; S.seals = 0; S.sealsEarned = 0; S.st.charter = 0; });
  await p.click('#tabs [data-tab=charter]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=ch]'); await p.waitForTimeout(150); await p.click('#mbox [data-m=yes]'); await p.waitForTimeout(200);
  ok(await ev(p, () => S.seals === 2 && S.sealsEarned === 2 && S.coins === 0 && S.own.every(x => x === 0) && S.isl === 3 && has(S.res, 'wheels') && S.st.charter === 1), 'Reînnoiește charta: +2 sigilii, resetează clădirile, păstrează insulele și cercetarea');
  ok(await ev(p, () => !buySeal('hands') && buySeal('growth') && S.seals === 1 && buySeal('hands') === false), 'avantajele se cumpără în ordine, cu sigilii');
  ok(await ev(p, () => { S.own[0] = 1; S.buffs = []; const r2 = rate(); S.sealsEarned = 0; const r0 = rate(); S.sealsEarned = 2; return Math.abs(r2 / r0 - 1.06) < 1e-9; }), 'sigiliile dau +3% producție fiecare');

  // 9. abilități
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; const a = rate(); useAbil('od'); return Math.abs(rate() / a - 3) < 1e-9 && !abilReady('od') && S.st.abil >= 1; }), 'Supraturația: producție ×3 și reîncărcare');
  ok(await ev(p, () => !abilOpen(ABIL[1]) && !useAbil('ex')), 'Cursa expres e blocată până la capitolul 5');
  await p.waitForTimeout(300); ok(await p.isVisible('#abils button'), 'butonul abilității apare pe scenă');

  // 10. expediții
  ok(await ev(p, () => { S.isl = 4; S.exps = [null, null, null]; S.own[0] = 100; return sendExp(0, 'short') && !sendExp(0, 'long') && !collectExp(0); }), 'expediția pleacă și nu se poate lua înainte de timp');
  ok(await ev(p, () => { S.exps[0].end = now() - 1; const bp = S.bp, e = S.st.exp; const x = collectExp(0); return !!x && S.bp === bp + x.bp && S.st.exp === e + 1 && !S.exps[0]; }), 'la întoarcere dă monede, minereu și planuri');
  ok(await ev(p, () => { S.cd = {}; S.coins = 0; useAbil('ex'); return S.coins > 0; }) && await ev(p, () => { S.cd = {}; S.buffs = []; useAbil('gust'); const t0 = S.st.taps, c0 = S.coins; for (let i = 0; i < 10; i++) tick(0.1); return S.st.taps === t0 && S.coins > c0; }), 'Cursă expres dă monede; Rafala atinge automat');
  await p.click('#tabs [data-tab=exp]'); await p.waitForTimeout(300); ok((await p.$$('#list [data-a=ex]')).length >= 6, 'fila Expediții are 3 dirijabile cu 3 durate');

  // 11. festivaluri de sezon
  ok(await ev(p, () => { const d = (y, m, dd) => new Date(y, m - 1, dd, 12).getTime(); const a = seasonAt(d(2026, 12, 1)), b2 = seasonAt(d(2027, 1, 15)), c = seasonAt(d(2027, 1, 16)), e = seasonAt(d(2027, 3, 20)), f = seasonAt(d(2026, 11, 5)), g = seasonAt(d(2026, 7, 31)); return a.s.id === 'frost' && a.key === 'frost-2026' && b2.key === 'frost-2026' && c === null && e.s.id === 'bloom' && f.s.id === 'harvest' && g.s.id === 'kite'; }), 'calendarul festivalurilor: Ger 1.12–15.1, Flori, Zmeie, Recoltă');
  ok(await ev(p, () => { CLOCK.forceSeason = 'frost'; S.ev = null; evSync(); const c0 = S.ev.tot; spawnSnow(); const g = catchSnow(); return g >= 1 && g <= 3 && S.ev.tot === c0 + g; }), 'trenul de festival dă 1–3 Lumini de ger');
  ok(await ev(p, () => { S.ev.tot = 30; return trackReady(0) && !trackReady(1) && !claimTrack(1) && !!claimTrack(0) && !!claimTrack(1) && has(S.skins, 'frost0'); }), 'recompensele festivalului se iau în ordine (culoare Ninsoare la 25)');
  ok(await ev(p, () => { S.ev.tot = 2000; let k = 0; while (claimTrack(S.ev.claimed)) k++; const bp = S.bp; const r = claimBonus(); return S.ev.claimed === 10 && r && S.bp === bp + 1 && has(S.skins, 'frost2') && S.relic > 0.14; }), 'toată pista + cufărul bonus, relicve permanente');
  await p.click('#tabs [data-tab=event]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes('Festivalul Luminilor de Ger'), 'fila Festival afișează evenimentul');
  ok(await ev(p, () => { CLOCK.forceSeason = null; return true; }), 'festival dezactivat pentru restul testelor');

  // 12. zilnic + săptămânal
  ok(await ev(p, () => { S.day = null; daySync(); const s1 = S.day.streak; CLOCK.skew = 864e5; daySync(); const s2 = S.day.streak; CLOCK.skew = 864e5 * 4; daySync(); const s3 = S.day.streak; CLOCK.skew = 0; S.day = null; daySync(); return s1 === 1 && s2 === 2 && s3 === 1 && S.day.ch.length === 3; }), 'seria zilnică: +1 a doua zi, se resetează după pauză; 3 provocări');
  ok(await ev(p, () => { const bp = S.bp; const r = claimLogin(); return r && !claimLogin() && (S.bp >= bp); }), 'recompensa zilei se ia o singură dată');
  ok(await ev(p, () => { const d = S.day.ch[0]; d.p = d.n; d.done = 1; const bp = S.bp; return claimDaily(0) && S.bp === bp + 2 && !claimDaily(0); }), 'provocarea zilnică dă 2 planuri, o dată');
  ok(await ev(p, () => { const ids = new Set(); for (let w = 0; w < 8; w++) { CLOCK.skew = w * 7 * 864e5; ids.add(weekly().id); } CLOCK.skew = 0; return ids.size === 4; }), 'bonusul săptămânal se rotește prin 4 variante');

  // 13. trofee
  ok(await ev(p, () => { S.ach = []; S.ach_n = 0; S.st.taps = 1000; checkAch(); return has(S.ach, 7) && has(S.ach, 8) && S.ach_n === S.ach.length; }), 'trofee pentru 100 și 1000 de atingeri');
  await p.click('#tabs [data-tab=more]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 36 && (await p.$$('#list .stat')).length >= 10, 'fila Altele: 36 de trofee și statistici');

  // 14. toate filele, toate capitolele, fără erori
  const tabsOk = await ev(p, async () => { const out = []; for (const isl of [0, 1, 2, 3, 4, 5]) { S.isl = isl; for (const tb of TABS) if (!tb.show || tb.show()) { setTab(tb.id); out.push(document.getElementById('list').children.length > 0); } } S.won = 1; setTab('camp'); out.push(document.getElementById('list').textContent.length > 50); S.won = 0; return out.every(Boolean); });
  ok(tabsOk, 'toate filele se afișează pe toate cele 6 insule și după final');
  ok(await ev(p, () => { S.isl = 5; S.obj[5] = 15; S.sky = 0; S.coins = 1e30; for (let i = 0; i < 5; i++) buildBridge(); return S.won === 1 && S.sky === 5 && has(S.skins, 'starlit'); }), 'Podul Cerului în 5 etape → finalul campaniei');
  await p.waitForTimeout(400); ok((await p.textContent('#mbox')).includes('Podul Cerului'), 'apare fereastra de final');
  await closeModals(p);
  ok(await ev(p, () => { S.life = 1e25; return frontier() === 4; }), 'după final: ranguri de Frontieră (+25% la fiecare ×10)');
  ok(await ev(p, () => fmt(999) === '999' && fmt(1234) === '1.23K' && fmt(5.5e6) === '5.50M' && fmt(1e15) === '1.00Qa' && fmt(2.5) === '2.5'), 'formatul numerelor (K, M, Qa)');
  ok(await ev(p, () => { S.opts.sci = 1; const r = fmt(1.5e9) === '1.50e9'; S.opts.sci = 0; return r; }), 'setarea numere științifice');
  ok(await ev(p, () => document.documentElement.scrollWidth <= innerWidth + 1), 'fără derulare orizontală pe telefon');

  // 15. salvare + offline
  await ev(p, () => { S.coins = 777; save(); });
  const st = await ev(p, () => JSON.parse(localStorage.getItem(SAVE_KEY)));
  ok(st.coins === 777 && st.v === '1.0' && st.isl === 5, 'progresul se salvează în localStorage');
  ok(await ev(p, () => { const d = deserialize(JSON.stringify({ own: [1], bu: [0], ach: [2], coins: 5 })); return d.own.length === 18 && d.bu.length === 18 && d.ach_n === 1 && d.st.taps === 0 && d.opts.sfx === 1; }), 'salvările vechi/incomplete se completează');
  ok(await ev(p, () => { try { deserialize('{"a":1}'); return false; } catch (e) { return true; } }), 'salvare invalidă respinsă');
  ok(await p.errs.length === 0, 'fără erori în consolă (' + p.errs.join(' | ') + ')');
  await p.context().close();

  const off = { v: '1.0', lang: 'en', last: Date.now() - 2 * 3600 * 1000, own: [20, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bu: Array(18).fill(0), ach: [], coins: 0, tut: 4, story: 0, isl: 0, opts: { sfx: 0, mus: 0, vol: 0.5, sci: 0, motion: 1 } };
  const p2 = await fresh(b, 'en-US', undefined, off);
  const r2 = await ev(p2, () => rate());
  ok((await p2.textContent('#bPlay')) === 'Continue' && await p2.isVisible('#bNew'), 'cu salvare: „Continue” și „New game”');
  await p2.click('#bPlay'); await p2.waitForTimeout(300);
  ok((await p2.textContent('#mbox')).includes('Welcome back') && (await p2.textContent('#mbox')).includes('2h'), 'la revenire după 2 ore apare „Welcome back”');
  ok(await ev(p2, r => S.coins > r * 7200 * 0.49 && S.coins < r * 7200 * 0.52 && S.st.away === 1, r2), 'câștig offline = 50% din producție pentru 2 ore');
  ok(await ev(p2, () => { const c = S.coins; const r = applyOffline(48 * 3600); return Math.abs(r.eff - 4 * 3600) < 1; }), 'offline limitat la 4 ore fără cercetări');
  await closeModals(p2);
  ok(await ev(p2, () => !!S.day && S.day.login === 0 && S.day.streak === 1), 'recompensa zilei apare într-o fereastră și se ia cu un clic');
  // setări
  await p2.click('#bSet'); await p2.waitForTimeout(200);
  ok(await p2.isVisible('#mbox [data-m=sfx]') && await p2.isVisible('#vol'), 'fereastra de setări');
  await p2.click('#mbox [data-m=sci]'); ok(await ev(p2, () => S.opts.sci === 1), 'comutatorul numere științifice');
  await p2.click('#mbox [data-m=export]'); await p2.waitForTimeout(200);
  const code = await p2.inputValue('#ioT'); ok(await ev(p2, c => { const d = deserialize(decodeURIComponent(escape(atob(c)))); return d.own[0] === 20; }, code), 'exportul produce un cod de salvare valid');
  await p2.click('#mbox [data-m=close]');
  ok(p2.errs.length === 0, 'fără erori în consolă la revenire (' + p2.errs.join(' | ') + ')');
  await p2.context().close();

  // 16. desktop
  const p3 = await fresh(b, 'ru-RU', { width: 1280, height: 720 });
  await p3.click('#bPlay'); await closeModals(p3);
  const lay = await ev(p3, () => { const a = document.getElementById('scene').getBoundingClientRect(), b2 = document.getElementById('panel').getBoundingClientRect(); return a.right <= b2.left + 1 && b2.width >= 400 && a.height > 600; });
  ok(lay, 'desktop: scena în stânga, panoul în dreapta');
  ok((await p3.textContent('#tabs')).includes('Здания'), 'desktop în rusă');
  ok(p3.errs.length === 0, 'fără erori pe desktop');
  await p3.context().close();
  await b.close();

  // 17. echilibru: simulare jucător ocazional + activ
  const { run } = require('../tools/sim.js');
  const c = run('casual', 30); const ord = Object.keys(c.chT);
  ok(c.won === 1, 'simulare: jucătorul ocazional (25 min la 4 ore) termină campania (' + c.log.slice(-1)[0] + ')');
  const days = c.chT.end / 86400; ok(days > 5 && days < 20, 'campania durează între 5 și 20 de zile pentru jucătorul ocazional (' + days.toFixed(1) + ' zile)');
  ok(c.chT['0'] < 1800, 'primul pod în mai puțin de 30 de minute (' + Math.round(c.chT['0'] / 60) + ' min)');
  ok(ord.indexOf('0') < ord.indexOf('1') && ord.indexOf('1') < ord.indexOf('2') && ord.indexOf('3') < ord.indexOf('4'), 'capitolele se termină în ordine');
  const a = run('active', 10);
  ok(a.won === 1 && a.chT.end > 24 * 3600, 'jucătorul activ non-stop are nevoie de peste o zi (' + (a.chT.end / 3600).toFixed(1) + ' h)');

  console.log(`\n${n - fails}/${n} teste trecute`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
