// ===== kit comun: texte de interfață comune (RO/EN/RU); jocul adaugă TX cu textele proprii =====
const LANGS = ['en', 'ro', 'ru'];
const TXC = {
  en: {
    play: 'Play', cont: 'Continue', newGame: 'New game', settings: 'Settings', lang: 'Language', sfx: 'Sound effects', music: 'Music', vol: 'Volume',
    sci: 'Scientific numbers', motion: 'Animations', exp: 'Export save', imp: 'Import save', impQ: 'Paste a save code:', impBad: 'That save code is not valid.', copied: 'Save code copied',
    reset: 'Delete progress', resetQ: 'Start over? All progress will be lost.', close: 'Close', cancel: 'Cancel', confirm: 'Confirm', ok: 'OK', on: 'On', off: 'Off', ver: 'Version {0}',
    d: 'd', h: 'h', m: 'm', s: 's', perSec: '/s', claim: 'Claim', each: 'each', buyX: 'Buy',
    away: 'Welcome back!', awayT: 'You were away for {0}. Your crew kept working:', awayCap: 'Offline earnings: up to {0} at {1}% speed.',
    login: 'Daily reward', loginT: 'Day {0}', streak: '{0}-day streak', daily: 'Daily challenges', dailyDone: 'Daily challenge complete!',
    evEnds: 'ends in', evTrack: 'Festival rewards', evBonus: 'Bonus chest', evNone: 'No festival right now. The next one starts on {0}.', week: 'This week: {0}',
    ach: 'Trophies', achInfo: '{0}/{1} · +{2}% to everything', achGot: 'Trophy: {0}', skins: 'Styles', inUse: 'in use', use: 'Use', skinGot: 'New style: {0}',
    stats: 'Statistics', chapter: 'Chapter {0}', objDone: 'Goal complete!', abilReady: 'ready'
  },
  ro: {
    play: 'Joacă', cont: 'Continuă', newGame: 'Joc nou', settings: 'Setări', lang: 'Limba', sfx: 'Efecte sonore', music: 'Muzică', vol: 'Volum',
    sci: 'Numere științifice', motion: 'Animații', exp: 'Exportă salvarea', imp: 'Importă salvarea', impQ: 'Lipește un cod de salvare:', impBad: 'Codul de salvare nu este valid.', copied: 'Codul de salvare a fost copiat',
    reset: 'Șterge progresul', resetQ: 'O iei de la capăt? Tot progresul se pierde.', close: 'Închide', cancel: 'Renunță', confirm: 'Confirmă', ok: 'Bine', on: 'Pornit', off: 'Oprit', ver: 'Versiunea {0}',
    d: 'z', h: 'h', m: 'm', s: 's', perSec: '/s', claim: 'Ia', each: 'fiecare', buyX: 'Cumpără',
    away: 'Bine ai revenit!', awayT: 'Ai lipsit {0}. Echipajul a muncit în continuare:', awayCap: 'Câștig offline: până la {0}, la {1}% din viteză.',
    login: 'Recompensa zilei', loginT: 'Ziua {0}', streak: '{0} zile la rând', daily: 'Provocările zilei', dailyDone: 'Provocare zilnică îndeplinită!',
    evEnds: 'se termină în', evTrack: 'Recompensele festivalului', evBonus: 'Cufăr bonus', evNone: 'Acum nu e niciun festival. Următorul începe pe {0}.', week: 'Săptămâna aceasta: {0}',
    ach: 'Trofee', achInfo: '{0}/{1} · +{2}% la tot', achGot: 'Trofeu: {0}', skins: 'Stiluri', inUse: 'folosit', use: 'Folosește', skinGot: 'Stil nou: {0}',
    stats: 'Statistici', chapter: 'Capitolul {0}', objDone: 'Obiectiv îndeplinit!', abilReady: 'gata'
  },
  ru: {
    play: 'Играть', cont: 'Продолжить', newGame: 'Новая игра', settings: 'Настройки', lang: 'Язык', sfx: 'Звуки', music: 'Музыка', vol: 'Громкость',
    sci: 'Научная запись', motion: 'Анимации', exp: 'Экспорт сохранения', imp: 'Импорт сохранения', impQ: 'Вставьте код сохранения:', impBad: 'Код сохранения неверный.', copied: 'Код сохранения скопирован',
    reset: 'Удалить прогресс', resetQ: 'Начать заново? Весь прогресс будет потерян.', close: 'Закрыть', cancel: 'Отмена', confirm: 'Подтвердить', ok: 'ОК', on: 'Вкл', off: 'Выкл', ver: 'Версия {0}',
    d: 'д', h: 'ч', m: 'м', s: 'с', perSec: '/с', claim: 'Забрать', each: 'каждый', buyX: 'Купить',
    away: 'С возвращением!', awayT: 'Вас не было {0}. Команда продолжала работать:', awayCap: 'Офлайн-доход: до {0}, на {1}% скорости.',
    login: 'Награда дня', loginT: 'День {0}', streak: '{0} дн. подряд', daily: 'Задания дня', dailyDone: 'Задание дня выполнено!',
    evEnds: 'закончится через', evTrack: 'Награды праздника', evBonus: 'Бонусный сундук', evNone: 'Сейчас праздника нет. Следующий начнётся {0}.', week: 'На этой неделе: {0}',
    ach: 'Трофеи', achInfo: '{0}/{1} · +{2}% ко всему', achGot: 'Трофей: {0}', skins: 'Стили', inUse: 'выбран', use: 'Выбрать', skinGot: 'Новый стиль: {0}',
    stats: 'Статистика', chapter: 'Глава {0}', objDone: 'Цель выполнена!', abilReady: 'готово'
  }
};
