# Noodle Street

Joc idle/tycoon original de gătit (nu folk), construit pe baza comună `kit/`: campanie cu poveste pe 5 cartiere (Piața de Noapte → Cheiul Portului → Orașul Vechi → Parcul Tech → Zgârie-norii), 15 localuri, clienți care vin la tarabă cu comenzi și răbdare limitată (atingi comanda ca s-o gătești, servirea rapidă dă stele ×2 și combo de bacșiș), echipă de bucătărie pe 5 posturi plătite cu stele (bucătar, chelner, cuțit, plită, firmă), 20 de rețete de învățat (învățată / argint / aur, bonus pe cartier complet), oaspeți VIP pe scuter, ora de vârf cu alegere, critici culinari cu comandă specială, prestigiu (franciză nouă → felinare) cu 12 avantaje, 3 abilități, câștig offline (monede, stele, comenzi servite), festivaluri după calendarul real, provocări zilnice, bonus săptămânal, 36 de trofee, 18 copertine, RO/EN/RU. Finalul: Marele Festival al Tăițeilor în 3 etape.

- Joc: `noodle/index.html` (un singur fișier), construit cu `node kit/build.js noodle` din `kit/` + `noodle/src/`.
- Teste: `node noodle/tests/run.js` (94 de verificări: tutorial cu clicuri reale pe stradă, comandă și scuter VIP, economie, comenzi, rețete, bucătărie, campanie, ora de vârf, critic, franciză, abilități, festival, zilnic, salvare/offline, telefon + desktop, simulare de echilibru).
- Echilibru: `node noodle/tools/sim.js casual 30` (25 min la 4 ore: campania în ~4.3 zile) și `node noodle/tools/sim.js active 10` (non-stop: ~24 h).
- Capturi și coperți: `node noodle/tools/shots.js` → `noodle/launch/`.
- Pages (nelistat până la lansare): https://catalonec1.github.io/Gr-dina-de-stele/noodle/
- Zip pentru portaluri: `/mnt/project-files/portal-builds/noodle-street-web.zip`

## itch.io
- Titlu: **Noodle Street**
- Short: Cozy cooking tycoon: run a night-market noodle stall and build a food empire.
- Genre: Simulation · Tags: idle, incremental, clicker, cooking, food, restaurant, tycoon, management, story-rich, casual
- Preț: gratuit + donație $1.99
- Embed: 960×600, „Mobile friendly”, „Automatically start on page load”.

### EN
Grandma Lin is retiring and her little dumpling cart is now yours. Cook, serve and grow it into a city-wide food empire!

- **Story campaign**: 5 districts from the Night Market to the Skyline, each with its own goals and characters, and a three-stage Grand Noodle Festival finale.
- **Real orders**: customers line up with their order and a patience ring. Tap to cook, serve fast for double stars and build a tip combo.
- **Kitchen crew**: hire a chef and a waiter, sharpen your knife, upgrade the stove and the neon sign with stars.
- **20 recipes** from pork dumplings to Dragon Noodles, each with learned, silver and gold levels.
- **Events**: VIP guests on scooters, rush hours with a choice, food critics with special orders.
- **Franchise** resets for lanterns and 12 permanent perks, 3 abilities, offline coins, stars and orders.
- **Seasonal festivals** on the real calendar (Winter Solstice until January 15), daily rewards and challenges, weekly bonuses, 36 trophies, 18 awning styles.
- English, Romanian and Russian. Plays on phone and desktop. Progress saves automatically.

### RO
Bunica Lin se retrage, iar căruțul ei cu găluște e acum al tău. Gătește, servește și transformă-l într-un imperiu culinar: campanie pe 5 cartiere, de la Piața de Noapte la Zgârie-nori, cu Marele Festival al Tăițeilor în trei etape, clienți cu comenzi și răbdare limitată, combo de bacșiș, echipă de bucătărie (bucătar, chelner, cuțit, plită, firmă), 20 de rețete (învățată, argint, aur), oaspeți VIP, ore de vârf, critici culinari, francize pentru avantaje permanente, abilități, câștig offline, festivaluri după calendarul real (Solstițiul de iarnă până pe 15 ianuarie), 36 de trofee și 18 copertine. Română, engleză și rusă.

### RU
Бабушка Лин уходит на покой, и её тележка с пельменями теперь ваша. Готовьте, обслуживайте и превратите её в кулинарную империю: кампания из 5 районов от Ночного рынка до Небоскрёбов и Большой фестиваль лапши в три этапа, гости с заказами и ограниченным терпением, комбо чаевых, кухня (повар, официант, нож, плита, вывеска), 20 рецептов (освоен, серебро, золото), VIP-гости, час пик, ресторанные критики, франшизы ради постоянных навыков, способности, офлайн-доход, праздники по реальному календарю (Зимнее солнцестояние до 15 января), 36 трофеев и 18 навесов. Русский, английский и румынский.

## GamePix / GameDistribution / Huawei
- Titlu: **Noodle Street** · Categorie: Idle (secundar: Simulation / Management)
- Tags: idle, incremental, clicker, cooking, food, restaurant, tycoon, noodles, campaign, casual
- Descriere (EN): Cozy cooking tycoon with a story campaign across five city districts. Serve customers before they lose patience, hire a kitchen crew, master 20 recipes, welcome VIP guests, survive rush hours, impress food critics and grow one noodle cart into a franchise. Offline progress, seasonal festivals, 36 trophies, English / Romanian / Russian, phone and desktop.
- Instrucțiuni: Tap the street to collect coins. Open stalls. Tap a customer's order to cook it before the patience ring runs out. Spend stars in the Kitchen and follow the Campaign goals to open new districts.

## Amazon Appstore
- Titlu: **Noodle Street: Cooking Tycoon** · Categorie: Games → Simulation (secundar: Casual)
- Cuvinte cheie: cooking, restaurant, food, tycoon, idle, noodles, chef, incremental, clicker, offline, campaign, casual
- Short (EN): Run a night-market noodle stall, serve hungry customers and build a food empire.
- Short (RO): Condu o tarabă cu tăiței, servește clienții și construiește un imperiu culinar.
- Short (RU): Управляйте лавкой лапши, кормите гостей и постройте кулинарную империю.
