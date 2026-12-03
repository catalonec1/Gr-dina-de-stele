// Teste automate Abyss Reef: node reef/tests/run.js  (necesită playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
let fails = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function fresh(b, locale = 'ro-RO', vp = { width: 390, height: 844 }, store) {
  const ctx = await b.newContext({ viewport: vp, locale }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  if (store) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', 1); } }, ['abyss-reef-v1', JSON.stringify(store)]);
  await p.goto(URL); await p.waitForTimeout(250); return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
async function closeModals(p) { for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(120); } }

(async () => {
  // 0. fișierul construit e la zi cu sursele
  const before = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  cp.execSync('node ' + path.join(ROOT, '..', 'kit', 'build.js') + ' reef', { cwd: path.join(ROOT, '..') });
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === before, 'index.html este construit din kit/ + reef/src/ (node kit/build.js reef)');

  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  // 1. meniu, limbi, texte
  let p = await fresh(b);
  ok(await ev(p, () => VERSION === '1.0' && document.title === 'Abyss Reef'), 'VERSION 1.0 și titlul paginii');
  ok(await p.isVisible('#menu') && (await p.textContent('#bPlay')) === 'Joacă', 'meniul apare în română după limba browserului');
  ok(!(await p.isVisible('#bNew')), 'fără salvare nu apare „Joc nou”');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Играть', 'limba trece în rusă');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Play' && (await p.textContent('#mSub')).includes('Leviathan'), 'apoi în engleză');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Joacă', 'și înapoi în română');
  ok(await ev(p, () => {
    const same = (a, b) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return true; };
    return ['ro', 'ru'].every(l => same(TX.en, TX[l]));
  }), 'i18n: RO/EN/RU au exact aceleași texte (structură identică)');
  ok(await ev(p, () => { const T = TX.en; return T.hab.length === HAB.length && T.gup.length === GUP.length && T.spN.length === SPECIES.length && T.perkN.length === PERK.length && T.achN.length === ACH.length && T.skinN.length === SKINS.length && T.story.length === CH.length && T.zn.length === CH.length && T.abil.length === ABIL.length && PART.every(x => T.partN[x.id]) && GUP.every(g => g.e[0] === 'z' || T.eff[g.e]) && Object.keys(T.achD).every(k => ACH.some(a => a[0] === k)) && ACH.every(a => T.achD[a[0]]) && SEASONS.every(s => T.sea[s.id]) && WEEKLY.every(w => T.weekN[w.id]) && DAILY.every(d => T.dch[d[0]]) && CH.every(c => c.o.every(o => T.obj[o[0]])); }), 'texte pentru habitate, îmbunătățiri, piese, 40 de specii, avantaje, trofee, stiluri, zone, obiective, festivaluri');
  ok(await ev(p, () => HAB.length === 15 && GUP.length === 16 && PART.length === 5 && SPECIES.length === 40 && PERK.length === 12 && ACH.length === 36 && CH.length === 5 && SKINS.length === 18), 'conținut: 15 habitate, 16 îmbunătățiri, 5 piese de submarin, 40 de specii, 12 avantaje, 36 de trofee, 5 zone, 18 stiluri');

  // 2. poveste + tutorial cu acțiuni reale
  await p.click('#bPlay'); await p.waitForTimeout(250);
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('Maren'), 'la start apare povestea zonei 1 (căpitanul Maren)');
  await p.click('#mbox [data-m=close]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.story === 0) && (await p.textContent('#tip')).includes('1/4'), 'povestea e citită; tutorial pas 1');
  const box = await p.locator('#sc').boundingBox();
  for (let i = 0; i < 10; i++) await p.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.5);
  ok(await ev(p, () => S.st.taps === 10 && S.c >= 15 && S.tut === 1), '10 atingeri reale pe apă → scoici, pasul 2');
  await p.waitForTimeout(300);
  ok(await p.isVisible('[data-k=b0] button.hl'), 'pasul 2 evidențiază Pajiștea de iarbă-de-mare');
  await p.click('[data-k=b0] button');
  ok(await ev(p, () => S.own[0] === 1 && S.tut === 2), 'clic pe listă plantează pajiștea → pasul 3');
  await p.waitForTimeout(300);
  ok(await ev(p, () => !!S.dive && S.st.dives === 1), 'submarinul pornește singur la prima scufundare');
  await p.waitForFunction(() => LIVE.cr.some(c => !c.done && !c.auto && now() - c.t0 > 900), null, { timeout: 9000 });
  ok((await p.textContent('#tip')).includes('3/4'), 'sfatul 3/4 apare când e o creatură de scanat');
  const cp1 = await ev(p, () => { const c = LIVE.cr.find(c => !c.done && !c.auto); const a = crPos(c); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(cp1.x, cp1.y);
  ok(await ev(p, () => S.tut === 3 && spCount() === 1 && S.st.scan === 1), 'clic real pe creatură → specia e descoperită, pasul 4');
  await p.waitForFunction(() => !!LIVE.whale, null, { timeout: 9000 }); await p.waitForTimeout(1800);
  const wp = await ev(p, () => { const a = whalePos(); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; });
  await p.mouse.click(wp.x, wp.y);
  ok(await ev(p, () => S.tut === 4 && S.st.whale === 1 && !LIVE.whale) && !(await p.isVisible('#tip')), 'clic real pe balenă → tutorial terminat');

  // 3. reciful și economia
  ok(await ev(p, () => Math.abs(costOf(0, 1) / costOf(0, 0) - 1.15) < 1e-12 && Math.abs(costN(0, 0, 10) - [...Array(10)].reduce((a, _, i) => a + costOf(0, i), 0)) < 1e-6), 'cost ×1.15 pe bucată; ×10 = suma costurilor');
  ok(await ev(p, () => { const m = maxBuy(1, 3, 5000); return costN(1, 3, m) <= 5000 && costN(1, 3, m + 1) > 5000; }), '„Max” cumpără exact cât îți permiți');
  ok(await ev(p, () => !habOpen(3) && buyHab(3, 1) === 0 && habOpen(2)), 'habitatele Pădurii de Alge sunt blocate până la stația de adâncime');
  ok(await ev(p, () => { S.buffs = []; S.own[0] = 24; const a = habM(0); S.own[0] = 25; return habM(0) / a === 2; }), 'la 25 de habitate producția lor se dublează');
  ok(await ev(p, () => { S.ach = []; S.gup = []; S.buffs = []; const t0 = tapPower(); S.c = 1e6; S.st.taps = Math.max(S.st.taps, 25); return buyGup('net') && Math.abs(tapPower() / t0 - 2) < 1e-9; }), 'Plasele fine dublează atingerea');
  ok(await ev(p, () => { let c = 0, bo = 0, pe = 0; for (let i = 0; i < 80; i++) { S.buffs = []; spawnWhale(); const r = catchWhale(); if (r.k === 'c') c++; else if (r.k === 'boost') bo++; else if (r.k === 'pearl') pe++; } return c > 5 && bo > 5 && pe > 3; }), 'balena dă scoici, producție ×3, perle sau atingeri ×7');

  // 4. scufundarea
  ok(await ev(p, () => { S.dive = null; S.part = { hull: 0, motor: 0, tank: 0, sonar: 0, lamp: 0 }; return maxDepth() === 50 && speed() === 3 && o2Sec() === 40; }), 'submarinul de start: 50 m, 3 m/s, 40 s de oxigen');
  ok(await ev(p, () => { S.part.hull = 4; return Math.abs(hullMax() - 50 * Math.pow(1.32, 4)) < 1e-9 && maxDepth() === ZONE_D[0]; }), 'adâncimea e limitată de carenă și de zona deblocată (60 m)');
  ok(await ev(p, () => { S.dive = null; S.next.dive = 0; const t = now(); startDive(); S.dive.t0 = t - 10000; return Math.abs(depthNow() - 30) < 0.5; }), 'coborâre: 3 m/s → 30 m după 10 s');
  ok(await ev(p, () => { S.dive.t0 = now() - 60000; return depthNow() === 60; }), 'submarinul se oprește la limita zonei');
  ok(await ev(p, () => { LIVE.bub = [{ x: 0.5, t0: now(), dur: 4500, v: 7 }]; const p0 = S.pearl; const v = tapBubble(0); return v === 7 && S.pearl === p0 + 7 && LIVE.bub.length === 0; }), 'atingerea unei bule dă perla întreagă');
  ok(await ev(p, () => { LIVE.bub = [{ x: 0.5, t0: now() - 5000, dur: 4500, v: 10 }]; const p0 = S.pearl; diveTick(now()); return Math.abs(S.pearl - p0 - 10 * autoPearl()) < 1e-9 && autoPearl() === 0.3; }), 'bulele scăpate: sonarul adună doar 30%');
  ok(await ev(p, () => { const d0 = S.st.dives; S.dive.end = now() - 1; diveTick(now()); return !S.dive && S.next.dive > now() && S.st.dives === d0; }), 'oxigenul se termină → submarinul urcă la suprafață');
  ok(await ev(p, () => { S.next.dive = now() - 1; diveTick(now()); return !!S.dive; }), 'după pauză pornește singur scufundarea următoare');
  ok(await ev(p, () => { const seen = new Set(); for (let i = 0; i < 300; i++) seen.add(pickSpecies(60)); return [...seen].every(i => SPECIES[i].d <= 62 && i < 8) && seen.size >= 6; }), 'la 60 m apar doar speciile Apelor Însorite care trăiesc până acolo');
  ok(await ev(p, () => { S.part.sonar = 12; S.gup = []; S.perk = []; return Math.abs(scanCh() - 0.95) < 1e-9 || Math.abs(scanCh() - 0.96) < 0.02; }), 'sonarul scanează automat (max 95%)');
  ok(await ev(p, () => { S.part.sonar = 0; LIVE.cr = []; S.dive.ns = 0; diveTick(now()); return LIVE.cr.length === 1 && !LIVE.cr[0].auto; }), 'creaturile apar în timpul scufundării');

  // 5. specii
  ok(await ev(p, () => { S.sp = SPECIES.map(() => 0); S.buffs = []; const m0 = spM(); scanSp(2); const m1 = spM(); for (let i = 0; i < 4; i++) scanSp(2); const m2 = spM(); for (let i = 0; i < 10; i++) scanSp(2); return m0 === 1 && Math.abs(m1 - 1.05) < 1e-9 && Math.abs(m2 - 1.1) < 1e-9 && Math.abs(spM() - 1.15) < 1e-9 && spLv(2) === 3; }), 'specie: descoperită +5%, argint la 5 scanări, aur la 15');
  ok(await ev(p, () => { for (let i = 0; i < 8; i++) if (!S.sp[i]) S.sp[i] = 1; return zoneDone(0) && Math.abs(spM() - (1 + 0.05 * 10) * 1.25) < 1e-9; }), 'zona completă dă ×1.25 la tot');
  await p.click('#tabs [data-tab=dex]'); await p.waitForTimeout(300);
  ok((await p.$$('#list .ach')).length === 8 && (await p.textContent('#list')).includes(await ev(p, () => L().spN[0])), 'fila Specii arată cele 8 specii ale zonei');

  // 6. piesele submarinului
  ok(await ev(p, () => { S.part.tank = 0; S.pearl = 8 + 16; return partCost('tank') === 8 && buyPart('tank') && partCost('tank') === 16 && buyPart('tank') && !buyPart('tank') && S.pearl === 0 && partLv('tank') === 2 && Math.abs(o2Sec() - 56) < 1e-9; }), 'piesele costă perle (×2 pe nivel); rezervorul dă +20% oxigen');
  ok(await ev(p, () => { S.part.lamp = 12; S.pearl = 1e9; return partCost('lamp') === null && !buyPart('lamp'); }), 'piesele se opresc la nivelul 12');
  await p.click('#tabs [data-tab=sub]'); await p.waitForTimeout(300); ok((await p.$$('#list [data-a=pt]')).length === 5, 'fila Submarin arată cele 5 piese');

  // 7. campania: zona 1 → zona 2
  ok(await ev(p, () => { S.obj = [0, 0, 0, 0, 0]; S.own = HAB.map(() => 0); S.sp = SPECIES.map(() => 0); S.st.dives = 0; S.st.whale = 0; checkObj(); return S.obj[0] === 0 && !canGate(); }), 'fără progres obiectivele nu sunt bifate');
  ok(await ev(p, () => { S.own[0] = 10; S.own[1] = 10; S.own[2] = 10; for (let i = 0; i < 4; i++) S.sp[i] = 1; S.st.dives = 3; S.st.whale = 1; const p0 = S.pearl; checkObj(); S.c = 0; return chObjDone(0) && !canGate() && S.pearl === p0 + 25; }), 'obiectivele se bifează (+5 perle fiecare); stația cere scoici și perle');
  await ev(p, () => { S.c = 3e4; S.pearl = 100; }); await p.click('#tabs [data-tab=camp]'); await p.waitForTimeout(350);
  await p.click('[data-a=gate]'); await p.waitForTimeout(250);
  ok(await ev(p, () => S.ch === 1 && has(S.skins, 'shallows') && habOpen(3) && zoneMax() === 140), 'butonul Construiește → Pădurea de Alge, culoare nouă, habitate noi, limită 140 m');
  ok((await p.textContent('#mbox')).includes('Kofi'), 'apare povestea zonei 2 (Kofi)');
  await closeModals(p);

  // 8. furtuna și epava
  ok(await ev(p, () => { S.story = 9; S.ch = 2; S.dive = null; S.next.dive = 0; startDive(); spawnStorm(); stormChoose(0); diveTick(now()); const a = !S.dive; S.next.dive = 0; diveTick(now()); return a && !S.dive && S.st.storm >= 1; }), 'furtuna: adăpostul aduce submarinul acasă și oprește scufundările 45 s');
  ok(await ev(p, () => { S.storm.shelter = now() - 1; tickGame(0.01); S.next.dive = 0; diveTick(now()); return !S.storm && !!S.dive; }), 'după furtună scufundările reîncep');
  ok(await ev(p, () => { S.buffs = []; const r = rate(), pm = pearlM(); spawnStorm(); stormChoose(1); return Math.abs(rate() / r - 0.5) < 1e-9 && Math.abs(pearlM() / pm - 2) < 1e-9; }), 'mai departe prin furtună: scoici ×½, perle ×2 timp de 45 s');
  await ev(p, () => { S.buffs = []; spawnStorm(); }); await p.waitForTimeout(400);
  ok(await p.isVisible('#banner.on') && (await p.textContent('#banner')).includes('furtun'), 'bannerul furtunii apare peste scenă');
  await p.click('#banner [data-a=sm][data-i="1"]'); await p.waitForTimeout(300);
  ok(await ev(p, () => !S.storm || S.storm.ch != null) && !(await p.isVisible('#banner.on')), 'clic în banner → alegerea e făcută');
  ok(await ev(p, () => { S.buffs = []; spawnWreck(); const r = wreckChoose(0); return r.k === 'c' && r.n > 0 && !S.wreck; }), 'epava: cufărul dă scoici');
  ok(await ev(p, () => { let pe = 0, eel = 0; for (let i = 0; i < 60; i++) { spawnWreck(); const r = wreckChoose(1); if (r.k === 'pearl') pe++; else eel++; } return pe > 25 && eel > 5; }), 'epava: cala dă perle sau un țipar');
  ok(await ev(p, () => { S.dive = null; S.eel = 1; startDive(); return Math.abs((S.dive.end - S.dive.t0) / 1000 - o2Sec() * 0.5) < 0.01 && !S.eel; }), 'țiparul înjumătățește oxigenul scufundării următoare');

  // 9. maree (prestigiu)
  ok(await ev(p, () => { S.ch = 2; S.total = 1e15; return !canTide(); }), 'mareea e blocată înainte de Șanțul de la Miezul Nopții');
  ok(await ev(p, () => { S.ch = 3; S.total = 5e9; return !canTide() && tidesFor(1e10) === 1 && tidesFor(32e10) === 2 && tidesFor(1e15) === 10; }), 'semne ale mareei = (scoici de la ultima maree / 10 mld)^0.2');
  await ev(p, () => { S.story = 9; S.total = 3.2e11; S.c = 1e11; S.own[0] = 50; S.gup = ['net']; S.tide = 0; S.tideEarned = 0; S.st.tides = 0; S.part.hull = 7; S.pearl = 1234; S.sp[5] = 9; LIST.tab = null; });
  await p.waitForTimeout(400); await closeModals(p);
  await p.click('#tabs [data-tab=tide]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=td]'); await p.waitForTimeout(150); await p.click('#mbox [data-m=yes]'); await p.waitForTimeout(200);
  ok(await ev(p, () => S.tide === 2 && S.tideEarned === 2 && S.c === 0 && S.own.every(x => x === 0) && S.gup.length === 0 && S.ch === 3 && S.part.hull === 7 && S.pearl >= 1234 && S.sp[5] === 9 && S.st.tides === 1), 'Maree nouă: +2 semne; habitatele de la zero; zonele, submarinul, perlele și speciile rămân');
  ok(await ev(p, () => !buyPerk('hands') && buyPerk('swell') && S.tide === 1 && !buyPerk('hands')), 'avantajele se cumpără în ordine');
  ok(await ev(p, () => { S.own[0] = 1; S.buffs = []; const r2 = rate(); S.tideEarned = 0; const r0 = rate(); S.tideEarned = 2; return Math.abs(r2 / r0 - 1.08) < 1e-9; }), 'fiecare semn al mareei dă +4% la tot');

  // 10. abilități
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; S.part.sonar = 0; useAbil('ping'); S.dive = null; startDive(); LIVE.cr = []; S.dive.ns = 0; diveTick(now()); return LIVE.cr[0].auto === 1; }), 'Semnalul de sonar scanează automat orice creatură');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; const a = rate(); useAbil('tide'); return Math.abs(rate() / a - 3) < 1e-9; }), 'Fluxul înalt: scoici ×3');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; useAbil('frenzy'); const t0 = S.st.taps, c0 = S.c; for (let i = 0; i < 10; i++) tickGame(0.1); return S.st.taps === t0 && S.c > c0; }), 'Frenezia peștilor atinge automat');
  await p.waitForTimeout(300); ok((await p.$$('#abils button')).length === 3, 'cele 3 butoane de abilități apar pe scenă');

  // 11. festival + zilnic + săptămânal
  ok(await ev(p, () => { const d = (y, m, dd) => new Date(y, m - 1, dd, 12).getTime(); const a = seasonAt(d(2026, 12, 10)), c = seasonAt(d(2027, 1, 16)); return a.s.id === 'frost' && c === null; }), 'festivalul de iarnă ține 1 decembrie – 15 ianuarie');
  ok(await ev(p, () => { CLOCK.forceSeason = 'frost'; S.ev = null; evSync(); spawnTok(); const g = catchTok(); return g >= 1 && g <= 3 && S.ev.tot === g; }), 'fulgul de zăpadă dă 1–3 puncte de festival');
  ok(await ev(p, () => { S.ev.tot = 30; return trackReady(0) && !claimTrack(1) && !!claimTrack(0) && !!claimTrack(1) && has(S.skins, 'frost0'); }), 'recompensele festivalului se iau în ordine (stil la 25)');
  ok(await ev(p, () => { S.ev.tot = 2000; while (claimTrack(S.ev.claimed)); const p0 = S.pearl; return S.ev.claimed === 10 && claimBonus() && S.pearl > p0 && has(S.skins, 'frost2'); }), 'toată pista + cufărul bonus');
  ok(await ev(p, () => { const e0 = S.ev.tot; const i = S.sp.findIndex(x => x === 0); scanSp(i); return S.ev.tot === e0 + 2; }), 'fiecare specie nouă dă puncte de festival');
  await closeModals(p); await p.click('#tabs [data-tab=event]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes(await ev(p, () => L().sea.frost[0])), 'fila Evenimente arată festivalul de iarnă');
  await ev(p, () => { CLOCK.forceSeason = null; });
  ok(await ev(p, () => { S.day = null; daySync(); const s1 = S.day.streak; CLOCK.skew = 864e5; daySync(); const s2 = S.day.streak; CLOCK.skew = 0; S.day = null; daySync(); return s1 === 1 && s2 === 2 && S.day.ch.length === 3; }), 'seria zilnică și 3 provocări');
  ok(await ev(p, () => { const r = claimLogin(); const d = S.day.ch[0]; d.p = d.n; d.done = 1; const x = S.pearl; return r && !claimLogin() && claimDaily(0) && S.pearl > x && !claimDaily(0); }), 'recompensa zilei și provocarea zilnică se iau o singură dată');
  ok(await ev(p, () => { const ids = new Set(); for (let w = 0; w < 8; w++) { CLOCK.skew = w * 7 * 864e5; ids.add(weekly().id); } CLOCK.skew = 0; return ids.size === 4; }), 'bonusul săptămânal se rotește prin 4 variante');
  await closeModals(p); await p.click('#tabs [data-tab=more]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 36, 'fila Mai mult: 36 de trofee');

  // 12. toate filele în toate zonele, finalul
  ok(await ev(p, () => { const out = []; for (const ch of [0, 1, 2, 3, 4]) { S.ch = ch; for (const tb of TABS) if (!tb.show || tb.show()) { setTab(tb.id); out.push(document.getElementById('list').children.length > 0); } } return out.every(Boolean); }), 'toate filele se afișează în toate cele 5 zone');
  ok(await ev(p, () => { S.ch = 4; S.obj[4] = 31; S.lantern = 0; S.c = 1e30; S.pearl = 1e9; S.sp[39] = 0; for (let i = 0; i < 3; i++) buildGate(); return S.won === 1 && S.lantern === 3 && has(S.skins, 'leviathan') && S.sp[39] >= 1 && zoneMax() === 600; }), 'Felinarul Hăului în 3 etape → Leviatanul apare, finalul campaniei');
  await p.waitForTimeout(400); ok((await p.textContent('#mbox')).includes(await ev(p, () => L().ending[0])), 'apare fereastra de final');
  await closeModals(p);
  ok(await ev(p, () => { S.life = 1e25; setTab('camp'); return frontier() === 4 && document.getElementById('list').textContent.includes(fs(L().frontier, 4)); }), 'după final: ranguri de Frontieră');
  ok(await ev(p, () => fmt(999) === '999' && fmt(1234) === '1.23K' && fmt(5.5e6) === '5.50M'), 'formatul numerelor');
  ok(await ev(p, () => document.documentElement.scrollWidth <= innerWidth + 1), 'fără derulare orizontală pe telefon');

  // 13. salvare
  await ev(p, () => { S.c = 777; save(); });
  const st = await ev(p, () => JSON.parse(localStorage.getItem(SAVE_KEY)));
  ok(st.c === 777 && st.game === 'abyssreef' && st.ch === 4, 'progresul se salvează în localStorage');
  ok(await ev(p, () => { const d = deserialize(JSON.stringify({ game: 'abyssreef', own: [3], sp: [2], part: { hull: 2 } })); return d.own.length === 15 && d.sp.length === 40 && d.part.hull === 2 && d.part.tank === 0 && d.st.taps === 0 && d.opts.sfx === 1 && d.dive === null; }), 'salvările incomplete se completează');
  ok(await ev(p, () => { try { deserialize('{"own":[1]}'); return false; } catch (e) { return true; } }), 'salvarea altui joc este respinsă');
  ok(p.errs.length === 0, 'fără erori în consolă (' + p.errs.join(' | ') + ')');
  await p.context().close();

  // 14. revenire după 2 ore (offline)
  const off = { game: 'abyssreef', v: '1.0', lang: 'en', last: Date.now() - 2 * 3600 * 1000, own: [20, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], c: 0, pearl: 0, part: { hull: 2, motor: 1, tank: 1, sonar: 1, lamp: 0 }, tut: 4, story: 0, ch: 0, opts: { sfx: 0, mus: 0, vol: 0.5, sci: 0, motion: 1 } };
  const p2 = await fresh(b, 'en-US', undefined, off);
  const r2 = await ev(p2, () => [rate(), pearlRate()]);
  ok((await p2.textContent('#bPlay')) === 'Continue' && await p2.isVisible('#bNew'), 'cu salvare: „Continue” și „New game”');
  await p2.click('#bPlay'); await p2.waitForTimeout(300);
  ok((await p2.textContent('#mbox')).includes('Welcome back') && (await p2.textContent('#mbox')).includes('2h'), 'la revenire după 2 ore apare „Welcome back”');
  ok(await ev(p2, r => S.c > r[0] * 7200 * 0.49 && S.c < r[0] * 7200 * 0.52 && S.pearl > r[1] * 7200 * 0.45 && S.st.dives > 50, r2), 'câștig offline: 50% din scoici, perle și scufundări pentru 2 ore');
  ok(await ev(p2, () => applyOffline(48 * 3600).cap === 4 * 3600), 'offline limitat la 4 ore');
  await closeModals(p2);
  await p2.click('#bSet'); await p2.waitForTimeout(200);
  await p2.click('#mbox [data-m=export]'); await p2.waitForTimeout(200);
  const code = await p2.inputValue('#ioT'); ok(await ev(p2, c => deserialize(decodeURIComponent(escape(atob(c)))).own[0] === 20, code), 'exportul produce un cod de salvare valid');
  await p2.click('#mbox [data-m=close]');
  ok(p2.errs.length === 0, 'fără erori la revenire (' + p2.errs.join(' | ') + ')');
  await p2.context().close();

  // 15. desktop
  const p3 = await fresh(b, 'ru-RU', { width: 1280, height: 720 });
  await p3.click('#bPlay'); await closeModals(p3);
  ok(await ev(p3, () => { const a = document.getElementById('scene').getBoundingClientRect(), b2 = document.getElementById('panel').getBoundingClientRect(); return a.right <= b2.left + 1 && b2.width >= 400 && a.height > 600; }), 'desktop: scena în stânga, panoul în dreapta');
  ok((await p3.textContent('#tabs')).includes('Риф'), 'desktop în rusă');
  ok(p3.errs.length === 0, 'fără erori pe desktop');
  await p3.context().close();
  await b.close();

  // 16. echilibru
  const { run } = require('../tools/sim.js');
  const c = run('casual', 30); const ord = Object.keys(c.chT);
  ok(c.won === 1, 'simulare: jucătorul ocazional (25 min la 4 ore) termină campania');
  const days = c.chT.end / 86400; ok(days > 4 && days < 20, 'campania durează între 4 și 20 de zile pentru jucătorul ocazional (' + days.toFixed(1) + ' zile)');
  ok(c.chT['0'] < 1800, 'prima zonă în mai puțin de 30 de minute (' + Math.round(c.chT['0'] / 60) + ' min)');
  ok(ord.indexOf('0') < ord.indexOf('1') && ord.indexOf('1') < ord.indexOf('2') && ord.indexOf('2') < ord.indexOf('3'), 'zonele se termină în ordine');
  const a = run('active', 10);
  ok(a.won === 1 && a.chT.end > 20 * 3600, 'jucătorul activ non-stop are nevoie de peste 20 de ore (' + (a.chT.end / 3600).toFixed(1) + ' h)');

  console.log(`\n${n - fails}/${n} teste trecute`); process.exit(fails ? 1 : 0);
})();
