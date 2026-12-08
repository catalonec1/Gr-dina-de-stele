// ===== Cloudrail Isles — date de joc (fără DOM) =====
const VERSION = '1.0';
const SAVE_KEY = 'cloudrail-isles-v1';

// 18 clădiri, câte 3 pe fiecare din cele 6 insule. ore = minereu/s pe bucată
const BLD = [
  { c: 15, r: 0.15 }, { c: 120, r: 1.2 }, { c: 1.1e3, r: 8 },
  { c: 1.3e4, r: 50, ore: 0.25 }, { c: 1.5e5, r: 290, ore: 1.2 }, { c: 1.8e6, r: 1700, ore: 5 },
  { c: 2.4e7, r: 1.05e4 }, { c: 3.2e8, r: 6.6e4 }, { c: 4.5e9, r: 4.2e5 },
  { c: 1e11, r: 2.8e6 }, { c: 2.4e12, r: 1.9e7 }, { c: 6e13, r: 1.3e8 },
  { c: 1.5e15, r: 9e8 }, { c: 4e16, r: 6.4e9 }, { c: 1.2e18, r: 4.6e10 },
  { c: 4e19, r: 3.4e11 }, { c: 1.4e21, r: 2.5e12 }, { c: 5e22, r: 1.9e13 }
];
const BLD_ICO = ['🛤️', '🌬️', '🎈', '⛏️', '🔥', '🚡', '🌫️', '🏮', '⛴️', '💎', '🔷', '🚄', '♨️', '🌋', '⚡', '🧵', '☄️', '🌌'];
const COST_GROW = 1.15;
// îmbunătățiri pe clădire: la câte bucăți apar, multiplicator de cost față de prețul de bază
const UP_AT = [10, 25, 50, 100, 150, 200];
const UP_COST = [10, 60, 600, 2e4, 1e6, 1e8];
const UP_ORE = [0, 0, 40, 600, 1.2e4, 3e5];

// îmbunătățiri globale. e: efect (all, tap, tapPct, ore, air, airFreq, isl:k)
const GUP = [
  { id: 'lever', c: 400, e: 'tap', m: 2, req: s => s.st.taps >= 25 },
  { id: 'timetable', c: 6e3, e: 'all', m: 1.5, req: s => s.st.bought >= 20 },
  { id: 'whistle', c: 6e4, e: 'tapPct', m: 0.01, req: s => s.st.taps >= 200 },
  { id: 'beacon', c: 2.5e5, e: 'air', m: 2, req: s => s.st.air >= 3 },
  { id: 'shafts', c: 3e5, ore: 300, e: 'ore', m: 2, req: s => s.isl >= 1 && s.own[3] >= 10 },
  { id: 'night', c: 5e6, ore: 1500, e: 'all', m: 1.5, req: s => s.isl >= 1 },
  { id: 'union0', c: 2e7, e: 'isl0', m: 3, req: s => s.own[0] >= 50 && s.own[1] >= 50 && s.own[2] >= 50 },
  { id: 'spyglass', c: 8e7, ore: 4e3, e: 'airFreq', m: 1.3, req: s => s.st.air >= 10 },
  { id: 'carts', c: 4e8, ore: 8e3, e: 'ore', m: 3, req: s => s.own[4] >= 25 },
  { id: 'charts', c: 2e9, ore: 2e4, e: 'all', m: 2, req: s => s.isl >= 2 },
  { id: 'union1', c: 1e10, ore: 5e4, e: 'isl1', m: 3, req: s => s.own[3] >= 50 && s.own[4] >= 50 && s.own[5] >= 50 },
  { id: 'gwhistle', c: 5e10, e: 'tapPct', m: 0.02, req: s => s.st.taps >= 2000 },
  { id: 'harbor', c: 2e12, ore: 2e5, e: 'all', m: 2, req: s => s.isl >= 3 },
  { id: 'union2', c: 1e13, ore: 4e5, e: 'isl2', m: 3, req: s => s.own[6] >= 50 && s.own[7] >= 50 && s.own[8] >= 50 },
  { id: 'bell', c: 5e13, e: 'tap', m: 3, req: s => s.st.taps >= 5000 },
  { id: 'starrails', c: 1e19, ore: 2e6, e: 'all', m: 2, req: s => s.isl >= 4 },
  { id: 'union3', c: 1e20, ore: 5e6, e: 'isl3', m: 3, req: s => s.own[9] >= 50 && s.own[10] >= 50 && s.own[11] >= 50 },
  { id: 'aurora', c: 1e22, ore: 2e7, e: 'all', m: 3, req: s => s.isl >= 5 },
  { id: 'union4', c: 1e22, ore: 5e7, e: 'isl4', m: 3, req: s => s.own[12] >= 50 && s.own[13] >= 50 && s.own[14] >= 50 },
  { id: 'union5', c: 1e26, ore: 2e8, e: 'isl5', m: 3, req: s => s.own[15] >= 50 && s.own[16] >= 50 && s.own[17] >= 50 }
];

// Atelier (cercetare cu planuri 📐)
const RES = [
  { id: 'wheels', c: 2, e: 'tap', m: 2 },
  { id: 'smelt', c: 3, e: 'ore', m: 2 },
  { id: 'signal', c: 5, e: 'all', m: 1.25 },
  { id: 'ledger', c: 7, e: 'slot' },
  { id: 'longhaul', c: 9, e: 'offEff' },
  { id: 'scouts', c: 12, e: 'airFreq', m: 1.25 },
  { id: 'station', c: 15, e: 'storm' },
  { id: 'routes', c: 20, e: 'trade' },
  { id: 'nightshift', c: 25, e: 'offCap' },
  { id: 'valves', c: 30, e: 'abil' },
  { id: 'carto', c: 40, e: 'exp' },
  { id: 'grand', c: 60, e: 'grand' }
];

// Arborele sigiliilor (prestigiu)
const SEAL = [
  { id: 'growth', c: 1, e: 'all', m: 1.25 },
  { id: 'hands', c: 2, e: 'tap', m: 3 },
  { id: 'head', c: 3, e: 'start' },
  { id: 'veins', c: 5, e: 'ore', m: 2 },
  { id: 'gold', c: 8, e: 'air', m: 2 },
  { id: 'dusk', c: 12, e: 'offCap' },
  { id: 'clerk', c: 18, e: 'conRew' },
  { id: 'thrift', c: 26, e: 'cost' },
  { id: 'clock', c: 36, e: 'cd' },
  { id: 'winds', c: 50, e: 'exp' },
  { id: 'legacy', c: 70, e: 'all', m: 1.5 },
  { id: 'crown', c: 100, e: 'all', m: 2 }
];

// Abilități active
const ABIL = [
  { id: 'od', unlock: 3, dur: 30, cd: 300 },   // Overdrive ×3
  { id: 'ex', unlock: 4, dur: 0, cd: 600 },    // Expres: 120 s de producție imediat
  { id: 'gust', unlock: 4, dur: 20, cd: 240 }  // Rafală: atingeri ×10 + 5 atingeri/s automat
];

// Expediții
const EXP = [
  { id: 'short', dur: 600, k: 0.6 },
  { id: 'long', dur: 3600, k: 0.5 },
  { id: 'epic', dur: 14400, k: 0.45 }
];

// Campania: 6 capitole (insule). Obiectivele: [tip, țintă, extra]
const CH = [
  { o: [['own', 10, 0], ['life', 2000], ['up', 1], ['air', 1], ['rate', 25]], bridge: { c: 2.5e4 } },
  { o: [['own', 10, 3], ['ore', 800], ['con', 3], ['res', 1], ['rate', 1e5]], bridge: { c: 3e9, ore: 2e4 } },
  { o: [['wx', 2], ['trade', 1], ['own', 25, 6], ['con', 10], ['rate', 3e7]], bridge: { c: 1e13, ore: 5e5 } },
  { o: [['own', 25, 9], ['res', 5], ['abil', 1], ['rate', 1e11], ['charter', 1]], bridge: { c: 2e17, ore: 1e7 } },
  { o: [['exp', 3], ['own', 25, 12], ['abil', 10], ['charter', 2], ['rate', 1e16]], bridge: { c: 1e22, ore: 3e8 } },
  { o: [['own', 25, 15], ['ach', 24], ['rate', 1e20], ['res', 12]], sky: [1e24, 5e24, 2e25, 1e26, 5e26] }
];

// Evenimente de sezon (după calendarul real). [lună, zi] inclusiv
const SEASONS = [
  { id: 'frost', ico: '❄️', from: [12, 1], to: [1, 15], fx: 'snow' },
  { id: 'bloom', ico: '🌸', from: [3, 15], to: [4, 30], fx: 'petal' },
  { id: 'kite', ico: '🪁', from: [6, 15], to: [7, 31], fx: 'kite' },
  { id: 'harvest', ico: '🍂', from: [9, 20], to: [11, 5], fx: 'leaf' }
];
// pista de recompense a evenimentului: prag cumulativ → recompensă
const TRACK = [
  { at: 10, r: ['bp', 2] }, { at: 25, r: ['skin', 0] }, { at: 50, r: ['coins', 1800] }, { at: 80, r: ['bp', 3] },
  { at: 120, r: ['relic', 0.05] }, { at: 170, r: ['skin', 1] }, { at: 230, r: ['seals', 3] }, { at: 300, r: ['bp', 5] },
  { at: 400, r: ['relic', 0.1] }, { at: 500, r: ['skin', 2] }
];
// săptămâna curentă aduce un modificator (după numărul săptămânii ISO)
const WEEKLY = [
  { id: 'oreRush', e: 'ore', m: 2 },
  { id: 'skyWeek', e: 'airFreq', m: 2 },
  { id: 'contractWeek', e: 'conRew', m: 2 },
  { id: 'tapWeek', e: 'tap', m: 3 }
];

// Culori de tren: default + 1 pe capitol + 3 pe eveniment
const SKINS = [
  { id: 'classic', b: '#c94f3d', r: '#2d3b55', a: '#ffd27a' },
  { id: 'meadow', b: '#6cbf5a', r: '#2f5d2c', a: '#fff3a8', ch: 0 },
  { id: 'copper', b: '#c8793a', r: '#5a3418', a: '#ffe0b0', ch: 1 },
  { id: 'mist', b: '#9fb4c8', r: '#3d4f66', a: '#e8f4ff', ch: 2 },
  { id: 'crystal', b: '#7ad6ef', r: '#2a5c8a', a: '#ffffff', ch: 3 },
  { id: 'ember', b: '#e0502a', r: '#3a1610', a: '#ffb347', ch: 4 },
  { id: 'starlit', b: '#3b3f8f', r: '#151735', a: '#f7e27a', ch: 5 },
  { id: 'frost0', b: '#e9f6ff', r: '#6aa8d8', a: '#ff6b6b', ev: 'frost' },
  { id: 'frost1', b: '#2e7d4f', r: '#b02a2a', a: '#ffd700', ev: 'frost' },
  { id: 'frost2', b: '#bfe6ff', r: '#ffffff', a: '#8fd3ff', ev: 'frost', glow: 1 },
  { id: 'bloom0', b: '#ffb7d0', r: '#7a3d5c', a: '#fff', ev: 'bloom' },
  { id: 'bloom1', b: '#b7e3a0', r: '#4a7a3a', a: '#ffd1e8', ev: 'bloom' },
  { id: 'bloom2', b: '#f5f0ff', r: '#d48ad8', a: '#ffb7d0', ev: 'bloom', glow: 1 },
  { id: 'kite0', b: '#ffd23f', r: '#ee4266', a: '#3bceac', ev: 'kite' },
  { id: 'kite1', b: '#3bceac', r: '#0e4d64', a: '#ffd23f', ev: 'kite' },
  { id: 'kite2', b: '#ff9f1c', r: '#2ec4b6', a: '#fff', ev: 'kite', glow: 1 },
  { id: 'harvest0', b: '#d9822b', r: '#5c3317', a: '#f2c14e', ev: 'harvest' },
  { id: 'harvest1', b: '#8c2f39', r: '#3a1f1a', a: '#f4a259', ev: 'harvest' },
  { id: 'harvest2', b: '#f2c14e', r: '#7a4a1a', a: '#fff1c1', ev: 'harvest', glow: 1 }
];

// Trofee: [tip, prag]
const ACH = [
  ['life', 1e3], ['life', 1e6], ['life', 1e9], ['life', 1e12], ['life', 1e15], ['life', 1e18], ['life', 1e21],
  ['taps', 100], ['taps', 1000], ['taps', 10000],
  ['air', 1], ['air', 10], ['air', 50], ['air', 200],
  ['bld', 50], ['bld', 250], ['bld', 750], ['bld', 1500],
  ['ch', 1], ['ch', 3], ['ch', 6],
  ['con', 1], ['con', 25], ['con', 100],
  ['res', 1], ['res', 12],
  ['charter', 1], ['charter', 5], ['charter', 15],
  ['exp', 1], ['exp', 30],
  ['wx', 10], ['trade', 10],
  ['streak', 7], ['track', 10], ['away', 1]
];
const ACH_BONUS = 0.03;

// Provocări zilnice
const DAILY = [
  ['taps', 300], ['air', 3], ['con', 2], ['bld', 40], ['abil', 2], ['earnMin', 15]
];
const LOGIN = [['bp', 1], ['coins', 600], ['bp', 2], ['ore', 900], ['bp', 3], ['coins', 1800], ['seals', 1]];
