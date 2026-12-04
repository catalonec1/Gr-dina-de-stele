// Capturi și coperți: node star/tools/shots.js → star/launch/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.resolve(__dirname, '..', 'launch'); fs.mkdirSync(OUT, { recursive: true });
const MID = `S.tut=4;S.story=9;S.ch=2;S.obj=[31,31,5,0,0];S.own=[60,55,50,45,40,30,28,20,12,0,0,0,0,0,0];S.bu=[4,3,3,2,2,1,1,1,0,0,0,0,0,0,0];S.cr=4.2e10;S.ore=2.3e5;S.alloy=8.8e4;S.data=34;S.res=['drills','gloves2','bunks'];S.gup=['gloves','grid','servo','radar','bits'];S.crew={n:7,free:1,mine:2,eng:3,lab:1,hangar:1};S.sec[0]=[2,2,2,2,2,2];S.sec[1]=[2,2,2,2,2,0];S.sec[2]=[2,0,0,0,0,0];S.st.taps=2000;S.st.scan=12;S.total=2e11;S.life=5e11;S.skins=['classic','cinder','glacius','frost0'];S.skin='glacius';S.ach=[0,1,2,3,6,7,9,10,14,15,17,20,22,25];`;
const LATE = `S.tut=4;S.story=9;S.ch=4;S.beacon=1;S.obj=[31,31,63,31,3];S.own=[180,175,170,165,160,150,140,130,120,110,100,90,80,70,55];S.bu=[6,6,6,5,5,5,5,5,4,4,4,4,3,3,2];S.cr=3.3e20;S.ore=4e9;S.alloy=2e9;S.data=420;S.dm=12;S.dmEarned=310;S.perk=['momentum','hands','cache','veins','lure','stasis'];S.res=RES.map(r=>r.id).slice(0,10);S.gup=GUP.filter(g=>g.c<1e20).map(g=>g.id);S.crew={n:16,free:2,mine:4,eng:7,lab:3,hangar:2};S.skins=['classic','cinder','glacius','verdant','tempest','frost0','frost1','frost2'];S.skin='frost2';S.st.launch=4;S.st.scan=26;S.total=1e21;S.life=5e22;S.ach=[...Array(26).keys()];S.sec=SECTORS.map((r,i)=>r.map((_,j)=>i<4||j<3?2:0));`;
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
  const METS = "startShower();S.shower.next=now()+1e9;LIVE.mets=[{x:.3,t0:now()-1200,dur:4000,r:1.2},{x:.62,t0:now()-2000,dur:4200,r:.9},{x:.82,t0:now()-600,dur:3800,r:1.1}];";
  await shot('menu-mobile-en.png', M, 'en-US', null, null, 300);
  await shot('game-mobile-en.png', M, 'en-US', MID, "spawnComet();LIVE.comet.t0=now()-6000;LIVE.comet.y=.2;" + METS + "for(let i=0;i<4;i++)float(120+i*40,200+i*8,'+'+fmt(tapPower()));", 300);
  await shot('campaign-mobile-ro.png', M, 'ro-RO', MID, "setTab('camp');", 500);
  await shot('fleet-mobile-en.png', M, 'en-US', MID, "S.fleet=[{ch:2,i:1,end:now()-1},null,null];setTab('fleet');", 500);
  await shot('crew-mobile-en.png', M, 'en-US', MID, "spawnFlare();setTab('crew');", 600);
  await shot('festival-mobile-en.png', M, 'en-US', MID + "CLOCK.forceSeason='frost';", "evSync();S.ev.tot=140;S.ev.cur=140;S.ev.claimed=4;spawnTok();LIVE.tok.t0=now()-3800;setTab('event');", 900);
  await shot('launch-mobile-ru.png', M, 'ru-RU', LATE, "setTab('launch');", 500);
  await shot('desktop-en.png', D, 'en-US', LATE, "spawnComet();LIVE.comet.t0=now()-7000;LIVE.comet.y=.16;useAbil('oc');setTab('camp');", 700);
  await shot('desktop-ro.png', D, 'ro-RO', MID, "spawnTrader();" + METS + "setTab('main');", 600);
  await shot('desktop-ru.png', D, 'ru-RU', LATE, "S.fleet=[{ch:4,i:4,end:now()+2400e3},{pid:'deep',end:now()+9000e3,c:1,alloy:1,data:1,ev:1},null];setTab('fleet');", 800);
  const scene = (await shot('_s', { width: 1300, height: 760 }, 'en-US', LATE, "['panel','hud','abils','banner'].forEach(i=>document.getElementById(i).style.display='none');sceneResize();spawnComet();LIVE.comet.t0=now()-6500;LIVE.comet.y=.16;" + METS, 900, { x: 0, y: 0, width: 1300, height: 760 })).toString('base64');
  const cover = async (name, w, h, icon) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); const k = Math.min(w / 1280, h / 720);
    const html = icon
      ? `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) ${-380 * w / 512}px ${-180 * w / 512}px/${1300 * w / 512 * 0.9}px auto"></body>`
      : `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:url(data:image/png;base64,${scene}) center/cover;font-family:'Trebuchet MS',sans-serif;position:relative">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,6,15,.6),rgba(5,6,15,0) 50%)"></div>
        <div style="position:absolute;left:0;right:0;top:${h * .06}px;text-align:center;line-height:.9;font-weight:900;font-size:${120 * k}px;color:#eef2ff;text-shadow:0 ${7 * k}px 0 #6e2a1c,0 0 ${44 * k}px rgba(255,180,110,.6)">Starhaven<br><span style="font-size:.66em;color:#7fe0ff;text-shadow:0 ${6 * k}px 0 #1c4a72,0 ${12 * k}px ${26 * k}px rgba(0,0,0,.5)">Colony</span></div>
        <div style="position:absolute;left:0;right:0;bottom:${h * .05}px;text-align:center;font-size:${34 * k}px;color:#eef2ff;font-weight:800;text-shadow:0 2px 10px rgba(0,0,0,.9)">idle space colony · story campaign</div></body>`;
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, name) }); await ctx.close(); console.log('OK', name);
  };
  await cover('cover-630x500.png', 630, 500); await cover('cover-1280x720.png', 1280, 720);
  // pictograma: desenată cu funcțiile scenei pe o pânză 512×512
  const ctx = await b.newContext({ viewport: { width: 512, height: 512 } }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(300);
  await p.evaluate(() => { window.draw = () => { }; document.body.innerHTML = '<canvas id="ic" width="512" height="512"></canvas>'; document.body.style.margin = 0; const cv = document.getElementById('ic'), c = cv.getContext('2d'); SC.cx = c;
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#070a1c'); g.addColorStop(1, '#1d2452'); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.6) + ')'; c.fillRect(Math.random() * 512, Math.random() * 330, 2.5, 2.5); }
    const pg = c.createRadialGradient(180, 420, 20, 256, 640, 330); pg.addColorStop(0, '#ffb37a'); pg.addColorStop(0.4, '#b5533c'); pg.addColorStop(1, '#6e2a1c'); c.shadowColor = '#ff8c42'; c.shadowBlur = 40; c.fillStyle = pg; c.beginPath(); c.arc(256, 690, 330, 0, 7); c.fill(); c.shadowBlur = 0;
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.16; c.save(); c.translate(256 + Math.cos(a) * 330, 690 + Math.sin(a) * 330); c.rotate(a + Math.PI / 2); building(i % 5, 3, i, PLANET_C[0]); c.restore(); }
    c.shadowColor = '#ffd36b'; c.shadowBlur = 30; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(410, 90, 26, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,211,107,.5)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(430, 82); c.lineTo(500, 56); c.stroke();
    ship(250, 210, 7, SKINS[0], -1, false); });
  await p.screenshot({ path: path.join(OUT, 'icon-512.png') }); await ctx.close(); console.log('OK icon-512.png');
  await b.close();
})();
