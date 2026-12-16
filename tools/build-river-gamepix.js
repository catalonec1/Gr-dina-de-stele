// Build GamePix pentru Paper River: ia river/index.html (din git, ref dat ca argument),
// adaugă SDK GamePix v3 și un adaptor: pauză/reluare = sunet oprit; interstitial doar la pornirea
// unei ture noi după una terminată (pauză naturală, cel mult o dată la 3 minute); happyMoment la record nou.
// Folosire: node tools/build-river-gamepix.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'paper-river-gamepix.zip');
let html = execSync(`git show ${ref}:river/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
const sdk = '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>\n';
const adapter = `<script>
(function () {
  var gp = window.GamePix; if (!gp || !gp.ads) return;
  var paused = false, inAd = false, last = Date.now(), played = 0;
  function mute() { try { if (AC) AC.suspend(); } catch (e) {} }
  function unmute() { if (paused || inAd) return; try { if (AC) AC.resume(); } catch (e) {} }
  gp.events.on('pause', function () { paused = true; mute(); });
  gp.events.on('resume', function () { paused = false; unmute(); });
  var s0 = startRun;
  startRun = function () {
    var args = arguments;
    if (played === 0 || Date.now() - last < 180000) { played++; return s0.apply(this, args); }
    last = Date.now(); inAd = true; mute(); played++;
    Promise.resolve().then(function () { return gp.ads.interstitial(); }).catch(function () {}).then(function () { inAd = false; s0.apply(null, args); unmute(); });
  };
  var g0 = gameOver;
  gameOver = function () { var b = S.best; var r = g0.apply(this, arguments);
    try { if (S.best > b) gp.happyMoment('new-best'); } catch (e) {} return r; };
})();
</script>
`;
const shortCss = `<style>
/* GamePix: iframe joase (800x450, 640x360, 620x349) */
@media (max-height:520px){
#menu{flex-direction:row;flex-wrap:wrap;justify-content:center;align-content:center;gap:0 10px;padding:0 max(3vw,calc(50vw - 280px))}
#menu h1{margin:0 0 2px;font-size:clamp(28px,8vh,44px);width:100%;text-align:center}
#menu .sub{display:none}
#menuInfo{width:100%;text-align:center;margin-bottom:4px}
#menu button.big{width:min(42vw,250px);font-size:17px;padding:9px 0;margin:4px 0}
#menu .row{width:100%;margin-top:8px!important}
#skins{flex:1;min-height:0;padding-bottom:12px}
.top{padding:6px 10px}
.card{max-height:94vh;overflow-y:auto;padding:12px 20px}
.card h3{font-size:20px;margin-bottom:4px}
.card p{margin:3px 0}
.card .big{font-size:16px;padding:8px 0;margin:4px 0}
}
</style>
`;
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function startRun(', 'function gameOver(', 'let AC']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', shortCss + sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'river-gp-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
