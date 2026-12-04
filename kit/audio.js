// ===== kit comun: sunet (WebAudio). Jocul definește MUSIC = { chords, scale, step, pad?, lead? } =====
const AU = { ctx: null, master: null, sfxG: null, musG: null, nextNote: 0, step: 0, chord: 0 };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.connect(AU.ctx.destination);
  AU.sfxG = AU.ctx.createGain(); AU.sfxG.connect(AU.master); AU.musG = AU.ctx.createGain(); AU.musG.connect(AU.master);
  const d = AU.ctx.createDelay(); d.delayTime.value = 0.33; const fb = AU.ctx.createGain(); fb.gain.value = 0.32; AU.musG.connect(d); d.connect(fb); fb.connect(d); d.connect(AU.master);
  auVol();
}
function auVol() { if (!AU.ctx) return; AU.master.gain.value = S.opts.vol; AU.sfxG.gain.value = S.opts.sfx ? 0.5 : 0; AU.musG.gain.value = S.opts.mus ? 0.16 : 0; }
function tone(f, t0, dur, type, g, dest, slide) {
  const c = AU.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g || 0.3, t0 + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(a); a.connect(dest || AU.sfxG); o.start(t0); o.stop(t0 + dur + 0.05);
}
let lastTap = 0;
function sfx(k) {
  if (!AU.ctx || !S.opts.sfx) return; const t = AU.ctx.currentTime;
  if (k === 'tap') { if (t - lastTap < 0.05) return; lastTap = t; tone(660 + Math.random() * 120, t, 0.09, 'triangle', 0.18); }
  else if (k === 'buy') { tone(523, t, 0.1, 'triangle', 0.25); tone(784, t + 0.07, 0.14, 'triangle', 0.22); }
  else if (k === 'up') { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.16, 'triangle', 0.2)); }
  else if (k === 'bonus' || k === 'air') { [880, 1109, 1319, 1760].forEach((f, i) => tone(f, t + i * 0.08, 0.3, 'sine', 0.22)); }
  else if (k === 'ach') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.35, 'square', 0.08)); }
  else if (k === 'ev') { tone(1568, t, 0.5, 'sine', 0.2); tone(2093, t + 0.12, 0.6, 'sine', 0.15); }
  else if (k === 'err') tone(180, t, 0.18, 'sawtooth', 0.12, null, 120);
  else if (k === 'abil' || k === 'whistle') { tone(1200, t, 0.25, 'sine', 0.12, null, 1500); }
  else if (k === 'bad' || k === 'storm') { tone(70, t, 1.2, 'sawtooth', 0.15, null, 40); }
  else if (k === 'big' || k === 'bridge') { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.5, 'triangle', 0.2)); }
}
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function musicTick() {
  if (!AU.ctx || !S.opts.mus) return; const c = AU.ctx; if (AU.nextNote < c.currentTime) AU.nextNote = c.currentTime + 0.05;
  while (AU.nextNote < c.currentTime + 0.4) {
    const t = AU.nextNote, s = AU.step++;
    if (s % 16 === 0) { AU.chord = (AU.chord + 1) % MUSIC.chords.length; for (const m of MUSIC.chords[AU.chord]) tone(mf(m), t, MUSIC.step * 15, MUSIC.pad || 'sine', 0.06, AU.musG); }
    if (s % 2 === 0 && Math.random() < 0.7) { const root = MUSIC.chords[AU.chord][0] + 24; tone(mf(root + MUSIC.scale[Math.floor(Math.random() * MUSIC.scale.length)]), t, MUSIC.step * 2.4, MUSIC.lead || 'triangle', 0.07, AU.musG); }
    AU.nextNote += MUSIC.step;
  }
}
