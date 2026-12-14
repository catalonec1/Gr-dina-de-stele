// Build GameDistribution pentru Clay & Kiln: ia kiln/index.html (din git), adaugă SDK GD (main.min.js)
// cu GD_OPTIONS.gameId și un adaptor: SDK_GAME_PAUSE/SDK_GAME_START = sunet oprit/pornit;
// reclamă la prima pornire a unui nivel (preroll) și apoi doar între niveluri, cel mult o dată la 3 minute.
// Folosire: GD_GAME_ID=<id> node tools/build-kiln-gd.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const gid = process.env.GD_GAME_ID; if (!/^[0-9a-f]{32}$/.test(gid || '')) throw new Error('GD_GAME_ID lipsă/invalid');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'clay-and-kiln-gd.zip');
let html = execSync(`git show ${ref}:kiln/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
const sdk = `<script>
var GDP = { paused: false };
window.GD_OPTIONS = { gameId: ${JSON.stringify(gid)}, onEvent: function (ev) {
  if (ev.name === 'SDK_GAME_PAUSE') { GDP.paused = true; try { if (AC) AC.suspend(); } catch (e) {} }
  if (ev.name === 'SDK_GAME_START') { GDP.paused = false; try { if (AC) AC.resume(); } catch (e) {} }
} };
(function (d, s, id) { var js, fjs = d.getElementsByTagName(s)[0]; if (d.getElementById(id)) return; js = d.createElement(s); js.id = id;
  js.src = 'https://html5.api.gamedistribution.com/main.min.js'; fjs.parentNode.insertBefore(js, fjs); })(document, 'script', 'gamedistribution-jssdk');
</script>
`;
const adapter = `<script>
(function () {
  var last = 0, played = 0;
  var s0 = play;
  play = function () {
    var args = arguments, self = this;
    var due = played === 0 || Date.now() - last >= 180000; played++;
    if (!due || !window.gdsdk || typeof gdsdk.showAd !== 'function') return s0.apply(self, args);
    last = Date.now();
    Promise.resolve().then(function () { return gdsdk.showAd(); }).catch(function () {}).then(function () { s0.apply(null, args); });
  };
  try { document.getElementById('bPlay').onclick = play; } catch (e) {}
})();
</script>
`;
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function play(', 'let AC']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-gd-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
