// ===== Abyss Reef — scena (canvas): coloana de apă, submarinul, creaturile, bulele, balena =====
const SC = { cv: null, cx: null, w: 1, h: 1, dpr: 1, t: 0, parts: [], floats: [], ripples: [], motes: [] };
const DEEP_C = [[124, 214, 228], [46, 140, 150], [24, 70, 110], [14, 22, 60], [8, 4, 22]];
function sceneInit() {
  SC.cv = document.getElementById('sc'); SC.cx = SC.cv.getContext('2d');
  for (let i = 0; i < 50; i++) SC.motes.push([Math.random(), Math.random(), Math.random()]);
  sceneResize(); addEventListener('resize', sceneResize);
}
function sceneResize() { const r = SC.cv.getBoundingClientRect(); SC.dpr = Math.min(2, devicePixelRatio || 1); SC.w = Math.max(1, r.width); SC.h = Math.max(1, r.height); SC.cv.width = SC.w * SC.dpr; SC.cv.height = SC.h * SC.dpr; }
function kk() { return Math.min(SC.w / 640, SC.h / 400) + 0.25; }
function surfY() { return SC.h * (0.14 - 0.2 * Math.min(1, depthNow() / 40)); }
function waterCol(d) { const f = Math.min(1, d / 600) * (DEEP_C.length - 1), i = Math.min(DEEP_C.length - 2, Math.floor(f)), p = f - i; const a = DEEP_C[i], b = DEEP_C[i + 1]; return a.map((v, j) => Math.round(v + (b[j] - v) * p)); }
const rgb = (a, m = 1) => `rgb(${a.map(v => Math.round(v * m)).join(',')})`;
function subPos() { const k = kk(), d = depthNow(), s0 = SC.h * 0.14; if (!S.dive) return { x: SC.w * 0.5, y: s0 + 4 * k }; const p = Math.min(1, d / 30); return { x: SC.w * 0.5 + Math.sin(SC.t * 0.7) * 10 * k, y: s0 + 4 * k + (SC.h * 0.5 - s0) * p + Math.sin(SC.t * 1.3) * 4 * k }; }
function crPos(c) { const p = (now() - c.t0) / c.dur; return { x: SC.w * (c.dir > 0 ? -0.08 + 1.16 * p : 1.08 - 1.16 * p), y: SC.h * c.y + Math.sin(p * 9 + c.i) * 8 * kk() }; }
function bubPos(b) { const p = (now() - b.t0) / b.dur; return { x: SC.w * b.x + Math.sin(p * 10 + b.x * 20) * 10 * kk(), y: SC.h * (1.02 - 0.75 * p) }; }
function whalePos() { const a = LIVE.whale, p = Math.min(1, (now() - a.t0) / a.dur); return { x: SC.w * (1.15 - 1.3 * p), y: SC.h * a.y + Math.sin(p * 12) * 5 * kk() }; }
function tokPos() { const a = LIVE.tok, p = (now() - a.t0) / a.dur; return { x: SC.w * a.x + Math.sin(p * 6) * 30, y: SC.h * (0.32 + 0.08 * Math.sin(p * 3)) }; }
function sceneHit(x, y) {
  const k = kk();
  if (LIVE.whale) { const a = whalePos(); if (Math.hypot(x - a.x, (y - a.y) * 1.6) < 52 * k) return { t: 'whale' }; }
  if (LIVE.tok) { const a = tokPos(); if (Math.hypot(x - a.x, y - a.y) < 30 * k) return { t: 'tok' }; }
  for (let i = LIVE.cr.length - 1; i >= 0; i--) { const c = LIVE.cr[i]; if (c.done || c.auto) continue; const a = crPos(c); if (Math.hypot(x - a.x, y - a.y) < 34 * k) return { t: 'cr', i }; }
  for (let i = LIVE.bub.length - 1; i >= 0; i--) { const a = bubPos(LIVE.bub[i]); if (Math.hypot(x - a.x, y - a.y) < 26 * k) return { t: 'bub', i }; }
  return null;
}
function draw(dt) {
  const c = SC.cx, w = SC.w, h = SC.h, k = kk(); SC.t += dt; const T = SC.t, mo = S.opts.motion;
  c.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const d = depthNow(), sy = surfY(), storm = S.storm && S.storm.ch == null || S.buffs.some(b => b.src === 'storm' && b.end > now());
  // cer
  const g0 = c.createLinearGradient(0, 0, 0, Math.max(1, sy)); g0.addColorStop(0, storm ? '#3a4458' : '#3f8fc8'); g0.addColorStop(1, storm ? '#6a7488' : '#a8dcf4'); c.fillStyle = g0; c.fillRect(0, 0, w, sy);
  if (!storm) { c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(w * 0.5, sy * 0.45, 14 * k, 0, 7); c.fill(); }
  // apa: culoarea depinde de adâncime
  const top = waterCol(d * 0.6), bot = waterCol(Math.min(600, d + 120));
  const g = c.createLinearGradient(0, Math.max(0, sy), 0, h); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot)); c.fillStyle = g; c.fillRect(0, Math.max(0, sy), w, h - Math.max(0, sy));
  // raze de lumină
  if (d < 150) { c.globalAlpha = 0.12 * (1 - d / 150); c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = (i * 0.23 + 0.05) * w + Math.sin(T * 0.3 + i) * 20; c.beginPath(); c.moveTo(x, sy); c.lineTo(x + 30 * k, sy); c.lineTo(x + 90 * k, h); c.lineTo(x + 40 * k, h); c.fill(); } c.globalAlpha = 1; }
  // particule în apă (se mișcă în sus când submarinul coboară)
  c.fillStyle = 'rgba(255,255,255,.35)'; for (const m of SC.motes) { const yy = ((m[1] - (mo ? d / 300 + T * 0.01 * m[2] : 0)) % 1 + 1) % 1; c.fillRect(m[0] * w, sy + yy * (h - sy), 1.6, 1.6); }
  if (d > 260) { for (const m of SC.motes.slice(0, 16)) { c.fillStyle = `rgba(120,255,220,${0.3 + 0.4 * Math.abs(Math.sin(T + m[2] * 9))})`; c.beginPath(); c.arc(m[2] * w, sy + m[0] * (h - sy), 2 * k, 0, 7); c.fill(); } }
  // valuri
  c.fillStyle = storm ? 'rgba(60,80,100,.9)' : 'rgba(220,245,255,.85)'; c.beginPath(); c.moveTo(0, sy); for (let x = 0; x <= w + 10; x += 10) c.lineTo(x, sy + Math.sin(x * 0.04 + T * (storm ? 5 : 2)) * (storm ? 5 : 2) * k); c.lineTo(w, sy + 6 * k); c.lineTo(0, sy + 6 * k); c.fill();
  // stația pe apă
  station(w * 0.66, sy, k);
  // reciful (vizibil aproape de suprafață)
  if (d < 40) reef(h, k, T, 1 - d / 40);
  // bule cu perle
  for (const b of LIVE.bub) { const a = bubPos(b); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.fillStyle = 'rgba(200,240,255,.25)'; c.beginPath(); c.arc(a.x, a.y, 15 * k, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(a.x, a.y, 6 * k, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(a.x - 2 * k, a.y - 2 * k, 2 * k, 0, 7); c.fill(); }
  // creaturile
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const cr of LIVE.cr) {
    const a = crPos(cr), s = SPECIES[cr.i], fresh = !S.sp[cr.i] || (cr.done || cr.auto) && S.sp[cr.i] === 1;
    c.save(); c.translate(a.x, a.y); if (cr.dir > 0) c.scale(-1, 1);
    c.shadowColor = d > 140 ? '#7fffe0' : 'rgba(255,255,255,.6)'; c.shadowBlur = (d > 140 ? 20 : 8) * k; c.font = (cr.i === 39 ? 54 : 30) * k + 'px serif'; c.globalAlpha = cr.done || cr.auto ? 0.6 : 1; c.fillText(s.ico, 0, 0); c.restore(); c.globalAlpha = 1; c.shadowBlur = 0;
    if (cr.done || cr.auto) { c.strokeStyle = '#7fffb0'; c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, 22 * k, 0, 7); c.stroke(); c.font = 'bold ' + 11 * k + 'px Trebuchet MS'; c.fillStyle = '#7fffb0'; c.fillText('✓', a.x + 18 * k, a.y - 18 * k); }
    else if (!S.sp[cr.i]) { c.font = 'bold ' + 12 * k + 'px Trebuchet MS'; c.fillStyle = '#ffe36b'; c.fillText('?', a.x + 18 * k, a.y - 18 * k); }
  }
  c.textBaseline = 'alphabetic';
  // submarinul
  const sk = SKINS.find(s => s.id === S.skin) || SKINS[0]; const P = subPos(); sub(P.x, P.y, k, sk, T, !!S.dive && d > 60);
  // balena
  if (LIVE.whale) { const a = whalePos(); whale(a.x, a.y, k, T); }
  if (LIVE.tok) { const a = tokPos(), z = season(); c.shadowColor = '#fff'; c.shadowBlur = 16 * k; c.font = (26 * k) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(z ? SEASON_ICO[z.s.id] : '❄️', a.x, a.y); c.shadowBlur = 0; c.textBaseline = 'alphabetic'; }
  // particule de sezon
  const z = S.tut >= 4 ? season() : null;
  if (z && mo) {
    if (SC.parts.length < 30 && Math.random() < dt * 6) SC.parts.push({ x: Math.random() * w, y: -10, v: 16 + Math.random() * 22, s: Math.random() * 6.28 });
    for (let i = SC.parts.length - 1; i >= 0; i--) { const p = SC.parts[i]; p.y += p.v * dt * k; p.x += Math.sin(T + p.s) * 10 * dt; if (p.y > sy + 4) { SC.parts.splice(i, 1); continue; } c.fillStyle = { frost: 'rgba(255,255,255,.9)', bloom: 'rgba(255,183,208,.9)', sun: 'rgba(255,220,90,.9)', harvest: 'rgba(240,140,50,.9)' }[z.s.id]; c.beginPath(); c.arc(p.x, p.y, 2.2 * k, 0, 7); c.fill(); }
  }
  // ploaie de furtună
  if (storm && mo) { c.strokeStyle = 'rgba(200,220,255,.5)'; c.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = ((i * 37 + T * 300) % (w + 40)) - 20, y = ((i * 53 + T * 500) % sy); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 10); c.stroke(); } }
  // adâncime și oxigen
  depthGauge(c, w, h, k, d);
  for (let i = SC.floats.length - 1; i >= 0; i--) { const f = SC.floats[i]; f.t += dt; if (f.t > 1) { SC.floats.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; c.font = 'bold ' + (15 * k) + 'px Trebuchet MS,sans-serif'; c.textAlign = 'center'; c.fillStyle = f.col || '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.s, f.x, f.y - f.t * 40); c.fillText(f.s, f.x, f.y - f.t * 40); }
  c.globalAlpha = 1;
}
function depthGauge(c, w, h, k, d) {
  const T = L(), x = w - 16 * k, y0 = surfY() + 30 * k, y1 = h * 0.72, md = Math.max(1, maxDepth());
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 3 * k, y0, 6 * k, y1 - y0);
  c.fillStyle = '#7fe0ff'; c.fillRect(x - 3 * k, y0, 6 * k, (y1 - y0) * Math.min(1, d / md));
  c.textAlign = 'right'; c.font = 'bold ' + (13 * k) + 'px Trebuchet MS'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3;
  const s1 = Math.round(d) + ' / ' + Math.round(md) + ' m'; c.strokeText(s1, x - 8 * k, y1 + 4 * k); c.fillText(s1, x - 8 * k, y1 + 4 * k);
  let s2;
  if (S.dive) { const left = Math.max(0, (S.dive.end - now()) / 1000); s2 = '🫁 ' + Math.ceil(left) + T.s; }
  else if (S.storm && S.storm.ch === 0) s2 = '🌩️ ' + T.shelter;
  else s2 = T.surfT + (S.tut >= 2 ? ' · ' + Math.max(0, Math.ceil((S.next.dive - now()) / 1000)) + T.s : '');
  c.font = 'bold ' + (12 * k) + 'px Trebuchet MS'; c.strokeText(s2, x - 8 * k, y1 + 22 * k); c.fillText(s2, x - 8 * k, y1 + 22 * k);
  c.textAlign = 'center';
}
function station(x, y, k) {
  const c = SC.cx; c.fillStyle = '#6b7a8a'; c.fillRect(x - 40 * k, y - 10 * k, 80 * k, 10 * k);
  c.fillStyle = '#e8eef4'; c.fillRect(x - 30 * k, y - 30 * k, 40 * k, 20 * k); c.fillStyle = '#ff7f6b'; c.fillRect(x - 30 * k, y - 34 * k, 40 * k, 5 * k);
  c.fillStyle = '#9fd8ef'; c.fillRect(x - 25 * k, y - 25 * k, 8 * k, 7 * k); c.fillRect(x - 12 * k, y - 25 * k, 8 * k, 7 * k);
  c.strokeStyle = '#4a5866'; c.lineWidth = 2 * k; c.beginPath(); c.moveTo(x + 22 * k, y - 10 * k); c.lineTo(x + 22 * k, y - 44 * k); c.lineTo(x + 36 * k, y - 10 * k); c.stroke();
  c.fillStyle = '#4a5866'; c.fillRect(x - 36 * k, y, 6 * k, 14 * k); c.fillRect(x + 30 * k, y, 6 * k, 14 * k);
}
function reef(h, k, T, a) {
  const c = SC.cx, w = SC.w, by = h; c.globalAlpha = a;
  c.fillStyle = '#d8c38a'; c.beginPath(); c.moveTo(0, by); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, by - 18 * k - Math.sin(x * 0.03) * 6 * k); c.lineTo(w, by); c.fill();
  const n = Math.min(30, 3 + Math.floor(Math.sqrt(totalHab()) * 2)); const cols = ['#ff7f6b', '#ffb347', '#c77dff', '#5fd3c6', '#ff6bd5', '#9be15d'];
  for (let i = 0; i < n; i++) {
    const x = ((i * 89 + 30) % (w - 20)) + 10, y = by - 16 * k - Math.sin(x * 0.03) * 6 * k, t = i % 3, col = cols[i % cols.length];
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3 * k;
    if (t === 0) { for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + j * 10 * k + Math.sin(T + i) * 4, y - 20 * k, x + j * 6 * k + Math.sin(T * 1.3 + i) * 6, y - 34 * k); c.stroke(); } }
    else if (t === 1) { c.beginPath(); c.arc(x, y - 8 * k, 10 * k, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x - 3 * k, y - 11 * k, 3 * k, 0, 7); c.fill(); }
    else { c.strokeStyle = '#3c9a5a'; c.lineWidth = 2.5 * k; c.beginPath(); c.moveTo(x, y); for (let s = 1; s <= 6; s++) c.lineTo(x + Math.sin(T * 1.5 + s + i) * 6 * k, y - s * 9 * k); c.stroke(); }
  }
  c.globalAlpha = 1;
}
function sub(x, y, k, sk, T, light) {
  const c = SC.cx;
  if (light) { const g = c.createRadialGradient(x + 40 * k, y, 4, x + 90 * k, y + 10 * k, 120 * k); g.addColorStop(0, 'rgba(255,250,200,.45)'); g.addColorStop(1, 'rgba(255,250,200,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 28 * k, y - 4 * k); c.lineTo(x + 180 * k, y - 60 * k); c.lineTo(x + 180 * k, y + 70 * k); c.fill(); }
  if (sk.glow) { c.shadowColor = sk.a; c.shadowBlur = 24 * k; }
  c.fillStyle = sk.b; c.beginPath(); c.ellipse(x, y, 34 * k, 18 * k, 0, 0, 7); c.fill(); c.shadowBlur = 0;
  c.fillRect(x - 10 * k, y - 26 * k, 18 * k, 12 * k); c.fillStyle = sk.a; c.fillRect(x - 2 * k, y - 34 * k, 3 * k, 9 * k);
  c.fillStyle = '#bfefff'; c.strokeStyle = sk.a; c.lineWidth = 3 * k; c.beginPath(); c.arc(x + 14 * k, y - 2 * k, 8 * k, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.arc(x - 8 * k, y + 1 * k, 5 * k, 0, 7); c.fill(); c.stroke();
  c.save(); c.translate(x - 36 * k, y); c.rotate(T * 12); c.fillStyle = sk.a; c.fillRect(-2 * k, -9 * k, 4 * k, 18 * k); c.restore();
}
function whale(x, y, k, T) {
  const c = SC.cx; c.fillStyle = '#4a6fa5'; c.beginPath(); c.ellipse(x, y, 54 * k, 22 * k, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(x + 46 * k, y); c.lineTo(x + 78 * k, y - 16 * k + Math.sin(T * 4) * 6 * k); c.lineTo(x + 74 * k, y + 14 * k + Math.sin(T * 4) * 6 * k); c.fill();
  c.fillStyle = '#d8e6f4'; c.beginPath(); c.ellipse(x - 6 * k, y + 10 * k, 40 * k, 10 * k, 0, 0, Math.PI); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 34 * k, y - 4 * k, 4 * k, 0, 7); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(x - 35 * k, y - 4 * k, 2 * k, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2 * k; const sp = (T * 2) % 1; c.globalAlpha = 1 - sp; c.beginPath(); c.moveTo(x - 20 * k, y - 22 * k); c.lineTo(x - 26 * k, y - 22 * k - 20 * k * sp); c.moveTo(x - 20 * k, y - 22 * k); c.lineTo(x - 14 * k, y - 22 * k - 20 * k * sp); c.stroke(); c.globalAlpha = 1;
}
