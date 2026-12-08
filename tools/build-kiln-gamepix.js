// Build GamePix pentru Clay & Kiln: ia kiln/index.html (din git, ref dat ca argument),
// adaugă SDK GamePix v3 și un adaptor: pauză/reluare = sunet oprit; interstitial doar la pauze naturale
// (revenire din meniu / Atelier nou, niciodată la prima pornire, cel mult o dată la 3 minute);
// happyMoment la ardere perfectă și la comandă livrată.
// Folosire: node tools/build-kiln-gamepix.js <git-ref> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ref = process.argv[2] || 'HEAD', outZip = path.resolve(process.argv[3] || 'clay-and-kiln-gamepix.zip');
let html = execSync(`git show ${ref}:kiln/index.html`, { encoding: 'utf8', maxBuffer: 1 << 24 });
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
  var n0 = newShop;
  newShop = function () { var r = n0.apply(this, arguments); if (r) ad(function () {}); return r; };
  var f0 = fireKiln;
  fireKiln = function () { var r = f0.apply(this, arguments); try { if (r === 2) gp.happyMoment('perfect-fire'); } catch (e) {} return r; };
  var d0 = deliver;
  deliver = function () { var r = d0.apply(this, arguments); try { if (r) gp.happyMoment('order-delivered'); } catch (e) {} return r; };
})();
</script>
`;
// Layout pentru iframe scurt landscape (GamePix testează 800x450 și 640x360): panoul lateral apare
// de la orice landscape (nu doar de la 820px), cu lățime 45% (280–400px); meniul se compactează la înălțime mică.
const SUBS = [
  ['function arena() { return wide ? { x: 0, y: 0, w: W - 400, h: H }', 'function SWd() { return Math.min(400, Math.max(280, Math.round(W * 0.45))); }\nfunction arena() { return wide ? { x: 0, y: 0, w: W - SWd(), h: H }'],
  ['wide = W >= 820 && W > H;', 'wide = W > H * 1.2 && W >= 560;'],
  ["if (wide) Object.assign(sd.style, { left: (W - 400) + 'px', top: '0', width: '400px', height: H + 'px' });", "if (wide) Object.assign(sd.style, { left: (W - SWd()) + 'px', top: '0', width: SWd() + 'px', height: H + 'px' });"],
  ['</style>', '@media (max-height:520px) and (orientation:landscape){#menu h1{font-size:min(15vh,64px);white-space:nowrap;line-height:1.15;margin-top:22px}#menu h1 span{display:inline;margin:0 .25em;letter-spacing:2px;font-size:.7em}#menu .sub{margin:6px 18px 8px;font-size:14px}button.big{padding:9px 0;font-size:18px;margin:4px 0}.row{margin-top:6px}#tip{font-size:13px;padding:6px 10px}}\n</style>'],
];
for (const [a, b] of SUBS) { if (html.split(a).length !== 2) throw new Error('patch layout: nu găsesc exact o dată: ' + a.slice(0, 60)); html = html.replace(a, b); }
if (!html.includes('</head>') || !html.includes('</body>')) throw new Error('index.html fără </head> sau </body>');
for (const fn of ['function play(', 'function newShop(', 'function fireKiln(', 'function deliver(', 'let AC']) if (!html.includes(fn)) throw new Error('lipsește ' + fn);
html = html.replace('</head>', sdk + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, adapter + '</body>');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-gp-'));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.rmSync(outZip, { force: true });
execSync(`zip -q -X ${JSON.stringify(outZip)} index.html`, { cwd: dir });
console.log('ok', outZip, fs.statSync(outZip).size);
