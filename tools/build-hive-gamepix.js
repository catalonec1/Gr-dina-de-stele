// Build GamePix pentru Hive Bloom: ia hive/index.html (din git, ref dat ca argument),
// adaugă SDK GamePix v3 și un adaptor: pauză/reluare = sunet oprit; interstitial doar la o rundă nouă
// (niciodată la prima, cel mult o dată la 3 minute); happyMoment la record nou.
// Layout pentru iframe scurt landscape (GamePix testează 800x450 și 640x360): fagurele în stânga, tava în dreapta.
// Folosire: node tools/build-hive-gamepix.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'hive-bloom-gamepix.zip');
let html = execSync(`git show ${ref}:hive/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
const sdk = '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>\n';
const adapter = `<script>
(function () {
  function short() { return CW > CH * 1.2 && CH < 560; }
  var r0 = resize;
  resize = function () {
    r0();
    if (!short()) return;
    var topH = 58, botH = 14, trayW = 170, avW = (CW - trayW) * 0.94, avH = CH - topH - botH;
    HS = Math.max(12, Math.min(avW / (Math.sqrt(3) * (2 * RAD + 1)), avH / (3 * RAD + 2)));
    OX = (CW - trayW) / 2; OY = topH + avH / 2;
  };
  addEventListener('resize', resize); resize();
  trayXY = function () { return short() ? [CW - 125, CH / 2 + 10] : [CW / 2, CH - 78]; };
  var gp = window.GamePix; if (!gp || !gp.ads) return;
  var paused = false, inAd = false, last = Date.now(), runs = 0;
  function mute() { try { if (AC) AC.suspend(); } catch (e) {} }
  function unmute() { if (paused || inAd) return; try { if (AC) AC.resume(); } catch (e) {} }
  gp.events.on('pause', function () { paused = true; mute(); });
  gp.events.on('resume', function () { paused = false; unmute(); });
  function ad(then) {
    if (Date.now() - last < 180000) { then(); return; }
    last = Date.now(); inAd = true; mute();
    Promise.resolve().then(function () { return gp.ads.interstitial(); }).catch(function () {}).then(function () { inAd = false; then(); unmute(); });
  }
  var s0 = startRun;
  startRun = function () { var a = arguments, self = this; runs++; if (runs === 1) return s0.apply(self, a); ad(function () { s0.apply(self, a); }); };
  var g0 = gameOver;
  gameOver = function () { var b = S.best, r = g0.apply(this, arguments); try { if (S.best > b) gp.happyMoment('new-best'); } catch (e) {} return r; };
})();
</script>
`;
const CSS = '@media (max-height:520px) and (orientation:landscape){#menu h1{margin:10px 0 2px;font-size:40px}#menu .sub{margin:0 16px 6px;font-size:13px}#menuInfo{margin-bottom:4px}button.big{font-size:16px;padding:8px 0;margin:3px 0}#menu .row{margin-top:6px!important}.card{max-height:94vh;overflow:auto}}';
if (html.split('</style>').length < 2) throw new Error('lipsește </style>');
html = html.replace('</style>', CSS + '\n</style>');
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function startRun(', 'function gameOver(', 'function resize(', 'function trayXY(', 'let AC =']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hive-gp-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
