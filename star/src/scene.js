// ===== Starhaven Colony — scena animată pe canvas =====
const SC = { cv: null, cx: null, w: 1, h: 1, dpr: 1, t: 0, stars: [], parts: [], floats: [], trail: [], flash: 0 };
const PLANET_C = [['#b5533c', '#6e2a1c', '#ffb37a'], ['#9fd8ef', '#4a7fa8', '#ffffff'], ['#5fbf6f', '#2c6a3c', '#d8ff9a'], ['#8a7fd8', '#3f357a', '#bfe9ff'], ['#e8c25a', '#7a4a8a', '#fff2b0']];
function sceneInit() {
  SC.cv = document.getElementById('sc'); SC.cx = SC.cv.getContext('2d');
  for (let i = 0; i < 140; i++) SC.stars.push([Math.random(), Math.random(), Math.random(), Math.random() < 0.08]);
  sceneResize(); addEventListener('resize', sceneResize);
}
function sceneResize() { const r = SC.cv.getBoundingClientRect(); SC.dpr = Math.min(2, devicePixelRatio || 1); SC.w = Math.max(1, r.width); SC.h = Math.max(1, r.height); SC.cv.width = SC.w * SC.dpr; SC.cv.height = SC.h * SC.dpr; }
function kk() { return Math.min(SC.w / 640, SC.h / 400) + 0.25; }
function planetBox() { const w = SC.w, h = SC.h; const R = Math.max(w * 0.62, h * 0.9); return { x: w * 0.5, y: h + R * 0.62, R }; }
function cometPos() { const a = LIVE.comet, p = Math.min(1, (now() - a.t0) / a.dur); return { x: SC.w * (1.1 - 1.2 * p), y: SC.h * (a.y + 0.12 * p) + Math.sin(p * 9) * 6 }; }
function metPos(m) { const p = (now() - m.t0) / m.dur; return { x: SC.w * m.x - 40 * p, y: -20 + p * (SC.h * 0.78) }; }
function tokPos() { const a = LIVE.tok, p = (now() - a.t0) / a.dur; return { x: SC.w * a.x + Math.sin(p * 6) * 30, y: SC.h * (0.18 + 0.1 * Math.sin(p * 3)) }; }
function sceneHit(x, y) {
  const k = kk();
  if (LIVE.comet) { const a = cometPos(); if (Math.hypot(x - a.x, y - a.y) < 34 * k) return { t: 'comet' }; }
  if (LIVE.tok) { const a = tokPos(); if (Math.hypot(x - a.x, y - a.y) < 30 * k) return { t: 'tok' }; }
  for (let i = LIVE.mets.length - 1; i >= 0; i--) { const a = metPos(LIVE.mets[i]); if (Math.hypot(x - a.x, y - a.y) < 30 * k * LIVE.mets[i].r) return { t: 'met', i }; }
  return null;
}
function draw(dt) {
  const c = SC.cx, w = SC.w, h = SC.h, k = kk(); SC.t += dt; const T = SC.t, mo = S.opts.motion;
  c.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const ch = Math.min(S.ch, 4), col = PLANET_C[ch];
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05060f'); g.addColorStop(1, '#141a3a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  // nebuloasă
  const ng = c.createRadialGradient(w * 0.75, h * 0.25, 0, w * 0.75, h * 0.25, w * 0.5); ng.addColorStop(0, col[0] + '44'); ng.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ng; c.fillRect(0, 0, w, h);
  const ng2 = c.createRadialGradient(w * 0.15, h * 0.4, 0, w * 0.15, h * 0.4, w * 0.35); ng2.addColorStop(0, 'rgba(120,80,220,.22)'); ng2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ng2; c.fillRect(0, 0, w, h);
  for (const s of SC.stars) { const x = ((s[0] + (mo ? T * 0.004 * (0.5 + s[2]) : 0)) % 1) * w; c.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(T * (0.5 + s[2]) + s[2] * 9)); c.fillStyle = s[3] ? '#ffe9b0' : '#fff'; c.fillRect(x, s[1] * h, s[3] ? 2.4 : 1.4, s[3] ? 2.4 : 1.4); }
  c.globalAlpha = 1;
  // planete îndepărtate (următoarele)
  for (let i = ch + 1; i < 5; i++) { const px = w * (0.12 + 0.2 * (i - ch)), py = h * (0.16 + 0.07 * (i % 2)), r = 8 * k + i * 1.5 * k; c.globalAlpha = 0.5; c.fillStyle = PLANET_C[i][0]; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,.7)'; c.font = (9 * k) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('?', px, py + 3 * k); }
  // planeta curentă
  const P = planetBox(); const pg = c.createRadialGradient(P.x - P.R * 0.3, P.y - P.R * 0.5, P.R * 0.1, P.x, P.y, P.R); pg.addColorStop(0, col[2]); pg.addColorStop(0.35, col[0]); pg.addColorStop(1, col[1]);
  c.shadowColor = col[0]; c.shadowBlur = 30 * k; c.fillStyle = pg; c.beginPath(); c.arc(P.x, P.y, P.R, 0, 7); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 2; for (let b = 1; b < 4; b++) { c.beginPath(); c.arc(P.x, P.y, P.R * (1 - b * 0.06), Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  if (ch === 3) { c.strokeStyle = 'rgba(200,190,255,.35)'; c.lineWidth = 6 * k; c.beginPath(); c.ellipse(P.x, P.y - P.R * 0.98, P.R * 0.9, P.R * 0.07, 0, Math.PI, 0); c.stroke(); }
  // colonie pe orizont
  const n = Math.min(26, 3 + Math.floor(Math.log2(1 + totalBld()) * 2.2));
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.034 * (w / P.R) * 1.6; const x = P.x + Math.cos(a) * P.R, y = P.y + Math.sin(a) * P.R;
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); building(i % 5, k, T + i, col); c.restore();
  }
  // nava-colonie pe orbită
  const sk = SKINS.find(s => s.id === S.skin) || SKINS[0]; const oa = (mo ? T * 0.25 : 0.6) % (Math.PI * 2);
  const sx = w * 0.5 + Math.cos(oa) * w * 0.38, sy = h * 0.36 + Math.sin(oa) * h * 0.12; const front = Math.sin(oa) > 0;
  ship(sx, sy, k * (front ? 1 : 0.75), sk, Math.cos(oa) < 0 ? 1 : -1, buffM('prod') > 1);
  // cometa aurie
  if (LIVE.comet) {
    const a = cometPos(); SC.trail.push({ x: a.x, y: a.y, t: 0 });
    for (let i = SC.trail.length - 1; i >= 0; i--) { const p = SC.trail[i]; p.t += dt; if (p.t > 0.8) { SC.trail.splice(i, 1); continue; } c.fillStyle = 'rgba(255,210,110,' + (0.5 * (1 - p.t / 0.8)) + ')'; c.beginPath(); c.arc(p.x + p.t * 30, p.y - p.t * 4, (7 - p.t * 7) * k, 0, 7); c.fill(); }
    c.shadowColor = '#ffd36b'; c.shadowBlur = 22 * k; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(a.x, a.y, 10 * k, 0, 7); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,211,107,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(a.x, a.y, (16 + Math.sin(T * 8) * 3) * k, 0, 7); c.stroke();
  } else SC.trail.length = 0;
  // meteoriți
  for (const m of LIVE.mets) {
    const a = metPos(m), r = 9 * k * m.r; c.strokeStyle = 'rgba(255,140,60,.55)'; c.lineWidth = r * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x + r * 2.2, a.y - r * 4); c.lineTo(a.x, a.y); c.stroke();
    c.fillStyle = '#8a6a5a'; c.beginPath(); c.arc(a.x, a.y, r, 0, 7); c.fill(); c.fillStyle = '#5a4238'; c.beginPath(); c.arc(a.x - r * 0.3, a.y - r * 0.2, r * 0.3, 0, 7); c.arc(a.x + r * 0.35, a.y + r * 0.25, r * 0.22, 0, 7); c.fill();
  }
  // simbol de festival
  if (LIVE.tok) { const a = tokPos(), z = season(); c.shadowColor = '#bfe6ff'; c.shadowBlur = 18 * k; c.font = (26 * k) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(z ? SEASON_ICO[z.s.id] : '❄️', a.x, a.y); c.shadowBlur = 0; c.textBaseline = 'alphabetic'; }
  // erupție solară
  if (S.flare || S.buffs.some(b => b.src === 'flare' && b.end > now())) { const fg = c.createRadialGradient(w, 0, 0, w, 0, w * 0.9); fg.addColorStop(0, 'rgba(255,170,60,.55)'); fg.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = fg; c.fillRect(0, 0, w, h); if (mo && Math.random() < dt * 0.5) SC.flash = 0.18; }
  if (SC.flash > 0) { c.fillStyle = 'rgba(255,230,190,' + SC.flash + ')'; c.fillRect(0, 0, w, h); SC.flash -= dt; }
  // particule de sezon
  const z = S.tut >= 4 ? season() : null;
  if (z && mo) {
    if (SC.parts.length < 36 && Math.random() < dt * 7) SC.parts.push({ x: Math.random() * w, y: -10, v: 16 + Math.random() * 22, s: Math.random() * 6.28 });
    for (let i = SC.parts.length - 1; i >= 0; i--) {
      const p = SC.parts[i]; p.y += p.v * dt * k; p.x += Math.sin(T + p.s) * 10 * dt; if (p.y > h + 10) { SC.parts.splice(i, 1); continue; }
      c.fillStyle = { frost: 'rgba(255,255,255,.85)', bloom: 'rgba(255,183,208,.9)', sun: 'rgba(255,220,90,.9)', harvest: 'rgba(240,140,50,.9)' }[z.s.id];
      c.beginPath(); c.arc(p.x, p.y, 2 * k, 0, 7); c.fill();
    }
  }
  // texte plutitoare
  c.textAlign = 'center';
  for (let i = SC.floats.length - 1; i >= 0; i--) { const f = SC.floats[i]; f.t += dt; if (f.t > 1) { SC.floats.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; c.font = 'bold ' + (15 * k) + 'px Trebuchet MS,sans-serif'; c.fillStyle = f.col || '#e8f4ff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.s, f.x, f.y - f.t * 40); c.fillText(f.s, f.x, f.y - f.t * 40); }
  c.globalAlpha = 1;
}
function building(j, k, T, col) {
  const c = SC.cx;
  if (j === 0) { c.fillStyle = '#d8e4f0'; c.beginPath(); c.arc(0, 0, 9 * k, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(120,200,255,.6)'; c.beginPath(); c.arc(0, 0, 6 * k, Math.PI, 0); c.fill(); }
  else if (j === 1) { c.fillStyle = '#8a95a8'; c.fillRect(-2 * k, -20 * k, 4 * k, 20 * k); c.fillStyle = (Math.sin(T * 3) > 0) ? '#ff5a5a' : '#5a2020'; c.beginPath(); c.arc(0, -21 * k, 2.2 * k, 0, 7); c.fill(); }
  else if (j === 2) { c.fillStyle = '#c0c8d8'; c.fillRect(-6 * k, -8 * k, 12 * k, 8 * k); c.fillStyle = col[2]; c.fillRect(-4 * k, -6 * k, 3 * k, 3 * k); c.fillRect(1 * k, -6 * k, 3 * k, 3 * k); }
  else if (j === 3) { c.strokeStyle = '#c0c8d8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12 * k); c.stroke(); c.save(); c.translate(0, -13 * k); c.rotate(Math.sin(T * 0.6) * 0.5); c.fillStyle = '#e8eef8'; c.beginPath(); c.ellipse(0, 0, 6 * k, 2.5 * k, 0, 0, Math.PI); c.fill(); c.restore(); }
  else { c.fillStyle = '#4a5a78'; c.fillRect(-7 * k, -5 * k, 14 * k, 5 * k); c.fillStyle = 'rgba(255,200,90,.85)'; c.fillRect(-6 * k, -4 * k, 12 * k, 1.5 * k); }
}
function ship(x, y, k, sk, dir, boost) {
  const c = SC.cx; c.save(); c.translate(x, y); c.scale(dir, 1);
  if (sk.glow || boost) { c.shadowColor = boost ? '#ffd36b' : sk.a; c.shadowBlur = 16 * k; }
  c.fillStyle = 'rgba(255,160,60,.85)'; c.beginPath(); c.moveTo(20 * k, -4 * k); c.lineTo((30 + Math.random() * 8) * k, 0); c.lineTo(20 * k, 4 * k); c.fill();
  c.fillStyle = sk.b; c.beginPath(); c.moveTo(-24 * k, 0); c.quadraticCurveTo(-10 * k, -11 * k, 20 * k, -7 * k); c.lineTo(20 * k, 7 * k); c.quadraticCurveTo(-10 * k, 11 * k, -24 * k, 0); c.fill();
  c.shadowBlur = 0; c.fillStyle = sk.a; c.fillRect(2 * k, -11 * k, 10 * k, 4 * k); c.fillRect(2 * k, 7 * k, 10 * k, 4 * k);
  c.fillStyle = 'rgba(120,210,255,.9)'; c.beginPath(); c.arc(-10 * k, -1 * k, 3.5 * k, 0, 7); c.fill();
  c.restore();
}
