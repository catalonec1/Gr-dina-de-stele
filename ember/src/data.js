// ===== Ember Guild — date de joc (fără DOM) =====
const VERSION = '1.0';
const GAME_ID = 'emberguild';
const SAVE_KEY = 'ember-guild-v1';

// Monștri: 5 regiuni × 20 etape; fiecare etapă are 10 valuri; la fiecare a 5-a etapă un boss, la a 20-a bossul regiunii.
const WAVES = 10, HP0 = 8, HP_GROW = 1.9, HP_KNEE = 70, HP_GROW2 = 1.78, BOSS_HP = 8, BOSS_T = 30, GOLD_DIV = 18, RESPAWN = 0.5;
const REGIONS = 5, STAGES_PER = 20, FINAL_STAGE = 100;
const MON_N = 4; // feluri de monștri pe regiune
// Obiectivele regiunii: trebuie îndeplinite ca să poți provoca bossul regiunii (etapa 20, 40, ...)
const CH = [
  { o: [['heroes', 3], ['kills', 150], ['goblin', 1], ['taps', 300]] },
  { o: [['guild', 3], ['quest', 3], ['relics', 2], ['kills', 1500]] },
  { o: [['rekindle', 1], ['chest', 3], ['relics', 6], ['quest', 12]] },
  { o: [['rekindle', 3], ['guild', 15], ['moon', 3], ['lvl', 1200]] },
  { o: [['relics', 14], ['quest', 40], ['rekindle', 5], ['ach', 22]] }
];

// 10 eroi, câte 2 pe regiune. c = cost de bază, d = daune/s la nivelul 1
const HERO = [
  { c: 10, d: 1, ico: '🗡️' }, { c: 80, d: 6, ico: '🏹' },
  { c: 1500, d: 80, ico: '🛡️' }, { c: 250000, d: 8000, ico: '🔮' },
  { c: 5e+07, d: 1e+06, ico: '🪓' }, { c: 1.2e+10, d: 1.5e+08, ico: '🧝' },
  { c: 3e+12, d: 2.5e+10, ico: '🐉' }, { c: 8e+14, d: 4e+12, ico: '⚔️' },
  { c: 2e+17, d: 6e+14, ico: '🌙' }, { c: 6e+19, d: 1e+17, ico: '☀️' }
];
const HERO_GROW = 1.075;
const HERO_AT = [1, 4, 10, 20, 30, 42, 55, 68, 80, 92]; // etapa (record) la care se deblochează eroul
const HERO_MS = [10, 25, 50, 75, 100, 150, 200, 250, 300]; // la fiecare prag daunele eroului ×2 (×4 la 100, 200, 300)

// Clădirile breslei, plătite cu jar 🔥 (de la bossi și misiuni). Nivel maxim 10.
const GUILD = [
  { id: 'forge', ico: '⚒️', e: 'dps', m: 0.15 },
  { id: 'vault', ico: '💰', e: 'gold', m: 0.15 },
  { id: 'arena', ico: '👊', e: 'tap', m: 0.3 },
  { id: 'tavern', ico: '🍺', e: 'offline', m: 1 },
  { id: 'shrine', ico: '⛩️', e: 'boss', m: 3 },
  { id: 'chapel', ico: '🔔', e: 'crit', m: 0.01 }
];
const GUILD_COST = [1, 2, 3, 5, 8, 12, 18, 26, 36, 50];

// Relicve de colecție (cad din bossi). Fiecare dublură crește nivelul (max 5).
const RELIC = [
  { id: 'fang', e: 'dps', m: 0.05 }, { id: 'coin', e: 'gold', m: 0.05 }, { id: 'gauntlet', e: 'tap', m: 0.1 }, { id: 'hourglass', e: 'boss', m: 1 },
  { id: 'eye', e: 'crit', m: 0.005 }, { id: 'feather', e: 'goblin', m: 0.1 }, { id: 'lantern', e: 'offline', m: 0.5 }, { id: 'map', e: 'quest', m: 0.1 },
  { id: 'crown', e: 'dps', m: 0.08 }, { id: 'chalice', e: 'gold', m: 0.08 }, { id: 'horn', e: 'abil', m: 0.1 }, { id: 'rune', e: 'soul', m: 0.05 },
  { id: 'mirror', e: 'crit', m: 0.005 }, { id: 'scale', e: 'dps', m: 0.1 }, { id: 'key', e: 'chest', m: 0.15 }, { id: 'heart', e: 'all', m: 0.05 },
  { id: 'star', e: 'gold', m: 0.1 }, { id: 'ember', e: 'ember', m: 0.1 }, { id: 'skull', e: 'boss', m: 1 }, { id: 'sun', e: 'all', m: 0.08 }
];
const RELIC_MAX = 5;

// Suflete (prestigiu: Reaprinde focul) — arbore de avantaje
const PERK = [
  { id: 'kindle', c: 1, e: 'all', m: 1.25 },
  { id: 'fists', c: 2, e: 'tap', m: 3 },
  { id: 'purse', c: 3, e: 'start' },
  { id: 'greed', c: 5, e: 'gold', m: 2 },
  { id: 'hunter', c: 8, e: 'goblin', m: 2 },
  { id: 'camp', c: 12, e: 'offCap' },
  { id: 'scout', c: 18, e: 'skip' },
  { id: 'thrift', c: 26, e: 'cost' },
  { id: 'clock', c: 36, e: 'cd' },
  { id: 'patron', c: 50, e: 'quest' },
  { id: 'legacy', c: 70, e: 'all', m: 1.5 },
  { id: 'phoenix', c: 100, e: 'all', m: 2 }
];

// Abilități active
const ABIL = [
  { id: 'rally', unlock: 1, dur: 30, cd: 300, ico: '📯' },  // daunele eroilor ×3
  { id: 'storm', unlock: 2, dur: 20, cd: 240, ico: '🔥' },  // 8 atingeri/s automat, atingeri ×3
  { id: 'midas', unlock: 3, dur: 30, cd: 420, ico: '👑' }   // aur ×3
];

// Misiuni pe panoul breslei
const QUEST_T = ['kill', 'boss', 'taps', 'gold', 'lvl', 'goblin'];

// Festivaluri
const SEASON_ICO = { frost: '❄️', bloom: '🌸', sun: '☀️', harvest: '🎃' };
const TRACK = [
  { at: 10, r: ['ember', 3] }, { at: 25, r: ['skin', 0] }, { at: 50, r: ['gold', 1800] }, { at: 80, r: ['ember', 5] },
  { at: 120, r: ['relic', 1] }, { at: 170, r: ['skin', 1] }, { at: 230, r: ['soul', 3] }, { at: 300, r: ['ember', 10] },
  { at: 400, r: ['relic', 1] }, { at: 500, r: ['skin', 2] }
];
const BONUS_REW = ['ember', 2];
const WEEKLY = [
  { id: 'goldWeek', e: 'gold', m: 2 },
  { id: 'goblinWeek', e: 'goblinFreq', m: 2 },
  { id: 'questWeek', e: 'quest', m: 2 },
  { id: 'tapWeek', e: 'tap', m: 3 }
];

// Stiluri: culorile stindardului breslei
const SKINS = [
  { id: 'classic', b: '#c0392b', a: '#f1c40f' },
  { id: 'woods', b: '#2e7d4f', a: '#c8e6a0', ch: 0 },
  { id: 'crypt', b: '#5d4b8a', a: '#d7c4ff', ch: 1 },
  { id: 'peaks', b: '#d35400', a: '#ffd27a', ch: 2 },
  { id: 'citadel', b: '#5dade2', a: '#ffffff', ch: 3 },
  { id: 'void', b: '#1b1035', a: '#ff6bd5', ch: 4 },
  { id: 'frost0', b: '#e9f6ff', a: '#6aa8d8' }, { id: 'frost1', b: '#2e7d4f', a: '#ff4d4d' }, { id: 'frost2', b: '#bfe6ff', a: '#ffffff', glow: 1 },
  { id: 'bloom0', b: '#ffb7d0', a: '#7a3d5c' }, { id: 'bloom1', b: '#b7e3a0', a: '#ffd1e8' }, { id: 'bloom2', b: '#f5f0ff', a: '#ffb7d0', glow: 1 },
  { id: 'sun0', b: '#ffd23f', a: '#ee4266' }, { id: 'sun1', b: '#3bceac', a: '#ffd23f' }, { id: 'sun2', b: '#ff9f1c', a: '#ffffff', glow: 1 },
  { id: 'harvest0', b: '#d9822b', a: '#5c3317' }, { id: 'harvest1', b: '#8c2f39', a: '#f4a259' }, { id: 'harvest2', b: '#f2c14e', a: '#fff1c1', glow: 1 }
];

// Trofee
const ACH = [
  ['life', 1e3], ['life', 1e6], ['life', 1e9], ['life', 1e12], ['life', 1e15],
  ['taps', 100], ['taps', 1000], ['taps', 10000],
  ['kills', 100], ['kills', 1000], ['kills', 10000], ['kills', 100000],
  ['boss', 1], ['boss', 10], ['boss', 50],
  ['stage', 20], ['stage', 50], ['stage', 100], ['stage', 150],
  ['lvl', 100], ['lvl', 1000], ['heroes', 10],
  ['relics', 5], ['relics', 20], ['guild', 20], ['guild', 60],
  ['quest', 10], ['quest', 100], ['goblin', 10], ['goblin', 50],
  ['rekindle', 1], ['rekindle', 5], ['crit', 500],
  ['streak', 7], ['track', 10], ['away', 1]
];
const ACH_BONUS = 0.03;

const DAILY = [['taps', 300], ['kill', 400], ['boss', 3], ['quest', 2], ['abil', 2], ['earn', 15], ['goblin', 3], ['lvl', 50]];
const DAILY_REW = ['ember', 2];
const LOGIN = [['ember', 1], ['gold', 600], ['ember', 2], ['gold', 900], ['ember', 3], ['gold', 1800], ['soul', 1]];

const MUSIC = { chords: [[45, 52, 57], [43, 50, 55], [41, 48, 53], [40, 47, 52]], scale: [0, 2, 3, 5, 7, 8, 10, 12], step: 0.22, pad: 'triangle', lead: 'square' };
