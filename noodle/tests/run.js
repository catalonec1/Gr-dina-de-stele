// Teste automate Noodle Street: node noodle/tests/run.js  (necesită playwright)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
let fails = 0, n = 0;
const ok = (c, m) => { n++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function fresh(b, locale = 'ro-RO', vp = { width: 390, height: 844 }, store) {
  const ctx = await b.newContext({ viewport: vp, locale }); const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => m.type() === 'error' && p.errs.push(m.text()));
  if (store) await ctx.addInitScript(([k, s]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(k, s); sessionStorage.setItem('seeded', 1); } }, ['noodle-street-v1', JSON.stringify(store)]);
  await p.goto(URL); await p.waitForTimeout(250); return p;
}
const ev = (p, f, a) => p.evaluate(f, a);
async function closeModals(p) { for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(120); } }
const onCv = (p, f) => ev(p, f => { const a = eval(f)(); const r = SC.cv.getBoundingClientRect(); return { x: r.left + a.x, y: r.top + a.y }; }, f.toString());

(async () => {
  // 0. fișierul construit e la zi cu sursele
  const before = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  cp.execSync('node ' + path.join(ROOT, '..', 'kit', 'build.js') + ' noodle', { cwd: path.join(ROOT, '..') });
  ok(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') === before, 'index.html este construit din kit/ + noodle/src/ (node kit/build.js noodle)');

  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  // 1. meniu, limbi, texte
  let p = await fresh(b);
  ok(await ev(p, () => VERSION === '1.0' && document.title === 'Noodle Street'), 'VERSION 1.0 și titlul paginii');
  ok(await p.isVisible('#menu') && (await p.textContent('#bPlay')) === 'Joacă', 'meniul apare în română după limba browserului');
  ok(!(await p.isVisible('#bNew')), 'fără salvare nu apare „Joc nou”');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Играть', 'limba trece în rusă');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Play' && (await p.textContent('#mSub')).includes('Noodle Festival'), 'apoi în engleză');
  await p.click('#bLang'); ok((await p.textContent('#bPlay')) === 'Joacă', 'și înapoi în română');
  ok(await ev(p, () => {
    const same = (a, b) => { if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); if (a && typeof a === 'object') { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => x in b && same(a[x], b[x])); } return true; };
    return ['ro', 'ru'].every(l => same(TX.en, TX[l]));
  }), 'i18n: RO/EN/RU au exact aceleași texte (structură identică)');
  ok(await ev(p, () => { const T = TX.en; return T.hab.length === HAB.length && T.gup.length === GUP.length && T.spN.length === SPECIES.length && T.perkN.length === PERK.length && T.achN.length === ACH.length && T.skinN.length === SKINS.length && T.story.length === CH.length && T.zn.length === CH.length && T.abil.length === ABIL.length && PART.every(x => T.partN[x.id]) && GUP.every(g => g.e[0] === 'z' || T.eff[g.e]) && Object.keys(T.achD).every(k => ACH.some(a => a[0] === k)) && ACH.every(a => T.achD[a[0]]) && SEASONS.every(s => T.sea[s.id]) && WEEKLY.every(w => T.weekN[w.id]) && DAILY.every(d => T.dch[d[0]]) && CH.every(c => c.o.every(o => T.obj[o[0]])); }), 'texte pentru localuri, îmbunătățiri, bucătărie, 20 de rețete, avantaje, trofee, stiluri, cartiere, obiective, festivaluri');
  ok(await ev(p, () => HAB.length === 15 && GUP.length === 16 && PART.length === 5 && SPECIES.length === 20 && PERK.length === 12 && ACH.length === 36 && CH.length === 5 && SKINS.length === 18), 'conținut: 15 localuri, 16 îmbunătățiri, 5 posturi de bucătărie, 20 de rețete, 12 avantaje, 36 de trofee, 5 cartiere, 18 stiluri');

  // 2. poveste + tutorial cu acțiuni reale
  await p.click('#bPlay'); await p.waitForTimeout(250);
  ok(await p.isVisible('#modal.on') && (await p.textContent('#mbox')).includes('Lin'), 'la start apare povestea cartierului 1 (bunica Lin)');
  await p.click('#mbox [data-m=close]'); await p.waitForTimeout(150);
  ok(await ev(p, () => S.story === 0) && (await p.textContent('#tip')).includes('1/4'), 'povestea e citită; tutorial pas 1');
  const box = await p.locator('#sc').boundingBox();
  for (let i = 0; i < 10; i++) await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.45);
  ok(await ev(p, () => S.st.taps === 10 && S.c >= 15 && S.tut === 1), '10 atingeri reale pe stradă → monede, pasul 2');
  await p.waitForTimeout(300);
  ok(await p.isVisible('[data-k=b0] button.hl'), 'pasul 2 evidențiază Căruțul cu găluște');
  await p.click('[data-k=b0] button');
  ok(await ev(p, () => S.own[0] === 1 && S.tut === 2), 'clic pe listă deschide căruțul → pasul 3');
  await p.waitForFunction(() => S.orders.length > 0, null, { timeout: 4000 }); await p.waitForTimeout(300);
  ok((await p.textContent('#tip')).includes('3/4'), 'vine primul client; sfatul 3/4');
  let taps = 0; while (taps < 30 && await ev(p, () => S.tut === 2)) { const q = await onCv(p, () => { const a = orderPos(0); return { x: a.x, y: a.y - 30 * kk() }; }); await p.mouse.click(q.x, q.y); taps++; await p.waitForTimeout(60); }
  ok(await ev(p, () => S.tut === 3 && S.st.served === 1 && spCount() === 1 && S.pearl > 0), 'atingeri reale pe comandă → felul e gătit și servit, rețetă nouă, stele, pasul 4 (' + taps + ' atingeri)');
  await p.waitForFunction(() => !!LIVE.whale, null, { timeout: 9000 }); await p.waitForTimeout(1800);
  const wp = await onCv(p, () => { const a = whalePos(); return { x: a.x, y: a.y - 14 * kk() }; });
  await p.mouse.click(wp.x, wp.y);
  ok(await ev(p, () => S.tut === 4 && S.st.whale === 1 && !LIVE.whale) && !(await p.isVisible('#tip')), 'clic real pe scuterul VIP → tutorial terminat');

  // 3. localurile și economia
  ok(await ev(p, () => Math.abs(costOf(0, 1) / costOf(0, 0) - 1.15) < 1e-12 && Math.abs(costN(0, 0, 10) - [...Array(10)].reduce((a, _, i) => a + costOf(0, i), 0)) < 1e-6), 'cost ×1.15 pe bucată; ×10 = suma costurilor');
  ok(await ev(p, () => { const m = maxBuy(1, 3, 5000); return costN(1, 3, m) <= 5000 && costN(1, 3, m + 1) > 5000; }), '„Max” cumpără exact cât îți permiți');
  ok(await ev(p, () => !habOpen(3) && buyHab(3, 1) === 0 && habOpen(2)), 'localurile din Cheiul Portului sunt blocate până la cartierul 2');
  ok(await ev(p, () => { S.buffs = []; S.own[0] = 24; const a = habM(0); S.own[0] = 25; return habM(0) / a === 2; }), 'la 25 de localuri producția lor se dublează');
  ok(await ev(p, () => { S.ach = []; S.gup = []; S.buffs = []; const t0 = tapPower(); S.c = 1e6; S.st.taps = Math.max(S.st.taps, 25); return buyGup('ladle') && Math.abs(tapPower() / t0 - 2) < 1e-9; }), 'Polonicul de aur dublează atingerea');
  ok(await ev(p, () => { let c = 0, bo = 0, pe = 0; for (let i = 0; i < 80; i++) { S.buffs = []; spawnWhale(); const r = catchWhale(); if (r.k === 'c') c++; else if (r.k === 'boost') bo++; else if (r.k === 'pearl') pe++; } return c > 5 && bo > 5 && pe > 3; }), 'oaspetele VIP dă monede, producție ×3, stele sau atingeri ×7');

  // 4. comenzile
  ok(await ev(p, () => { S.part = { chef: 0, waiter: 0, knife: 0, stove: 0, sign: 0 }; S.perk = []; S.gup = []; S.buffs = []; S.ch = 0; return seats() === 3 && Math.abs(arriveInt() * weekM('crowd') - 5) < 1e-9 && patience() === 24 && cookRate() === 0 && cookTap() === 1; }), 'taraba de start: 3 locuri, un client la 5 s, răbdare 24 s, fără bucătar');
  ok(await ev(p, () => { S.orders = []; S.next.order = 0; const t = now(); orderTick(t, 0.01); const o = S.orders[0]; return S.orders.length === 1 && o.i < 4 && Math.abs(o.need - workOf(o.i)) < 1e-9 && o.end - o.t0 === 24000 && S.next.order > t; }), 'clientul nou primește o rețetă din cartierul deschis și un termen de răbdare');
  ok(await ev(p, () => { S.orders = []; for (let i = 0; i < 5; i++) { S.next.order = 0; orderTick(now(), 0); } return S.orders.length === 3; }), 'nu vin mai mulți clienți decât locurile');
  ok(await ev(p, () => { const o = S.orders[0], c0 = S.st.taps; const r = tapOrder(0); return r.w > 0 && o.w === 1 && S.st.taps === c0 + 1; }), 'atingerea gătește 1 unitate de muncă');
  ok(await ev(p, () => { S.combo = 0; const o = S.orders[0]; o.end = now() + o.pt * 1000; o.w = o.need - 0.5; const c0 = S.c, p0 = S.pearl, s0 = S.st.fast; const r = tapOrder(0); return r && r.fast && S.c > c0 && Math.abs(S.pearl - p0 - 2) < 1e-9 && S.st.fast === s0 + 1 && S.combo === 1 && S.orders.length === 2; }), 'comanda servită repede: monede cu bacșiș, stele ×2, combo +1');
  ok(await ev(p, () => { const o = S.orders[0]; o.end = now() - 1; const l0 = S.st.lost; orderTick(now(), 0); return S.combo === 0 && S.st.lost === l0 + 1 && S.orders.length === 1; }), 'clientul care așteaptă prea mult pleacă și resetează combo-ul');
  ok(await ev(p, () => { S.orders = []; S.part.chef = 4; const r = cookRate(); S.next.order = 0; orderTick(now(), 0); S.next.order = now() + 1e6; const need = S.orders[0].need; const sv = S.st.served; for (let i = 0; i < Math.ceil(need / r / 0.1) + 1; i++) orderTick(now(), 0.1); return r === 2 && S.st.served === sv + 1; }), 'bucătarul gătește singur (+0.5 muncă/s pe nivel)');
  ok(await ev(p, () => { S.part.waiter = 6; S.part.sign = 4; S.part.knife = 2; S.part.stove = 5; return seats() === 5 && Math.abs(arriveInt() * weekM('crowd') - 5 * Math.pow(0.92, 6)) < 1e-9 && Math.abs(patience() - 24 * 1.6) < 1e-9 && Math.abs(cookTap() - 1.69) < 1e-9 && Math.abs(workOf(0) - WORK0 * SPECIES[0].k * Math.pow(0.94, 5)) < 1e-9; }), 'chelnerul, firma, cuțitul și plita schimbă locurile, sosirile, răbdarea și munca');
  ok(await ev(p, () => { const seen = new Set(); S.ch = 1; for (let i = 0; i < 400; i++) seen.add(pickSpecies()); S.ch = 0; return [...seen].every(i => i < 8) && seen.size >= 7; }), 'în cartierul 2 se comandă rețete din primele două cartiere');

  // 5. rețete
  ok(await ev(p, () => { S.sp = SPECIES.map(() => 0); S.buffs = []; const m0 = spM(); scanSp(2); const m1 = spM(); for (let i = 0; i < 9; i++) scanSp(2); const m2 = spM(); for (let i = 0; i < 30; i++) scanSp(2); return m0 === 1 && Math.abs(m1 - 1.05) < 1e-9 && Math.abs(m2 - 1.1) < 1e-9 && Math.abs(spM() - 1.15) < 1e-9 && spLv(2) === 3; }), 'rețetă: învățată +5%, argint la 10 porții, aur la 40');
  ok(await ev(p, () => { for (let i = 0; i < 4; i++) if (!S.sp[i]) S.sp[i] = 1; return zoneDone(0) && Math.abs(spM() - (1 + 0.05 * 6) * 1.25) < 1e-9; }), 'toate rețetele unui cartier dau ×1.25 la tot');
  await p.click('#tabs [data-tab=dex]'); await p.waitForTimeout(300);
  ok((await p.$$('#list .ach')).length === 8 && (await p.textContent('#list')).includes(await ev(p, () => L().spN[0])), 'fila Rețete arată rețetele cartierului curent și ale următorului');

  // 6. bucătăria
  ok(await ev(p, () => { S.part.knife = 0; S.pearl = 8 + Math.ceil(8 * 1.9); return partCost('knife') === 8 && buyPart('knife') && partCost('knife') === Math.ceil(8 * 1.9) && buyPart('knife') && !buyPart('knife') && S.pearl === 0 && partLv('knife') === 2; }), 'posturile costă stele (×1.9 pe nivel)');
  ok(await ev(p, () => { S.part.sign = 12; S.pearl = 1e9; return partCost('sign') === null && !buyPart('sign'); }), 'posturile se opresc la nivelul 12');
  await p.click('#tabs [data-tab=sub]'); await p.waitForTimeout(300); ok((await p.$$('#list [data-a=pt]')).length === 5, 'fila Bucătărie arată cele 5 posturi');

  // 7. campania: cartierul 1 → cartierul 2
  ok(await ev(p, () => { S.obj = [0, 0, 0, 0, 0]; S.own = HAB.map(() => 0); S.sp = SPECIES.map(() => 0); S.st.served = 0; S.st.whale = 0; checkObj(); return S.obj[0] === 0 && !canGate(); }), 'fără progres obiectivele nu sunt bifate');
  ok(await ev(p, () => { S.own[0] = 10; S.own[1] = 10; S.own[2] = 10; for (let i = 0; i < 3; i++) S.sp[i] = 1; S.st.served = 15; S.st.whale = 1; const p0 = S.pearl; checkObj(); S.c = 0; return chObjDone(0) && !canGate() && S.pearl === p0 + 25; }), 'obiectivele se bifează (+5 stele fiecare); extinderea cere monede și stele');
  await ev(p, () => { S.c = 3e4; S.pearl = 100; }); await p.click('#tabs [data-tab=camp]'); await p.waitForTimeout(350);
  await p.click('[data-a=gate]'); await p.waitForTimeout(250);
  ok(await ev(p, () => S.ch === 1 && has(S.skins, 'market') && habOpen(3)), 'butonul de extindere → Cheiul Portului, copertină nouă, localuri noi');
  ok((await p.textContent('#mbox')).includes('Tomas'), 'apare povestea cartierului 2 (căpitanul Tomas)');
  await closeModals(p);

  // 8. ora de vârf și criticul
  ok(await ev(p, () => { S.story = 9; S.ch = 2; S.buffs = []; S.part.waiter = 0; S.part.sign = 0; S.perk = []; spawnStorm(); stormChoose(0); return Math.abs(arriveInt() * weekM('crowd') - 2) < 1e-9 && Math.abs(patience() - 18) < 1e-9 && Math.abs(starVal(false) / 3 - 2 * gupM('pearl') * weekM('pearl')) < 1e-9 && !S.storm && S.st.storm >= 1; }), 'ora de vârf, mese în plus: clienți ×2.5, răbdare −25%, stele ×2 timp de 40 s');
  ok(await ev(p, () => { S.buffs = []; const r = rate(); spawnStorm(); stormChoose(1); return Math.abs(rate() / r - 1.5) < 1e-9; }), 'ora de vârf, calm: monede ×1.5');
  await ev(p, () => { S.buffs = []; spawnStorm(); }); await p.waitForTimeout(400);
  ok(await p.isVisible('#banner.on') && (await p.textContent('#banner')).includes(await ev(p, () => L().storm[2])), 'bannerul orei de vârf apare peste scenă');
  await p.click('#banner [data-a=sm][data-i="1"]'); await p.waitForTimeout(300);
  ok(await ev(p, () => !S.storm) && !(await p.isVisible('#banner.on')), 'clic în banner → alegerea e făcută');
  ok(await ev(p, () => { S.buffs = []; spawnWreck(); const r = wreckChoose(1); return r.k === 'c' && r.n > 0 && !S.wreck; }), 'criticul: degustarea gratuită dă monede');
  ok(await ev(p, () => { S.orders = []; spawnWreck(); const r = wreckChoose(0); const o = S.orders[0]; return r.k === 'crit' && o.crit === 1 && o.i === 11 && Math.abs(o.need - workOf(11) * 3) < 1e-9; }), 'criticul: comanda specială intră prima, de 3 ori mai grea');
  ok(await ev(p, () => { const o = S.orders[0]; o.w = o.need; const c0 = S.c, p0 = S.pearl, w0 = S.st.wreck; S.orders.splice(0, 0); const r = serve(0); return r.crit && S.st.wreck === w0 + 1 && S.pearl - p0 >= starVal(false) * 10 - 1e-9; }), 'comanda criticului servită: stele ×10 și o recenzie bună');
  ok(await ev(p, () => { S.next.critic = 1; S.next.storm = now() + 1e7; S.storm = null; S.wreck = null; tickGame(0.01); const a = !!S.wreck; S.wreck.end = now() - 1; tickGame(0.01); return a && !S.wreck; }), 'criticul vine singur din cartierul 3 și pleacă după 30 s');

  // 9. franciza (prestigiu)
  ok(await ev(p, () => { S.ch = 2; S.total = 1e15; return !canTide(); }), 'franciza e blocată înainte de Parcul Tech');
  ok(await ev(p, () => { S.ch = 3; S.total = 5e9; return !canTide() && tidesFor(1e10) === 1 && tidesFor(32e10) === 2 && tidesFor(1e15) === 10; }), 'felinare de franciză = (monede de la ultima franciză / 10 mld)^0.2');
  await ev(p, () => { S.story = 9; S.total = 3.2e11; S.c = 1e11; S.own[0] = 50; S.gup = ['ladle']; S.tide = 0; S.tideEarned = 0; S.st.tides = 0; S.part.chef = 7; S.pearl = 1234; S.sp[5] = 9; S.orders = []; LIST.tab = null; });
  await p.waitForTimeout(400); await closeModals(p);
  await p.click('#tabs [data-tab=tide]'); await p.waitForTimeout(300);
  await p.click('#list [data-a=td]'); await p.waitForTimeout(150); await p.click('#mbox [data-m=yes]'); await p.waitForTimeout(200);
  ok(await ev(p, () => S.tide === 2 && S.tideEarned === 2 && S.c < 1 && S.own.every(x => x === 0) && S.gup.length === 0 && S.ch === 3 && S.part.chef === 7 && S.pearl >= 1234 && S.sp[5] >= 9 && S.st.tides === 1), 'Franciză nouă: +2 felinare; localurile de la zero; cartierele, bucătăria, stelele și rețetele rămân');
  ok(await ev(p, () => !buyPerk('hands') && buyPerk('recipe') && S.tide === 1 && !buyPerk('loan')), 'avantajele se cumpără în ordine');
  ok(await ev(p, () => { S.own[0] = 1; S.buffs = []; const r2 = rate(); S.tideEarned = 0; const r0 = rate(); S.tideEarned = 2; return Math.abs(r2 / r0 - 1.08) < 1e-9; }), 'fiecare felinar de franciză dă +4% la tot');

  // 10. abilități
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; S.part.chef = 2; const a = cookRate(); useAbil('rush'); return Math.abs(cookRate() / a - 5) < 1e-9; }), 'Bucătărie în viteză: echipa gătește ×5');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; const a = rate(); useAbil('promo'); return Math.abs(rate() / a - 3) < 1e-9; }), 'Reclama: monede ×3');
  ok(await ev(p, () => { S.cd = {}; S.buffs = []; useAbil('frenzy'); const t0 = S.st.taps, c0 = S.c; for (let i = 0; i < 10; i++) tickGame(0.1); return S.st.taps === t0 && S.c > c0; }), 'Bețișoarele rapide ating automat');
  await p.waitForTimeout(300); ok((await p.$$('#abils button')).length === 3, 'cele 3 butoane de abilități apar pe scenă');

  // 11. festival + zilnic + săptămânal
  ok(await ev(p, () => { const d = (y, m, dd) => new Date(y, m - 1, dd, 12).getTime(); const a = seasonAt(d(2026, 12, 10)), c = seasonAt(d(2027, 1, 16)); return a.s.id === 'frost' && c === null; }), 'festivalul de iarnă ține 1 decembrie – 15 ianuarie');
  ok(await ev(p, () => { CLOCK.forceSeason = 'frost'; S.ev = null; evSync(); spawnTok(); const g = catchTok(); return g >= 1 && g <= 3 && S.ev.tot === g; }), 'fulgul de zăpadă dă 1–3 puncte de festival');
  ok(await ev(p, () => { S.ev.tot = 30; return trackReady(0) && !claimTrack(1) && !!claimTrack(0) && !!claimTrack(1) && has(S.skins, 'frost0'); }), 'recompensele festivalului se iau în ordine (stil la 25)');
  ok(await ev(p, () => { S.ev.tot = 2000; while (claimTrack(S.ev.claimed)); const p0 = S.pearl; return S.ev.claimed === 10 && claimBonus() && S.pearl > p0 && has(S.skins, 'frost2'); }), 'toată pista + cufărul bonus');
  ok(await ev(p, () => { const e0 = S.ev.tot; const i = S.sp.findIndex(x => x === 0); scanSp(i); return S.ev.tot === e0 + 2; }), 'fiecare rețetă nouă dă puncte de festival');
  await closeModals(p); await p.click('#tabs [data-tab=event]'); await p.waitForTimeout(300); ok((await p.textContent('#list')).includes(await ev(p, () => L().sea.frost[0])), 'fila Evenimente arată festivalul de iarnă');
  await ev(p, () => { CLOCK.forceSeason = null; });
  ok(await ev(p, () => { S.day = null; daySync(); const s1 = S.day.streak; CLOCK.skew = 864e5; daySync(); const s2 = S.day.streak; CLOCK.skew = 0; S.day = null; daySync(); return s1 === 1 && s2 === 2 && S.day.ch.length === 3; }), 'seria zilnică și 3 provocări');
  ok(await ev(p, () => { const r = claimLogin(); const d = S.day.ch[0]; d.p = d.n; d.done = 1; const x = S.pearl; return r && !claimLogin() && claimDaily(0) && S.pearl > x && !claimDaily(0); }), 'recompensa zilei și provocarea zilnică se iau o singură dată');
  ok(await ev(p, () => { const ids = new Set(); for (let w = 0; w < 8; w++) { CLOCK.skew = w * 7 * 864e5; ids.add(weekly().id); } CLOCK.skew = 0; return ids.size === 4; }), 'bonusul săptămânal se rotește prin 4 variante');
  await closeModals(p); await p.click('#tabs [data-tab=more]'); await p.waitForTimeout(300); ok((await p.$$('#list .ach')).length === 36, 'fila Mai mult: 36 de trofee');

  // 12. toate filele în toate cartierele, finalul
  ok(await ev(p, () => { const out = []; for (const ch of [0, 1, 2, 3, 4]) { S.ch = ch; for (const tb of TABS) if (!tb.show || tb.show()) { setTab(tb.id); out.push(document.getElementById('list').children.length > 0); } } return out.every(Boolean); }), 'toate filele se afișează în toate cele 5 cartiere');
  ok(await ev(p, () => { S.ch = 4; S.obj[4] = 31; S.lantern = 0; S.c = 1e30; S.pearl = 1e9; for (let i = 0; i < 3; i++) buildGate(); return S.won === 1 && S.lantern === 3 && has(S.skins, 'skyline'); }), 'Marele Festival al Tăițeilor în 3 etape → finalul campaniei');
  await p.waitForTimeout(400); ok((await p.textContent('#mbox')).includes(await ev(p, () => L().ending[0])), 'apare fereastra de final');
  await closeModals(p);
  ok(await ev(p, () => { S.life = 1e25; setTab('camp'); return frontier() === 4 && document.getElementById('list').textContent.includes(fs(L().frontier, 4)); }), 'după final: ranguri noi');
  ok(await ev(p, () => fmt(999) === '999' && fmt(1234) === '1.23K' && fmt(5.5e6) === '5.50M'), 'formatul numerelor');
  ok(await ev(p, () => document.documentElement.scrollWidth <= innerWidth + 1), 'fără derulare orizontală pe telefon');

  // 13. salvare
  await ev(p, () => { S.c = 777; save(); });
  const st = await ev(p, () => JSON.parse(localStorage.getItem(SAVE_KEY)));
  ok(st.c === 777 && st.game === 'noodlestreet' && st.ch === 4, 'progresul se salvează în localStorage');
  ok(await ev(p, () => { const d = deserialize(JSON.stringify({ game: 'noodlestreet', own: [3], sp: [2], part: { chef: 2 }, orders: [{ i: 0 }] })); return d.own.length === 15 && d.sp.length === 20 && d.part.chef === 2 && d.part.knife === 0 && d.st.taps === 0 && d.opts.sfx === 1 && d.orders.length === 0; }), 'salvările incomplete se completează');
  ok(await ev(p, () => { try { deserialize('{"own":[1]}'); return false; } catch (e) { return true; } }), 'salvarea altui joc este respinsă');
  ok(p.errs.length === 0, 'fără erori în consolă (' + p.errs.join(' | ') + ')');
  await p.context().close();

  // 14. revenire după 2 ore (offline)
  const off = { game: 'noodlestreet', v: '1.0', lang: 'en', last: Date.now() - 2 * 3600 * 1000, own: [20, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], c: 0, pearl: 0, part: { chef: 3, waiter: 1, knife: 1, stove: 1, sign: 0 }, tut: 4, story: 0, ch: 0, opts: { sfx: 0, mus: 0, vol: 0.5, sci: 0, motion: 1 } };
  const p2 = await fresh(b, 'en-US', undefined, off);
  const r2 = await ev(p2, () => [rate(), pearlRate(), autoServe(), dishVal(0)]);
  ok((await p2.textContent('#bPlay')) === 'Continue' && await p2.isVisible('#bNew'), 'cu salvare: „Continue” și „New game”');
  await p2.click('#bPlay'); await p2.waitForTimeout(300);
  ok((await p2.textContent('#mbox')).includes('Welcome back') && (await p2.textContent('#mbox')).includes('2h'), 'la revenire după 2 ore apare „Welcome back”');
  ok(await ev(p2, r => { const dv = Math.floor(r[2] * 7200 * 0.5); const g = r[0] * 7200 * 0.5 + dv * r[3]; return S.c > g * 0.97 && S.c < g * 1.04 && S.pearl > r[1] * 7200 * 0.45 && S.st.served >= dv && dv > 100; }, r2), 'câștig offline: 50% din monede, stele și comenzi servite pentru 2 ore');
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
  ok((await p3.textContent('#tabs')).includes('Лавки'), 'desktop în rusă');
  ok(p3.errs.length === 0, 'fără erori pe desktop');
  await p3.context().close();
  await b.close();

  // 16. echilibru
  const { run } = require('../tools/sim.js');
  const c = run('casual', 30); const ord = Object.keys(c.chT);
  ok(c.won === 1, 'simulare: jucătorul ocazional (25 min la 4 ore) termină campania');
  const days = c.chT.end / 86400; ok(days > 3.5 && days < 20, 'campania durează între 3.5 și 20 de zile pentru jucătorul ocazional (' + days.toFixed(1) + ' zile)');
  ok(c.chT['0'] < 1800, 'primul cartier în mai puțin de 30 de minute (' + Math.round(c.chT['0'] / 60) + ' min)');
  ok(ord.indexOf('0') < ord.indexOf('1') && ord.indexOf('1') < ord.indexOf('2') && ord.indexOf('2') < ord.indexOf('3'), 'cartierele se termină în ordine');
  const a = run('active', 10);
  ok(a.won === 1 && a.chT.end > 20 * 3600, 'jucătorul activ non-stop are nevoie de peste 20 de ore (' + (a.chT.end / 3600).toFixed(1) + ' h)');

  console.log(`\n${n - fails}/${n} teste trecute`); process.exit(fails ? 1 : 0);
})();
