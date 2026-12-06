// Adaugă în build-urile GamePix o derulare cu degetul făcută în JS pentru meniuri (.screen) și liste (#list).
// Motiv: GamePix (în playerul lor de pe mobil) a semnalat de 2 ori că meniul nu se derulează cu degetul,
// deși derularea nativă merge în browser; varianta JS merge și când ceva din pagină blochează derularea nativă.
// Folosire: node tools/gamepix-touchscroll.js <zip-intrare> <zip-ieșire>
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const [inp, out] = process.argv.slice(2);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gpts-'));
execSync(`unzip -q "${path.resolve(inp)}" -d "${dir}"`);
const f = path.join(dir, 'index.html');
let html = fs.readFileSync(f, 'utf8');
const MARK = '/*gp-touchscroll*/';
if (!html.includes(MARK)) {
  const js = `<script>${MARK}
(function () {
  var SEL = '.screen, #list';
  function scroller(t) { for (var e = t; e && e !== document.body; e = e.parentElement) { if (e.matches && e.matches(SEL) && e.scrollHeight > e.clientHeight + 1) return e; } return null; }
  var el = null, y = 0, x = 0, moved = false, vy = 0, lt = 0, raf = 0;
  document.addEventListener('touchstart', function (ev) {
    moved = false; if (ev.touches.length !== 1) { el = null; return; }
    el = scroller(ev.target); if (!el) return; cancelAnimationFrame(raf);
    y = ev.touches[0].clientY; x = ev.touches[0].clientX; vy = 0; lt = Date.now();
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (ev) {
    if (!el) return; var t = ev.touches[0], dy = t.clientY - y;
    if (!moved && Math.abs(dy) < 6) return; moved = true;
    var now = Date.now(); el.scrollTop -= dy; vy = dy / Math.max(1, now - lt); lt = now; y = t.clientY;
    if (ev.cancelable) ev.preventDefault();
  }, { passive: false, capture: true });
  document.addEventListener('touchend', function () {
    if (!el || !moved) { el = null; return; } var e = el; el = null; var v = vy * 16;
    (function glide() { if (Math.abs(v) < 0.5) return; e.scrollTop -= v; v *= 0.94; raf = requestAnimationFrame(glide); })();
  }, { passive: true, capture: true });
  // un click după derulare nu trebuie să apese butonul de sub deget
  document.addEventListener('click', function (ev) { if (moved) { moved = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
})();
</script>
`;
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, js + '</body>');
  fs.writeFileSync(f, html);
}
execSync(`rm -f "${path.resolve(out)}" && zip -q -X "${path.resolve(out)}" index.html`, { cwd: dir });
console.log('ok', out, fs.statSync(out).size);
