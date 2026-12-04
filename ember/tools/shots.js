// Capturi și coperți: node ember/tools/shots.js → ember/launch/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.resolve(__dirname, '..', 'launch'); fs.mkdirSync(OUT, { recursive: true });
const MID = `S.tut=4;S.story=9;S.ch=2;S.obj=[15,15,5,0,0];S.lv=[120,105,90,75,52,30,0,0,0,0];S.stage=47;S.maxStage=47;S.best=47;S.gold=3.4e13;S.ember=9;S.souls=2;S.soulsEarned=6;S.perk=['kindle','fists'];S.guild={forge:4,vault:3,arena:2,tavern:1};S.relics={fang:2,coin:1,gauntlet:1,hourglass:2,map:1,crown:1,key:1};S.st.taps=3200;S.st.kills=9100;S.st.boss=40;S.st.quest=14;S.st.rekindle=1;S.skins=['classic','woods','crypt','frost0'];S.skin='crypt';S.ach=[0,1,2,5,6,8,9,12,13,15,19,22,26,28,30];S.quests=[{t:'kill',n:134,p:61,end:now()+14e5,ember:1,g:1e12},{t:'boss',n:2,p:1,end:now()+9e5,ember:2,g:1e12},{t:'goblin',n:1,p:0,end:now()+20e5,ember:2,g:1e12}];S.next.quest=now()+9e9;`;
const LATE = `S.tut=4;S.story=9;S.ch=4;S.obj=[15,15,15,15,5];S.lv=[400,380,350,320,300,260,220,180,140,60];S.stage=88;S.maxStage=88;S.best=91;S.gold=2.1e33;S.ember=31;S.souls=40;S.soulsEarned=310;S.perk=PERK.slice(0,8).map(r=>r.id);S.guild={forge:9,vault:8,arena:7,tavern:6,shrine:6,chapel:5};S.relics=Object.fromEntries(RELIC.slice(0,13).map((r,i)=>[r.id,1+i%4]));S.st.taps=21000;S.st.kills=150000;S.st.boss=420;S.st.quest=60;S.st.rekindle=6;S.skins=['classic','woods','crypt','peaks','citadel','frost0','frost1','frost2'];S.skin='frost1';S.ach=[...Array(28).keys()];`;
const CLEAN = `document.getElementById('toasts').innerHTML='';document.getElementById('tip').classList.remove('on');`;
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const shot = async (name, vp, locale, pre, code, wait = 900, clip) => {
    const ctx = await b.newContext({ viewport: vp, locale, deviceScaleFactor: 1 }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(400);
    if (pre !== null) {
      await p.evaluate(c => { eval(c); S.opts.sfx = 0; S.opts.mus = 0; }, pre || 'S.tut=4;S.story=9;');
      await p.click('#bPlay'); await p.waitForTimeout(250);
      for (let i = 0; i < 6 && await p.isVisible('#modal.on'); i++) { await p.click('#mbox [data-m=close], #mbox [data-m=login]'); await p.waitForTimeout(150); }
      await p.evaluate(() => { S.day.login = 0; spawnMon(); S.mon.wait = 0; });
    }
    if (code) await p.evaluate(c => eval(c), code); await p.waitForTimeout(wait); await p.evaluate(c => eval(c), CLEAN); await p.waitForTimeout(50);
    const buf = await p.screenshot(clip ? { clip } : { path: path.join(OUT, name) }); await ctx.close(); if (!clip) console.log('OK', name); return buf;
  };
  const M = { width: 405, height: 720 }, D = { width: 1280, height: 720 };
  const GOB = "spawnGoblin();LIVE.goblin.t0=now()-5200;";
  const FL = "for(let i=0;i<4;i++)float(250+i*22,190+i*14,(i%2?'💥':'')+fmt(tapDmg()*(i%2?5:1)),i%2?'#ff8a5a':'#fff6dc');";
  await shot('menu-mobile-en.png', M, 'en-US', null, null, 300);
  await shot('game-mobile-en.png', M, 'en-US', MID, GOB + FL + "setTab('main');", 250);
  await shot('map-mobile-ro.png', M, 'ro-RO', MID, "setTab('camp');", 500);
  await shot('guild-mobile-en.png', M, 'en-US', MID, "setTab('guild');", 500);
  await shot('relics-mobile-en.png', M, 'en-US', LATE, "setTab('relic');", 500);
  await shot('quests-mobile-en.png', M, 'en-US', MID, "spawnChest();setTab('quest');", 600);
  await shot('festival-mobile-en.png', M, 'en-US', MID + "CLOCK.forceSeason='frost';", "evSync();S.ev.tot=140;S.ev.cur=140;S.ev.claimed=4;spawnTok();LIVE.tok.t0=now()-3800;setTab('event');", 900);
  await shot('rekindle-mobile-ru.png', M, 'ru-RU', LATE, "setTab('soul');", 500);
  await shot('desktop-en.png', D, 'en-US', LATE, "S.stage=80;S.wave=0;spawnMon();S.mon.wait=0;useAbil('rally');" + FL + "setTab('main');", 400);
  await shot('desktop-ro.png', D, 'ro-RO', MID, "spawnMoon();" + GOB + "setTab('camp');", 300);
  await shot('desktop-ru.png', D, 'ru-RU', MID, "S.stage=45;S.wave=0;spawnMon();S.mon.wait=0;setTab('relic');", 500);
  const scene = (await shot('_s', { width: 1300, height: 760 }, 'en-US', MID, "['panel','hud','abils','banner'].forEach(i=>document.getElementById(i).style.display='none');sceneResize();S.stage=60;S.wave=0;spawnMon();S.mon.wait=0;", 700, { x: 0, y: 0, width: 1300, height: 760 })).toString('base64');
  const cover = async (name, w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const k = Math.min(w / 1280, h / 720);
    const html = `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) center/cover;font-family:'Trebuchet MS',sans-serif;position:relative">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,11,8,.65),rgba(20,11,8,0) 55%)"></div>
        <div style="position:absolute;left:0;right:0;top:${h * .06}px;text-align:center;line-height:.9;font-weight:900;font-size:${120 * k}px;color:#fff3e6;text-shadow:0 ${7 * k}px 0 #7a2a10,0 0 ${44 * k}px rgba(255,140,60,.7)">Ember<br><span style="font-size:.66em;color:#ffb347;text-shadow:0 ${6 * k}px 0 #5a3a12,0 ${12 * k}px ${26 * k}px rgba(0,0,0,.5)">Guild</span></div>
        <div style="position:absolute;left:0;right:0;bottom:${h * .05}px;text-align:center;font-size:${34 * k}px;color:#fff3e6;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.9)">idle fantasy RPG · story campaign</div></body>`;
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name) }); await ctx.close(); console.log('OK', name);
  };
  await cover('cover-630x500.png', 630, 500); await cover('cover-1280x720.png', 1280, 720);
  // pictograma: un erou cu flacără în fața unui monstru, desenat cu funcțiile scenei
  const ctx = await b.newContext({ viewport: { width: 512, height: 512 } }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(300);
  await p.evaluate(() => { window.draw = () => { }; document.body.innerHTML = '<canvas id="ic" width="512" height="512"></canvas>'; document.body.style.margin = 0; const cv = document.getElementById('ic'), c = cv.getContext('2d'); SC.cx = c;
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#2a0f0a'); g.addColorStop(1, '#9a3a1a'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#4a1c12'; c.beginPath(); c.moveTo(0, 512); for (let x = 0; x <= 520; x += 20) c.lineTo(x, 330 - 50 * (0.5 + 0.5 * Math.sin(x * 0.02 + 1)) - Math.abs(Math.sin(x * 0.06)) * 40); c.lineTo(512, 512); c.fill();
    c.fillStyle = '#2a110b'; c.fillRect(0, 410, 512, 102);
    monster(350, 330, 95, 2, 'king', 0, false);
    hero(150, 410, 5.2, 0, SKINS[0], 0.3);
    c.shadowColor = '#ffb347'; c.shadowBlur = 40; c.font = '120px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔥', 256, 105); c.shadowBlur = 0; });
  await p.screenshot({ path: path.join(OUT, 'icon-512.png') }); await ctx.close(); console.log('OK icon-512.png');
  await b.close();
})();
