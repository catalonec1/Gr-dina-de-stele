// ===== Noodle Street — date de joc (fără DOM) =====
const VERSION = '1.0';
const GAME_ID = 'noodlestreet';
const SAVE_KEY = 'noodle-street-v1';

// 15 localuri (3 pe cartier). c = cost în monede 🪙, r = monede/s
const HAB = [
  { c: 15, r: 0.15 }, { c: 120, r: 1 }, { c: 1.1e3, r: 8 },
  { c: 1.3e4, r: 50 }, { c: 1.5e5, r: 260 }, { c: 1.8e6, r: 1700 },
  { c: 2.4e7, r: 1.05e4 }, { c: 3.2e8, r: 5e4 }, { c: 4.5e9, r: 4.2e5 },
  { c: 1e11, r: 2.8e6 }, { c: 2.4e12, r: 1.9e7 }, { c: 6e13, r: 1e8 },
  { c: 1.5e15, r: 9e8 }, { c: 4e16, r: 6.4e9 }, { c: 1.2e18, r: 4.6e10 }
];
const HAB_ICO = ['🥟', '🍢', '🍡', '🍤', '🐟', '🦪', '🍜', '🍵', '🥮', '🍱', '🍣', '🧋', '🍷', '🥂', '🎆'];
const COST_GROW = 1.15;
const HAB_MS = [25, 50, 100, 150, 200, 300];

// Îmbunătățiri (monede). În cod: pearl = stele ⭐, whale = clientul VIP, storm = ora de vârf, wreck = criticul, tide = franciza
const GUP = [
  { id: 'ladle', c: 400, e: 'tap', m: 2, req: s => s.st.taps >= 25 },
  { id: 'lamps', c: 6e3, e: 'all', m: 1.5, req: s => s.st.bought >= 20 },
  { id: 'jar', c: 6e4, e: 'tapPct', m: 0.01, req: s => s.st.taps >= 200 },
  { id: 'bell', c: 2.5e5, e: 'whale', m: 2, req: s => s.st.whale >= 3 },
  { id: 'menu', c: 3e5, e: 'pearl', m: 1.5, req: s => s.st.served >= 30 },
  { id: 'z0', c: 2e7, e: 'z0', m: 3, req: s => s.own[0] >= 50 && s.own[1] >= 50 && s.own[2] >= 50 },
  { id: 'wok', c: 8e7, e: 'cook', m: 0.25, req: s => s.ch >= 1 },
  { id: 'neon', c: 2e9, e: 'all', m: 2, req: s => s.ch >= 2 },
  { id: 'z1', c: 1e10, e: 'z1', m: 3, req: s => s.own[3] >= 50 && s.own[4] >= 50 && s.own[5] >= 50 },
  { id: 'guide', c: 4e10, e: 'pearl', m: 1.5, req: s => s.st.pearlT >= 5e3 },
  { id: 'jar2', c: 5e10, e: 'tapPct', m: 0.02, req: s => s.st.taps >= 2000 },
  { id: 'app', c: 2e12, e: 'all', m: 2, req: s => s.ch >= 3 },
  { id: 'z2', c: 1e13, e: 'z2', m: 3, req: s => s.own[6] >= 50 && s.own[7] >= 50 && s.own[8] >= 50 },
  { id: 'brand', c: 1e18, e: 'all', m: 2.5, req: s => s.ch >= 4 },
  { id: 'z3', c: 1e19, e: 'z3', m: 3, req: s => s.own[9] >= 50 && s.own[10] >= 50 && s.own[11] >= 50 },
  { id: 'z4', c: 5e21, e: 'z4', m: 3, req: s => s.own[12] >= 50 && s.own[13] >= 50 && s.own[14] >= 50 }
];

// Bucătăria: 5 îmbunătățiri plătite cu stele ⭐ (recenzii). Nivel 0..12
const PART = [
  { id: 'chef', ico: '👨‍🍳', c: 12 },  // gătește singur: 0.5 × nivel unități/s
  { id: 'waiter', ico: '🧑‍🍳', c: 12 }, // clienți mai deși (−8%/nivel) și +1 loc la 3 niveluri
  { id: 'knife', ico: '🔪', c: 8 },  // atingerea gătește ×1.3 pe nivel
  { id: 'stove', ico: '🔥', c: 16 },  // fiecare fel cere cu 6% mai puțină muncă
  { id: 'sign', ico: '🏮', c: 16 }    // răbdarea clienților +15%
];
const PART_MAX = 12, PART_GROW = 1.9;
const SEATS0 = 3, ARRIVE = 5, PATIENCE = 24, WORK0 = 6;

// 20 de rețete, 4 pe cartier: w = frecvență, k = muncă relativă, v = valoare relativă
const SPECIES = [
  { w: 10, k: 1, v: 1, ico: '🥟' }, { w: 8, k: 1.2, v: 1.3, ico: '🍢' }, { w: 6, k: 1.5, v: 1.7, ico: '🍜' }, { w: 3, k: 2, v: 2.6, ico: '🍲' },
  { w: 10, k: 1, v: 1, ico: '🍤' }, { w: 8, k: 1.2, v: 1.3, ico: '🐟' }, { w: 6, k: 1.5, v: 1.7, ico: '🦑' }, { w: 3, k: 2, v: 2.6, ico: '🦀' },
  { w: 10, k: 1, v: 1, ico: '🍙' }, { w: 8, k: 1.2, v: 1.3, ico: '🥮' }, { w: 6, k: 1.5, v: 1.7, ico: '🍛' }, { w: 3, k: 2, v: 2.6, ico: '🫕' },
  { w: 10, k: 1, v: 1, ico: '🍱' }, { w: 8, k: 1.2, v: 1.3, ico: '🍣' }, { w: 6, k: 1.5, v: 1.7, ico: '🥘' }, { w: 3, k: 2, v: 2.6, ico: '🍝' },
  { w: 10, k: 1, v: 1, ico: '🧋' }, { w: 8, k: 1.2, v: 1.3, ico: '🍮' }, { w: 6, k: 1.5, v: 1.7, ico: '🎂' }, { w: 3, k: 2, v: 2.6, ico: '🐉' }
];
const SCAN_LV = [1, 10, 40]; // învățată / argint / aur (feluri gătite)
const SP_BONUS = 0.05;

// Franciză (prestigiu) → jetoane de franciză 🏮
const PERK = [
  { id: 'recipe', c: 1, e: 'all', m: 1.25 },
  { id: 'hands', c: 2, e: 'tap', m: 3 },
  { id: 'loan', c: 3, e: 'start' },
  { id: 'fame', c: 5, e: 'pearl', m: 2 },
  { id: 'vipclub', c: 8, e: 'whale', m: 2 },
  { id: 'night', c: 12, e: 'offCap' },
  { id: 'sous', c: 18, e: 'cook' },
  { id: 'thrift', c: 26, e: 'cost' },
  { id: 'clock', c: 36, e: 'cd' },
  { id: 'calm', c: 50, e: 'patience' },
  { id: 'legacy', c: 70, e: 'all', m: 1.5 },
  { id: 'empire', c: 100, e: 'all', m: 2 }
];

// Abilități active
const ABIL = [
  { id: 'rush', unlock: 1, dur: 30, cd: 300, ico: '⚡' },   // bucătarii gătesc ×5
  { id: 'promo', unlock: 2, dur: 30, cd: 300, ico: '📣' },  // monede ×3
  { id: 'frenzy', unlock: 3, dur: 20, cd: 240, ico: '🥢' }  // 6 atingeri/s, atingeri ×5
];

// Campania: 5 zone. Obiective: [tip, țintă, extra]
const CH = [
  { o: [['own', 10, 0], ['served', 15], ['species', 3], ['whale', 1], ['rate', 25]], gate: { c: 2.5e4, pearl: 40 } },
  { o: [['own', 10, 3], ['species', 7], ['part', 10], ['silver', 2], ['rate', 1e5]], gate: { c: 3e9, pearl: 2000 } },
  { o: [['storm', 2], ['wreck', 2], ['own', 25, 6], ['species', 11], ['rate', 3e7]], gate: { c: 1e13, pearl: 2.4e4 } },
  { o: [['own', 25, 9], ['tides', 1], ['species', 15], ['gold', 3], ['rate', 1e11]], gate: { c: 2e17, pearl: 1.2e5 } },
  { o: [['own', 25, 12], ['species', 20], ['tides', 2], ['ach', 20], ['rate', 1e16]], lantern: [2e20, 1e21, 5e21], lanternP: [3e5, 6e5, 1.2e6] }
];

const SEASON_ICO = { frost: '❄️', bloom: '🌸', sun: '☀️', harvest: '🎃' };
const TRACK = [
  { at: 10, r: ['pearl', 20] }, { at: 25, r: ['skin', 0] }, { at: 50, r: ['c', 1800] }, { at: 80, r: ['pearl', 60] },
  { at: 120, r: ['scan', 1] }, { at: 170, r: ['skin', 1] }, { at: 230, r: ['tide', 3] }, { at: 300, r: ['pearl', 200] },
  { at: 400, r: ['scan', 2] }, { at: 500, r: ['skin', 2] }
];
const BONUS_REW = ['pearl', 25];
const WEEKLY = [
  { id: 'starWeek', e: 'pearl', m: 2 },
  { id: 'vipWeek', e: 'whaleFreq', m: 2 },
  { id: 'crowdWeek', e: 'crowd', m: 1.5 },
  { id: 'tapWeek', e: 'tap', m: 3 }
];

// Culori pentru tarabă
const SKINS = [
  { id: 'classic', b: '#d7263d', a: '#ffd166' },
  { id: 'market', b: '#f46036', a: '#fff3a8', ch: 0 },
  { id: 'harbor', b: '#1b998b', a: '#e9f6ff', ch: 1 },
  { id: 'oldtown', b: '#8c5a3c', a: '#ffd6a0', ch: 2 },
  { id: 'tech', b: '#2e294e', a: '#7fe0ff', ch: 3 },
  { id: 'skyline', b: '#111111', a: '#ffcf3f', ch: 4 },
  { id: 'frost0', b: '#e9f6ff', a: '#6aa8d8' }, { id: 'frost1', b: '#2e7d4f', a: '#ff4d4d' }, { id: 'frost2', b: '#bfe6ff', a: '#ffffff', glow: 1 },
  { id: 'bloom0', b: '#ffb7d0', a: '#7a3d5c' }, { id: 'bloom1', b: '#b7e3a0', a: '#ffd1e8' }, { id: 'bloom2', b: '#f5f0ff', a: '#ffb7d0', glow: 1 },
  { id: 'sun0', b: '#ffd23f', a: '#ee4266' }, { id: 'sun1', b: '#3bceac', a: '#ffd23f' }, { id: 'sun2', b: '#ff9f1c', a: '#ffffff', glow: 1 },
  { id: 'harvest0', b: '#d9822b', a: '#5c3317' }, { id: 'harvest1', b: '#8c2f39', a: '#f4a259' }, { id: 'harvest2', b: '#f2c14e', a: '#fff1c1', glow: 1 }
];

const ACH = [
  ['life', 1e3], ['life', 1e6], ['life', 1e9], ['life', 1e12], ['life', 1e15], ['life', 1e18],
  ['taps', 100], ['taps', 1000], ['taps', 10000],
  ['whale', 1], ['whale', 10], ['whale', 50],
  ['hab', 50], ['hab', 250], ['hab', 750],
  ['ch', 1], ['ch', 3], ['ch', 5],
  ['species', 4], ['species', 12], ['species', 20], ['silver', 8], ['gold', 8],
  ['served', 50], ['served', 500], ['served', 5000], ['combo', 10], ['combo', 30],
  ['part', 25], ['tides', 1], ['tides', 5], ['storm', 10], ['wreck', 10],
  ['streak', 7], ['track', 10], ['away', 1]
];
const ACH_BONUS = 0.03;

const DAILY = [['taps', 300], ['whale', 3], ['served', 40], ['buy', 40], ['abil', 2], ['earn', 15], ['fast', 20], ['pearl', 1]];
const DAILY_REW = ['pearl', 15];
const LOGIN = [['pearl', 10], ['c', 600], ['pearl', 20], ['c', 900], ['pearl', 40], ['c', 1800], ['tide', 1]];

const MUSIC = { chords: [[50, 57, 62], [48, 55, 60], [46, 53, 58], [45, 52, 57]], scale: [0, 2, 5, 7, 9, 12, 14], step: 0.2, pad: 'triangle', lead: 'square' };
