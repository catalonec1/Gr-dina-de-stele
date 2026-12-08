// ===== Ember Guild — câmpul de luptă pe canvas =====
const SC = { cv: null, cx: null, w: 1, h: 1, dpr: 1, t: 0, parts: [], floats: [], sparks: [], shake: 0, stars: [] };
const RG_C = [
  { sky: ['#1d3b2a', '#5b8a4a'], far: '#244a33', near: '#16301f', ground: '#3b5a2a', mon: ['#7fbf5a', '#a3c26b', '#c98a55', '#8a6a4a'] },
  { sky: ['#14162a', '#3a3f6a'], far: '#262a48', near: '#171a30', ground: '#3a3550', mon: ['#d8d0c0', '#6a5a8a', '#5a7a8a', '#b8c8e0'] },
  { sky: ['#2a0f0a', '#9a3a1a'], far: '#4a1c12', near: '#2a110b', ground: '#4a2a20', mon: ['#c9603a', '#e0903a', '#d8603a', '#8a3a2a'] },
  { sky: ['#0f2a44', '#8fc8e8'], far: '#5a8ab0', near: '#2a4a6a', ground: '#d8ecf8', mon: ['#bfe6ff', '#f0f8ff', '#8fb8d8', '#6a8ab0'] },
  { sky: ['#07030f', '#3a1a5a'], far: '#1c0f33', near: '#0d0720', ground: '#22143a', mon: ['#a05ad8', '#5a3a8a', '#d85aa0', '#3a2a6a'] }
];
function sceneInit() {
  SC.cv = document.getElementById('sc'); SC.cx = SC.cv.getContext('2d');
  for (let i = 0; i < 80; i++) SC.stars.push([Math.random(), Math.random() * 0.5, Math.random()]);
  sceneResize(); addEventListener('resize', sceneResize);
}
function sceneResize() { const r = SC.cv.getBoundingClientRect(); SC.dpr = Math.min(2, devicePixelRatio || 1); SC.w = Math.max(1, r.width); SC.h = Math.max(1, r.height); SC.cv.width = SC.w * SC.dpr; SC.cv.height = SC.h * SC.dpr; }
function kk() { return Math.min(SC.w / 640, SC.h / 400) + 0.25; }
function groundY() { return SC.h * 0.8; }
function monBox() { const k = kk(), b = S.mon && S.mon.boss; const r = (b ? (S.mon.kind === 'king' ? 62 : 50) : 38) * k; return { x: SC.w * 0.7, y: groundY() - r * 0.95, r }; }
function goblinPos() { const a = LIVE.goblin, p = Math.min(1, (now() - a.t0) / a.dur); return { x: SC.w * (-0.05 + 1.1 * p), y: groundY() - 14 * kk() - Math.abs(Math.sin(p * 40)) * 8 }; }
function tokPos() { const a = LIVE.tok, p = (now() - a.t0) / a.dur; return { x: SC.w * a.x + Math.sin(p * 6) * 30, y: SC.h * (0.3 + 0.08 * Math.sin(p * 3)) }; }
function sceneHit(x, y) {
  const k = kk();
  if (LIVE.goblin) { const a = goblinPos(); if (Math.hypot(x - a.x, y - a.y) < 34 * k) return { t: 'goblin' }; }
  if (LIVE.tok) { const a = tokPos(); if (Math.hypot(x - a.x, y - a.y) < 30 * k) return { t: 'tok' }; }
  return null;
}
function draw(dt) {
  const c = SC.cx, w = SC.w, h = SC.h, k = kk(); SC.t += dt; const T = SC.t, mo = S.opts.motion;
  c.setTransform(SC.dpr, 0, 0, SC.dpr, 0, 0);
  const rg = region(S.stage), P = RG_C[rg], moon = moonOn();
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, moon ? '#2a0508' : P.sky[0]); g.addColorStop(1, moon ? '#8a1a1a' : P.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (rg === 1 || rg === 4 || moon) { c.fillStyle = '#fff'; for (const s of SC.stars) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(T + s[2] * 9)); c.fillRect(s[0] * w, s[1] * h, 1.5, 1.5); } c.globalAlpha = 1; }
  // lună / soare
  c.fillStyle = moon ? '#ff4040' : rg === 2 ? '#ffb070' : rg === 3 ? '#ffffff' : '#f4f0d0'; c.globalAlpha = 0.85; c.beginPath(); c.arc(w * 0.18, h * 0.2, 22 * k, 0, 7); c.fill(); c.globalAlpha = 1;
  // dealuri / siluete
  const hills = (col, base, amp, f, off) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin(x * f + off)) - (rg === 2 || rg === 3 ? Math.abs(Math.sin(x * f * 3 + off)) * amp * 0.8 : 0)); c.lineTo(w, h); c.fill(); };
  hills(P.far, h * 0.62, 40 * k, 0.012, 1); hills(P.near, h * 0.72, 30 * k, 0.02, 3);
  if (rg === 0) for (let i = 0; i < 9; i++) { const x = (i * 97) % w, y = h * 0.74; c.fillStyle = '#102818'; c.beginPath(); c.moveTo(x, y - 60 * k); c.lineTo(x + 18 * k, y); c.lineTo(x - 18 * k, y); c.fill(); }
  if (rg === 1) for (let i = 0; i < 6; i++) { const x = (i * 131 + 40) % w; c.fillStyle = '#20203a'; c.fillRect(x, h * 0.6, 14 * k, h * 0.2); c.beginPath(); c.arc(x + 7 * k, h * 0.6, 7 * k, Math.PI, 0); c.fill(); }
  // sol
  c.fillStyle = P.ground; c.fillRect(0, groundY(), w, h - groundY()); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, groundY(), w, 4 * k);
  // eroii
  const sk = SKINS.find(s => s.id === S.skin) || SKINS[0]; const hs = HERO.map((_, i) => i).filter(i => S.lv[i] > 0);
  hs.forEach((i, j) => { const col = j % 5, row = Math.floor(j / 5); const x = w * 0.08 + col * 30 * k + row * 14 * k, y = groundY() - row * 10 * k; hero(x, y, k * (row ? 0.85 : 1), i, sk, T + i); });
  if (!hs.length) hero(w * 0.12, groundY(), k, -1, sk, T);
  // monstrul
  const m = S.mon;
  if (m) {
    const B = monBox(); const waiting = m.wait > now();
    if (waiting) { const p = 1 - (m.wait - now()) / (RESPAWN * 1000); c.globalAlpha = Math.max(0, p); }
    const sh = SC.shake > 0 ? (Math.random() - 0.5) * 8 * k : 0; SC.shake = Math.max(0, SC.shake - dt);
    monster(B.x + sh, B.y, B.r, rg, m.kind, T, moon); c.globalAlpha = 1;
    // bara de viață
    const bw = Math.min(w * 0.4, 200 * k), bx = B.x - bw / 2, by = B.y - B.r - 30 * k;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(bx, by, bw, 9 * k); c.fillStyle = m.boss ? '#ff5a4a' : '#7bd88f'; c.fillRect(bx, by, bw * Math.max(0, m.hp / m.max), 9 * k);
    c.font = 'bold ' + (12 * k) + 'px Trebuchet MS'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(monName(), B.x, by - 5 * k);
    if (m.boss && !waiting) { const left = Math.max(0, (m.end - now()) / 1000), tot = bossTime(); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(bx, by + 12 * k, bw, 5 * k); c.fillStyle = '#ffd36b'; c.fillRect(bx, by + 12 * k, bw * left / tot, 5 * k); }
  }
  // scântei de lovitură
  if (LIVE.hit) { LIVE.hit = 0; SC.shake = 0.12; const B = monBox(); for (let i = 0; i < 5; i++) SC.sparks.push({ x: B.x + (Math.random() - 0.5) * B.r, y: B.y + (Math.random() - 0.5) * B.r, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160, t: 0 }); }
  for (let i = SC.sparks.length - 1; i >= 0; i--) { const p = SC.sparks[i]; p.t += dt; if (p.t > 0.4) { SC.sparks.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; c.fillStyle = 'rgba(255,200,90,' + (1 - p.t / 0.4) + ')'; c.fillRect(p.x, p.y, 3 * k, 3 * k); }
  // spiridușul cu comoară
  if (LIVE.goblin) { const a = goblinPos(); goblin(a.x, a.y, k, T); }
  if (LIVE.tok) { const a = tokPos(), z = season(); c.shadowColor = '#fff'; c.shadowBlur = 16 * k; c.font = (26 * k) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(z ? SEASON_ICO[z.s.id] : '❄️', a.x, a.y); c.shadowBlur = 0; c.textBaseline = 'alphabetic'; }
  // particule de sezon
  const z = S.tut >= 4 ? season() : null;
  if (z && mo) {
    if (SC.parts.length < 36 && Math.random() < dt * 7) SC.parts.push({ x: Math.random() * w, y: -10, v: 16 + Math.random() * 22, s: Math.random() * 6.28 });
    for (let i = SC.parts.length - 1; i >= 0; i--) { const p = SC.parts[i]; p.y += p.v * dt * k; p.x += Math.sin(T + p.s) * 10 * dt; if (p.y > h + 10) { SC.parts.splice(i, 1); continue; } c.fillStyle = { frost: 'rgba(255,255,255,.85)', bloom: 'rgba(255,183,208,.9)', sun: 'rgba(255,220,90,.9)', harvest: 'rgba(240,140,50,.9)' }[z.s.id]; c.beginPath(); c.arc(p.x, p.y, 2.2 * k, 0, 7); c.fill(); }
  }
  // etapa
  c.textAlign = 'center'; c.font = 'bold ' + (14 * k) + 'px Trebuchet MS'; c.fillStyle = '#fff6dc'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3;
  const st = fs(L().stageT, S.stage) + ' · ' + (m && m.boss ? '💀' : fs(L().waveT, S.wave + 1, wavesN())) + (S.auto ? '' : ' · ' + L().farmT);
  c.strokeText(st, w * 0.5, h * 0.29); c.fillText(st, w * 0.5, h * 0.29);
  for (let i = SC.floats.length - 1; i >= 0; i--) { const f = SC.floats[i]; f.t += dt; if (f.t > 1) { SC.floats.splice(i, 1); continue; } c.globalAlpha = 1 - f.t; c.font = 'bold ' + (15 * k) + 'px Trebuchet MS,sans-serif'; c.fillStyle = f.col || '#fff6dc'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.s, f.x, f.y - f.t * 40); c.fillText(f.s, f.x, f.y - f.t * 40); }
  c.globalAlpha = 1;
}
function monName() { const m = S.mon, rg = region(S.stage), N = L().mon[rg]; return m.kind === 'king' ? N[5] : m.kind === 'boss' ? N[4] : N[m.kind]; }
function hero(x, y, k, i, sk, T) {
  const c = SC.cx, at = Math.max(0, Math.sin(T * 6)) * 4 * k;
  c.fillStyle = sk.b; c.beginPath(); c.moveTo(x - 6 * k, y - 26 * k); c.lineTo(x - 13 * k - Math.sin(T * 3) * 2, y - 4 * k); c.lineTo(x + 2 * k, y - 6 * k); c.fill();
  c.fillStyle = '#3a3a4a'; c.fillRect(x - 5 * k, y - 26 * k, 10 * k, 18 * k); c.fillRect(x - 5 * k, y - 8 * k, 4 * k, 8 * k); c.fillRect(x + 1 * k, y - 8 * k, 4 * k, 8 * k);
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(x, y - 31 * k, 6 * k, 0, 7); c.fill();
  c.fillStyle = sk.a; c.fillRect(x - 6 * k, y - 37 * k, 12 * k, 3 * k);
  c.font = (13 * k) + 'px serif'; c.textAlign = 'center'; c.fillText(i >= 0 ? HERO[i].ico : '✊', x + 10 * k + at, y - 18 * k);
}
function monster(x, y, r, rg, kind, T, moon) {
  const c = SC.cx, P = RG_C[rg]; const col = kind === 'king' ? P.mon[0] : kind === 'boss' ? P.mon[3] : P.mon[kind]; const sq = 1 + Math.sin(T * 3) * 0.04;
  if (kind === 'king') { c.shadowColor = moon ? '#ff3030' : '#ffd36b'; c.shadowBlur = 30; }
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * (2 - sq), r * sq, 0, 0, 7); c.fill(); c.shadowBlur = 0;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y + r * 0.4, r * 0.9, r * 0.45, 0, 0, Math.PI); c.fill();
  if (kind === 1 || kind === 'boss' || kind === 'king') { c.fillStyle = '#e8e0d0'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.45, y - r * 0.75); c.lineTo(x + s * r * 0.75, y - r * 1.35); c.lineTo(x + s * r * 0.2, y - r * 0.85); c.fill(); } }
  if (kind === 'king') { c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(x - r * 0.45, y - r * 0.9); for (let i = 0; i <= 4; i++) c.lineTo(x - r * 0.45 + i * r * 0.225, y - r * (i % 2 ? 1.1 : 1.35)); c.lineTo(x + r * 0.45, y - r * 0.9); c.fill(); }
  const ey = y - r * 0.15; c.fillStyle = '#fff'; c.beginPath(); c.arc(x - r * 0.3, ey, r * 0.18, 0, 7); c.arc(x + r * 0.3, ey, r * 0.18, 0, 7); c.fill();
  c.fillStyle = moon || kind === 'king' ? '#c00' : '#222'; c.beginPath(); c.arc(x - r * 0.33, ey + r * 0.03, r * 0.08, 0, 7); c.arc(x + r * 0.27, ey + r * 0.03, r * 0.08, 0, 7); c.fill();
  c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + r * 0.25, r * 0.25, 0.2, Math.PI - 0.2); c.stroke();
}
function goblin(x, y, k, T) {
  const c = SC.cx; c.fillStyle = '#c9a227'; c.beginPath(); c.arc(x - 10 * k, y - 6 * k, 9 * k, 0, 7); c.fill();
  c.fillStyle = '#6fbf4a'; c.beginPath(); c.arc(x + 4 * k, y - 10 * k, 8 * k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 9 * k, y - 14 * k); c.lineTo(x + 18 * k, y - 20 * k); c.lineTo(x + 10 * k, y - 8 * k); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 7 * k, y - 12 * k, 2.4 * k, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,211,107,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 8 * k, (20 + Math.sin(T * 8) * 3) * k, 0, 7); c.stroke();
}
