// Build GamePix pentru Starhaven Colony: ia star/index.html (din git, ref dat ca argument),
// adaugă SDK GamePix v3 și un adaptor: pauză/reluare = sunet oprit; interstitial doar la pauze naturale
// (revenire din meniu / relansarea navei, niciodată la prima pornire, cel mult o dată la 3 minute);
// happyMoment la poarta de salt construită.
// Folosire: node tools/build-star-gamepix.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'starhaven-colony-gamepix.zip');
let html = execSync(`git show ${ref}:star/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
const sdk = '<script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>\n';
const adapter = `<script>
(function () {
  var gp = window.GamePix; if (!gp || !gp.ads) return;
  var paused = false, inAd = false, last = Date.now(), plays = 0;
  function mute() { try { if (AU.ctx) AU.ctx.suspend(); } catch (e) {} }
  function unmute() { if (paused || inAd) return; try { if (AU.ctx) AU.ctx.resume(); } catch (e) {} }
  gp.events.on('pause', function () { paused = true; mute(); });
  gp.events.on('resume', function () { paused = false; unmute(); });
  function ad(then) {
    if (Date.now() - last < 180000) { then(); return; }
    last = Date.now(); inAd = true; mute();
    Promise.resolve().then(function () { return gp.ads.interstitial(); }).catch(function () {}).then(function () { inAd = false; then(); unmute(); });
  }
  var s0 = start;
  start = function () { var a = arguments, self = this; plays++; if (plays === 1) return s0.apply(self, a); ad(function () { s0.apply(self, a); }); };
  try { document.getElementById('bPlay').onclick = start; } catch (e) {}
  var l0 = launch;
  launch = function () { var r = l0.apply(this, arguments); if (r) ad(function () {}); return r; };
  var g0 = buildGate;
  buildGate = function () { var r = g0.apply(this, arguments); try { if (r) gp.happyMoment('jump-gate'); } catch (e) {} return r; };
})();
</script>
`;
// Layout pentru iframe scurt landscape (GamePix testează 800x450 și 640x360): panoul lateral apare la orice landscape
// (nu doar de la 860px), cu lățime 48% (max 440px).
const CSS = '@media (max-width:859px) and (min-aspect-ratio:6/5){#app{flex-direction:row}#scene{flex:1 1 auto;min-height:0}#panel{flex:0 0 min(48%,440px);border-top:none;border-left:1px solid var(--line)}}';
if (html.split('</style>').length < 2) throw new Error('lipsește </style>');
html = html.replace('</style>', CSS + '\n</style>');
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function start(', 'function launch(', 'function buildGate(', 'const AU =']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'star-gp-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
