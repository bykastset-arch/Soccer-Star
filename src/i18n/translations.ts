import type { AttributeKey, EpisodeType, Lang, PlayerPosition, ShotType, SkillMoveId } from '../types/game';

export interface TranslationDict {
  gameTitle: string;
  gameSubtitle: string;
  continueCareer: string;
  newCareer: string;
  quickMatch: string;
  freeKickTraining: string;
  controlHintTitle: string;
  languageLabel: string;
  // Navigation & Career Hub
  tabMatchday: string;
  tabAttributes: string;
  tabTransfers: string;
  tabLifestyle: string;
  tabProfile: string;
  backToMenu: string;
  playNextMatch: string;
  restRecover: string;
  energyLabel: string;
  cashLabel: string;
  fansLabel: string;
  ovrLabel: string;
  levelLabel: string;
  seasonLabel: string;
  matchdayLabel: string;
  nextOpponent: string;
  homeLabel: string;
  awayLabel: string;
  leagueTable: string;
  posCol: string;
  clubCol: string;
  playedCol: string;
  gdCol: string;
  ptsCol: string;
  upgradeCost: string;
  upgradeBtn: string;
  maxedLabel: string;
  trainDrillBtn: string;
  contractMatchesLeft: string;
  wageLabel: string;
  winBonusLabel: string;
  signingBonusLabel: string;
  acceptOffer: string;
  noOffersYet: string;
  transferRequirementsHint: string;
  sponsorsTitle: string;
  shopTitle: string;
  signSponsor: string;
  activeSponsor: string;
  lockedFans: string;
  buyBtn: string;
  equipBtn: string;
  equippedBtn: string;
  ownedLabel: string;
  perMatch: string;
  perGoal: string;
  careerStatsTitle: string;
  trophiesTitle: string;
  recentMatchesTitle: string;
  matchesPlayed: string;
  goalsScored: string;
  feintsCompleted: string;
  dribblesCompleted: string;
  freeKicksScored: string;
  bestRating: string;
  resetCareer: string;
  confirmReset: string;
  // Player Creation
  createPlayerTitle: string;
  playerNameLabel: string;
  nationalityLabel: string;
  positionLabel: string;
  jerseyNumberLabel: string;
  appearanceLabel: string;
  hairStyleLabel: string;
  skinToneLabel: string;
  hairColorLabel: string;
  startCareerBtn: string;
  cancelBtn: string;
  positions: Record<PlayerPosition, string>;
  hairStyles: Record<'short' | 'fade' | 'curly' | 'mohawk', string>;
  // Attributes
  attributes: Record<AttributeKey, string>;
  attributeDescs: Record<AttributeKey, string>;
  // Skill Moves
  skillMoves: Record<SkillMoveId, string>;
  skillMoveDescs: Record<SkillMoveId, string>;
  skillCooldown: string;
  // Episode & Match HUD
  episodes: Record<EpisodeType, string>;
  dribblePrompt: string;
  shotPrompt: string;
  dribbleControlsHint: string;
  shotControlsHint: string;
  shotTypes: Record<ShotType, string>;
  shootHoldBtn: string;
  shotPowerLabel: string;
  pauseTitle: string;
  resumeMatch: string;
  restartMatch: string;
  exitToHub: string;
  muteAudio: string;
  unmuteAudio: string;
  // Outcomes
  outcomeGoal: string;
  outcomeTopCorner: string;
  outcomeSaved: string;
  outcomeMissed: string;
  outcomePost: string;
  outcomeTackled: string;
  feintSuccess: string;
  nutmegBonus: string;
  rainbowBonus: string;
  nextEpisode: string;
  // Full Time
  fullTimeTitle: string;
  victoryLabel: string;
  drawLabel: string;
  defeatLabel: string;
  matchRating: string;
  earningsLabel: string;
  fansGainedLabel: string;
  collectAndContinue: string;
  // Training
  trainingTitle: string;
  trainingModeShot: string;
  trainingModeDribble: string;
  trainingScore: string;
  trainingStreak: string;
  trainingBack: string;
  newTargetBtn: string;
  lowEnergyWarning: string;
  seasonFinishedTitle: string;
  championBanner: string;
  promotedBanner: string;
  startNextSeason: string;
  // Mobile & PWA
  mobileControlHintTitle: string;
  mobileDribbleHint: string;
  mobileShotHint: string;
  sprintBtn: string;
  installAppBtn: string;
  installIosBtn: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  offlineNotice: string;
  closeBtn: string;
  androidInstallTitle: string;
  androidInstallStep1: string;
  androidInstallStep2: string;
  fullscreenBtn: string;
  webglErrorTitle: string;
  webglErrorDesc: string;
}

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  ru: {
    gameTitle: 'SOCCER STAR 3D',
    gameSubtitle: 'Путь от уличного таланта до легенды мирового футбола',
    continueCareer: 'Продолжить карьеру',
    newCareer: 'Новая карьера',
    quickMatch: 'Быстрый матч',
    freeKickTraining: 'Тренировка ударов и финтов',
    controlHintTitle: 'A/D Дриблинг · 1-5 Финты · Проведи мышью/пальцем для кручёного удара · Esc Пауза',
    languageLabel: 'Язык',
    tabMatchday: 'Матч и Лига',
    tabAttributes: 'Навыки',
    tabTransfers: 'Трансферы',
    tabLifestyle: 'Стиль и Спонсоры',
    tabProfile: 'Профиль и Трофеи',
    backToMenu: 'В меню',
    playNextMatch: 'Играть матч',
    restRecover: 'Отдых (+35 энергии)',
    energyLabel: 'Энергия',
    cashLabel: 'Бюджет',
    fansLabel: 'Фанаты',
    ovrLabel: 'Рейтинг OVR',
    levelLabel: 'Уровень',
    seasonLabel: 'Сезон',
    matchdayLabel: 'Тур',
    nextOpponent: 'Следующий матч',
    homeLabel: 'Дома',
    awayLabel: 'В гостях',
    leagueTable: 'Турнирная таблица',
    posCol: '#',
    clubCol: 'Клуб',
    playedCol: 'И',
    gdCol: 'РМ',
    ptsCol: 'О',
    upgradeCost: 'Цена',
    upgradeBtn: 'Улучшить',
    maxedLabel: 'МАКС',
    trainDrillBtn: 'Практика на 3D поле (+XP и $)',
    contractMatchesLeft: 'Матчей по контракту',
    wageLabel: 'Зарплата / матч',
    winBonusLabel: 'Бонус за победу',
    signingBonusLabel: 'Подписной бонус',
    acceptOffer: 'Подписать контракт',
    noOffersYet: 'Пока нет новых предложений. Повышайте OVR и число фанатов!',
    transferRequirementsHint: 'Топ-клубы открываются при высоком рейтинге OVR и результативных матчах.',
    sponsorsTitle: 'Спонсорские контракты',
    shopTitle: 'Бутсы, энергия и лайфстайл',
    signSponsor: 'Заключить контракт',
    activeSponsor: 'Активен',
    lockedFans: 'Нужно фанатов',
    buyBtn: 'Купить',
    equipBtn: 'Надеть',
    equippedBtn: 'Надето',
    ownedLabel: 'Куплено',
    perMatch: '/ матч',
    perGoal: '/ гол',
    careerStatsTitle: 'Статистика карьеры',
    trophiesTitle: 'Трофеи и достижения',
    recentMatchesTitle: 'Последние матчи',
    matchesPlayed: 'Матчей',
    goalsScored: 'Голов',
    feintsCompleted: 'Удачных финтов',
    dribblesCompleted: 'Обводок',
    freeKicksScored: 'Со штрафных',
    bestRating: 'Лучшая оценка',
    resetCareer: 'Сбросить карьеру',
    confirmReset: 'Начать карьеру заново?',
    createPlayerTitle: 'Создание футболиста',
    playerNameLabel: 'Имя игрока',
    nationalityLabel: 'Страна',
    positionLabel: 'Позиция',
    jerseyNumberLabel: 'Игровой номер',
    appearanceLabel: 'Внешность',
    hairStyleLabel: 'Причёска',
    skinToneLabel: 'Тон кожи',
    hairColorLabel: 'Цвет волос',
    startCareerBtn: 'Начать карьеру',
    cancelBtn: 'Отмена',
    positions: {
      ST: 'Нападающий (ST)',
      LW: 'Вингер (LW)',
      CAM: 'Плеймейкер (CAM)',
    },
    hairStyles: {
      short: 'Классика',
      fade: 'Фейд',
      curly: 'Кудри',
      mohawk: 'Ирокез',
    },
    attributes: {
      shooting: 'Сила и точность удара',
      curve: 'Подкрутка мяча',
      dribbling: 'Дриблинг и контроль',
      pace: 'Скорость рывка',
      skills: 'Мастерство финтов',
      stamina: 'Выносливость',
    },
    attributeDescs: {
      shooting: 'Увеличивает скорость полёта мяча и точность в девятку',
      curve: 'Усиливает эффект Магнуса при закрутке вокруг стенки',
      dribbling: 'Быстрее смена направления и легче уход от подката',
      pace: 'Повышает скорость бега в эпизодах с дриблингом',
      skills: 'Сокращает перезарядку финтов и расширяет окно успеха',
      stamina: 'Снижает расход энергии и даёт больше моментов в матче',
    },
    skillMoves: {
      elastico: 'Эластико',
      roulette: 'Рулетка Зидана',
      stepover: 'Ножницы',
      rainbow: 'Радуга',
      nutmeg: 'Между ног',
    },
    skillMoveDescs: {
      elastico: 'Резкий увод мяча в сторону',
      roulette: 'Разворот на 360° вокруг защитника',
      stepover: 'Двойной переступ + рывок',
      rainbow: 'Переброс мяча через защитника',
      nutmeg: 'Прокидка между ног в тайминг',
    },
    skillCooldown: 'Восстановление',
    episodes: {
      dribble_to_shot: 'ПРОХОД И УДАР',
      free_kick: 'ШТРАФНОЙ УДАР',
      penalty: 'ПЕНАЛЬТИ',
      long_shot: 'ДАЛЬНИЙ УДАР',
      one_on_one: 'ВЫХОД 1 НА 1',
    },
    dribblePrompt: 'Обыграй защитников свайпами (влево/вправо или назад-вперёд «Радуга») и выйди на удар!',
    shotPrompt: 'Проведи линию по экрану: длина — сила, изгиб — подкрутка!',
    dribbleControlsHint: 'Свайп влево/вправо — финт · Назад-вперёд — Радуга · A/D, W и 1-5 тоже работают',
    shotControlsHint: 'Проведи дугу к нужному углу или выбери угол (WASD / клик) и зажми УДАР / Пробел',
    shotTypes: {
      normal: 'Обычный',
      power: 'Сильный',
      curve: 'Подкрутка',
      low: 'Низом',
    },
    shootHoldBtn: 'УДАР (зажми)',
    shotPowerLabel: 'Сила',
    pauseTitle: 'Пауза',
    resumeMatch: 'Продолжить',
    restartMatch: 'Переиграть матч',
    exitToHub: 'Выйти в карьеру',
    muteAudio: 'Выключить звук',
    unmuteAudio: 'Включить звук',
    outcomeGoal: 'ГОООЛ!',
    outcomeTopCorner: 'ШЕДЕВР В ДЕВЯТКУ!',
    outcomeSaved: 'ВРАТАРЬ СПАСАЕТ!',
    outcomeMissed: 'МИМО ВОРОТ!',
    outcomePost: 'ШТАНГА / ПЕРЕКЛАДИНА!',
    outcomeTackled: 'ПОДКАТ! МЯЧ ПОТЕРЯН',
    feintSuccess: 'КРАСИВЫЙ ФИНТ!',
    nutmegBonus: 'МЕЖДУ НОГ! +ФАНАТЫ',
    rainbowBonus: 'РАДУГА НАД ЗАЩИТНИКОМ!',
    nextEpisode: 'Следующий момент...',
    fullTimeTitle: 'Финальный свисток',
    victoryLabel: 'ПОБЕДА',
    drawLabel: 'НИЧЬЯ',
    defeatLabel: 'ПОРАЖЕНИЕ',
    matchRating: 'Оценка за матч',
    earningsLabel: 'Гонорар',
    fansGainedLabel: 'Новых фанатов',
    collectAndContinue: 'Забрать награду и продолжить',
    trainingTitle: '3D Тренировочный комплекс',
    trainingModeShot: 'Штрафные с закруткой',
    trainingModeDribble: 'Полоса финтов',
    trainingScore: 'Очки',
    trainingStreak: 'Серия',
    trainingBack: 'Назад',
    newTargetBtn: 'Новая позиция',
    lowEnergyWarning: 'Мало энергии! Отдохните или купите энергетик в магазине.',
    seasonFinishedTitle: 'Сезон завершён!',
    championBanner: 'ЧЕМПИОНЫ ЛИГИ!',
    promotedBanner: 'ПОВЫШЕНИЕ В КЛАССЕ!',
    startNextSeason: 'Начать новый сезон',
    mobileControlHintTitle: 'Свайпай по полю для финтов и кручёных ударов',
    mobileDribbleHint: 'Свайп влево/вправо — финт · Назад-вперёд — Радуга',
    mobileShotHint: 'Проведи дугу к воротам или зажми УДАР',
    sprintBtn: 'Рывок',
    installAppBtn: 'Установить на телефон',
    installIosBtn: 'На экран «Домой»',
    iosInstallTitle: 'Установить на iPhone / iPad',
    iosInstallStep1: 'Нажмите «Поделиться» в нижней панели Safari.',
    iosInstallStep2: 'Выберите «На экран „Домой“», чтобы запускать как приложение.',
    offlineNotice: 'Офлайн-режим — карьера сохраняется локально',
    closeBtn: 'Понятно',
    androidInstallTitle: 'Запуск как приложение на Android',
    androidInstallStep1: 'Откройте игру в браузере Google Chrome (если открыто внутри другого приложения).',
    androidInstallStep2: 'Нажмите меню (⋮) в правом верхнем углу и выберите «Установить приложение» или «Добавить на гл. экран».',
    fullscreenBtn: 'На весь экран',
    webglErrorTitle: '3D-графика (WebGL) недоступна',
    webglErrorDesc: 'Включите аппаратное ускорение в настройках браузера или откройте игру в Google Chrome на Android.',
  },
  uk: {
    gameTitle: 'SOCCER STAR 3D',
    gameSubtitle: 'Шлях від вуличного таланту до легенди світового футболу',
    continueCareer: 'Продовжити кар’єру',
    newCareer: 'Нова кар’єра',
    quickMatch: 'Швидкий матч',
    freeKickTraining: 'Тренування ударів та фінтів',
    controlHintTitle: 'A/D Дриблінг · 1-5 Фінти · Проведи мишею/пальцем для закрученого удару · Esc Пауза',
    languageLabel: 'Мова',
    tabMatchday: 'Матч і Ліга',
    tabAttributes: 'Навички',
    tabTransfers: 'Трансфери',
    tabLifestyle: 'Стиль і Спонсори',
    tabProfile: 'Профіль і Трофеї',
    backToMenu: 'До меню',
    playNextMatch: 'Грати матч',
    restRecover: 'Відпочинок (+35 енергії)',
    energyLabel: 'Енергія',
    cashLabel: 'Бюджет',
    fansLabel: 'Фанати',
    ovrLabel: 'Рейтинг OVR',
    levelLabel: 'Рівень',
    seasonLabel: 'Сезон',
    matchdayLabel: 'Тур',
    nextOpponent: 'Наступний матч',
    homeLabel: 'Вдома',
    awayLabel: 'У гостях',
    leagueTable: 'Турнірна таблиця',
    posCol: '#',
    clubCol: 'Клуб',
    playedCol: 'І',
    gdCol: 'РМ',
    ptsCol: 'О',
    upgradeCost: 'Ціна',
    upgradeBtn: 'Покращити',
    maxedLabel: 'МАКС',
    trainDrillBtn: 'Практика на 3D полі (+XP і $)',
    contractMatchesLeft: 'Матчів за контрактом',
    wageLabel: 'Зарплата / матч',
    winBonusLabel: 'Бонус за перемогу',
    signingBonusLabel: 'Підписний бонус',
    acceptOffer: 'Підписати контракт',
    noOffersYet: 'Поки немає нових пропозицій. Підвищуйте OVR та кількість фанатів!',
    transferRequirementsHint: 'Топ-клуби відкриваються за високого рейтингу OVR та результативних матчів.',
    sponsorsTitle: 'Спонсорські контракти',
    shopTitle: 'Бутси, енергія та лайфстайл',
    signSponsor: 'Укласти контракт',
    activeSponsor: 'Активний',
    lockedFans: 'Потрібно фанатів',
    buyBtn: 'Купити',
    equipBtn: 'Взути',
    equippedBtn: 'Взуто',
    ownedLabel: 'Куплено',
    perMatch: '/ матч',
    perGoal: '/ гол',
    careerStatsTitle: 'Статистика кар’єри',
    trophiesTitle: 'Трофеї та досягнення',
    recentMatchesTitle: 'Останні матчі',
    matchesPlayed: 'Матчів',
    goalsScored: 'Голів',
    feintsCompleted: 'Вдалих фінтів',
    dribblesCompleted: 'Обведень',
    freeKicksScored: 'Зі штрафних',
    bestRating: 'Найкраща оцінка',
    resetCareer: 'Скинути кар’єру',
    confirmReset: 'Почати кар’єру знову?',
    createPlayerTitle: 'Створення футболіста',
    playerNameLabel: 'Ім’я гравця',
    nationalityLabel: 'Країна',
    positionLabel: 'Позиція',
    jerseyNumberLabel: 'Ігровий номер',
    appearanceLabel: 'Зовнішність',
    hairStyleLabel: 'Зачіска',
    skinToneLabel: 'Тон шкіри',
    hairColorLabel: 'Колір волосся',
    startCareerBtn: 'Почати кар’єру',
    cancelBtn: 'Скасувати',
    positions: {
      ST: 'Нападник (ST)',
      LW: 'Вінгер (LW)',
      CAM: 'Плеймейкер (CAM)',
    },
    hairStyles: {
      short: 'Класика',
      fade: 'Фейд',
      curly: 'Кучері',
      mohawk: 'Ірокез',
    },
    attributes: {
      shooting: 'Сила і точність удару',
      curve: 'Підкрутка м’яча',
      dribbling: 'Дриблінг і контроль',
      pace: 'Швидкість ривка',
      skills: 'Майстерність фінтів',
      stamina: 'Витривалість',
    },
    attributeDescs: {
      shooting: 'Збільшує швидкість польоту м’яча і точність у дев’ятку',
      curve: 'Підсилює ефект Магнуса при закручуванні навколо стінки',
      dribbling: 'Швидша зміна напрямку та легший відхід від підкату',
      pace: 'Підвищує швидкість бігу в епізодах з дриблінгом',
      skills: 'Скорочує перезарядку фінтів і розширює вікно успіху',
      stamina: 'Зменшує витрату енергії та дає більше моментів у матчі',
    },
    skillMoves: {
      elastico: 'Еластіко',
      roulette: 'Рулетка Зідана',
      stepover: 'Ножиці',
      rainbow: 'Веселка',
      nutmeg: 'Між ніг',
    },
    skillMoveDescs: {
      elastico: 'Різке відведення м’яча вбік',
      roulette: 'Розворот на 360° навколо захисника',
      stepover: 'Подвійний переступ + ривок',
      rainbow: 'Перекидання м’яча через захисника',
      nutmeg: 'Прокидка між ніг у таймінг',
    },
    skillCooldown: 'Відновлення',
    episodes: {
      dribble_to_shot: 'ПРОХІД І УДАР',
      free_kick: 'ШТРАФНИЙ УДАР',
      penalty: 'ПЕНАЛЬТІ',
      long_shot: 'ДАЛЬНІЙ УДАР',
      one_on_one: 'ВИХІД 1 НА 1',
    },
    dribblePrompt: 'Обіграй захисників свайпами (ліворуч/праворуч або назад-вперед «Веселка») і вийди на удар!',
    shotPrompt: 'Проведи лінію по екрану: довжина — сила, вигин — підкрутка!',
    dribbleControlsHint: 'Свайп ліворуч/праворуч — фінт · Назад-вперед — Веселка · A/D, W і 1-5 також працюють',
    shotControlsHint: 'Проведи дугу в потрібний кут або обери кут (WASD / клік) і затисни УДАР / Пробіл',
    shotTypes: {
      normal: 'Звичайний',
      power: 'Сильний',
      curve: 'Підкрутка',
      low: 'Низом',
    },
    shootHoldBtn: 'УДАР (затисни)',
    shotPowerLabel: 'Сила',
    pauseTitle: 'Пауза',
    resumeMatch: 'Продовжити',
    restartMatch: 'Переграти матч',
    exitToHub: 'Вийти в кар’єру',
    muteAudio: 'Вимкнути звук',
    unmuteAudio: 'Увімкнути звук',
    outcomeGoal: 'ГОООЛ!',
    outcomeTopCorner: 'ШЕДЕВР У ДЕВ’ЯТКУ!',
    outcomeSaved: 'ВОРОТАР РЯТУЄ!',
    outcomeMissed: 'ПОВЗ ВОРОТА!',
    outcomePost: 'ШТАНГА / ПЕРЕКЛАДИНА!',
    outcomeTackled: 'ПІДКАТ! М’ЯЧ ВТРАЧЕНО',
    feintSuccess: 'КРАСИВИЙ ФІНТ!',
    nutmegBonus: 'МІЖ НІГ! +ФАНАТИ',
    rainbowBonus: 'ВЕСЕЛКА НАД ЗАХИСНИКОМ!',
    nextEpisode: 'Наступний момент...',
    fullTimeTitle: 'Фінальний свисток',
    victoryLabel: 'ПЕРЕМОГА',
    drawLabel: 'НІЧИЯ',
    defeatLabel: 'ПОРАЗКА',
    matchRating: 'Оцінка за матч',
    earningsLabel: 'Гонорар',
    fansGainedLabel: 'Нових фанатів',
    collectAndContinue: 'Забрати нагороду і продовжити',
    trainingTitle: '3D Тренувальний комплекс',
    trainingModeShot: 'Штрафні із закруткою',
    trainingModeDribble: 'Смуга фінтів',
    trainingScore: 'Очки',
    trainingStreak: 'Серія',
    trainingBack: 'Назад',
    newTargetBtn: 'Нова позиція',
    lowEnergyWarning: 'Мало енергії! Відпочиньте або купіть енергетик у магазині.',
    seasonFinishedTitle: 'Сезон завершено!',
    championBanner: 'ЧЕМПІОНИ ЛІГИ!',
    promotedBanner: 'ПІДВИЩЕННЯ В КЛАСІ!',
    startNextSeason: 'Почати новий сезон',
    mobileControlHintTitle: 'Свайпай по полю для фінтів та закручених ударів',
    mobileDribbleHint: 'Свайп ліворуч/праворуч — фінт · Назад-вперед — Веселка',
    mobileShotHint: 'Проведи дугу до воріт або затисни УДАР',
    sprintBtn: 'Ривок',
    installAppBtn: 'Встановити на телефон',
    installIosBtn: 'На екран «Додому»',
    iosInstallTitle: 'Встановити на iPhone / iPad',
    iosInstallStep1: 'Натисніть «Поділитися» у нижній панелі Safari.',
    iosInstallStep2: 'Оберіть «На екран „Додому“», щоб запускати як додаток.',
    offlineNotice: 'Офлайн-режим — кар’єра зберігається локально',
    closeBtn: 'Зрозуміло',
    androidInstallTitle: 'Запуск як додаток на Android',
    androidInstallStep1: 'Відкрийте гру у браузері Google Chrome (якщо відкрито всередині іншого додатку).',
    androidInstallStep2: 'Натисніть меню (⋮) у правому верхньому куті та оберіть «Встановити додаток» або «Додати на гол. екран».',
    fullscreenBtn: 'На весь екран',
    webglErrorTitle: '3D-графіка (WebGL) недоступна',
    webglErrorDesc: 'Увімкніть апаратне прискорення в налаштуваннях браузера або відкрийте гру в Google Chrome на Android.',
  },
};
