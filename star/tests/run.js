// Teste automate Starhaven Colony: node star/tests/run.js  (necesită playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
let fails = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function fresh(b, locale = 'ro-RO', vp = { width: 390, height: 844 }, store) {
  const ctx = await b.newContext({ viewport: vp, locale }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  if (store) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', 1); } }, ['starhaven-colony-v1', JSON.stringify(store)]);
  await p.goto(URL); await p.waitForTimeout(250); return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
async function closeModals(p) { for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(120); } }

(async () => {
  // 0. fișierul construit e la zi cu sursele (kit/ + star/src/)
  const before = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  cp.execSync('node ' + path.join(ROOT, '..', 'kit', 'build.js') + ' star', { cwd: path.join(ROOT, '..') });
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === before, 'index.html este construit din kit/ + star/src/ (node kit/build.js star)');

  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  // 1. meniu, limbi, texte
  let p = await fresh(b);
  ok(await ev(p, () => VERSION === '1.0' && document.title === 'Starhaven Colony'), 'VERSION 1.0 și titlul paginii');
  ok(await p.isVisible('#menu') && (await p.textContent('#bPlay')) === 'Joacă', 'meniul apare în română după limba browserului');
  ok(!(await p.isVisible('#bNew')), 'fără salvare nu apare „Joc nou”');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Играть', 'limba trece în rusă');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Play' && (await p.textContent('#mSub')).includes('planets'), 'apoi în engleză');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Joacă', 'și înapoi în română');
  ok(await ev(p, () => {
    const same = (a, b) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return true; };
    return ['ro', 'ru'].every(l => same(TX.en, TX[l]));
  }), 'i18n: RO/EN/RU au exact aceleași texte (structură identică)');
  ok(await ev(p, () => { const T = TX.en; return T.bld.length === BLD.length && T.gup.length === GUP.length && T.resN.length === RES.length && T.perkN.length === PERK.length && T.achN.length === ACH.length && T.skinN.length === SKINS.length && T.story.length === CH.length && T.pl.length === CH.length && Object.keys(T.achD).every(k => ACH.some(a => a[0] === k)) && ACH.every(a => T.achD[a[0]]) && SEASONS.every(s => T.sea[s.id]) && WEEKLY.every(w => T.weekN[w.id]) && DAILY.every(d => T.dch[d[0]]) && SECTOR_T.every(x => T.secT[x]) && CH.every(c => c.o.every(o => T.obj[o[0]])); }), 'texte pentru module, îmbunătățiri, cercetări, avantaje, trofee, stiluri, capitole, sectoare, obiective, festivaluri');
  ok(await ev(p, () => BLD.length === 15 && GUP.length === 18 && RES.length === 12 && PERK.length === 12 && ACH.length === 35 && CH.length === 5 && SKINS.length === 18 && SECTORS.flat().length === 30), 'conținut: 15 module, 18 îmbunătățiri, 12 cercetări, 12 avantaje, 35 trofee, 5 planete, 30 sectoare, 18 stiluri');

  // 2. poveste + tutorial cu acțiuni reale
  await p.click('#bPlay'); await p.waitForTimeout(250);
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('ORRIN'), 'la start apare povestea capitolului 1 (ORRIN)');
  await p.click('#mbox [data-m=close]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.story === 0) && (await p.textContent('#tip')).includes('1/4'), 'povestea e citită; tutorial pas 1');
  const box = await p.locator('#sc').boundingBox();
  for (let i = 0; i < 16; i++) await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  ok(await ev(p, () => S.st.taps === 16 && S.cr >= 15 && S.tut === 1), '16 atingeri reale pe scenă → credite, pasul 2');
  await p.waitForTimeout(300);
  ok(await p.isVisible('[data-k=b0] button.hl'), 'pasul 2 evidențiază Panoul solar');
  await p.click('[data-k=b0] button');
  ok(await ev(p, () => S.own[0] === 1 && S.tut === 2), 'clic pe listă construiește un Panou solar → pasul 3');
  await p.waitForTimeout(300); await p.click('#tabs [data-tab=camp].hl');
  ok(await ev(p, () => S.tut === 3) && (await p.$$('#list .obj')).length === 5, 'fila Campanie arată 5 obiective pe Luna Cinder');
  await p.waitForFunction(() => !!LIVE.comet, null, { timeout: 8000 }); await p.waitForTimeout(1500);
  const cp1 = await ev(p, () => { const a = cometPos(); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(cp1.x, cp1.y);
  ok(await ev(p, () => S.tut === 4 && S.st.comet === 1 && !LIVE.comet) && !(await p.isVisible('#tip')), 'clic real pe cometa aurie → tutorial terminat');

  // 3. economie
  ok(await ev(p, () => Math.abs(costOf(0, 1) / costOf(0, 0) - 1.15) < 1e-12 && Math.abs(costN(0, 0, 10) - [...Array(10)].reduce((a, _, i) => a + costOf(0, i), 0)) < 1e-6), 'cost ×1.15 pe bucată; ×10 = suma costurilor');
  ok(await ev(p, () => { const m = maxBuy(1, 3, 5000); return costN(1, 3, m) <= 5000 && costN(1, 3, m + 1) > 5000; }), '„Max” construiește exact cât îți permiți');
  ok(await ev(p, () => !bldOpen(3) && buyBld(3, 1) === 0 && bldOpen(2)), 'modulele de pe Glacius sunt blocate până la poartă');
  ok(await ev(p, () => { S.cr = 1e6; S.own[0] = 10; S.bu[0] = 0; const r0 = bldRate(0); buyUp(0); return S.bu[0] === 1 && Math.abs(bldRate(0) / r0 - 2) < 1e-9; }), 'îmbunătățirea apare la 10 module și dublează modulul');
  ok(await ev(p, () => { S.ach = []; S.gup = []; S.buffs = []; const t0 = tapPower(); S.gup.push('gloves'); return Math.abs(tapPower() / t0 - 2) < 1e-9; }), 'Mănușile aderente dublează atingerea');
  ok(await ev(p, () => { S.ach = [0, 1, 2]; S.own = BLD.map(() => 0); S.own[0] = 10; S.bu = BLD.map(() => 0); S.gup = []; return Math.abs(rate() - 10 * 0.15 * 1.09) < 1e-9; }), 'producție: 10 panouri × 0.15 cu +3% din fiecare trofeu');
  ok(await ev(p, () => { let b = 0, c = 0, tp = 0; for (let i = 0; i < 60; i++) { S.buffs = []; spawnComet(); const r = catchComet(); if (r.k === 'boost') b++; else if (r.k === 'cr') c++; else if (r.k === 'taps') tp++; } return b > 5 && c > 5 && tp > 3; }), 'cometa dă credite, producție ×3 sau atingeri ×7');

  // 4. capitolul 1 → poarta spre Glacius
  ok(await ev(p, () => { S.buffs = []; S.life = 0; S.own = BLD.map(() => 0); S.st.ups = 0; S.st.comet = 0; S.obj = [0, 0, 0, 0, 0]; checkObj(); return S.obj[0] === 0 && !canGate(); }), 'fără progres obiectivele nu sunt bifate');
  ok(await ev(p, () => { S.own[0] = 10; S.own[1] = 10; S.own[2] = 10; S.life = 5000; S.st.ups = 1; S.st.comet = 1; checkObj(); S.cr = 0; return chObjDone(0) && !canGate(); }), 'obiectivele se bifează; poarta cere credite');
  await ev(p, () => { S.cr = 3e4; }); await p.click('#tabs [data-tab=camp]'); await p.waitForTimeout(350);
  await p.click('[data-a=gate]'); await p.waitForTimeout(250);
  ok(await ev(p, () => S.ch === 1 && has(S.skins, 'cinder') && S.data >= 5 && bldOpen(3)), 'butonul Construiește → Glacius, stil nou de navă, 💾 5, module noi');
  ok((await p.textContent('#mbox')).includes('Bram'), 'apare povestea capitolului 2 (Bram)');
  await closeModals(p);
  ok(await p.isVisible('#tabs [data-tab=crew]') && await p.isVisible('#tabs [data-tab=fleet]') && await p.isVisible('#tabs [data-tab=lab]'), 'apar filele Echipaj, Flotă și Laborator');

  // 5. lanțul minereu → aliaj
  ok(await ev(p, () => { S.ore = 0; S.alloy = 0; S.own = BLD.map(() => 0); S.own[4] = 2; smeltStep(1); return S.smeltEff === 0 && S.alloy === 0; }), 'topitoria fără minereu stă (eficiență 0%)');
  ok(await ev(p, () => { S.ore = 0; S.own[1] = 10; S.own[4] = 2; S.crew.mine = 0; S.gup = []; S.res = []; S.perk = []; smeltStep(1); return Math.abs(S.smeltEff - 0.5) < 1e-9 && Math.abs(S.alloy - 1) < 1e-9; }), 'jumătate din minereul necesar → topitoria merge la 50% (1 aliaj/s din 2)');
  ok(await ev(p, () => { S.own[3] = 5; S.ore = 0; smeltStep(1); return S.smeltEff === 1 && S.ore > 0; }), 'cu destul minereu, topitoria merge la 100% și surplusul rămâne în depozit');
  await ev(p, () => { S.own[3] = 0; S.ore = 0; smeltStep(1); setTab('main'); }); await p.waitForTimeout(300);
  ok((await p.textContent('#list')).includes('lipsă de minereu'), 'lista arată avertismentul când topitoriile duc lipsă de minereu');

  // 6. echipaj
  ok(await ev(p, () => { S.crew = { n: 0, free: 0, mine: 0, eng: 0, lab: 0, hangar: 0 }; S.cr = 1e6; return crewCap() === 4 && hireCrew() && S.crew.eng === 1 && crewIdle() === 0; }), 'angajezi un membru (începe la Inginerie); 4 locuri pe Glacius');
  ok(await ev(p, () => { S.buffs = []; S.own[0] = 10; const a = rate(); S.crew.eng = 0; const z = rate(); S.crew.eng = 1; return Math.abs(a / z - 1.1) < 1e-9; }), 'Inginerie: +10% credite pe membru');
  await p.click('#tabs [data-tab=crew]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=as][data-i="eng:-1"]'); await p.click('#list [data-a=as][data-i="mine:1"]');
  ok(await ev(p, () => S.crew.mine === 1 && S.crew.eng === 0 && Math.abs(oreM() / (gupM('ore') * resM('ore') * perkM('ore') * weekM('ore')) - 1.25) < 1e-9), 'butoanele −/+ mută membrul la Minerit: minereu +25%');
  ok(await ev(p, () => { const c = crewCost(); hireCrew(); return crewCost() / c === 8; }), 'fiecare angajare costă de 8 ori mai mult');

  // 7. flotă: sectoare, alegeri, patrule
  ok(await ev(p, () => { S.fleet = [null, null, null]; S.sec = SECTORS.map(r => r.map(() => 0)); return fleetN() === 1 && sendScout(0, 1, 4) && !sendScout(0, 1, 3) && S.sec[1][4] === 1 && !collectScout(0, 0); }), 'nava pleacă spre un sector și nu se întoarce înainte de timp');
  ok(await ev(p, () => !sendScout(0, 2, 0)), 'sectoarele planetelor nedescoperite sunt închise');
  await ev(p, () => { S.fleet[0].end = now() - 1; setTab('fleet'); }); await p.waitForTimeout(350);
  ok((await p.textContent('#list')).includes('Salvează'), 'sectorul 5 de pe Glacius e o navă abandonată: apar 2 alegeri');
  const crew0 = await ev(p, () => S.crew.n);
  await p.click('#list [data-a=fc][data-i="0:1"]'); await p.waitForTimeout(200);
  ok(await ev(p, c => S.crew.n === c + 1 && S.crew.free === 1 && S.sec[1][4] === 2 && S.st.scan === 1 && !S.fleet[0], crew0), 'clic pe „Salvează” → +1 membru gratuit, sector explorat');
  ok(await ev(p, () => { S.alloy = 0; sendScout(0, 1, 1); S.fleet[0].end = now() - 1; const r = collectScout(0, 1); const d = S.data; const r2 = collectScout(0, 0); return r === null && r2 && S.data > d && S.sec[1][1] === 2; }), 'pirați: fără aliaj nu poți lupta; îi plătești și primești date');
  ok(await ev(p, () => { S.relic = 0; sendScout(0, 1, 5); S.fleet[0].end = now() - 1; const r = collectScout(0, 0); return r.t === 'ruins' && Math.abs(S.relic - 0.05) < 1e-9; }), 'ruinele dau +5% la tot, pentru totdeauna');
  ok(await ev(p, () => { S.crew.hangar = 3; const d = secDur(1, 0); S.crew.hangar = 0; return Math.abs(d / secDur(1, 0) - 0.76) < 1e-9; }), 'Hangarul scurtează misiunile cu 8% pe membru');
  ok(await ev(p, () => !patrolOpen() && (S.res.push('hangar'), patrolOpen()) && sendPatrol(0, 'short') && (S.fleet[0].end = now() - 1, collectScout(0, 0).t === 'patrol') && S.st.patrol === 1), 'patrulele se deblochează din Laborator și aduc credite, aliaj, date');
  ok(await ev(p, () => { S.res.push('hull'); return fleetN() === 2; }), 'cercetarea A doua navă dă +1 navă');

  // 8. ploaie de meteoriți cu clic real
  await ev(p, () => { setTab('main'); startShower(); S.shower.next = now() + 1e9; LIVE.mets = [{ x: 0.5, t0: now() - 400000, dur: 999999, r: 1.2 }]; S.ore = 0; });
  await p.waitForTimeout(200);
  const mp = await ev(p, () => { const a = metPos(LIVE.mets[0]); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(mp.x, mp.y);
  ok(await ev(p, () => S.st.meteor === 1 && S.ore > 0 && LIVE.mets.length === 0), 'clic real pe meteorit → minereu');
  await ev(p, () => { S.shower = null; });

  // 9. laborator
  ok(await ev(p, () => { S.data = 10; S.res = []; const t0 = tapPower(); return buyRes('gloves2') && S.data === 0 && Math.abs(tapPower() / t0 - 3) < 1e-6 && !buyRes('drills'); }), 'cercetarea Mănuși de forță costă 💾 10 și triplează atingerea; fără date nu cercetezi');

  // 10. erupții solare și negustori (Verdant Reach)
  ok(await ev(p, () => { S.ch = 2; S.story = 9; S.alloy = 1e9; S.data = 0; S.own[4] = 5; spawnFlare(); const k = flareCost(); const a = S.alloy; flareChoose(0); return S.data === 1 && Math.abs(a - S.alloy - k) < 1e-6 && !S.flare && S.st.flare === 1; }), 'erupție: scuturi cu aliaj → +1 dată, producția neatinsă');
  ok(await ev(p, () => { S.buffs = []; spawnFlare(); flareChoose(1); return Math.abs(buffM('prod') - 0.5) < 1e-9 && S.data === 3; }), 'erupție lăsată să treacă → producție ×0.5 și +2 date');
  ok(await ev(p, () => { S.buffs = []; S.res.push('shield'); spawnFlare(); S.flare.end = now() - 1; tickGame(0.1); return !S.flare && Math.abs(buffM('prod') - 0.75) < 1e-9; }), 'erupția neatinsă trece singură; Scuturile solare reduc pierderea la 25%');
  await ev(p, () => { S.buffs = []; spawnFlare(); }); await p.waitForTimeout(400);
  ok(await p.isVisible('#banner.on') && (await p.textContent('#banner')).includes('Erupție'), 'bannerul erupției apare peste scenă');
  await p.click('#banner [data-a=fl][data-i="0"]'); await p.waitForTimeout(300);
  ok(await ev(p, () => !S.flare) && !(await p.isVisible('#banner.on')), 'clic în banner pe Scuturi → erupția se termină');
  ok(await ev(p, () => { S.cr = 1e12; S.alloy = 1e12; S.data = 50; S.ore = 1e9; spawnTrader(); const r = trade(0); return r && !trade(0) && S.st.trade === 1; }), 'negustorul extraterestru: fiecare ofertă se folosește o dată');
  await p.waitForTimeout(300); ok((await p.textContent('#banner')).includes('Negustor'), 'bannerul negustorului apare');
  await ev(p, () => { S.trader = null; });

  // 11. nava-colonie (prestigiu)
  ok(await ev(p, () => { S.total = 1e13; return !canLaunch(); }), 'lansarea e blocată înainte de Gigantul Tempest');
  ok(await ev(p, () => { S.ch = 3; S.total = 5e9; return !canLaunch() && dmFor(1e10) === 1 && dmFor(32e10) === 2 && dmFor(1e15) === 10; }), 'materie întunecată = (credite de la lansare / 10 mld)^0.2');
  await ev(p, () => { S.total = 3.2e11; S.cr = 1e11; S.own[0] = 50; S.res = ['gloves2']; S.dm = 0; S.dmEarned = 0; S.st.launch = 0; S.crew.n = 6; });
  await p.click('#tabs [data-tab=launch]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=la]'); await p.waitForTimeout(150); await p.click('#mbox [data-m=yes]'); await p.waitForTimeout(200);
  ok(await ev(p, () => S.dm === 2 && S.dmEarned === 2 && S.cr === 0 && S.own.every(x => x === 0) && S.ch === 3 && has(S.res, 'gloves2') && S.crew.n === 6 && S.st.launch === 1), 'Lansează: +2 materie, modulele de la zero, planetele, cercetarea și echipajul rămân');
  ok(await ev(p, () => !buyPerk('hands') && buyPerk('momentum') && S.dm === 1 && !buyPerk('hands')), 'avantajele se cumpără în ordine');
  ok(await ev(p, () => { S.own[0] = 1; S.buffs = []; const r2 = rate(); S.dmEarned = 0; const r0 = rate(); S.dmEarned = 2; return Math.abs(r2 / r0 - 1.08) < 1e-9; }), 'materia întunecată dă +4% la tot fiecare');

  // 12. abilități
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; const a = rate(); useAbil('oc'); return Math.abs(rate() / a - 3) < 1e-9 && !abilReady('oc') && S.st.abil >= 1; }), 'Supraturația: producție ×3 și reîncărcare');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; useAbil('drone'); const t0 = S.st.taps, c0 = S.cr; for (let i = 0; i < 10; i++) tickGame(0.1); return S.st.taps === t0 && S.cr > c0; }), 'Roiul de drone atinge automat');
  ok(await ev(p, () => { S.cd = {}; S.cr = 0; useAbil('warp'); return S.cr > 0; }), 'Pulsul warp dă credite pe loc');
  await p.waitForTimeout(300); ok((await p.$$('#abils button')).length === 3, 'cele 3 butoane de abilități apar pe scenă');

  // 13. festival + zilnic + săptămânal
  ok(await ev(p, () => { const d = (y, m, dd) => new Date(y, m - 1, dd, 12).getTime(); const a = seasonAt(d(2026, 12, 10)), b2 = seasonAt(d(2027, 1, 15)), c = seasonAt(d(2027, 1, 16)); return a.s.id === 'frost' && a.key === 'frost-2026' && b2.key === 'frost-2026' && c === null; }), 'festivalul de iarnă ține 1 decembrie – 15 ianuarie');
  ok(await ev(p, () => { CLOCK.forceSeason = 'frost'; S.ev = null; evSync(); spawnTok(); const g = catchTok(); return g >= 1 && g <= 3 && S.ev.tot === g; }), 'cristalul de zăpadă dă 1–3 puncte de festival');
  ok(await ev(p, () => { S.ev.tot = 30; return trackReady(0) && !claimTrack(1) && !!claimTrack(0) && !!claimTrack(1) && has(S.skins, 'frost0'); }), 'recompensele festivalului se iau în ordine (stilul Câmp de zăpadă la 25)');
  ok(await ev(p, () => { S.ev.tot = 2000; while (claimTrack(S.ev.claimed)); const d = S.data; return S.ev.claimed === 10 && claimBonus() && S.data === d + 4 && has(S.skins, 'frost2') && S.relic > 0.14; }), 'toată pista + cufărul bonus');
  await p.click('#tabs [data-tab=event]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes('Solstițiului'), 'fila Evenimente arată festivalul de iarnă');
  await ev(p, () => { CLOCK.forceSeason = null; });
  ok(await ev(p, () => { S.day = null; daySync(); const s1 = S.day.streak; CLOCK.skew = 864e5; daySync(); const s2 = S.day.streak; CLOCK.skew = 864e5 * 4; daySync(); const s3 = S.day.streak; CLOCK.skew = 0; S.day = null; daySync(); return s1 === 1 && s2 === 2 && s3 === 1 && S.day.ch.length === 3; }), 'seria zilnică: +1 a doua zi, se resetează după pauză; 3 provocări');
  ok(await ev(p, () => { const r = claimLogin(); const d = S.day.ch[0]; d.p = d.n; d.done = 1; const x = S.data; return r && !claimLogin() && claimDaily(0) && S.data === x + 3 && !claimDaily(0); }), 'recompensa zilei și provocarea zilnică se iau o singură dată');
  ok(await ev(p, () => { const ids = new Set(); for (let w = 0; w < 8; w++) { CLOCK.skew = w * 7 * 864e5; ids.add(weekly().id); } CLOCK.skew = 0; return ids.size === 4; }), 'bonusul săptămânal se rotește prin 4 variante');
  ok(await ev(p, () => { S.ach = []; S.st.taps = 1000; checkAch(); return has(S.ach, 6) && has(S.ach, 7); }), 'trofee pentru 100 și 1000 de atingeri');
  await p.click('#tabs [data-tab=more]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 35 && (await p.$$('#list .stat')).length === 10, 'fila Mai mult: 35 de trofee și statistici');

  // 14. toate filele pe toate planetele, finalul
  ok(await ev(p, () => { const out = []; for (const ch of [0, 1, 2, 3, 4]) { S.ch = ch; for (const tb of TABS) if (!tb.show || tb.show()) { setTab(tb.id); out.push(document.getElementById('list').children.length > 0); } } return out.every(Boolean); }), 'toate filele se afișează pe toate cele 5 planete');
  ok(await ev(p, () => { S.ch = 4; S.obj[4] = 31; S.beacon = 0; S.cr = 1e30; S.alloy = 1e30; for (let i = 0; i < 4; i++) buildGate(); return S.won === 1 && S.beacon === 4 && has(S.skins, 'halo'); }), 'Farul Starhaven în 4 etape → finalul campaniei');
  await p.waitForTimeout(400); ok((await p.textContent('#mbox')).includes('Farul Starhaven'), 'apare fereastra de final');
  await closeModals(p);
  ok(await ev(p, () => { S.life = 1e25; setTab('camp'); return frontier() === 4 && document.getElementById('list').textContent.includes('Frontieră'); }), 'după final: ranguri de Frontieră');
  ok(await ev(p, () => fmt(999) === '999' && fmt(1234) === '1.23K' && fmt(5.5e6) === '5.50M' && fmt(1e15) === '1.00Qa'), 'formatul numerelor (K, M, Qa)');
  ok(await ev(p, () => document.documentElement.scrollWidth <= innerWidth + 1), 'fără derulare orizontală pe telefon');

  // 15. salvare
  await ev(p, () => { S.cr = 777; save(); });
  const st = await ev(p, () => JSON.parse(localStorage.getItem(SAVE_KEY)));
  ok(st.cr === 777 && st.game === 'starhaven' && st.ch === 4, 'progresul se salvează în localStorage');
  ok(await ev(p, () => { const d = deserialize(JSON.stringify({ game: 'starhaven', own: [1], bu: [0], ach: [2], crew: { n: 2 } })); return d.own.length === 15 && d.crew.n === 2 && d.crew.mine === 0 && d.st.taps === 0 && d.opts.sfx === 1; }), 'salvările incomplete se completează');
  ok(await ev(p, () => { try { deserialize('{"own":[1]}'); return false; } catch (e) { return true; } }), 'salvarea altui joc este respinsă');
  ok(p.errs.length === 0, 'fără erori în consolă (' + p.errs.join(' | ') + ')');
  await p.context().close();

  // 16. revenire după 2 ore (offline) + setări + export
  const off = { game: 'starhaven', v: '1.0', lang: 'en', last: Date.now() - 2 * 3600 * 1000, own: [20, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bu: Array(15).fill(0), ach: [], cr: 0, tut: 4, story: 0, ch: 0, opts: { sfx: 0, mus: 0, vol: 0.5, sci: 0, motion: 1 } };
  const p2 = await fresh(b, 'en-US', undefined, off);
  const r2 = await ev(p2, () => rate());
  ok((await p2.textContent('#bPlay')) === 'Continue' && await p2.isVisible('#bNew'), 'cu salvare: „Continue” și „New game”');
  await p2.click('#bPlay'); await p2.waitForTimeout(300);
  ok((await p2.textContent('#mbox')).includes('Welcome back') && (await p2.textContent('#mbox')).includes('2h'), 'la revenire după 2 ore apare „Welcome back”');
  ok(await ev(p2, r => S.cr > r * 7200 * 0.49 && S.cr < r * 7200 * 0.52 && S.st.away === 1, r2), 'câștig offline = 50% din producție pentru 2 ore');
  ok(await ev(p2, () => applyOffline(48 * 3600).cap === 4 * 3600), 'offline limitat la 4 ore fără cercetări');
  await closeModals(p2);
  ok(await ev(p2, () => !!S.day && S.day.login === 0), 'recompensa zilei apare într-o fereastră și se ia cu un clic');
  await p2.click('#bSet'); await p2.waitForTimeout(200);
  await p2.click('#mbox [data-m=sci]'); ok(await ev(p2, () => S.opts.sci === 1 && fmt(1.5e9) === '1.50e9'), 'setarea numere științifice');
  await p2.click('#mbox [data-m=export]'); await p2.waitForTimeout(200);
  const code = await p2.inputValue('#ioT'); ok(await ev(p2, c => deserialize(decodeURIComponent(escape(atob(c)))).own[0] === 20, code), 'exportul produce un cod de salvare valid');
  await p2.click('#mbox [data-m=close]');
  ok(p2.errs.length === 0, 'fără erori la revenire (' + p2.errs.join(' | ') + ')');
  await p2.context().close();

  // 17. desktop
  const p3 = await fresh(b, 'ru-RU', { width: 1280, height: 720 });
  await p3.click('#bPlay'); await closeModals(p3);
  ok(await ev(p3, () => { const a = document.getElementById('scene').getBoundingClientRect(), b2 = document.getElementById('panel').getBoundingClientRect(); return a.right <= b2.left + 1 && b2.width >= 400 && a.height > 600; }), 'desktop: scena în stânga, panoul în dreapta');
  ok((await p3.textContent('#tabs')).includes('Модули'), 'desktop în rusă');
  ok(p3.errs.length === 0, 'fără erori pe desktop');
  await p3.context().close();
  await b.close();

  // 18. echilibru: simulare jucător ocazional + activ
  const { run } = require('../tools/sim.js');
  const c = run('casual', 30); const ord = Object.keys(c.chT);
  ok(c.won === 1, 'simulare: jucătorul ocazional (25 min la 4 ore) termină campania (' + c.log.slice(-1)[0] + ')');
  const days = c.chT.end / 86400; ok(days > 5 && days < 20, 'campania durează între 5 și 20 de zile pentru jucătorul ocazional (' + days.toFixed(1) + ' zile)');
  ok(c.chT['0'] < 1800, 'prima poartă în mai puțin de 30 de minute (' + Math.round(c.chT['0'] / 60) + ' min)');
  ok(ord.indexOf('0') < ord.indexOf('1') && ord.indexOf('1') < ord.indexOf('2') && ord.indexOf('2') < ord.indexOf('3'), 'capitolele se termină în ordine');
  const a = run('active', 10);
  ok(a.won === 1 && a.chT.end > 24 * 3600, 'jucătorul activ non-stop are nevoie de peste o zi (' + (a.chT.end / 3600).toFixed(1) + ' h)');

  console.log(`\n${n - fails}/${n} teste trecute`); process.exit(fails ? 1 : 0);
})();
