// Capturi și coperți: node isles/tools/shots.js → isles/launch/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.resolve(__dirname, '..', 'launch'); fs.mkdirSync(OUT, { recursive: true });
const MID = `S.tut=4;S.story=9;S.isl=3;S.obj=[31,31,31,5,0,0];S.own=[60,55,50,45,40,30,28,20,12,8,3,0,0,0,0,0,0,0];S.bu=[4,3,3,2,2,1,1,1,0,0,0,0,0,0,0,0,0,0];S.coins=4.2e10;S.ore=2.3e5;S.bp=14;S.res=['wheels','smelt','signal'];S.gup=['lever','timetable','whistle','night','charts'];S.st.taps=2000;S.st.con=12;S.st.air=14;S.total=2e11;S.life=5e11;S.skins=['classic','meadow','copper','mist','frost0'];S.skin='copper';S.ach=[0,1,2,3,7,8,10,11,14,15,18,21,24];S.ach_n=S.ach.length;`;
const LATE = `S.tut=4;S.story=9;S.isl=5;S.sky=2;S.obj=[31,31,31,31,31,3];S.own=[180,180,175,170,165,160,150,140,130,120,110,100,90,80,70,55,40,25];S.bu=[6,6,6,5,5,5,5,5,4,4,4,4,4,3,3,3,2,1];S.coins=3.3e23;S.ore=4e9;S.bp=40;S.seals=12;S.sealsEarned=310;S.tree=['growth','hands','head','veins','gold','dusk'];S.res=RES.map(r=>r.id).slice(0,10);S.gup=GUP.filter(g=>g.c<1e20).map(g=>g.id);S.skins=['classic','meadow','copper','mist','crystal','ember','frost0','frost1','frost2'];S.skin='frost2';S.st.charter=4;S.st.exp=9;S.total=1e23;S.life=5e24;S.ach=[...Array(28).keys()];S.ach_n=28;`;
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
  await shot('menu-mobile-en.png', M, 'en-US', null, null, 300);
  await shot('game-mobile-en.png', M, 'en-US', MID, "spawnAir();LIVE.air.t0=now()-6500;LIVE.air.y=.2;for(let i=0;i<5;i++)float(120+i*30,200+i*8,'+'+fmt(tapPower()));", 300);
  await shot('campaign-mobile-ro.png', M, 'ro-RO', MID, "setTab('camp');", 500);
  await shot('storm-mobile-en.png', M, 'en-US', MID, "spawnWx('storm');setTab('ups');", 600);
  await shot('festival-mobile-en.png', M, 'en-US', MID + "CLOCK.forceSeason='frost';", "evSync();S.ev.tot=140;S.ev.cur=140;S.ev.claimed=4;spawnSnow();LIVE.snow.t0=now()-3800;setTab('event');", 900);
  await shot('charter-mobile-ru.png', M, 'ru-RU', LATE, "setTab('charter');", 500);
  await shot('desktop-en.png', D, 'en-US', LATE, "spawnAir();LIVE.air.t0=now()-8000;LIVE.air.y=.14;useAbil('od');setTab('camp');", 700);
  await shot('desktop-ro.png', D, 'ro-RO', MID, "spawnMerch();setTab('build');", 600);
  await shot('desktop-ru.png', D, 'ru-RU', LATE, "S.isl=4;S.exps=[{id:'long',end:now()+2400e3,c:1e20,ore:1e8,bp:3,ev:7},null,{id:'epic',end:now()-1,c:5e21,ore:1e9,bp:6,ev:25}];setTab('exp');spawnWx('aurora');", 800);
  const scene = (await shot('_s', { width: 1300, height: 760 }, 'en-US', LATE, "document.getElementById('panel').style.display='none';document.getElementById('hud').style.display='none';document.getElementById('abils').style.display='none';sceneResize();spawnAir();LIVE.air.t0=now()-5200;LIVE.air.y=.12;", 900, { x: 0, y: 0, width: 1300, height: 760 })).toString('base64');
  const cover = async (name, w, h, icon) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const k = Math.min(w / 1280, h / 720);
    const html = icon
      ? `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) ${-330 * w / 512}px ${-300 * w / 512}px/${1300 * w / 512 * 0.9}px auto"><div style="position:absolute;inset:0;border-radius:0;background:radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 45%,rgba(5,10,30,.5))"></div></body>`
      : `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) center/cover;font-family:'Trebuchet MS',sans-serif;position:relative">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,16,40,.55),rgba(8,16,40,0) 46%)"></div>
        <div style="position:absolute;left:0;right:0;top:${h * .06}px;text-align:center;line-height:.9;font-weight:900;font-size:${128 * k}px;color:#fff6dc;text-shadow:0 ${7 * k}px 0 #b4621c,0 0 ${44 * k}px rgba(255,200,100,.6)">Cloudrail<br><span style="font-size:.66em;color:#7fe0d0;text-shadow:0 ${6 * k}px 0 #1c6a72,0 ${12 * k}px ${26 * k}px rgba(0,0,0,.5)">Isles</span></div>
        <div style="position:absolute;left:0;right:0;bottom:${h * .05}px;text-align:center;font-size:${34 * k}px;color:#fff6dc;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.9)">idle sky railway · story campaign</div></body>`;
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name) }); await ctx.close(); console.log('OK', name);
  };
  await cover('cover-630x500.png', 630, 500); await cover('cover-1280x720.png', 1280, 720); await cover('icon-512.png', 512, 512, true);
  await b.close();
})();
