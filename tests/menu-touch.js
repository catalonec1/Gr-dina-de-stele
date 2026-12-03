// Regresie GamePix 02.12: meniul principal trebuie să se poată derula cu degetul pe ecrane mici
// și nimic din el să nu rămână tăiat deasupra. node tests/menu-touch.js
const { chromium } = require('playwright');
const path = require('path');
const GAMES = ['putt', 'quilt', 'glide', 'grove', 'trail', 'shelf', 'rain', 'harbor', 'kiln', 'cocoon', 'isles', 'star', 'ember', 'reef', 'noodle'];
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const g of GAMES) {
    const ctx = await b.newContext({ viewport: { width: 640, height: 300 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); await p.goto('file://' + path.resolve(__dirname, '..', g, 'index.html')); await p.waitForTimeout(400);
    const box = () => p.evaluate(() => { const m = document.getElementById('menu'); const k = [...m.children].filter(e => e.offsetParent && getComputedStyle(e).position !== 'absolute'); return { st: m.scrollTop, top: Math.min(...k.map(e => e.getBoundingClientRect().top)), bot: Math.max(...k.map(e => e.getBoundingClientRect().bottom)), h: innerHeight }; });
    const a = await box();
    ok(a.top >= -4, `${g}: începutul meniului nu e tăiat (top ${Math.round(a.top)})`);
    const cdp = await ctx.newCDPSession(p);
    for (let r = 0; r < 3; r++) { // glisare reală cu degetul, de jos în sus
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 260 }] });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320, y: 260 - 220 * i / 12 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250);
    }
    const c = await box();
    ok(c.st > 0 && c.bot <= c.h + 1, `${g}: glisarea cu degetul derulează până la ultimul buton (scroll ${Math.round(c.st)})`);
    await ctx.close();
  }
  // pe ecran mare meniul rămâne centrat
  for (const g of GAMES) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto('file://' + path.resolve(__dirname, '..', g, 'index.html')); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const m = document.getElementById('menu'); const k = [...m.children].filter(e => e.offsetParent && getComputedStyle(e).position !== 'absolute'); const t = Math.min(...k.map(e => e.getBoundingClientRect().top)), bt = Math.max(...k.map(e => e.getBoundingClientRect().bottom)); return Math.abs(t - (innerHeight - bt)); });
    ok(r < 120, `${g}: pe telefon înalt meniul rămâne centrat (diferență ${Math.round(r)}px)`); await p.close();
  }
  await b.close(); console.log(fails ? fails + ' eșecuri' : 'toate trec'); process.exit(fails ? 1 : 0);
})();
