// ===== Ember Guild — interfața proprie jocului (peste kit/ui.js) =====
const ICO = { gold: '🪙', ember: '🔥', soul: '👻' };
const PORT = ['🔥', '🧝‍♀️', '🧙‍♂️', '🧙‍♀️', '🔥'];
tab = 'main';
const TABS = [
  { id: 'main', ico: '⚔️' }, { id: 'camp', ico: '🗺️' },
  { id: 'guild', ico: '🏰', show: () => guildOpen() }, { id: 'relic', ico: '💎', show: () => relicCount() > 0 },
  { id: 'quest', ico: '📜', show: () => questOpen() }, { id: 'soul', ico: '👻', show: () => soulOpen() },
  { id: 'event', ico: '📅' }, { id: 'more', ico: '⋯' }
];
function costH(c) {
  const p = (k, v, okv) => `<span class="cost ${okv ? '' : 'no'}">${ICO[k]} ${fmt(v)}</span> `; let h = '';
  if (c.c) h += p('gold', c.c, S.gold >= c.c * (1 - 1e-9)); if (c.ember) h += p('ember', c.ember, S.ember >= c.ember); if (c.soul) h += p('soul', c.soul, S.souls >= c.soul);
  return h;
}
function rewText(r) { const T = L(); const [k, n] = r; if (k === 'ember') return ICO.ember + ' ' + n; if (k === 'soul') return ICO.soul + ' ' + n; if (k === 'relic') return '💎 ' + T.tabs.relic; return ICO.gold + ' ' + T.gold; }
function skinSwatch(s) { return `<span class="sw" style="background:linear-gradient(90deg,${s.b} 70%,${s.a} 70%)"></span>`; }
function statVal(k) { return k === 'play' ? fmtT(S.st.play) : k === 'life' ? fmt(S.life) : k === 'best' ? fmt(S.st.best) + L().perSec : fmt(S.st[k] || 0); }
function awayLines(r) { return [ICO.gold + ' ' + fmt(r.g), '⚔️ ' + fs(L().killsAway, fmt(r.kills))]; }
function relicVal(r, lv) { const v = r.m * lv; return r.e === 'boss' || r.e === 'offline' ? String(v).replace('.', S.lang === 'en' ? '.' : ',') : (Math.round(v * 1000) / 10).toString().replace('.', S.lang === 'en' ? '.' : ','); }
Object.assign(LV, {
  obj: j => { const o = CH[S.ch].o[j]; return fmt(Math.min(objVal(o), o[1])) + ' / ' + fmt(o[1]); },
  objB: j => { const o = CH[S.ch].o[j]; return objVal(o) / o[1] * 100; },
  q: i => { const q = S.quests[i]; return q ? fmt(Math.min(q.p, q.n)) + ' / ' + fmt(q.n) : ''; },
  qB: i => { const q = S.quests[i]; return q ? q.p / q.n * 100 : 0; },
  soulN: () => fmt(soulsFor(S.maxStage))
});
function badge(id) {
  if (id === 'main') return HERO.some((h, i) => heroOpen(i) && S.gold >= costOf(i, S.lv[i])) ? '' : 0;
  if (id === 'camp') return !S.auto ? '!' : 0;
  if (id === 'guild') return GUILD.some(g => { const c = guildCost(g.id); return c != null && S.ember >= c; }) ? '!' : 0;
  if (id === 'soul') return PERK.some((r, i) => !has(S.perk, r.id) && S.souls >= r.c && (i === 0 || has(S.perk, PERK[i - 1].id))) ? '!' : 0;
  return 0;
}
function tabHl(id) { return S.tut === 2 && id === 'camp'; }
function onTab(id) { if (id === 'camp' && S.tut === 2) { S.tut = 3; S.next.goblin = 0; updateTip(); } }
function toolsHtml() { return tab === 'main' ? `${L().buyX}: ` + [1, 10, 'ms', 'max'].map(n => btn('mode', n, n === 'max' ? 'Max' : n === 'ms' ? '×2↑' : '×' + n, buyN === n ? 'on' : '')).join('') : ''; }
ACT_COMMON.mode = i => { buyN = i === 'max' || i === 'ms' ? i : +i; return true; };
const RENDER = {
  main(it, T) {
    for (let i = 0; i < HERO.length; i++) {
      const H = HERO[i], N = T.heroN[i];
      if (!heroOpen(i)) { it.push({ k: 'h' + i, h: `<div class="it lock"><div class="ic">🔒</div><div class="tx"><div class="nm">${N[0]} · ${N[1]}</div><div class="ds">${fs(T.lockH, HERO_AT[i])}</div></div></div>` }); break; }
      let n = buyN === 'max' ? Math.max(1, maxBuy(i, S.lv[i], S.gold)) : buyN === 'ms' ? (HERO_MS.find(x => x > S.lv[i]) || S.lv[i] + 1) - S.lv[i] : buyN;
      const c = costN(i, S.lv[i], n), can = S.gold >= c * (1 - 1e-9); const nx = HERO_MS.find(x => x > S.lv[i]);
      const per = H.d * heroMs(i) * dpsM();
      it.push({ k: 'h' + i, h: `<button class="it ${can ? 'can' : ''}${S.tut === 1 && i === 0 ? ' hl' : ''}" data-a="h" data-i="${i}"><div class="ic">${H.ico}</div><div class="tx"><div class="nm">${N[0]} · ${N[1]}${n > 1 ? ' <span class="pill">+' + n + '</span>' : ''}</div><div class="ds">${S.lv[i] ? fs(T.dpsT, fmt(heroDps(i))) + ' · ' : ''}+${fmt(per)}/${T.lvT.split(' ')[0]}${nx ? ' · ' + fs(T.msT, nx) : ''}</div></div><div class="rt">${S.lv[i] ? '' : `<div class="small">${T.hireT}</div>`}${costH({ c })}</div><div class="cnt">${S.lv[i] || ''}</div></button>` });
    }
  },
  camp(it, T) {
    if (S.won) it.push({ k: 'end', h: `<div class="story"><div class="pt">🔥</div><div><b>${T.ending[0]}</b><br>${T.ending[1]}<br><br><b>${fs(T.frontier, frontier())}</b></div></div>` });
    const k = Math.min(S.ch, REGIONS - 1);
    it.push({ k: 'hd' + k, h: `<div class="h3"><span>${fs(T.chapter, k + 1)}/5 · ${T.rg[k]}</span>${btn('story', k, '💬')}</div>${S.won ? '' : `<div class="story"><div class="pt">${PORT[k]}</div><div><b>${T.story[k][0]}</b><br>${T.story[k][1]}</div></div>`}` });
    if (!S.won && !chObjDone(k)) {
      it.push({ k: 'gh' + k, h: `<div class="h3">${fs(T.goalsT, T.mon[k][5])}</div>` });
      CH[k].o.forEach((o, j) => { const d = objDone(k, j); it.push({ k: 'o' + k + j + d, h: `<div class="obj ${d ? 'done' : ''}"><div class="ck">${d ? '✅' : '⬜'}</div><div class="tx"><div>${fs(T.obj[o[0]], fmt(o[1]))}</div>${d ? '' : `<div class="small" data-lv="obj|${j}"></div><div class="bar"><i data-bar="objB|${j}"></i></div>`}</div></div>` }); });
    }
    if (blocked()) it.push({ k: 'blk', h: `<div class="note warn">🔒 ${T.blockedT}</div>` });
    if (!S.auto) it.push({ k: 'fb' + S.stage, h: `<div class="card"><div class="small">${T.bossFailT}</div><div class="row">${btn('fb', null, '⚔️ ' + T.fightBoss, 'pri', blocked())}</div></div>` });
    const r0 = region(S.stage) * STAGES_PER + 1; const top = Math.min(S.maxStage, r0 + STAGES_PER - 1);
    it.push({ k: 'sl' + r0 + S.stage + S.maxStage, h: `<div class="h3">${T.stages}<span class="small">${T.rg[region(S.stage)]}</span></div><div class="stg">${Array.from({ length: STAGES_PER }, (_, j) => { const s = r0 + j, open = s <= top; return `<button class="${s === S.stage ? 'on' : ''} ${isBoss(s) ? 'boss' : ''}" data-a="st" data-i="${s}" ${open ? '' : 'disabled'}>${isBoss(s) ? (s % STAGES_PER === 0 ? '👑' : '💀') : s}</button>`; }).join('')}</div>${region(S.stage) > 0 ? btn('st', r0 - 1, '◀ ' + T.rg[region(S.stage) - 1]) : ''} ${top < S.maxStage ? btn('st', top + 1, T.rg[region(S.stage) + 1] + ' ▶') : ''}` });
    if (S.ch > 0) it.push({ k: 'past' + S.ch + S.won, h: `<div class="h3">🗺️</div>` + T.rg.slice(0, S.ch + (S.won ? 1 : 0)).map((n, i) => `<div class="obj done"><div class="ck">✅</div><div class="tx">${fs(T.chapter, i + 1)} · ${n}</div>${btn('story', i, '💬')}</div>`).join('') });
  },
  guild(it, T) {
    it.push({ k: 'gi' + S.ember, h: `<div class="note">${T.guildInfo}<br><b>${ICO.ember} ${S.ember}</b></div>` });
    GUILD.forEach(g => { const l = guildLv(g.id), c = guildCost(g.id), N = T.guildN[g.id]; it.push({ k: 'g' + g.id + l, h: `<button class="it ${c != null && S.ember >= c ? 'can' : ''}" data-a="gd" data-i="${g.id}" ${c == null ? 'disabled' : ''}><div class="ic">${g.ico}</div><div class="tx"><div class="nm">${N[0]} <span class="pill">${fs(T.guildLv, l, GUILD_COST.length)}</span></div><div class="ds">${N[1]}</div></div><div class="rt">${c == null ? T.maxed : costH({ ember: c })}</div></button>` }); });
  },
  relic(it, T) {
    it.push({ k: 'ri', h: `<div class="note">${T.relicInfo}</div><div class="h3">💎 ${relicCount()}/${RELIC.length}</div>` });
    it.push({ k: 'rg' + JSON.stringify(S.relics), h: `<div class="grid">${RELIC.map(r => { const l = S.relics[r.id] || 0; return `<div class="ach ${l ? '' : 'off'}"><div class="i">${l ? '💎' : '❔'}</div><b>${l ? T.relicN[r.id] : '???'}</b>${l ? fs(T.relicE[r.e], relicVal(r, l)) + '<br>' + fs(T.relicLv, l, RELIC_MAX) : ''}</div>`; }).join('')}</div>` });
  },
  quest(it, T) {
    it.push({ k: 'qi', h: `<div class="note">${T.questInfo}</div>` });
    S.quests.forEach((q, i) => { const m = questReward(q); it.push({ k: 'q' + q.end + q.t, h: `<div class="obj"><div class="ck">📜</div><div class="tx"><div>${fs(T.qT[q.t], fmt(q.n))}</div><div class="small"><span data-lv="q|${i}"></span> · ⏳ <span data-lv="cd|${q.end}"></span> · ${T.reward}: ${ICO.gold} ${fmt(q.g * m)} + ${ICO.ember} ${Math.round(q.ember * m)}</div><div class="bar"><i data-bar="qB|${i}"></i></div></div></div>` }); });
    if (S.quests.length < 3) it.push({ k: 'qw', h: `<div class="note">${T.questNone} ⏳ <span data-lv="cd|${S.next.quest}"></span></div>` });
  },
  soul(it, T) {
    it.push({ k: 'hd' + S.souls + S.soulsEarned, h: `<div class="h3">👻 ${fs(T.soulHave, S.souls, Math.round(6 * S.soulsEarned * (1 + relicSum('soul'))))}</div><div class="note">${T.soulInfo}</div>` });
    const n = soulsFor(S.maxStage);
    it.push({ k: 'btn' + n, h: `<div class="card">${n >= 1 ? '' : `<div class="small">${fs(T.soulNo, 40)}</div>`}<div class="small">${T.soulNext}<span data-lv="soulN|0"></span></div><div class="row">${btn('rk', null, fs(T.soulBtn, n), 'pri', !canRekindle())}</div></div>` });
    it.push({ k: 'ph', h: `<div class="h3">${T.perks}</div>` });
    PERK.forEach((r, i) => { const own = has(S.perk, r.id), open = i === 0 || has(S.perk, PERK[i - 1].id); it.push({ k: 'p' + i + own + open, h: `<button class="it ${!own && open && S.souls >= r.c ? 'can' : ''} ${open || own ? '' : 'lock'}" data-a="pk" data-i="${r.id}" ${own || !open ? 'disabled' : ''}><div class="ic">${own ? '✅' : open ? '👻' : '🔒'}</div><div class="tx"><div class="nm">${T.perkN[i][0]}</div><div class="ds">${T.perkN[i][1]}</div></div><div class="rt">${own ? '' : costH({ soul: r.c })}</div></button>` }); });
  },
  event: renderEvent, more: renderMore
};
const ACT = {
  h: i => buyHero(+i, buyN) > 0,
  gd: i => { const ok = buyGuild(i); if (ok) sfx('up'); return ok; },
  pk: i => { const ok = buyPerk(i); if (ok) sfx('up'); return ok; },
  fb: () => fightBoss(),
  st: i => setStage(+i),
  rk: () => { confirmBox(fs(L().soulQ, soulsFor(S.maxStage)), () => { const n = rekindle(); if (n) { sfx('big'); toast('👻 +' + n, true); LIST.tab = null; refresh(); } }); return null; },
  ch: i => { const r = chestChoose(+i); if (r) { const T = L(); toast('🧰 ' + fs(T.chestR[r.k], fmt(r.n || 0)) + (r.relic ? ' · 💎 ' + T.relicN[r.relic] : ''), r.k !== 'bite'); sfx(r.k === 'bite' ? 'bad' : 'bonus'); } return !!r; },
  mn: i => moonChoose(+i),
  ab: i => useAbil(i)
};
const BUFF_L = { rally: '📯×3', storm: '🔥👆×3', midas: '👑🪙×3', goblin: '👺×3', goblinTap: '👺👆×7', bite: '🧰×½', moon: '🌕' };
function hudUpdate() {
  const T = L(); $('coins').textContent = ICO.gold + ' ' + fmt(S.gold); $('rate').textContent = '⚔️ ' + fmt(dps()) + T.perSec + '  ·  👆 ' + fmt(tapDmg());
  const z = S.tut >= 4 ? season() : null;
  const r = [(S.ember > 0 || S.ch >= 1) && `${ICO.ember} ${S.ember}`, S.soulsEarned > 0 && `${ICO.soul} ${S.souls}`, relicCount() > 0 && `💎 ${relicCount()}`, z && S.ev && `${SEASON_ICO[z.s.id]} ${fmt(S.ev.cur)}`].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  if ($('res')._h !== r) { $('res').innerHTML = r; $('res')._h = r; }
  const t0 = now(); const b = S.buffs.filter(x => x.end > t0).map(x => `<span class="${x.m < 1 ? 'neg' : ''}">${BUFF_L[x.src] || ''} ${Math.ceil((x.end - t0) / 1000)}s</span>`).join('');
  if ($('buffs')._h !== b) { $('buffs').innerHTML = b; $('buffs')._h = b; }
  const ab = ABIL.filter(abilOpen).map(a => { const j = ABIL.indexOf(a); const cd = (S.cd[a.id] || 0) - t0; const N = T.abil[j]; return `<button data-a="ab" data-i="${a.id}" class="${cd <= 0 ? 'rdy' : ''}" title="${N[0]}: ${N[1]}" aria-label="${N[0]}">${a.ico}<i>${cd <= 0 ? T.abilReady : Math.floor(Math.ceil(cd / 1000) / 60) + ':' + String(Math.ceil(cd / 1000) % 60).padStart(2, '0')}</i></button>`; }).join('');
  if ($('abils')._h !== ab) { $('abils').innerHTML = ab; $('abils')._h = ab; }
}
function bannerHtml() {
  const T = L();
  if (S.chest) { const W = T.chest; return `<b>${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.chest.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn('ch', 0, W[2], 'pri')}${btn('ch', 1, W[3])}</div>`; }
  if (S.moon) { const W = T.moon; return `<b>${W[0]}</b> <span class="small">⏳ <span data-lv="cd|${S.moon.end}"></span></span><div class="small">${W[1]}</div><div class="row">${btn('mn', 0, W[2], 'pri')}${btn('mn', 1, W[3])}</div>`; }
  return '';
}
function tipState() { if (S.tut >= 4 || (S.tut === 3 && !LIVE.goblin)) return null; return { text: L().tut[S.tut], top: S.tut === 3 ? '30%' : '44%' }; }
function sceneTap(x, y, key) {
  const T = L(); const hit = key ? null : sceneHit(x, y);
  if (hit && hit.t === 'goblin') { const rw = catchGoblin(); sfx('bonus'); float(x, y, rw.k === 'gold' ? '+' + fmt(rw.n) : rw.k === 'ember' ? '+1 ' + ICO.ember : rw.k === 'boost' ? '×3!' : '👆×7', '#ffd36b'); toast('👺 ' + fs(T.goblinR[rw.k], rw.n ? fmt(rw.n) : ''), true); updateTip(); }
  else if (hit && hit.t === 'tok') { const n = catchTok(); const z = season(); sfx('ev'); float(x, y, '+' + n + ' ' + (z ? SEASON_ICO[z.s.id] : ''), '#bfe6ff'); }
  else { const r = tap(); sfx('tap'); const B = monBox(); float(B.x + (Math.random() - 0.5) * B.r, B.y - B.r * 0.3, (r.crit ? '💥' : '') + fmt(r.d), r.crit ? '#ff8a5a' : '#fff6dc'); }
}
function onStart() { if (!S.mon) spawnMon(); }
function onEmit(k, d) {
  const T = L();
  if (k === 'hero') sfx(d.ms ? 'up' : 'buy');
  else if (k === 'obj') { toast('✅ ' + T.objDone + ' +1 ' + ICO.ember); sfx('up'); }
  else if (k === 'chapter') { sfx('big'); toast('🗺️ ' + fs(T.newCh, T.rg[d]), true); queue(() => showStory(d)); }
  else if (k === 'bossKill') { sfx('big'); toast('💀 ' + T.bossKillT + ' +' + d.ember + ' ' + ICO.ember + (d.relic ? ' · 💎 ' + T.relicN[d.relic] : ''), true); }
  else if (k === 'bossFail') { sfx('bad'); toast('⚠️ ' + T.bossFailT); }
  else if (k === 'questDone') { toast('📜 ' + fs(T.qT[d.t], fmt(d.n)) + ' ✅'); sfx('up'); }
  else if (k === 'chest' || k === 'moon') sfx('ev');
  else if (k === 'tut') updateTip(); else if (k === 'guild' || k === 'perk') sfx('up'); else if (k === 'abil') sfx('abil');
}
