// Capturi și coperți: node reef/tools/shots.js → reef/launch/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.resolve(__dirname, '..', 'launch'); fs.mkdirSync(OUT, { recursive: true });
const MID = `S.tut=4;S.story=9;S.ch=2;S.obj=[31,31,7,0,0];S.own=[60,55,50,45,40,30,28,20,12,0,0,0,0,0,0];S.gup=['net','pump','gloves','hydro','sieve','z0','lens'];S.c=4.2e10;S.pearl=2300;S.part={hull:6,motor:6,tank:5,sonar:4,lamp:4};S.sp=SPECIES.map((s,i)=>i<8?16:i<16?[7,5,3,6,2,1,1,0][i-8]:i<20?[2,1,1,0][i-16]:0);S.st.taps=2000;S.st.dives=140;S.total=2e11;S.life=5e11;S.skins=['classic','shallows','kelp','frost0'];S.skin='shallows';S.ach=[0,1,2,3,6,7,9,10,12,13,15,18,21,23,24,26];S.next.dive=0;`;
const LATE = `S.tut=4;S.story=9;S.ch=4;S.lantern=1;S.obj=[31,31,31,31,15];S.own=[180,175,170,165,160,150,140,130,120,110,100,90,80,70,55];S.gup=GUP.filter(g=>g.c<1e20).map(g=>g.id);S.c=3.3e20;S.pearl=3.1e5;S.tide=12;S.tideEarned=310;S.perk=PERK.slice(0,7).map(r=>r.id);S.part={hull:10,motor:10,tank:10,sonar:9,lamp:9};S.sp=SPECIES.map((s,i)=>i<30?16:i<38?[9,4,6,2,1,1,0,0][i-30]:0);S.skins=['classic','shallows','kelp','coral','trench','frost0','frost1','frost2'];S.skin='trench';S.st.tides=4;S.st.dives=900;S.total=1e21;S.life=5e22;S.ach=[...Array(28).keys()];S.next.dive=0;`;
const CLEAN = `document.getElementById('toasts').innerHTML='';document.getElementById('tip').classList.remove('on');`;
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const shot = async (name, vp, locale, pre, code, wait = 900, clip) => {
    const ctx = await b.newContext({ viewport: vp, locale, deviceScaleFactor: 1 }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(400);
    if (pre !== null) {
      await p.evaluate(c => { eval(c); S.opts.sfx = 0; S.opts.mus = 0; }, pre || 'S.tut=4;S.story=9;');
      await p.click('#bPlay'); await p.waitForTimeout(250);
      for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(150); }
      await p.evaluate(() => { S.day.login = 0; });
    }
    if (code) await p.evaluate(c => eval(c), code); await p.waitForTimeout(wait); await p.evaluate(c => eval(c), CLEAN); await p.waitForTimeout(50);
    const buf = await p.screenshot(clip ? { clip } : { path: path.join(OUT, name) }); await ctx.close(); if (!clip) console.log('OK', name); return buf;
  };
  const M = { width: 405, height: 720 }, D = { width: 1280, height: 720 };
  const DIVE = (d) => `S.dive=null;startDive();S.dive.t0=now()-${d}*1000/speed();S.dive.end=now()+30000;for(let i=0;i<4;i++){spawnCreature(now());const c=LIVE.cr[LIVE.cr.length-1];c.t0=now()-900-i*900;c.y=.35+i*.12;c.auto=0;}LIVE.bub=[{x:.25,t0:now()-1500,dur:4500,v:5},{x:.72,t0:now()-800,dur:4500,v:5}];`;
  const WH = "spawnWhale();LIVE.whale.t0=now()-6500;LIVE.whale.y=.2;";
  await shot('menu-mobile-en.png', M, 'en-US', null, null, 300);
  await shot('game-mobile-en.png', M, 'en-US', MID, DIVE(160) + "setTab('main');", 120);
  await shot('species-mobile-ro.png', M, 'ro-RO', MID, DIVE(90) + "setTab('dex');dexZ=1;LIST.tab=null;", 300);
  await shot('submarine-mobile-en.png', M, 'en-US', MID, DIVE(230) + "setTab('sub');", 300);
  await shot('campaign-mobile-en.png', M, 'en-US', MID, "S.next.dive=now()+9e5;" + WH + "setTab('camp');", 400);
  await shot('festival-mobile-en.png', M, 'en-US', MID + "CLOCK.forceSeason='frost';", "S.next.dive=now()+9e5;evSync();S.ev.tot=140;S.ev.cur=140;S.ev.claimed=4;spawnTok();LIVE.tok.t0=now()-3800;setTab('event');", 900);
  await shot('tides-mobile-ru.png', M, 'ru-RU', LATE, DIVE(520) + "setTab('tide');", 300);
  await shot('desktop-en.png', D, 'en-US', LATE, DIVE(480) + "useAbil('tide');setTab('dex');dexZ=4;LIST.tab=null;", 300);
  await shot('desktop-ro.png', D, 'ro-RO', MID, "S.next.dive=now()+9e5;" + WH + "spawnStorm();setTab('main');", 500);
  await shot('desktop-ru.png', D, 'ru-RU', MID, DIVE(200) + "spawnWreck();setTab('sub');", 300);
  const scene = (await shot('_s', { width: 1300, height: 760 }, 'en-US', MID, "['panel','hud','abils','banner'].forEach(i=>document.getElementById(i).style.display='none');sceneResize();" + DIVE(120) + WH, 150, { x: 0, y: 0, width: 1300, height: 760 })).toString('base64');
  const cover = async (name, w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const k = Math.min(w / 1280, h / 720);
    const html = `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) center/cover;font-family:'Trebuchet MS',sans-serif;position:relative">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,36,58,.55),rgba(6,36,58,0) 50%)"></div>
        <div style="position:absolute;left:0;right:0;top:${h * .06}px;text-align:center;line-height:.9;font-weight:900;font-size:${120 * k}px;color:#eefaff;text-shadow:0 ${7 * k}px 0 #0e5a6e,0 0 ${44 * k}px rgba(127,224,255,.7)">Abyss<br><span style="font-size:.66em;color:#ff9f7f;text-shadow:0 ${6 * k}px 0 #7a3a2a,0 ${12 * k}px ${26 * k}px rgba(0,0,0,.5)">Reef</span></div>
        <div style="position:absolute;left:0;right:0;bottom:${h * .05}px;text-align:center;font-size:${34 * k}px;color:#eefaff;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.9)">idle ocean explorer · 40 sea creatures</div></body>`;
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name) }); await ctx.close(); console.log('OK', name);
  };
  await cover('cover-630x500.png', 630, 500); await cover('cover-1280x720.png', 1280, 720);
  // pictograma: submarinul în lumina reflectorului, cu o creatură
  const ctx = await b.newContext({ viewport: { width: 512, height: 512 } }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(300);
  await p.evaluate(() => { window.draw = () => { }; document.body.innerHTML = '<canvas id="ic" width="512" height="512"></canvas>'; document.body.style.margin = 0; const cv = document.getElementById('ic'), c = cv.getContext('2d'); SC.cx = c; SC.w = 512; SC.h = 512;
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1e7a9a'); g.addColorStop(1, '#06243a'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    c.globalAlpha = 0.15; c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(60 + i * 120, 0); c.lineTo(110 + i * 120, 0); c.lineTo(200 + i * 120, 512); c.lineTo(130 + i * 120, 512); c.fill(); } c.globalAlpha = 1;
    reef(512, 2.2, 1, 1);
    sub(190, 230, 3.6, SKINS[0], 0.4, true);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#7fffe0'; c.shadowBlur = 30; c.font = '96px serif'; c.save(); c.translate(400, 170); c.scale(-1, 1); c.fillText('🐠', 0, 0); c.restore(); c.shadowBlur = 0;
    for (const [x, y, r] of [[120, 110, 16], [150, 70, 10], [330, 330, 13]]) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } });
  await p.screenshot({ path: path.join(OUT, 'icon-512.png') }); await ctx.close(); console.log('OK icon-512.png');
  await b.close();
})();
