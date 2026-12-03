// Capturi și coperți: node noodle/tools/shots.js → noodle/launch/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.resolve(__dirname, '..', 'launch'); fs.mkdirSync(OUT, { recursive: true });
const MID = `S.tut=4;S.story=9;S.ch=2;S.obj=[31,31,7,0,0];S.own=[60,55,50,45,40,30,28,20,12,0,0,0,0,0,0];S.gup=['ladle','lamps','jar','bell','menu','z0','wok'];S.c=4.2e10;S.pearl=2300;S.part={chef:6,waiter:6,knife:5,stove:4,sign:4};S.sp=SPECIES.map((s,i)=>i<4?45:i<8?[12,8,5,3][i-4]:i<12?[3,1,0,0][i-8]:0);S.st.taps=2000;S.st.served=900;S.total=2e11;S.life=5e11;S.skins=['classic','market','harbor','frost0'];S.skin='harbor';S.ach=[0,1,2,3,6,7,9,10,12,13,15,18,21,23,24,26];S.combo=12;`;
const LATE = `S.tut=4;S.story=9;S.ch=4;S.lantern=1;S.obj=[31,31,31,31,15];S.own=[180,175,170,165,160,150,140,130,120,110,100,90,80,70,55];S.gup=GUP.filter(g=>g.c<1e20).map(g=>g.id);S.c=3.3e20;S.pearl=3.1e5;S.tide=12;S.tideEarned=310;S.perk=PERK.slice(0,7).map(r=>r.id);S.part={chef:10,waiter:10,knife:10,stove:9,sign:9};S.sp=SPECIES.map((s,i)=>i<15?45:i<19?[12,4,6,2][i-15]:0);S.skins=['classic','market','harbor','oldtown','tech','frost0','frost1','frost2'];S.skin='tech';S.st.tides=4;S.st.served=9000;S.total=1e21;S.life=5e22;S.ach=[...Array(28).keys()];S.combo=31;`;
const CLEAN = `document.getElementById('toasts').innerHTML='';document.getElementById('tip').classList.remove('on');`;
// comenzi fixe pe tejghea (oprește sosirile și gătitul ca imaginea să fie stabilă)
const ORD = (n, crit) => `S.next.order=now()+9e5;S.orders=[];for(let j=0;j<${n};j++){const i=Math.min(4,S.ch)*4+(j%4),t=now()-j*3000;S.orders.push({i,w:workOf(i)*[.2,.6,.85,.4,.1][j%5],need:workOf(i),t0:t,end:t+patience()*1000*[.95,.7,.45,.85,.3][j%5],pt:patience(),crit:${crit ? 'j===0?1:0' : 0}});}cookRate=()=>0;`;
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
  const WH = "spawnWhale();LIVE.whale.t0=now()-7000;";
  await shot('menu-mobile-en.png', M, 'en-US', null, null, 300);
  await shot('game-mobile-en.png', M, 'en-US', MID, ORD(4) + "setTab('main');", 200);
  await shot('recipes-mobile-ro.png', M, 'ro-RO', MID, ORD(3) + "setTab('dex');", 300);
  await shot('kitchen-mobile-en.png', M, 'en-US', MID, ORD(4) + "setTab('sub');", 300);
  await shot('campaign-mobile-en.png', M, 'en-US', MID, ORD(2) + WH + "setTab('camp');", 400);
  await shot('festival-mobile-en.png', M, 'en-US', MID + "CLOCK.forceSeason='frost';", ORD(3) + "evSync();S.ev.tot=140;S.ev.cur=140;S.ev.claimed=4;spawnTok();LIVE.tok.t0=now()-3800;setTab('event');", 900);
  await shot('franchise-mobile-ru.png', M, 'ru-RU', LATE, ORD(5) + "setTab('tide');", 300);
  await shot('desktop-en.png', D, 'en-US', LATE, ORD(5) + "useAbil('promo');setTab('dex');", 300);
  await shot('desktop-ro.png', D, 'ro-RO', MID, ORD(3) + WH + "spawnStorm();setTab('main');", 500);
  await shot('desktop-ru.png', D, 'ru-RU', MID, ORD(4, 1) + "spawnWreck();setTab('sub');", 300);
  const scene = (await shot('_s', { width: 1300, height: 760 }, 'en-US', MID, "['panel','hud','abils','banner'].forEach(i=>document.getElementById(i).style.display='none');sceneResize();" + ORD(5) + WH, 150, { x: 0, y: 0, width: 1300, height: 760 })).toString('base64');
  const cover = async (name, w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const k = Math.min(w / 1280, h / 720);
    const html = `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) center/cover;font-family:'Trebuchet MS',sans-serif;position:relative">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(26,16,54,.75),rgba(26,16,54,0) 55%)"></div>
        <div style="position:absolute;left:0;right:0;top:${h * .05}px;text-align:center;line-height:.9;font-weight:900;font-size:${120 * k}px;color:#fff6ec;text-shadow:0 ${7 * k}px 0 #8a2a3a,0 0 ${44 * k}px rgba(255,180,80,.7)">Noodle<br><span style="font-size:.66em;color:#ffcf3f;text-shadow:0 ${6 * k}px 0 #7a5a1a,0 ${12 * k}px ${26 * k}px rgba(0,0,0,.5)">Street</span></div>
        <div style="position:absolute;left:0;right:0;bottom:${h * .05}px;text-align:center;font-size:${34 * k}px;color:#fff6ec;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.9)">cozy cooking tycoon · 20 recipes</div></body>`;
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name) }); await ctx.close(); console.log('OK', name);
  };
  await cover('cover-630x500.png', 630, 500); await cover('cover-1280x720.png', 1280, 720);
  // pictograma: un bol de tăiței aburind sub felinare
  const ctx = await b.newContext({ viewport: { width: 512, height: 512 } }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(300);
  await p.evaluate(() => { window.draw = () => { }; document.body.innerHTML = '<canvas id="ic" width="512" height="512"></canvas>'; document.body.style.margin = 0; const c = document.getElementById('ic').getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#4a2a5a'); g.addColorStop(1, '#1a1036'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5; i++) { const x = 56 + i * 100, y = 60 + Math.sin(Math.PI * (i + 0.5) / 5) * 40; c.fillStyle = ['#ff4d4d', '#ffcf3f', '#ff8c42'][i % 3]; c.shadowColor = c.fillStyle; c.shadowBlur = 30; c.beginPath(); c.ellipse(x, y, 26, 32, 0, 0, 7); c.fill(); } c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 10; c.lineCap = 'round'; for (const x of [200, 256, 312]) { c.beginPath(); c.moveTo(x, 250); c.bezierCurveTo(x - 30, 210, x + 30, 180, x, 140); c.stroke(); }
    c.fillStyle = '#ffcf3f'; c.strokeStyle = '#e0a020'; c.lineWidth = 9; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(130 + i * 40, 290); c.quadraticCurveTo(150 + i * 40, 250, 170 + i * 40, 290); c.stroke(); }
    c.fillStyle = '#d7263d'; c.beginPath(); c.moveTo(80, 290); c.lineTo(432, 290); c.quadraticCurveTo(420, 450, 256, 460); c.quadraticCurveTo(92, 450, 80, 290); c.fill();
    c.fillStyle = '#ffd166'; c.fillRect(80, 290, 352, 16); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(170, 360, 30, 50, -0.4, 0, 7); c.fill();
    c.strokeStyle = '#c8955a'; c.lineWidth = 14; c.beginPath(); c.moveTo(300, 300); c.lineTo(430, 120); c.moveTo(330, 305); c.lineTo(470, 140); c.stroke(); });
  await p.screenshot({ path: path.join(OUT, 'icon-512.png') }); await ctx.close(); console.log('OK icon-512.png');
  await b.close();
})();
