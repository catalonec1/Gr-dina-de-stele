// ===== kit comun pentru jocurile idle complexe (fără DOM; rulează și în Node) =====
// Jocul definește înainte: VERSION, SAVE_KEY, newState(), WEEKLY, TRACK, DAILY, LOGIN, ACH, ACH_BONUS,
// iar în engine: giveReward(r), achVal(a), dailyOk(d), dailyN(d), tickGame(dt), offlineGain(sec,k), rate().
const CLOCK = { skew: 0, fake: null, forceSeason: null };
function now() { return CLOCK.fake != null ? CLOCK.fake : Date.now() + CLOCK.skew; }
const LISTEN = [];
function emit(k, d) { for (const f of LISTEN) f(k, d); }
const has = (arr, id) => arr.indexOf(id) >= 0;
let S = null;
function rnd() { let t = (S.seed = (S.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }

// ---------- săptămâna și efecte temporare ----------
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); }
function weekly() { return WEEKLY[isoWeek(new Date(now())) % WEEKLY.length]; }
function weekM(e) { const w = weekly(); return w.e === e ? w.m : 1; }
function buffM(k) { let m = 1; const t = now(); for (const b of S.buffs) if (b.k === k && b.end > t) m *= b.m; return m; }
function addBuff(k, m, sec, src) { S.buffs.push({ k, m, end: now() + sec * 1000, src }); emit('buff', src); }
function achM() { return 1 + ACH_BONUS * S.ach.length; }

// ---------- festivaluri după calendarul real ----------
const SEASONS = [
  { id: 'frost', from: [12, 1], to: [1, 15] },
  { id: 'bloom', from: [3, 15], to: [4, 30] },
  { id: 'sun', from: [6, 15], to: [7, 31] },
  { id: 'harvest', from: [9, 20], to: [11, 5] }
];
function md(d) { return (d.getMonth() + 1) * 100 + d.getDate(); }
function endOf(s, y) { const ey = s.to[0] < s.from[0] ? y + 1 : y; return new Date(ey, s.to[0] - 1, s.to[1], 23, 59, 59).getTime(); }
function seasonAt(ts) {
  const d = new Date(ts), x = md(d);
  for (const s of SEASONS) {
    const a = s.from[0] * 100 + s.from[1], b = s.to[0] * 100 + s.to[1];
    if (a <= b ? x >= a && x <= b : x >= a || x <= b) { const y = a <= b || x >= a ? d.getFullYear() : d.getFullYear() - 1; return { s, key: s.id + '-' + y, endTs: endOf(s, y) }; }
  }
  return null;
}
function season() { if (CLOCK.forceSeason) { const s = SEASONS.find(x => x.id === CLOCK.forceSeason); return { s, key: s.id + '-x', endTs: now() + 864e5 * 10 }; } return seasonAt(now()); }
function nextSeasonStart() {
  const d = new Date(now()); let best = null;
  for (const s of SEASONS) { let st = new Date(d.getFullYear(), s.from[0] - 1, s.from[1]); if (st < d) st = new Date(d.getFullYear() + 1, s.from[0] - 1, s.from[1]); if (!best || st < best.st) best = { s, st }; }
  return best;
}
function evSync() {
  const z = season();
  if (!z) { if (S.ev && !S.ev.ended) { S.ev.ended = 1; emit('evEnd'); } return null; }
  if (!S.ev || S.ev.key !== z.key) { S.ev = { key: z.key, id: z.s.id, cur: 0, tot: 0, claimed: 0, bonus: 0 }; S.next.tok = now() + 20000; emit('evStart', z.s.id); }
  return z;
}
function evGain(n) { if (!season() || !S.ev || S.ev.ended) return; n = Math.round(n); if (n <= 0) return; S.ev.cur += n; S.ev.tot += n; S.st.tok = (S.st.tok || 0) + n; emit('evGain', n); }
function spawnTok() { LIVE.tok = { t0: now(), dur: 9000, x: rr(0.15, 0.85) }; }
function catchTok() { if (!LIVE.tok) return 0; LIVE.tok = null; const n = 1 + Math.floor(rnd() * 3); evGain(n); S.next.tok = now() + rr(35, 70) * 1000; return n; }
function trackReady(i) { return !!S.ev && !S.ev.ended && S.ev.claimed === i && i < TRACK.length && S.ev.tot >= TRACK[i].at; }
function claimTrack(i) { if (!trackReady(i)) return null; const r = TRACK[i].r; S.ev.claimed++; if (r[0] === 'skin') gainSkin(S.ev.id + r[1]); else giveReward(r); emit('track', i); return r; }
function bonusAt() { return TRACK[TRACK.length - 1].at + 100 * ((S.ev.bonus || 0) + 1); }
function bonusReady() { return !!S.ev && !S.ev.ended && S.ev.claimed >= TRACK.length && S.ev.tot >= bonusAt(); }
function claimBonus() { if (!bonusReady()) return false; S.ev.bonus = (S.ev.bonus || 0) + 1; giveReward(BONUS_REW); emit('bonus'); return true; }
let accTok = 0;
function seasonTick(dt) {
  const z = evSync(); if (!z || S.tut < 4) return; const t = now();
  if (LIVE.tok && t - LIVE.tok.t0 > LIVE.tok.dur) { LIVE.tok = null; S.next.tok = t + rr(35, 70) * 1000; }
  if (!LIVE.tok && t >= S.next.tok) spawnTok();
  accTok += dt; if (accTok >= 120) { accTok -= 120; evGain(1); }
}
function gainSkin(id) { if (!has(S.skins, id)) { S.skins.push(id); emit('skin', id); } }

// ---------- zilnic ----------
function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function daySync() {
  const k = dayKey(now()); if (S.day && S.day.key === k) return;
  const y = dayKey(now() - 864e5); const streak = S.day && S.day.key === y ? S.day.streak + 1 : 1;
  const pool = DAILY.filter(dailyOk); const ch = []; let sd = k.split('-').reduce((a, b) => a * 37 + +b, 7);
  while (ch.length < 3 && pool.length) { sd = (sd * 1103515245 + 12345) % 2147483648; const d = pool.splice(sd % pool.length, 1)[0]; ch.push({ k: d[0], n: dailyN(d), p: 0, done: 0, got: 0 }); }
  S.day = { key: k, streak, login: 1, ch }; S.st.streak = Math.max(S.st.streak || 0, streak); emit('day');
}
function loginReward() { return LOGIN[(S.day.streak - 1) % LOGIN.length]; }
function claimLogin() { if (!S.day || !S.day.login) return null; const r = loginReward(); S.day.login = 0; giveReward(r); emit('login', r); return r; }
function claimDaily(i) { const d = S.day && S.day.ch[i]; if (!d || !d.done || d.got) return false; d.got = 1; giveReward(DAILY_REW); evGain(10); emit('dailyGot', i); return true; }
function dayProg(k, n) { if (S.day) for (const d of S.day.ch) if (d.k === k && !d.done) { d.p += n; if (d.p >= d.n) { d.done = 1; emit('dailyDone', d); } } }

// ---------- trofee ----------
function checkAch() { for (let i = 0; i < ACH.length; i++) if (!has(S.ach, i) && achVal(ACH[i]) >= ACH[i][1]) { S.ach.push(i); emit('ach', i); } }

// ---------- buclă comună, offline, salvare ----------
let accMeta = 0;
function tick(dt) {
  tickGame(dt); S.st.play += dt; seasonTick(dt);
  accMeta += dt; if (accMeta >= 0.5) { accMeta = 0; const t = now(); S.buffs = S.buffs.filter(b => b.end > t); daySync(); tickSlow(); checkAch(); }
}
function applyOffline(sec) {
  if (sec < 60) return null; const t = now(); const saved = S.buffs; S.buffs = [];
  const r = offlineGain(sec); S.buffs = saved.filter(b => b.end > t); S.st.away++; return r;
}
function serialize() { S.last = now(); return JSON.stringify(S); }
function deserialize(txt) {
  const d = JSON.parse(txt); if (!d || typeof d !== 'object' || d.game !== GAME_ID) throw new Error('bad save');
  const b = newState();
  for (const k in b) if (!(k in d)) d[k] = b[k];
  for (const k of ['st', 'opts', 'next']) d[k] = Object.assign(b[k], d[k]);
  if (typeof fixSave === 'function') fixSave(d, b);
  return d;
}
function resetState(keepOpts) { const o = S && S.opts, l = S && S.lang; S = newState(); if (keepOpts && o) { S.opts = o; S.lang = l; } }
