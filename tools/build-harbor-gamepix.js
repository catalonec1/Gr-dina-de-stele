// Build GamePix pentru Lantern Harbor: ia harbor/index.html (din git, ref dat ca argument),
// adaugă SDK GamePix v3 și un adaptor: pauză/reluare = sunet oprit; interstitial doar la pauze naturale
// (Port nou / revenire din meniu, niciodată la prima pornire, cel mult o dată la 3 minute); happyMoment la corabia aurie.
// Folosire: node tools/build-harbor-gamepix.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'lantern-harbor-gamepix.zip');
let html = execSync(`git show ${ref}:harbor/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
const sdk = '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>\n';
const adapter = `<script>
(function () {
  var gp = window.GamePix; if (!gp || !gp.ads) return;
  var paused = false, inAd = false, last = Date.now(), plays = 0;
  function mute() { try { if (AC) AC.suspend(); } catch (e) {} }
  function unmute() { if (paused || inAd) return; try { if (AC) AC.resume(); } catch (e) {} }
  gp.events.on('pause', function () { paused = true; mute(); });
  gp.events.on('resume', function () { paused = false; unmute(); });
  function ad(then) {
    if (Date.now() - last < 180000) { then(); return; }
    last = Date.now(); inAd = true; mute();
    Promise.resolve().then(function () { return gp.ads.interstitial(); }).catch(function () {}).then(function () { inAd = false; then(); unmute(); });
  }
  var p0 = play;
  play = function () { var a = arguments, self = this; plays++; if (plays === 1) return p0.apply(self, a); ad(function () { p0.apply(self, a); }); };
  try { document.getElementById('bPlay').onclick = play; } catch (e) {}
  var n0 = newHarbor;
  newHarbor = function () { var r = n0.apply(this, arguments); if (r) ad(function () {}); return r; };
  var c0 = catchShip;
  catchShip = function () { var r = c0.apply(this, arguments); try { if (r) gp.happyMoment('golden-ship'); } catch (e) {} return r; };
})();
</script>
`;
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function play(', 'function newHarbor(', 'function catchShip(', 'let AC']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'harbor-gp-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
