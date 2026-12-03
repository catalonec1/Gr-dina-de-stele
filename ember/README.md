# Ember Guild

Joc idle/clicker RPG original, temă fantasy (nu folk), construit pe baza comună `kit/`: campanie cu poveste pe 5 regiuni și 100 de etape, 10 eroi cu praguri de putere, bossi contra cronometru (la eșec eroii se retrag să strângă aur), regi de regiune blocați de obiective, breasla cu 6 clădiri plătite cu jar, 20 de relicve de colecție (cu niveluri), misiuni pe panoul breslei, spiridușul cu comoară, cufărul-mimic (alegere cu risc), luna sângerie (monștri mai tari, aur ×3), prestigiu (Reaprinde focul → suflete) cu 12 avantaje, 3 abilități, câștig offline, festivaluri după calendarul real, provocări zilnice, bonus săptămânal, 36 de trofee, 18 stindarde, RO/EN/RU.

- Joc: `ember/index.html` (un singur fișier), construit cu `node kit/build.js ember` din `kit/` + `ember/src/`.
- Teste: `node ember/tests/run.js` (93 de verificări: tutorial cu clicuri reale, eroi și praguri, valuri, bossi și eșec, obiective și regi, breaslă, relicve, misiuni, cufăr, lună sângerie, prestigiu, abilități, festival, zilnic, salvare/offline, telefon + desktop, simulare de echilibru).
- Echilibru: `node ember/tools/sim.js casual 30` (25 min la 4 ore: campania în ~8 zile) și `node ember/tools/sim.js active 10` (non-stop: ~12 h).
- Capturi și coperți: `node ember/tools/shots.js` → `ember/launch/`.
- Pages (nelistat până la lansare): https://catalonec1.github.io/Gr-dina-de-stele/ember/
- Zip pentru portaluri: `/mnt/project-files/portal-builds/ember-guild-web.zip`

## itch.io
- Titlu: **Ember Guild**
- Short: Idle fantasy RPG: hire heroes, beat bosses, collect relics and rekindle the last fire.
- Genre: Role Playing · Tags: idle, incremental, clicker, rpg, fantasy, heroes, bosses, story-rich, singleplayer, casual
- Preț: gratuit + donație $1.99
- Embed: 960×600, „Mobile friendly”, „Automatically start on page load”.

### EN
The last fire of the kingdom is fading. Lead the Ember Guild through five dark regions and light it again!

- **Story campaign**: 5 regions, 100 stages, a region king behind a set of goals in each region.
- **10 heroes**: from Tom the Squire to Aurel the Sun Knight, each with damage milestones.
- **Bosses against the clock**: fail and your heroes fall back to farm gold, then try again.
- **Guild hall** with 6 buildings, **20 relics** to collect and level up, **quests** on the guild board.
- **Events**: the treasure goblin, a chest that might be a mimic, and the blood moon (stronger monsters, triple gold).
- **Rekindle the fire** for souls and 12 permanent perks, 3 active abilities, gold while you are away.
- **Seasonal festivals** on the real calendar (Winter Solstice until January 15), daily rewards and challenges, weekly bonuses, 36 trophies, 18 guild banners.
- English, Romanian and Russian. Plays on phone and desktop. Progress saves automatically.

### RO
Ultimul foc al regatului se stinge. Condu Breasla Jarului prin cinci regiuni întunecate: campanie cu 100 de etape și câte un rege la capătul fiecărei regiuni, 10 eroi cu praguri de putere, bossi contra cronometru, breasla cu 6 clădiri, 20 de relicve de colecție, misiuni, spiridușul cu comoară, cufărul care poate fi mimic, luna sângerie, reaprinderea focului pentru suflete și 12 avantaje, abilități, aur și offline, festivaluri după calendarul real (Solstițiul de iarnă până pe 15 ianuarie), 36 de trofee și 18 stindarde. Română, engleză și rusă.

### RU
Последний огонь королевства угасает. Ведите Гильдию Углей через пять тёмных регионов: кампания из 100 этапов с королём в конце каждого региона, 10 героев с порогами силы, боссы на время, гильдия с 6 зданиями, 20 реликвий, задания, гоблин с сокровищем, сундук-мимик, кровавая луна, возрождение огня ради душ и 12 навыков, способности, золото офлайн, праздники по реальному календарю (Зимнее солнцестояние до 15 января), 36 трофеев и 18 знамён. Русский, английский и румынский.

## GamePix / GameDistribution / Huawei
- Titlu: **Ember Guild** · Categorie: Idle (secundar: RPG / Adventure)
- Tags: idle, incremental, clicker, rpg, fantasy, heroes, bosses, campaign, relics, casual
- Descriere (EN): Idle fantasy RPG with a story campaign across five regions and 100 stages. Hire ten heroes, beat bosses against the clock, build your guild hall, collect 20 relics, take quests, catch the treasure goblin, gamble on mimic chests, survive the blood moon and rekindle the last fire for souls and perks. Offline gold, seasonal festivals, 36 trophies, English / Romanian / Russian, phone and desktop.
- Instrucțiuni: Tap monsters to attack. Hire and level heroes for automatic damage. Follow the Map tab goals to challenge each region king. Tap the treasure goblin when it runs by.

## Amazon Appstore
- Titlu: **Ember Guild: Idle Hero RPG** · Categorie: Games → Role Playing (secundar: Casual)
- Cuvinte cheie: idle, rpg, clicker, heroes, fantasy, bosses, incremental, offline, relics, guild, campaign, casual
- Short (EN): Hire heroes, beat bosses and rekindle the last fire in an idle fantasy RPG.
- Short (RO): Angajează eroi, învinge bossi și reaprinde ultimul foc, într-un RPG idle fantasy.
- Short (RU): Нанимайте героев, побеждайте боссов и разожгите последний огонь в idle-RPG.
