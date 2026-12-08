// ===== scena animată pe canvas =====
const SC = { cv: null, cx: null, w: 1, h: 1, dpr: 1, t: 0, clouds: [], parts: [], floats: [], puffs: [], path: null, pathKey: '', stars: [], flash: 0 };
const ISL_P = [[0.17, 0.72], [0.42, 0.80], [0.68, 0.70], [0.86, 0.48], [0.62, 0.42], [0.36, 0.45]];
const ISL_C = [['#7cc965', '#8a6a4a', '#fff3a8'], ['#c98a55', '#6e4a32', '#ffd2a0'], ['#8fb3a8', '#5d6b73', '#e6f3ff'], ['#a6e6f2', '#4c6a9a', '#ffffff'], ['#b3613f', '#3a2622', '#ffb347'], ['#6b70c8', '#262a55', '#f7e27a']];
function sceneInit() {
  SC.cv = document.getElementById('sc'); SC.cx = SC.cv.getContext('2d');
  for (let i = 0; i < 9; i++) SC.clouds.push({ x: Math.random(), y: Math.random() * 0.9, s: 0.5 + Math.random(), v: 0.004 + Math.random() * 0.008 });
  for (let i = 0; i < 60; i++) SC.stars.push([Math.random(), Math.random() * 0.6, Math.random()]);
  sceneResize(); addEventListener('resize', sceneResize);
}
function sceneResize() {
  const r = SC.cv.getBoundingClientRect(); SC.dpr = Math.min(2, devicePixelRatio || 1);
  SC.w = Math.max(1, r.width); SC.h = Math.max(1, r.height); SC.cv.width = SC.w * SC.dpr; SC.cv.height = SC.h * SC.dpr; SC.pathKey = '';
}
function kk() { return Math.min(SC.w / 640, SC.h / 400) * 1.0 + 0.25; }
function islBox(k) { const p = ISL_P[k]; const rx = Math.min(SC.w * 0.125, SC.h * 0.2) * (k === S.isl && !S.won ? 1.12 : 1); return { x: p[0] * SC.w, y: p[1] * SC.h, rx, ry: rx * 0.34 }; }

// ---------- traseul șinelor ----------
function buildPath() {
  const key = S.isl + ':' + SC.w + 'x' + SC.h; if (SC.pathKey === key) return; SC.pathKey = key;
  const pts = []; const n = Math.min(S.isl, 5);
  if (n === 0) { const b = islBox(0); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push([b.x + Math.cos(a) * b.rx * 0.72, b.y - b.ry * 0.15 + Math.sin(a) * b.ry * 0.62]); } }
  else {
    const st = []; for (let k = 0; k <= n; k++) { const b = islBox(k); st.push([b.x, b.y - b.ry * 0.1]); }
    const seg = (a, b, lift) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - lift; for (let i = 0; i < 24; i++) { const t = i / 24; pts.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1]]); } };
    for (let k = 0; k < n; k++) seg(st[k], st[k + 1], SC.h * 0.1);
    for (let k = n; k > 0; k--) seg(st[k], st[k - 1], -SC.h * 0.05);
    pts.push(pts[0]);
  }
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  SC.path = { pts, len, L: len[len.length - 1] };
}
function at(s) {
  const P = SC.path; s = ((s % P.L) + P.L) % P.L; let lo = 0, hi = P.len.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.len[m] <= s) lo = m; else hi = m; }
  const a = P.pts[lo], b = P.pts[hi], f = (s - P.len[lo]) / Math.max(1e-6, P.len[hi] - P.len[lo]);
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

// ---------- cer ----------
function lerpC(a, b, f) { const p = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)); const A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * f)).join(',') + ')'; }
function skyCols() {
  const d = new Date(now()); const h = d.getHours() + d.getMinutes() / 60;
  const K = [[0, '#0b1430', '#1d2b5a'], [5.5, '#2a2f66', '#e7907a'], [7.5, '#6fb7f0', '#d6ecff'], [17, '#6fb7f0', '#d6ecff'], [19, '#5a4a8f', '#ff9a6b'], [21, '#0b1430', '#1d2b5a'], [24, '#0b1430', '#1d2b5a']];
  for (let i = 0; i < K.length - 1; i++) if (h >= K[i][0] && h < K[i + 1][0]) { const f = (h - K[i][0]) / (K[i + 1][0] - K[i][0]); return { top: lerpC(K[i][1], K[i + 1][1], f), bot: lerpC(K[i][2], K[i + 1][2], f), night: h < 6 || h > 20 }; }
  return { top: '#6fb7f0', bot: '#d6ecff', night: false };
}
function buffOn(src) { const t = now(); return S.buffs.some(b => b.src === src && b.end > t); }

// ---------- desen ----------
function draw(dt) {
  const c = SC.cx, w = SC.w, h = SC.h, k = kk(); SC.t += dt; const T = SC.t; const mo = S.opts.motion;
  c.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const sky = skyCols(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sky.top); g.addColorStop(1, sky.bot); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (sky.night) { c.fillStyle = '#fff'; for (const s of SC.stars) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(T * 0.8 + s[2] * 9)); c.fillRect(s[0] * w, s[1] * h, 1.6, 1.6); } c.globalAlpha = 1; }
  // aurora
  if (buffOn('aurora') || (S.wx && S.wx.t === 'aurora')) for (let b = 0; b < 3; b++) { c.beginPath(); for (let x = 0; x <= w; x += 12) c.lineTo(x, h * (0.12 + b * 0.05) + Math.sin(x * 0.012 + T * (0.6 + b * 0.2)) * 14 * k); c.strokeStyle = ['rgba(120,255,190,.35)', 'rgba(170,120,255,.3)', 'rgba(120,220,255,.25)'][b]; c.lineWidth = 16 * k; c.stroke(); }
  // nori depărtați
  for (const cl of SC.clouds) { if (mo) cl.x += cl.v * dt; if (cl.x > 1.2) cl.x = -0.2; cloud(cl.x * w, cl.y * h, 30 * cl.s * k, sky.night ? 'rgba(200,210,255,.1)' : 'rgba(255,255,255,.38)'); }
  // insule
  buildPath();
  for (let i = 5; i >= 0; i--) drawIsland(i, k, T);
  // șine
  const P = SC.path; c.lineCap = 'round';
  c.beginPath(); P.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = 'rgba(60,40,30,.75)'; c.lineWidth = 5 * k; c.stroke();
  c.setLineDash([2 * k, 6 * k]); c.strokeStyle = 'rgba(255,235,200,.8)'; c.lineWidth = 2 * k; c.stroke(); c.setLineDash([]);
  // trenuri
  const sk = SKINS.find(s => s.id === S.skin) || SKINS[0]; const nT = 1 + Math.min(9, Math.floor(Math.log2(1 + totalBld()) / 1.1));
  const speed = 46 * k * (buffM('prod') > 1 ? 1.8 : 1);
  for (let i = 0; i < nT; i++) { const s0 = (mo ? T * speed : 0) + i * P.L / nT; for (let j = 0; j < 3; j++) { const q = at(s0 - j * 15 * k); car(q.x, q.y, q.ang, j === 0, sk, k); if (j === 0 && mo && Math.random() < dt * 2) SC.puffs.push({ x: q.x, y: q.y - 9 * k, t: 0 }); } }
  for (let i = SC.puffs.length - 1; i >= 0; i--) { const p = SC.puffs[i]; p.t += dt; p.y -= 14 * dt * k; if (p.t > 1.2) { SC.puffs.splice(i, 1); continue; } c.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - p.t / 1.2)) + ')'; c.beginPath(); c.arc(p.x, p.y, (3 + p.t * 5) * k, 0, 7); c.fill(); }
  // dirijabil auriu
  if (LIVE.air) { const a = airPos(); airship(a.x, a.y, k, T); }
  // tren de festival
  if (LIVE.snow) { const a = snowPos(); const z = season(); car(a.x, a.y, Math.PI, true, SKINS.find(s => s.id === (z ? z.s.id : 'frost') + '2') || sk, k * 1.25, true); c.font = (18 * k) + 'px serif'; c.textAlign = 'center'; c.fillText(z ? z.s.ico : '❄️', a.x, a.y - 16 * k + Math.sin(T * 5) * 3); }
  // vreme
  if (buffOn('storm') || (S.wx && S.wx.t === 'storm')) { c.fillStyle = 'rgba(20,25,45,.35)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(180,200,255,.5)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97 + T * 600) % (w + 40) - 20, y = (i * 53 + T * 900) % h; c.moveTo(x, y); c.lineTo(x - 6, y + 14); } c.stroke(); if (mo && Math.random() < dt * 0.4) SC.flash = 0.25; }
  if (buffOn('fog') || (S.wx && S.wx.t === 'fog')) { const fg = c.createLinearGradient(0, h * 0.3, 0, h); fg.addColorStop(0, 'rgba(235,240,250,0)'); fg.addColorStop(1, 'rgba(235,240,250,.55)'); c.fillStyle = fg; c.fillRect(0, 0, w, h); }
  if (buffOn('tail') || buffOn('gust')) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 14; i++) { const x = (i * 131 + T * 420) % (w + 200) - 100, y = (i * 71) % h; c.moveTo(x, y); c.lineTo(x + 60 * k, y); } c.stroke(); }
  if (SC.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + SC.flash + ')'; c.fillRect(0, 0, w, h); SC.flash -= dt; }
  // particule de sezon
  const z = S.tut >= 4 ? season() : null;
  if (z && mo) {
    if (SC.parts.length < 40 && Math.random() < dt * 8) SC.parts.push({ x: Math.random() * w, y: -10, v: 18 + Math.random() * 24, s: Math.random() * 6.28 });
    for (let i = SC.parts.length - 1; i >= 0; i--) {
      const p = SC.parts[i]; p.y += p.v * dt * k; p.x += Math.sin(T + p.s) * 12 * dt; if (p.y > h + 10) { SC.parts.splice(i, 1); continue; }
      const fx = z.s.fx; c.save(); c.translate(p.x, p.y); c.rotate(T + p.s);
      if (fx === 'snow') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(0, 0, 2.2 * k, 0, 7); c.fill(); }
      else if (fx === 'petal') { c.fillStyle = 'rgba(255,183,208,.9)'; c.beginPath(); c.ellipse(0, 0, 4 * k, 2 * k, 0, 0, 7); c.fill(); }
      else if (fx === 'leaf') { c.fillStyle = 'rgba(230,130,50,.9)'; c.beginPath(); c.ellipse(0, 0, 4.5 * k, 2.2 * k, 0, 0, 7); c.fill(); }
      else { c.fillStyle = ['#ffd23f', '#ee4266', '#3bceac'][i % 3]; c.beginPath(); c.moveTo(0, -5 * k); c.lineTo(3.5 * k, 0); c.lineTo(0, 5 * k); c.lineTo(-3.5 * k, 0); c.fill(); }
      c.restore();
    }
  }
  // texte plutitoare
  c.textAlign = 'center';
  for (let i = SC.floats.length - 1; i >= 0; i--) { const f = SC.floats[i]; f.t += dt; if (f.t > 1) { SC.floats.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; c.font = 'bold ' + (15 * k) + 'px Trebuchet MS,sans-serif'; c.fillStyle = f.col || '#fff6dc'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeText(f.s, f.x, f.y - f.t * 40); c.fillText(f.s, f.x, f.y - f.t * 40); }
  c.globalAlpha = 1;
}
function cloud(x, y, r, col) { const c = SC.cx; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r * 0.9, y + r * 0.15, r * 0.75, 0, 7); c.arc(x - r * 0.9, y + r * 0.2, r * 0.65, 0, 7); c.fill(); }
function drawIsland(i, k, T) {
  const c = SC.cx, b = islBox(i), col = ISL_C[i], open = i <= S.isl, bob = S.opts.motion ? Math.sin(T * 0.7 + i) * 3 : 0; const y = b.y + bob;
  c.save(); if (!open) c.globalAlpha = i === S.isl + 1 ? 0.55 : 0.28;
  c.fillStyle = col[1]; c.beginPath(); c.moveTo(b.x - b.rx, y);
  const jag = [0.25, 0.55, 0.4, 0.9, 0.5, 0.7, 0.3]; for (let j = 0; j < jag.length; j++) c.lineTo(b.x - b.rx + (j + 1) * 2 * b.rx / (jag.length + 1), y + b.rx * jag[j] * (j === 3 ? 1.05 : 0.8));
  c.lineTo(b.x + b.rx, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(b.x, y + b.ry * 0.6, b.rx * 0.95, b.ry * 0.7, 0, 0, Math.PI); c.fill();
  if (i === 4 && open) { c.fillStyle = 'rgba(255,120,40,.5)'; c.beginPath(); c.arc(b.x, y + b.rx * 0.55, b.rx * 0.18, 0, 7); c.fill(); }
  c.fillStyle = col[0]; c.beginPath(); c.ellipse(b.x, y, b.rx, b.ry, 0, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(b.x - b.rx * 0.2, y - b.ry * 0.3, b.rx * 0.6, b.ry * 0.4, 0, 0, 7); c.fill();
  if (open) {
    for (let j = 0; j < 3; j++) {
      const n = Math.min(4, Math.ceil(S.own[i * 3 + j] / 12)); for (let m = 0; m < n; m++) {
        const ang = -2.6 + (j * 4 + m) * 0.45, px = b.x + Math.cos(ang) * b.rx * 0.78, py = y + Math.sin(ang) * b.ry * 0.5 - 2;
        sprite(j, px, py, k * 0.9, col, T + m);
      }
    }
    if (i === S.isl && !S.won) { c.fillStyle = '#fff6dc'; c.font = 'bold ' + (11 * k) + 'px Trebuchet MS'; c.textAlign = 'center'; c.fillText('▼', b.x, y - b.ry - 26 * k + Math.sin(T * 3) * 3); }
  } else { cloud(b.x, y - b.ry * 0.2, b.rx * 0.55, 'rgba(255,255,255,.75)'); c.globalAlpha = 1; c.fillStyle = 'rgba(40,50,80,.8)'; c.font = 'bold ' + (16 * k) + 'px Trebuchet MS'; c.textAlign = 'center'; if (i === S.isl + 1) c.fillText('?', b.x, y); }
  c.restore();
}
function sprite(j, x, y, k, col, T) {
  const c = SC.cx;
  if (j === 0) { c.fillStyle = '#f4ead2'; c.fillRect(x - 5 * k, y - 8 * k, 10 * k, 8 * k); c.fillStyle = '#b5473a'; c.beginPath(); c.moveTo(x - 7 * k, y - 8 * k); c.lineTo(x, y - 14 * k); c.lineTo(x + 7 * k, y - 8 * k); c.fill(); }
  else if (j === 1) { c.fillStyle = '#e8e2d4'; c.fillRect(x - 3 * k, y - 16 * k, 6 * k, 16 * k); c.fillStyle = col[2]; c.fillRect(x - 4.5 * k, y - 19 * k, 9 * k, 4 * k); }
  else { const yy = y - 22 * k + Math.sin(T * 2) * 2; c.strokeStyle = 'rgba(80,60,40,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, yy + 6 * k); c.stroke(); c.fillStyle = col[2]; c.beginPath(); c.arc(x, yy, 6 * k, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(x + 2 * k, yy + 1 * k, 4 * k, 0, 7); c.fill(); }
}
function car(x, y, ang, eng, sk, k, glow) {
  const c = SC.cx; c.save(); c.translate(x, y); c.rotate(ang);
  if (glow || sk.glow) { c.shadowColor = sk.a; c.shadowBlur = 14 * k; }
  c.fillStyle = sk.b; c.beginPath(); c.roundRect ? c.roundRect(-6.5 * k, -7 * k, 13 * k, 8 * k, 2.5 * k) : c.rect(-6.5 * k, -7 * k, 13 * k, 8 * k); c.fill();
  c.shadowBlur = 0; c.fillStyle = sk.r; c.fillRect(-6.5 * k, -8.5 * k, 13 * k, 2.2 * k);
  c.fillStyle = sk.a; c.fillRect(-4 * k, -5 * k, 3 * k, 2.6 * k); c.fillRect(1 * k, -5 * k, 3 * k, 2.6 * k);
  if (eng) { c.fillStyle = sk.r; c.fillRect(3 * k, -12 * k, 2.6 * k, 4 * k); }
  c.fillStyle = '#222'; c.beginPath(); c.arc(-3.5 * k, 1.5 * k, 1.8 * k, 0, 7); c.arc(3.5 * k, 1.5 * k, 1.8 * k, 0, 7); c.fill();
  c.restore();
}
function airPos() { const a = LIVE.air, p = (now() - a.t0) / a.dur; return { x: -0.08 * SC.w + p * 1.16 * SC.w, y: a.y * SC.h + 26 + Math.sin(p * 20) * 5, p }; }
function snowPos() { const a = LIVE.snow, p = (now() - a.t0) / a.dur; return { x: 1.08 * SC.w - p * 1.16 * SC.w, y: SC.h * 0.3 - Math.sin(p * Math.PI) * SC.h * 0.12, p }; }
function airship(x, y, k, T) {
  const c = SC.cx; c.save(); c.translate(x, y); c.shadowColor = 'rgba(255,210,90,.9)'; c.shadowBlur = 18 * k;
  const g = c.createLinearGradient(0, -16 * k, 0, 16 * k); g.addColorStop(0, '#fff0a8'); g.addColorStop(1, '#e0a020'); c.fillStyle = g;
  c.beginPath(); c.ellipse(0, 0, 32 * k, 14 * k, 0, 0, 7); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = 'rgba(150,90,10,.6)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, 32 * k, 6 * k, 0, 0, 7); c.stroke();
  c.fillStyle = '#e0a020'; c.beginPath(); c.moveTo(-30 * k, 0); c.lineTo(-40 * k, -9 * k); c.lineTo(-40 * k, 9 * k); c.fill();
  c.fillStyle = '#7a4a1a'; c.fillRect(-9 * k, 15 * k, 18 * k, 6 * k);
  c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const a = T * 3 + i * 2.1; c.globalAlpha = 0.6 + 0.4 * Math.sin(a * 2); c.fillRect(Math.cos(a) * 38 * k, Math.sin(a) * 18 * k, 2.5, 2.5); }
  c.restore();
}
function sceneHit(x, y) {
  const k = kk();
  if (LIVE.air) { const a = airPos(); if (Math.hypot(x - a.x, y - a.y) < 46 * k) return 'air'; }
  if (LIVE.snow) { const a = snowPos(); if (Math.hypot(x - a.x, y - a.y) < 36 * k) return 'snow'; }
  return 'tap';
}
