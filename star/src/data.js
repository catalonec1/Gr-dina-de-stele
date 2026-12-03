// ===== Starhaven Colony — date de joc (fără DOM) =====
const VERSION = '1.0';
const GAME_ID = 'starhaven';
const SAVE_KEY = 'starhaven-colony-v1';

// 15 module, câte 3 pe fiecare din cele 5 planete.
// r = credite/s; ore = minereu/s; smelt = [minereu consumat/s, aliaj produs/s]; data = date/s
const BLD = [
  { c: 15, r: 0.15 }, { c: 120, r: 1, ore: 0.3 }, { c: 1.1e3, r: 8 },
  { c: 1.3e4, r: 50, ore: 2 }, { c: 1.5e5, r: 260, smelt: [3, 1] }, { c: 1.8e6, r: 1700 },
  { c: 2.4e7, r: 1.05e4 }, { c: 3.2e8, r: 5e4, data: 0.00008 }, { c: 4.5e9, r: 4.2e5 },
  { c: 1e11, r: 2.8e6, ore: 60 }, { c: 2.4e12, r: 1.9e7 }, { c: 6e13, r: 1e8, smelt: [80, 30] },
  { c: 1.5e15, r: 9e8 }, { c: 4e16, r: 6.4e9, data: 0.0004 }, { c: 1.2e18, r: 4.6e10 }
];
const BLD_ICO = ['🔆', '⛏️', '📡', '🧊', '🔥', '🏠', '🌱', '🔬', '🚀', '🌪️', '⚡', '🏭', '💠', '🔭', '🌀'];
const COST_GROW = 1.15;
const UP_AT = [10, 25, 50, 100, 150, 200];
const UP_COST = [10, 60, 600, 2e4, 1e6, 1e8];
const UP_ALLOY = [0, 0, 150, 2500, 5e4, 1.5e6];

// îmbunătățiri globale. e: all, tap, tapPct, ore, alloy, data, comet, cometFreq, pK (planeta k)
const GUP = [
  { id: 'gloves', c: 400, e: 'tap', m: 2, req: s => s.st.taps >= 25 },
  { id: 'grid', c: 6e3, e: 'all', m: 1.5, req: s => s.st.bought >= 20 },
  { id: 'servo', c: 6e4, e: 'tapPct', m: 0.01, req: s => s.st.taps >= 200 },
  { id: 'radar', c: 2.5e5, e: 'comet', m: 2, req: s => s.st.comet >= 3 },
  { id: 'bits', c: 3e5, e: 'ore', m: 2, req: s => s.own[1] >= 25 },
  { id: 'crucible', c: 5e6, alloy: 200, e: 'alloy', m: 2, req: s => s.ch >= 1 && s.own[4] >= 5 },
  { id: 'sync0', c: 2e7, e: 'p0', m: 3, req: s => s.own[0] >= 50 && s.own[1] >= 50 && s.own[2] >= 50 },
  { id: 'array', c: 8e7, alloy: 1e3, e: 'cometFreq', m: 1.3, req: s => s.st.comet >= 10 },
  { id: 'nav', c: 2e9, alloy: 4e3, e: 'all', m: 2, req: s => s.ch >= 2 },
  { id: 'sync1', c: 1e10, alloy: 2e4, e: 'p1', m: 3, req: s => s.own[3] >= 50 && s.own[4] >= 50 && s.own[5] >= 50 },
  { id: 'cortex', c: 4e10, alloy: 3e4, e: 'data', m: 2, req: s => s.own[7] >= 10 },
  { id: 'exo', c: 5e10, e: 'tapPct', m: 0.02, req: s => s.st.taps >= 2000 },
  { id: 'ring', c: 2e12, alloy: 1e5, e: 'all', m: 2, req: s => s.ch >= 3 },
  { id: 'sync2', c: 1e13, alloy: 3e5, e: 'p2', m: 3, req: s => s.own[6] >= 50 && s.own[7] >= 50 && s.own[8] >= 50 },
  { id: 'fusion', c: 5e14, alloy: 1e6, e: 'alloy', m: 3, req: s => s.own[11] >= 10 },
  { id: 'halo', c: 1e18, alloy: 3e6, e: 'all', m: 2.5, req: s => s.ch >= 4 },
  { id: 'sync3', c: 1e19, alloy: 1e7, e: 'p3', m: 3, req: s => s.own[9] >= 50 && s.own[10] >= 50 && s.own[11] >= 50 },
  { id: 'sync4', c: 5e21, alloy: 5e7, e: 'p4', m: 3, req: s => s.own[12] >= 50 && s.own[13] >= 50 && s.own[14] >= 50 }
];

// Laborator (cercetare cu date 💾)
const RES = [
  { id: 'drills', c: 5, e: 'ore', m: 2 },
  { id: 'gloves2', c: 10, e: 'tap', m: 3 },
  { id: 'bunks', c: 20, e: 'crew' },
  { id: 'hull', c: 35, e: 'scout' },
  { id: 'cryo', c: 60, e: 'offEff' },
  { id: 'smelt', c: 90, e: 'alloy', m: 2 },
  { id: 'shield', c: 130, e: 'flare' },
  { id: 'xeno', c: 180, e: 'trade' },
  { id: 'night', c: 250, e: 'offCap' },
  { id: 'cap', c: 350, e: 'abil' },
  { id: 'hangar', c: 500, e: 'patrol' },
  { id: 'theory', c: 700, e: 'grand' }
];

// Materie întunecată (prestigiu: nava-colonie)
const PERK = [
  { id: 'momentum', c: 1, e: 'all', m: 1.25 },
  { id: 'hands', c: 2, e: 'tap', m: 3 },
  { id: 'cache', c: 3, e: 'start' },
  { id: 'veins', c: 5, e: 'ore', m: 2 },
  { id: 'lure', c: 8, e: 'comet', m: 2 },
  { id: 'stasis', c: 12, e: 'offCap' },
  { id: 'crew', c: 18, e: 'crew' },
  { id: 'thrift', c: 26, e: 'cost' },
  { id: 'clock', c: 36, e: 'cd' },
  { id: 'fleet', c: 50, e: 'scout' },
  { id: 'legacy', c: 70, e: 'all', m: 1.5 },
  { id: 'crown', c: 100, e: 'all', m: 2 }
];

// Echipaj: stații
const STATIONS = ['mine', 'eng', 'lab', 'hangar'];
const STATION_ICO = { mine: '⛏️', eng: '🔧', lab: '🔬', hangar: '🛰️' };

// Abilități active
const ABIL = [
  { id: 'oc', unlock: 1, dur: 30, cd: 300, ico: '⚡' },   // Supraturație: ×3 producție
  { id: 'drone', unlock: 2, dur: 20, cd: 240, ico: '🤖' }, // Roi de drone: 6 atingeri/s, atingeri ×5
  { id: 'warp', unlock: 3, dur: 0, cd: 600, ico: '🌀' }    // Puls warp: 120 s de credite imediat
];

// Sectoare de explorat: 6 pe planetă; tip + durată de bază (s)
const SECTOR_T = ['nebula', 'asteroid', 'signal', 'derelict', 'pirates', 'ruins'];
const SECTORS = [
  ['asteroid', 'nebula', 'signal', 'derelict', 'asteroid', 'ruins'],
  ['nebula', 'pirates', 'asteroid', 'signal', 'derelict', 'ruins'],
  ['signal', 'derelict', 'nebula', 'pirates', 'asteroid', 'ruins'],
  ['pirates', 'asteroid', 'derelict', 'signal', 'nebula', 'ruins'],
  ['derelict', 'signal', 'pirates', 'asteroid', 'nebula', 'ruins']
];
const SECTOR_DUR = [45, 120, 300, 600, 1200, 2400];
const SECTOR_ICO = { nebula: '🌫️', asteroid: '☄️', signal: '📶', derelict: '🛸', pirates: '🏴‍☠️', ruins: '🗿' };
// Patrule repetabile după explorarea tuturor sectoarelor (sau de la planeta 4)
const PATROL = [{ id: 'short', dur: 600, k: 0.6 }, { id: 'long', dur: 3600, k: 0.5 }, { id: 'deep', dur: 14400, k: 0.45 }];

// Campania: 5 capitole (planete). Obiective: [tip, țintă, extra]
const CH = [
  { o: [['own', 10, 0], ['life', 2000], ['up', 1], ['comet', 1], ['rate', 25]], gate: { c: 2.5e4 } },
  { o: [['own', 10, 3], ['alloy', 300], ['crew', 4], ['scan', 3], ['rate', 1e5]], gate: { c: 3e9, alloy: 3e5 } },
  { o: [['flare', 2], ['trade', 1], ['own', 25, 6], ['res', 3], ['scan', 9], ['rate', 3e7]], gate: { c: 1e13, alloy: 3e7 } },
  { o: [['own', 25, 9], ['launch', 1], ['abil', 5], ['scan', 15], ['rate', 1e11]], gate: { c: 2e17, alloy: 1e10 } },
  { o: [['own', 25, 12], ['patrol', 3], ['launch', 2], ['ach', 20], ['rate', 1e16]], beacon: [1e20, 5e20, 2e21, 1e22], beaconAlloy: [3e8, 1e9, 3e9, 1e10] }
];

// Festivaluri: pictograme; recompense pe pistă (prag cumulativ)
const SEASON_ICO = { frost: '❄️', bloom: '🌸', sun: '☀️', harvest: '🎃' };
const TRACK = [
  { at: 10, r: ['data', 5] }, { at: 25, r: ['skin', 0] }, { at: 50, r: ['cr', 1800] }, { at: 80, r: ['data', 10] },
  { at: 120, r: ['relic', 0.05] }, { at: 170, r: ['skin', 1] }, { at: 230, r: ['dm', 3] }, { at: 300, r: ['data', 20] },
  { at: 400, r: ['relic', 0.1] }, { at: 500, r: ['skin', 2] }
];
const BONUS_REW = ['data', 4];
const WEEKLY = [
  { id: 'oreRush', e: 'ore', m: 2 },
  { id: 'cometWeek', e: 'cometFreq', m: 2 },
  { id: 'scanWeek', e: 'scout', m: 2 },
  { id: 'tapWeek', e: 'tap', m: 3 }
];

// Stiluri pentru nava-colonie: implicit + 1 pe capitol + 3 pe festival
const SKINS = [
  { id: 'classic', b: '#d8dee9', a: '#ff8c42' },
  { id: 'cinder', b: '#b5533c', a: '#ffcf6b', ch: 0 },
  { id: 'glacius', b: '#9fd8ef', a: '#ffffff', ch: 1 },
  { id: 'verdant', b: '#6fcf7f', a: '#fff3a8', ch: 2 },
  { id: 'tempest', b: '#8a7fd8', a: '#7fe0ff', ch: 3 },
  { id: 'halo', b: '#f7e27a', a: '#ff6bd5', ch: 4 },
  { id: 'frost0', b: '#e9f6ff', a: '#6aa8d8' }, { id: 'frost1', b: '#2e7d4f', a: '#ff4d4d' }, { id: 'frost2', b: '#bfe6ff', a: '#ffffff', glow: 1 },
  { id: 'bloom0', b: '#ffb7d0', a: '#7a3d5c' }, { id: 'bloom1', b: '#b7e3a0', a: '#ffd1e8' }, { id: 'bloom2', b: '#f5f0ff', a: '#ffb7d0', glow: 1 },
  { id: 'sun0', b: '#ffd23f', a: '#ee4266' }, { id: 'sun1', b: '#3bceac', a: '#ffd23f' }, { id: 'sun2', b: '#ff9f1c', a: '#ffffff', glow: 1 },
  { id: 'harvest0', b: '#d9822b', a: '#5c3317' }, { id: 'harvest1', b: '#8c2f39', a: '#f4a259' }, { id: 'harvest2', b: '#f2c14e', a: '#fff1c1', glow: 1 }
];

// Trofee: [tip, prag]
const ACH = [
  ['life', 1e3], ['life', 1e6], ['life', 1e9], ['life', 1e12], ['life', 1e15], ['life', 1e18],
  ['taps', 100], ['taps', 1000], ['taps', 10000],
  ['comet', 1], ['comet', 10], ['comet', 50], ['meteor', 20], ['meteor', 200],
  ['bld', 50], ['bld', 250], ['bld', 750],
  ['ch', 1], ['ch', 3], ['ch', 5],
  ['crew', 5], ['crew', 15],
  ['scan', 6], ['scan', 30], ['patrol', 10],
  ['res', 1], ['res', 12], ['launch', 1], ['launch', 5],
  ['flare', 10], ['trade', 10], ['alloyT', 1e6],
  ['streak', 7], ['track', 10], ['away', 1]
];
const ACH_BONUS = 0.03;

// Provocări zilnice și recompensa de login
const DAILY = [['taps', 300], ['comet', 3], ['scan', 2], ['buy', 40], ['abil', 2], ['earn', 15], ['meteor', 10], ['crew', 1]];
const DAILY_REW = ['data', 3];
const LOGIN = [['data', 2], ['cr', 600], ['data', 4], ['alloy', 900], ['data', 6], ['cr', 1800], ['dm', 1]];

const MUSIC = { chords: [[45, 52, 60], [41, 48, 57], [43, 50, 59], [40, 47, 55]], scale: [0, 3, 5, 7, 10, 12, 15], step: 0.3, pad: 'sine', lead: 'sine' };
