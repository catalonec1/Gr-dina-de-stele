// ===== Noodle Street — scena (canvas): strada de noapte, taraba, clienții cu comenzi, scuterul VIP =====
const SC = { cv: null, cx: null, w: 1, h: 1, dpr: 1, t: 0, parts: [], floats: [], stars: [], steam: [] };
const DIST_C = [
  { sky: ['#1a1036', '#4a2a5a'], bld: '#2a1a40', win: '#ffcf6b' },
  { sky: ['#0d2a3a', '#2a6a7a'], bld: '#16384a', win: '#9fe8ff' },
  { sky: ['#2a1a10', '#6a4a2a'], bld: '#3a2618', win: '#ffd6a0' },
  { sky: ['#0a0a2a', '#2e294e'], bld: '#1a1838', win: '#7fe0ff' },
  { sky: ['#05050f', '#1a1a3a'], bld: '#0e0e1e', win: '#ffcf3f' }
];
function sceneInit() {
  SC.cv = document.getElementById('sc'); SC.cx = SC.cv.getContext('2d');
  for (let i = 0; i < 60; i++) SC.stars.push([Math.random(), Math.random() * 0.35, Math.random()]);
  sceneResize(); addEventListener('resize', sceneResize);
}
function sceneResize() { const r = SC.cv.getBoundingClientRect(); SC.dpr = Math.min(2, devicePixelRatio || 1); SC.w = Math.max(1, r.width); SC.h = Math.max(1, r.height); SC.cv.width = SC.w * SC.dpr; SC.cv.height = SC.h * SC.dpr; }
function kk() { return Math.min(SC.w / 640, SC.h / 400) + 0.25; }
function counterY() { return SC.h * 0.7; }
function orderPos(k) { const n = Math.max(seats(), S.orders.length), x0 = SC.w * 0.1, x1 = SC.w * 0.9; return { x: x0 + (x1 - x0) * (k + 0.5) / n, y: counterY() - 70 * kk() }; }
function whalePos() { const a = LIVE.whale, p = Math.min(1, (now() - a.t0) / a.dur); return { x: SC.w * (1.1 - 1.2 * p), y: SC.h * 0.9 + Math.sin(p * 40) * 1.5 }; }
function tokPos() { const a = LIVE.tok, p = (now() - a.t0) / a.dur; return { x: SC.w * a.x + Math.sin(p * 6) * 30, y: SC.h * (0.3 + 0.08 * Math.sin(p * 3)) }; }
function sceneHit(x, y) {
  const k = kk();
  if (LIVE.whale) { const a = whalePos(); if (Math.hypot(x - a.x, y - a.y) < 46 * k) return { t: 'whale' }; }
  if (LIVE.tok) { const a = tokPos(); if (Math.hypot(x - a.x, y - a.y) < 30 * k) return { t: 'tok' }; }
  for (let i = 0; i < S.orders.length; i++) { const a = orderPos(i); if (Math.abs(x - a.x) < 42 * k && y > a.y - 40 * k && y < counterY() + 10 * k) return { t: 'order', i }; }
  return null;
}
function draw(dt) {
  const c = SC.cx, w = SC.w, h = SC.h, k = kk(); SC.t += dt; const T = SC.t, mo = S.opts.motion;
  c.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const z = Math.min(4, S.ch), P = DIST_C[z], rush = S.buffs.some(b => b.src === 'rushOn' && b.end > now()) || !!S.storm;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; for (const s of SC.stars) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(T + s[2] * 9)); c.fillRect(s[0] * w, s[1] * h, 1.5, 1.5); } c.globalAlpha = 1;
  // clădiri
  for (let i = 0; i < 9; i++) {
    const bw = w / 8, x = i * bw - bw * 0.3, bh = h * (0.28 + 0.18 * ((i * 37 + z * 11) % 7) / 7) * (z >= 3 ? 1.5 : 1);
    c.fillStyle = P.bld; c.fillRect(x, h * 0.6 - bh, bw * 0.92, bh);
    for (let yy = h * 0.6 - bh + 10 * k; yy < h * 0.56; yy += 16 * k) for (let xx = x + 6 * k; xx < x + bw * 0.85; xx += 14 * k) { if (((xx * 7 + yy * 3 + i) | 0) % 5 < 2) { c.fillStyle = P.win; c.globalAlpha = 0.55; c.fillRect(xx, yy, 6 * k, 8 * k); c.globalAlpha = 1; } }
  }
  // ghirlandă de felinare
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, h * 0.14); c.quadraticCurveTo(w / 2, h * 0.24, w, h * 0.14); c.stroke();
  for (let i = 1; i < 10; i++) { const x = w * i / 10, y = h * 0.14 + Math.sin(Math.PI * i / 10) * h * 0.1 * 0.95; c.fillStyle = ['#ff4d4d', '#ffcf3f', '#ff8c42'][i % 3]; c.shadowColor = c.fillStyle; c.shadowBlur = 12 * k; c.beginPath(); c.ellipse(x, y + 8 * k, 7 * k, 9 * k, 0, 0, 7); c.fill(); c.shadowBlur = 0; }
  // stradă
  c.fillStyle = '#2a2a33'; c.fillRect(0, h * 0.84, w, h * 0.16); c.fillStyle = 'rgba(255,255,255,.25)'; for (let x = (T * 20) % 60 - 60; x < w; x += 60) c.fillRect(x, h * 0.92, 30 * k, 3 * k);
  // taraba
  const sk = SKINS.find(s => s.id === S.skin) || SKINS[0]; stall(w, h, k, sk, T);
  // clienții și comenzile
  S.orders.forEach((o, i) => { const p = orderPos(i); customer(p.x, counterY() - 4 * k, k, i + o.t0 % 7, T, o.crit); bubble(p.x, p.y, k, o, T); });
  // aburi
  if (mo && Math.random() < dt * 8) SC.steam.push({ x: w * (0.2 + Math.random() * 0.6), y: counterY() + 10 * k, t: 0 });
  for (let i = SC.steam.length - 1; i >= 0; i--) { const s = SC.steam[i]; s.t += dt; if (s.t > 2) { SC.steam.splice(i, 1); continue; } c.fillStyle = `rgba(255,255,255,${0.18 * (1 - s.t / 2)})`; c.beginPath(); c.arc(s.x + Math.sin(s.t * 3) * 6, s.y - s.t * 30 * k, (4 + s.t * 6) * k, 0, 7); c.fill(); }
  if (LIVE.whale) { const a = whalePos(); scooter(a.x, a.y, k, T); }
  if (LIVE.tok) { const a = tokPos(), zz = season(); c.shadowColor = '#fff'; c.shadowBlur = 16 * k; c.font = (26 * k) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(zz ? SEASON_ICO[zz.s.id] : '❄️', a.x, a.y); c.shadowBlur = 0; c.textBaseline = 'alphabetic'; }
  const zs = S.tut >= 4 ? season() : null;
  if (zs && mo) {
    if (SC.parts.length < 30 && Math.random() < dt * 6) SC.parts.push({ x: Math.random() * w, y: -10, v: 16 + Math.random() * 22, s: Math.random() * 6.28 });
    for (let i = SC.parts.length - 1; i >= 0; i--) { const p = SC.parts[i]; p.y += p.v * dt * k; p.x += Math.sin(T + p.s) * 10 * dt; if (p.y > h + 10) { SC.parts.splice(i, 1); continue; } c.fillStyle = { frost: 'rgba(255,255,255,.9)', bloom: 'rgba(255,183,208,.9)', sun: 'rgba(255,220,90,.9)', harvest: 'rgba(240,140,50,.9)' }[zs.s.id]; c.beginPath(); c.arc(p.x, p.y, 2.2 * k, 0, 7); c.fill(); }
  }
  // starea cozii
  const L0 = L(); c.textAlign = 'right'; c.font = 'bold ' + 12 * k + 'px Trebuchet MS'; c.fillStyle = rush ? '#ffcf3f' : '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3;
  if (S.tut >= 2) { const s1 = '🪑 ' + S.orders.length + '/' + seats() + (S.combo > 1 ? '  🔥×' + S.combo : ''); c.strokeText(s1, w - 10 * k, h * 0.8); c.fillText(s1, w - 10 * k, h * 0.8); }
  c.textAlign = 'center';
  for (let i = SC.floats.length - 1; i >= 0; i--) { const f = SC.floats[i]; f.t += dt; if (f.t > 1) { SC.floats.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; c.font = 'bold ' + (15 * k) + 'px Trebuchet MS,sans-serif'; c.fillStyle = f.col || '#fff'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.s, f.x, f.y - f.t * 40); c.fillText(f.s, f.x, f.y - f.t * 40); }
  c.globalAlpha = 1;
}
function stall(w, h, k, sk, T) {
  const c = SC.cx, y = counterY();
  c.fillStyle = '#5a3a24'; c.fillRect(w * 0.04, y, w * 0.92, h * 0.14);
  c.fillStyle = '#7a5234'; c.fillRect(w * 0.03, y - 6 * k, w * 0.94, 10 * k);
  c.fillStyle = 'rgba(0,0,0,.2)'; for (let x = w * 0.06; x < w * 0.94; x += 26 * k) c.fillRect(x, y + 8 * k, 2, h * 0.12);
  // copertina în dungi
  const top = h * 0.33, n = 12; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? sk.a : sk.b; c.beginPath(); c.moveTo(w * 0.02 + i * w * 0.96 / n, top); c.lineTo(w * 0.02 + (i + 1) * w * 0.96 / n, top); c.lineTo(w * 0.02 + (i + 1) * w * 0.96 / n, top + 22 * k); c.arc(w * 0.02 + (i + 0.5) * w * 0.96 / n, top + 22 * k, w * 0.48 / n, 0, Math.PI); c.fill(); }
  c.fillStyle = '#3a2618'; c.fillRect(w * 0.05, top, 5 * k, y - top); c.fillRect(w * 0.95 - 5 * k, top, 5 * k, y - top);
  // oale pe tejghea
  c.font = 22 * k + 'px serif'; c.textBaseline = 'middle'; const dishes = HAB_ICO.slice(0, Math.min(15, 3 * (Math.min(4, S.ch) + 1))).filter((_, i) => S.own[i] > 0);
  dishes.slice(0, 8).forEach((d, i) => c.fillText(d, w * 0.1 + i * w * 0.8 / 8 + w * 0.05, y + h * 0.07 + Math.sin(T * 2 + i) * 1.5)); c.textBaseline = 'alphabetic';
}
function customer(x, y, k, seed, T, crit) {
  const c = SC.cx, cols = ['#ff7f6b', '#5fd3c6', '#ffcf3f', '#c77dff', '#9be15d', '#6aa8ff', '#ff9fd5'], col = crit ? '#222' : cols[Math.floor(seed) % cols.length];
  const b = Math.sin(T * 3 + seed) * 1.5 * k;
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y - 14 * k + b, 15 * k, 14 * k, 0, Math.PI, 0); c.fill(); c.fillRect(x - 15 * k, y - 14 * k + b, 30 * k, 14 * k);
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(x, y - 36 * k + b, 11 * k, 0, 7); c.fill();
  c.fillStyle = '#222'; c.fillRect(x - 5 * k, y - 38 * k + b, 2.5 * k, 2.5 * k); c.fillRect(x + 3 * k, y - 38 * k + b, 2.5 * k, 2.5 * k);
  if (crit) { c.fillStyle = '#222'; c.fillRect(x - 13 * k, y - 50 * k + b, 26 * k, 4 * k); c.fillRect(x - 8 * k, y - 60 * k + b, 16 * k, 10 * k); c.strokeStyle = '#ffcf3f'; c.lineWidth = 1.5; c.strokeRect(x - 7 * k, y - 40 * k + b, 6 * k, 5 * k); }
}
function bubble(x, y, k, o, T) {
  const c = SC.cx, t = now(), left = Math.max(0, (o.end - t) / (o.pt * 1000)), r = 24 * k, by = y - 30 * k;
  c.fillStyle = o.crit ? '#fff4c4' : '#ffffff'; c.beginPath(); c.arc(x, by, r, 0, 7); c.fill();
  c.strokeStyle = left > 0.5 ? '#3bce7a' : left > 0.25 ? '#ffb347' : '#ff4d4d'; c.lineWidth = 4 * k; c.beginPath(); c.arc(x, by, r + 3 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke();
  c.font = 26 * k + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(SPECIES[o.i].ico, x, by + Math.sin(T * 4) * 1); c.textBaseline = 'alphabetic';
  const bw = 44 * k; c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x - bw / 2, by + r + 7 * k, bw, 6 * k); c.fillStyle = '#ffcf3f'; c.fillRect(x - bw / 2, by + r + 7 * k, bw * Math.min(1, o.w / o.need), 6 * k);
  if (!S.sp[o.i]) { c.font = 'bold ' + 12 * k + 'px Trebuchet MS'; c.fillStyle = '#ff4d4d'; c.fillText('NEW', x + r, by - r); }
}
function scooter(x, y, k, T) {
  const c = SC.cx; c.fillStyle = '#ffcf3f'; c.shadowColor = '#ffcf3f'; c.shadowBlur = 18 * k;
  c.beginPath(); c.ellipse(x, y - 14 * k, 28 * k, 12 * k, 0, 0, 7); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#222'; for (const dx of [-18, 18]) { c.beginPath(); c.arc(x + dx * k, y, 8 * k, 0, 7); c.fill(); c.fillStyle = '#888'; c.beginPath(); c.arc(x + dx * k, y, 3 * k, 0, 7); c.fill(); c.fillStyle = '#222'; }
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(x + 4 * k, y - 38 * k, 9 * k, 0, 7); c.fill(); c.fillStyle = '#d7263d'; c.beginPath(); c.arc(x + 4 * k, y - 41 * k, 9 * k, Math.PI, 0); c.fill();
  c.font = 18 * k + 'px serif'; c.textAlign = 'center'; c.fillText('👑', x + 4 * k, y - 52 * k);
}
