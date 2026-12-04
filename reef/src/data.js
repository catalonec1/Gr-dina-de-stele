// ===== Abyss Reef — date de joc (fără DOM) =====
const VERSION = '1.0';
const GAME_ID = 'abyssreef';
const SAVE_KEY = 'abyss-reef-v1';

// 15 habitate de recif (3 pe zonă). c = cost în scoici 🐚, r = scoici/s
const HAB = [
  { c: 15, r: 0.15 }, { c: 120, r: 1 }, { c: 1.1e3, r: 8 },
  { c: 1.3e4, r: 50 }, { c: 1.5e5, r: 260 }, { c: 1.8e6, r: 1700 },
  { c: 2.4e7, r: 1.05e4 }, { c: 3.2e8, r: 5e4 }, { c: 4.5e9, r: 4.2e5 },
  { c: 1e11, r: 2.8e6 }, { c: 2.4e12, r: 1.9e7 }, { c: 6e13, r: 1e8 },
  { c: 1.5e15, r: 9e8 }, { c: 4e16, r: 6.4e9 }, { c: 1.2e18, r: 4.6e10 }
];
const HAB_ICO = ['🌿', '🪸', '🐚', '🦀', '🌾', '🫧', '🪼', '🐠', '🏮', '🦑', '🌋', '💎', '🕳️', '🔮', '🌌'];
const COST_GROW = 1.15;
const HAB_MS = [25, 50, 100, 150, 200, 300]; // la fiecare prag habitatul produce ×2

// Îmbunătățiri ale stației (scoici). e: all, tap, tapPct, whale, pearl, scan, zK
const GUP = [
  { id: 'net', c: 400, e: 'tap', m: 2, req: s => s.st.taps >= 25 },
  { id: 'pump', c: 6e3, e: 'all', m: 1.5, req: s => s.st.bought >= 20 },
  { id: 'gloves', c: 6e4, e: 'tapPct', m: 0.01, req: s => s.st.taps >= 200 },
  { id: 'hydro', c: 2.5e5, e: 'whale', m: 2, req: s => s.st.whale >= 3 },
  { id: 'sieve', c: 3e5, e: 'pearl', m: 1.5, req: s => s.st.dives >= 10 },
  { id: 'z0', c: 2e7, e: 'z0', m: 3, req: s => s.own[0] >= 50 && s.own[1] >= 50 && s.own[2] >= 50 },
  { id: 'lens', c: 8e7, e: 'scan', m: 0.1, req: s => s.ch >= 1 },
  { id: 'current', c: 2e9, e: 'all', m: 2, req: s => s.ch >= 2 },
  { id: 'z1', c: 1e10, e: 'z1', m: 3, req: s => s.own[3] >= 50 && s.own[4] >= 50 && s.own[5] >= 50 },
  { id: 'pearl2', c: 4e10, e: 'pearl', m: 1.5, req: s => s.st.pearlT >= 5e3 },
  { id: 'gloves2', c: 5e10, e: 'tapPct', m: 0.02, req: s => s.st.taps >= 2000 },
  { id: 'vents', c: 2e12, e: 'all', m: 2, req: s => s.ch >= 3 },
  { id: 'z2', c: 1e13, e: 'z2', m: 3, req: s => s.own[6] >= 50 && s.own[7] >= 50 && s.own[8] >= 50 },
  { id: 'abyss', c: 1e18, e: 'all', m: 2.5, req: s => s.ch >= 4 },
  { id: 'z3', c: 1e19, e: 'z3', m: 3, req: s => s.own[9] >= 50 && s.own[10] >= 50 && s.own[11] >= 50 },
  { id: 'z4', c: 5e21, e: 'z4', m: 3, req: s => s.own[12] >= 50 && s.own[13] >= 50 && s.own[14] >= 50 }
];

// Submarinul: 5 piese îmbunătățite cu perle ⚪. Nivel 0..12
const PART = [
  { id: 'hull', ico: '🛡️', c: 12 },   // adâncimea maximă: 50 m × 1.32^nivel
  { id: 'motor', ico: '⚙️', c: 8 },  // viteză de coborâre: 3 m/s × 1.25^nivel
  { id: 'tank', ico: '🫁', c: 8 },   // oxigen: 40 s × (1 + 0.2 × nivel)
  { id: 'sonar', ico: '📡', c: 15 },  // scanare automată: 8% pe nivel
  { id: 'lamp', ico: '🔦', c: 15 }    // creaturi mai dese: −7% interval pe nivel
];
const PART_MAX = 12, PART_GROW = 2;
const SURFACE_T = 8; // secunde la suprafață între scufundări

// Zonele (capitole). d = adâncimea maximă a zonei (m)
const ZONE_D = [60, 140, 260, 400, 600];
// 40 de specii, 8 pe zonă: d = adâncime (m), w = frecvență
const SPECIES = [
  { d: 4, w: 10, ico: '🐟' }, { d: 10, w: 8, ico: '🦐' }, { d: 18, w: 8, ico: '🐡' }, { d: 25, w: 6, ico: '🦀' }, { d: 32, w: 6, ico: '🐢' }, { d: 40, w: 4, ico: '🐬' }, { d: 50, w: 3, ico: '🦭' }, { d: 57, w: 1.2, ico: '🐋' },
  { d: 64, w: 10, ico: '🐠' }, { d: 74, w: 8, ico: '🦞' }, { d: 85, w: 7, ico: '🪼' }, { d: 96, w: 6, ico: '🐙' }, { d: 106, w: 5, ico: '🦦' }, { d: 116, w: 4, ico: '🐊' }, { d: 126, w: 3, ico: '🦈' }, { d: 136, w: 1.2, ico: '🐳' },
  { d: 145, w: 10, ico: '🦑' }, { d: 160, w: 8, ico: '🐚' }, { d: 175, w: 7, ico: '🪸' }, { d: 190, w: 6, ico: '🐌' }, { d: 205, w: 5, ico: '🦂' }, { d: 220, w: 4, ico: '🐉' }, { d: 238, w: 3, ico: '🧜' }, { d: 254, w: 1.2, ico: '🦕' },
  { d: 266, w: 10, ico: '🦠' }, { d: 285, w: 8, ico: '🪱' }, { d: 305, w: 7, ico: '🕷️' }, { d: 325, w: 6, ico: '👁️' }, { d: 345, w: 5, ico: '🦴' }, { d: 365, w: 4, ico: '🏮' }, { d: 380, w: 3, ico: '👻' }, { d: 395, w: 1.2, ico: '🌑' },
  { d: 410, w: 10, ico: '✨' }, { d: 440, w: 8, ico: '💠' }, { d: 470, w: 7, ico: '🌀' }, { d: 500, w: 6, ico: '🔱' }, { d: 525, w: 5, ico: '🪐' }, { d: 550, w: 4, ico: '☄️' }, { d: 575, w: 3, ico: '🌋' }, { d: 595, w: 1.2, ico: '🐲' }
];
const SCAN_LV = [1, 5, 15]; // descoperită / argint / aur
const SP_BONUS = 0.05;      // +5% scoici pe nivel de specie

// Maree (prestigiu: expediție nouă) → semne ale mareei 🌊
const PERK = [
  { id: 'swell', c: 1, e: 'all', m: 1.25 },
  { id: 'hands', c: 2, e: 'tap', m: 3 },
  { id: 'cache', c: 3, e: 'start' },
  { id: 'oyster', c: 5, e: 'pearl', m: 2 },
  { id: 'song', c: 8, e: 'whale', m: 2 },
  { id: 'cove', c: 12, e: 'offCap' },
  { id: 'eyes', c: 18, e: 'scan' },
  { id: 'thrift', c: 26, e: 'cost' },
  { id: 'clock', c: 36, e: 'cd' },
  { id: 'breath', c: 50, e: 'o2' },
  { id: 'legacy', c: 70, e: 'all', m: 1.5 },
  { id: 'trident', c: 100, e: 'all', m: 2 }
];

// Abilități active
const ABIL = [
  { id: 'ping', unlock: 1, dur: 30, cd: 300, ico: '📡' },   // sonar total: scanează automat tot 30 s
  { id: 'tide', unlock: 2, dur: 30, cd: 300, ico: '🌊' },   // maree înaltă: scoici ×3
  { id: 'frenzy', unlock: 3, dur: 20, cd: 240, ico: '🐟' }  // banc de pești: 6 atingeri/s, atingeri ×5
];

// Campania: 5 zone. Obiective: [tip, țintă, extra]
const CH = [
  { o: [['own', 10, 0], ['species', 4], ['dives', 3], ['whale', 1], ['rate', 25]], gate: { c: 2.5e4, pearl: 40 } },
  { o: [['own', 10, 3], ['species', 12], ['part', 10], ['silver', 3], ['rate', 1e5]], gate: { c: 3e9, pearl: 900 } },
  { o: [['storm', 2], ['wreck', 2], ['own', 25, 6], ['species', 20], ['rate', 3e7]], gate: { c: 1e13, pearl: 8e3 } },
  { o: [['own', 25, 9], ['tides', 1], ['species', 28], ['gold', 5], ['rate', 1e11]], gate: { c: 2e17, pearl: 4e4 } },
  { o: [['own', 25, 12], ['species', 36], ['tides', 2], ['ach', 20], ['rate', 1e16]], lantern: [1e20, 5e20, 2e21], lanternP: [1e5, 2e5, 4e5] }
];

const SEASON_ICO = { frost: '❄️', bloom: '🌸', sun: '☀️', harvest: '🎃' };
const TRACK = [
  { at: 10, r: ['pearl', 20] }, { at: 25, r: ['skin', 0] }, { at: 50, r: ['c', 1800] }, { at: 80, r: ['pearl', 60] },
  { at: 120, r: ['scan', 1] }, { at: 170, r: ['skin', 1] }, { at: 230, r: ['tide', 3] }, { at: 300, r: ['pearl', 200] },
  { at: 400, r: ['scan', 2] }, { at: 500, r: ['skin', 2] }
];
const BONUS_REW = ['pearl', 25];
const WEEKLY = [
  { id: 'pearlWeek', e: 'pearl', m: 2 },
  { id: 'whaleWeek', e: 'whaleFreq', m: 2 },
  { id: 'scanWeek', e: 'scan', m: 2 },
  { id: 'tapWeek', e: 'tap', m: 3 }
];

// Culori pentru submarin
const SKINS = [
  { id: 'classic', b: '#ffcf3f', a: '#2a6f97' },
  { id: 'shallows', b: '#5fd3c6', a: '#fff3a8', ch: 0 },
  { id: 'kelp', b: '#4f9a4a', a: '#d8f0a0', ch: 1 },
  { id: 'coral', b: '#ff7f6b', a: '#ffe0d6', ch: 2 },
  { id: 'trench', b: '#3a3f8a', a: '#7fe0ff', ch: 3 },
  { id: 'leviathan', b: '#1b1035', a: '#6bffd5', ch: 4 },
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
  ['species', 8], ['species', 20], ['species', 40], ['silver', 10], ['gold', 10],
  ['dives', 10], ['dives', 100], ['dives', 500], ['depth', 300], ['depth', 600],
  ['part', 25], ['tides', 1], ['tides', 5], ['storm', 10], ['wreck', 10],
  ['streak', 7], ['track', 10], ['away', 1]
];
const ACH_BONUS = 0.03;

const DAILY = [['taps', 300], ['whale', 3], ['scan', 25], ['buy', 40], ['abil', 2], ['earn', 15], ['dives', 15], ['pearl', 1]];
const DAILY_REW = ['pearl', 15];
const LOGIN = [['pearl', 10], ['c', 600], ['pearl', 20], ['c', 900], ['pearl', 40], ['c', 1800], ['tide', 1]];

const MUSIC = { chords: [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], scale: [0, 2, 4, 7, 9, 12, 14], step: 0.34, pad: 'sine', lead: 'triangle' };
