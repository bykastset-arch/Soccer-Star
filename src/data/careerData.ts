import type {
  ActiveMatchState,
  CareerSave,
  Club,
  EpisodeType,
  Lang,
  League,
  LeagueStandingRow,
  MatchEpisode,
  PlayerAttributes,
  ShopItem,
  Sponsor,
  TransferOffer,
  Trophy,
} from '../types/game';

export const LEAGUES: League[] = [
  {
    id: 'div_2',
    tier: 1,
    nameRu: 'Второй Дивизион',
    nameUk: 'Другий Дивізіон',
    gkDifficulty: 0.48,
    defenderSpeed: 5.4,
    rewardMultiplier: 1.0,
  },
  {
    id: 'premier',
    tier: 2,
    nameRu: 'Национальная Премьер-Лига',
    nameUk: 'Національна Прем’єр-Ліга',
    gkDifficulty: 0.62,
    defenderSpeed: 6.2,
    rewardMultiplier: 1.6,
  },
  {
    id: 'euro_elite',
    tier: 3,
    nameRu: 'Европейская Высшая Лига',
    nameUk: 'Європейська Вища Ліга',
    gkDifficulty: 0.76,
    defenderSpeed: 7.0,
    rewardMultiplier: 2.5,
  },
  {
    id: 'champions_cup',
    tier: 4,
    nameRu: 'Лига Чемпионов Звёзд',
    nameUk: 'Ліга Чемпіонів Зірок',
    gkDifficulty: 0.88,
    defenderSpeed: 7.8,
    rewardMultiplier: 4.0,
  },
];

export const CLUBS: Club[] = [
  // Tier 1: Div 2
  { id: 'c_krystal', nameRu: 'ФК Кристалл', nameUk: 'ФК Кристал', shortCode: 'KRS', leagueId: 'div_2', primaryColor: '#10b981', secondaryColor: '#064e3b', accentColor: '#fde047', rating: 60, wagePerMatch: 450, winBonus: 300, minOvr: 45 },
  { id: 'c_meteor', nameRu: 'СК Метеор', nameUk: 'СК Метеор', shortCode: 'MTR', leagueId: 'div_2', primaryColor: '#ef4444', secondaryColor: '#1e293b', accentColor: '#ffffff', rating: 62, wagePerMatch: 520, winBonus: 340, minOvr: 45 },
  { id: 'c_breeze', nameRu: 'ФК Бриз', nameUk: 'ФК Бриз', shortCode: 'BRZ', leagueId: 'div_2', primaryColor: '#0ea5e9', secondaryColor: '#ffffff', accentColor: '#0284c7', rating: 63, wagePerMatch: 580, winBonus: 380, minOvr: 50 },
  { id: 'c_granit', nameRu: 'Гранит Юнайтед', nameUk: 'Граніт Юнайтед', shortCode: 'GRN', leagueId: 'div_2', primaryColor: '#f59e0b', secondaryColor: '#18181b', accentColor: '#ffffff', rating: 64, wagePerMatch: 620, winBonus: 420, minOvr: 52 },
  { id: 'c_temp', nameRu: 'ФК Темп', nameUk: 'ФК Темп', shortCode: 'TMP', leagueId: 'div_2', primaryColor: '#8b5cf6', secondaryColor: '#f8fafc', accentColor: '#c4b5fd', rating: 61, wagePerMatch: 480, winBonus: 320, minOvr: 45 },
  { id: 'c_volna', nameRu: 'Волна Сити', nameUk: 'Хвиля Сіті', shortCode: 'VLN', leagueId: 'div_2', primaryColor: '#14b8a6', secondaryColor: '#0f172a', accentColor: '#5eead4', rating: 62, wagePerMatch: 510, winBonus: 340, minOvr: 48 },
  { id: 'c_iskra', nameRu: 'СК Искра', nameUk: 'СК Іскра', shortCode: 'ISK', leagueId: 'div_2', primaryColor: '#f97316', secondaryColor: '#1e1b4b', accentColor: '#fed7aa', rating: 63, wagePerMatch: 550, winBonus: 360, minOvr: 50 },
  { id: 'c_vanguard', nameRu: 'Авангард', nameUk: 'Авангард', shortCode: 'AVG', leagueId: 'div_2', primaryColor: '#ec4899', secondaryColor: '#111827', accentColor: '#fbcfe8', rating: 65, wagePerMatch: 650, winBonus: 450, minOvr: 54 },

  // Tier 2: Premier
  { id: 'c_dnipro_star', nameRu: 'Звезда Днепра', nameUk: 'Зірка Дніпра', shortCode: 'ZDN', leagueId: 'premier', primaryColor: '#2563eb', secondaryColor: '#ffffff', accentColor: '#60a5fa', rating: 71, wagePerMatch: 1100, winBonus: 750, minOvr: 62 },
  { id: 'c_dynamo_v', nameRu: 'Динамо Столица', nameUk: 'Динамо Столиця', shortCode: 'DST', leagueId: 'premier', primaryColor: '#1d4ed8', secondaryColor: '#f8fafc', accentColor: '#eab308', rating: 74, wagePerMatch: 1450, winBonus: 950, minOvr: 66 },
  { id: 'c_shakhtar_r', nameRu: 'Горняк Оранж', nameUk: 'Гірник Оранж', shortCode: 'GOR', leagueId: 'premier', primaryColor: '#ea580c', secondaryColor: '#09090b', accentColor: '#fdba74', rating: 75, wagePerMatch: 1550, winBonus: 1000, minOvr: 68 },
  { id: 'c_karpaty_l', nameRu: 'Карпаты Лайонс', nameUk: 'Карпати Лайонс', shortCode: 'KRP', leagueId: 'premier', primaryColor: '#15803d', secondaryColor: '#ffffff', accentColor: '#86efac', rating: 70, wagePerMatch: 1050, winBonus: 700, minOvr: 60 },
  { id: 'c_chornomorets', nameRu: 'Моряк Юнайтед', nameUk: 'Моряк Юнайтед', shortCode: 'MRK', leagueId: 'premier', primaryColor: '#0f172a', secondaryColor: '#38bdf8', accentColor: '#ffffff', rating: 69, wagePerMatch: 980, winBonus: 650, minOvr: 59 },
  { id: 'c_kolos_fc', nameRu: 'ФК Колос Про', nameUk: 'ФК Колос Про', shortCode: 'KLS', leagueId: 'premier', primaryColor: '#e2e8f0', secondaryColor: '#0f172a', accentColor: '#22c55e', rating: 68, wagePerMatch: 920, winBonus: 600, minOvr: 58 },
  { id: 'c_vorskla_g', nameRu: 'Полтава Старс', nameUk: 'Полтава Старс', shortCode: 'PLT', leagueId: 'premier', primaryColor: '#16a34a', secondaryColor: '#1e293b', accentColor: '#ffffff', rating: 70, wagePerMatch: 1020, winBonus: 680, minOvr: 60 },
  { id: 'c_zorya_b', nameRu: 'Заря Атлетик', nameUk: 'Зоря Атлетік', shortCode: 'ZRA', leagueId: 'premier', primaryColor: '#dc2626', secondaryColor: '#111827', accentColor: '#fca5a5', rating: 72, wagePerMatch: 1200, winBonus: 800, minOvr: 64 },

  // Tier 3: Euro Elite
  { id: 'c_valencia_s', nameRu: 'Атлетико Соль', nameUk: 'Атлетіко Соль', shortCode: 'SOL', leagueId: 'euro_elite', primaryColor: '#f8fafc', secondaryColor: '#ea580c', accentColor: '#09090b', rating: 79, wagePerMatch: 2500, winBonus: 1600, minOvr: 73 },
  { id: 'c_milan_ros', nameRu: 'Россонери Милан', nameUk: 'Россонері Мілан', shortCode: 'MLN', leagueId: 'euro_elite', primaryColor: '#b91c1c', secondaryColor: '#09090b', accentColor: '#facc15', rating: 81, wagePerMatch: 3100, winBonus: 2000, minOvr: 75 },
  { id: 'c_london_bl', nameRu: 'Лондон Блюз', nameUk: 'Лондон Блюз', shortCode: 'LND', leagueId: 'euro_elite', primaryColor: '#1d4ed8', secondaryColor: '#0f172a', accentColor: '#ffffff', rating: 82, wagePerMatch: 3400, winBonus: 2200, minOvr: 76 },
  { id: 'c_bavaria_rk', nameRu: 'Мюнхен Редс', nameUk: 'Мюнхен Редс', shortCode: 'MUN', leagueId: 'euro_elite', primaryColor: '#dc2626', secondaryColor: '#ffffff', accentColor: '#991b1b', rating: 83, wagePerMatch: 3700, winBonus: 2400, minOvr: 78 },
  { id: 'c_lyon_ol', nameRu: 'Олимпик Лион', nameUk: 'Олімпік Ліон', shortCode: 'LYO', leagueId: 'euro_elite', primaryColor: '#f1f5f9', secondaryColor: '#2563eb', accentColor: '#ef4444', rating: 78, wagePerMatch: 2300, winBonus: 1500, minOvr: 72 },
  { id: 'c_porto_dr', nameRu: 'Драконы Порту', nameUk: 'Дракони Порту', shortCode: 'PRT', leagueId: 'euro_elite', primaryColor: '#0284c7', secondaryColor: '#ffffff', accentColor: '#facc15', rating: 80, wagePerMatch: 2800, winBonus: 1800, minOvr: 74 },
  { id: 'c_ajax_am', nameRu: 'Амстердам Стар', nameUk: 'Амстердам Стар', shortCode: 'AMS', leagueId: 'euro_elite', primaryColor: '#ffffff', secondaryColor: '#dc2626', accentColor: '#1e293b', rating: 79, wagePerMatch: 2600, winBonus: 1700, minOvr: 73 },
  { id: 'c_dortmund_y', nameRu: 'Боруссия Голд', nameUk: 'Боруссія Голд', shortCode: 'BVB', leagueId: 'euro_elite', primaryColor: '#eab308', secondaryColor: '#09090b', accentColor: '#ffffff', rating: 81, wagePerMatch: 3000, winBonus: 1950, minOvr: 75 },

  // Tier 4: Champions Cup
  { id: 'c_real_gal', nameRu: 'Королевский Мадрид', nameUk: 'Королівський Мадрид', shortCode: 'RMA', leagueId: 'champions_cup', primaryColor: '#ffffff', secondaryColor: '#eab308', accentColor: '#3b82f6', rating: 90, wagePerMatch: 7500, winBonus: 5000, minOvr: 84 },
  { id: 'c_barca_bl', nameRu: 'Блауграна Барса', nameUk: 'Блауграна Барса', shortCode: 'FCB', leagueId: 'champions_cup', primaryColor: '#1e3a8a', secondaryColor: '#991b1b', accentColor: '#facc15', rating: 89, wagePerMatch: 7000, winBonus: 4600, minOvr: 83 },
  { id: 'c_man_sky', nameRu: 'Манчестер Скай', nameUk: 'Манчестер Скай', shortCode: 'MCI', leagueId: 'champions_cup', primaryColor: '#38bdf8', secondaryColor: '#ffffff', accentColor: '#0f172a', rating: 90, wagePerMatch: 7400, winBonus: 4900, minOvr: 84 },
  { id: 'c_paris_et', nameRu: 'Париж Этуаль', nameUk: 'Париж Етуаль', shortCode: 'PSG', leagueId: 'champions_cup', primaryColor: '#0f172a', secondaryColor: '#dc2626', accentColor: '#ffffff', rating: 88, wagePerMatch: 6500, winBonus: 4200, minOvr: 82 },
  { id: 'c_liver_rd', nameRu: 'Мерсисайд Ред', nameUk: 'Мерсісайд Ред', shortCode: 'LIV', leagueId: 'champions_cup', primaryColor: '#b91c1c', secondaryColor: '#ffffff', accentColor: '#fef08a', rating: 88, wagePerMatch: 6600, winBonus: 4300, minOvr: 82 },
  { id: 'c_inter_nr', nameRu: 'Интер Милано', nameUk: 'Інтер Мілано', shortCode: 'INT', leagueId: 'champions_cup', primaryColor: '#1d4ed8', secondaryColor: '#09090b', accentColor: '#facc15', rating: 87, wagePerMatch: 6100, winBonus: 4000, minOvr: 81 },
  { id: 'c_arsenal_g', nameRu: 'Северный Лондон', nameUk: 'Північний Лондон', shortCode: 'ARS', leagueId: 'champions_cup', primaryColor: '#ef4444', secondaryColor: '#ffffff', accentColor: '#eab308', rating: 87, wagePerMatch: 6000, winBonus: 3900, minOvr: 81 },
  { id: 'c_juve_bn', nameRu: 'Турин Бьянконери', nameUk: 'Турин Б’янконері', shortCode: 'JUV', leagueId: 'champions_cup', primaryColor: '#f8fafc', secondaryColor: '#111827', accentColor: '#d4af37', rating: 86, wagePerMatch: 5700, winBonus: 3700, minOvr: 80 },
];

export const SPONSORS: Sponsor[] = [
  {
    id: 'sp_local_energy',
    name: 'VOLT DRINK',
    descRu: 'Местный спортивный напиток — стабильная поддержка новичков',
    descUk: 'Місцевий спортивний напій — стабільна підтримка новачків',
    minFans: 0,
    cashPerMatch: 300,
    goalBonus: 120,
    color: '#22c55e',
  },
  {
    id: 'sp_apex_boots',
    name: 'APEX STRIKE',
    descRu: 'Производитель футбольной экипировки с премиями за голы',
    descUk: 'Виробник футбольного екіпірування з преміями за голи',
    minFans: 2500,
    cashPerMatch: 750,
    goalBonus: 350,
    color: '#38bdf8',
  },
  {
    id: 'sp_chrono_lux',
    name: 'CHRONO GENEVE',
    descRu: 'Швейцарские часы для звёзд высших дивизионов',
    descUk: 'Швейцарський годинник для зірок вищих дивізіонів',
    minFans: 12000,
    cashPerMatch: 1800,
    goalBonus: 700,
    color: '#f59e0b',
  },
  {
    id: 'sp_global_air',
    name: 'EUROJET GLOBAL',
    descRu: 'Международная авиакомпания для суперзвёзд футбола',
    descUk: 'Міжнародна авіакомпанія для суперзірок футболу',
    minFans: 45000,
    cashPerMatch: 4200,
    goalBonus: 1500,
    color: '#eab308',
  },
];

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'energy_pack',
    category: 'energy',
    nameRu: 'Изотоник PRO',
    nameUk: 'Ізотонік PRO',
    descRu: 'Мгновенно восстанавливает +40 энергии перед матчем',
    descUk: 'Миттєво відновлює +40 енергії перед матчем',
    price: 250,
    energyRestore: 40,
  },
  {
    id: 'boots_phantom',
    category: 'boots',
    nameRu: 'Бутсы Phantom Carbon',
    nameUk: 'Бутси Phantom Carbon',
    descRu: '+3 к закрутке и +2 к дриблингу в каждом матче',
    descUk: '+3 до підкрутки та +2 до дриблінгу в кожному матчі',
    price: 1800,
    statBonus: { curve: 3, dribbling: 2 },
    bootColor: '#06b6d4',
  },
  {
    id: 'boots_crimson',
    category: 'boots',
    nameRu: 'Бутсы Predator Crimson',
    nameUk: 'Бутси Predator Crimson',
    descRu: '+5 к удару и +4 к закрутке для мощных штрафных',
    descUk: '+5 до удару та +4 до підкрутки для потужних штрафних',
    price: 5500,
    statBonus: { shooting: 5, curve: 4 },
    bootColor: '#ef4444',
  },
  {
    id: 'boots_golden',
    category: 'boots',
    nameRu: 'Золотые бутсы Legend IX',
    nameUk: 'Золоті бутси Legend IX',
    descRu: '+7 удар, +6 закрутка, +5 скорость и +5 финты',
    descUk: '+7 удар, +6 підкрутка, +5 швидкість і +5 фінти',
    price: 18000,
    statBonus: { shooting: 7, curve: 6, pace: 5, skills: 5 },
    bootColor: '#facc15',
  },
  {
    id: 'life_apartment',
    category: 'lifestyle',
    nameRu: 'Апартаменты у стадиона',
    nameUk: 'Апартаменти біля стадіону',
    descRu: '+15% к приросту фанатов после каждого матча',
    descUk: '+15% до приросту фанатів після кожного матчу',
    price: 4500,
    fanMultiplierBonus: 0.15,
  },
  {
    id: 'life_sportcar',
    category: 'lifestyle',
    nameRu: 'Спорткар GT Coupe',
    nameUk: 'Спорткар GT Coupe',
    descRu: '+30% к приросту фанатов и внимание прессы',
    descUk: '+30% до приросту фанатів та увага преси',
    price: 14000,
    fanMultiplierBonus: 0.3,
  },
  {
    id: 'life_villa',
    category: 'lifestyle',
    nameRu: 'Вилла на побережье',
    nameUk: 'Вілла на узбережжі',
    descRu: '+50% к приросту фанатов — статус мировой иконы',
    descUk: '+50% до приросту фанатів — статус світової ікони',
    price: 38000,
    fanMultiplierBonus: 0.5,
  },
];

export const TROPHIES: Trophy[] = [
  { id: 'tr_first_goal', titleRu: 'Первый гол в профи', titleUk: 'Перший гол у профі', descRu: 'Забейте свой первый гол в карьерном матче', descUk: 'Забийте свій перший гол у кар’єрному матчі', unlocked: false },
  { id: 'tr_hattrick', titleRu: 'Король хет-трика', titleUk: 'Король хет-трику', descRu: 'Забейте 3+ гола за один матч', descUk: 'Забийте 3+ голи за один матч', unlocked: false },
  { id: 'tr_feint_10', titleRu: 'Король дриблинга', titleUk: 'Король дриблінгу', descRu: 'Выполните 10 успешных финтов в карьере', descUk: 'Виконайте 10 успішних фінтів у кар’єрі', unlocked: false },
  { id: 'tr_freekick_5', titleRu: 'Мастер стандартов', titleUk: 'Майстер стандартів', descRu: 'Забейте 5 голов со штрафных с подкруткой', descUk: 'Забийте 5 голів зі штрафних із підкруткою', unlocked: false },
  { id: 'tr_fans_10k', titleRu: 'Любимец трибун', titleUk: 'Улюбленець трибун', descRu: 'Соберите 10 000 фанатов', descUk: 'Зберіть 10 000 фанатів', unlocked: false },
  { id: 'tr_league_champ', titleRu: 'Чемпион лиги', titleUk: 'Чемпіон ліги', descRu: 'Завершите сезон на 1-м месте таблицы', descUk: 'Завершіть сезон на 1-му місці таблиці', unlocked: false },
  { id: 'tr_rating_95', titleRu: 'Матч жизни', titleUk: 'Матч життя', descRu: 'Получите оценку 9.5+ за матч', descUk: 'Отримайте оцінку 9.5+ за матч', unlocked: false },
  { id: 'tr_ovr_80', titleRu: 'Суперзвезда (OVR 80+)', titleUk: 'Суперзірка (OVR 80+)', descRu: 'Достигните общего рейтинга OVR 80', descUk: 'Досягніть загального рейтингу OVR 80', unlocked: false },
];

export const NATIONALITIES = [
  { code: 'UA', flag: '🇺🇦', nameRu: 'Украина', nameUk: 'Україна' },
  { code: 'PL', flag: '🇵🇱', nameRu: 'Польша', nameUk: 'Польща' },
  { code: 'ES', flag: '🇪🇸', nameRu: 'Испания', nameUk: 'Іспанія' },
  { code: 'BR', flag: '🇧🇷', nameRu: 'Бразилия', nameUk: 'Бразилія' },
  { code: 'GB', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', nameRu: 'Англия', nameUk: 'Англія' },
  { code: 'FR', flag: '🇫🇷', nameRu: 'Франция', nameUk: 'Франція' },
  { code: 'DE', flag: '🇩🇪', nameRu: 'Германия', nameUk: 'Німеччина' },
  { code: 'AR', flag: '🇦🇷', nameRu: 'Аргентина', nameUk: 'Аргентина' },
];

export const SKIN_TONES = ['#f6d5b8', '#e5b892', '#c88c62', '#8f5938', '#563422'];
export const HAIR_COLORS = ['#18181b', '#4a3222', '#b45309', '#facc15', '#cbd5e1'];

export function createInitialStandings(): Record<string, LeagueStandingRow[]> {
  const result: Record<string, LeagueStandingRow[]> = {};
  for (const league of LEAGUES) {
    result[league.id] = CLUBS.filter((c) => c.leagueId === league.id).map((c) => ({
      clubId: c.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    }));
  }
  return result;
}

export function createDefaultCareer(
  overrides?: Partial<Pick<CareerSave, 'playerName' | 'nationality' | 'position' | 'jerseyNumber' | 'appearance'>>
): CareerSave {
  return {
    playerName: overrides?.playerName || 'Алекс Шторм',
    nationality: overrides?.nationality || 'UA',
    position: overrides?.position || 'ST',
    jerseyNumber: overrides?.jerseyNumber || 10,
    appearance: overrides?.appearance || {
      skinTone: SKIN_TONES[1],
      hairColor: HAIR_COLORS[0],
      hairStyle: 'fade',
      bootColor: '#10b981',
    },
    clubId: 'c_krystal',
    leagueId: 'div_2',
    season: 1,
    matchday: 1,
    energy: 100,
    cash: 1200,
    fans: 450,
    xp: 0,
    level: 1,
    attributes: {
      shooting: 54,
      curve: 52,
      dribbling: 55,
      pace: 56,
      skills: 53,
      stamina: 55,
    },
    equippedBootsId: null,
    ownedItemIds: [],
    activeSponsorId: 'sp_local_energy',
    contractRemaining: 14,
    standings: createInitialStandings(),
    stats: {
      matchesPlayed: 0,
      goals: 0,
      assists: 0,
      dribblesCompleted: 0,
      feintsLanded: 0,
      freeKicksScored: 0,
      wins: 0,
      bestRating: 0,
    },
    trophies: [],
    recentMatches: [],
  };
}

export function getEffectiveAttributes(career: CareerSave): PlayerAttributes {
  const base = { ...career.attributes };
  if (career.equippedBootsId) {
    const boots = SHOP_ITEMS.find((i) => i.id === career.equippedBootsId);
    if (boots?.statBonus) {
      for (const [k, v] of Object.entries(boots.statBonus)) {
        const key = k as keyof PlayerAttributes;
        base[key] = Math.min(99, base[key] + (v || 0));
      }
    }
  }
  return base;
}

export function calculateOvr(attrs: PlayerAttributes): number {
  const sum =
    attrs.shooting * 1.2 +
    attrs.curve * 1.05 +
    attrs.dribbling * 1.15 +
    attrs.pace * 1.0 +
    attrs.skills * 0.95 +
    attrs.stamina * 0.65;
  return Math.round(sum / 6);
}

export function getUpgradeCost(currentVal: number): number {
  return Math.round(180 + Math.pow(Math.max(1, currentVal - 45), 1.65) * 14);
}

export function getClubById(id: string): Club {
  return CLUBS.find((c) => c.id === id) || CLUBS[0];
}

export function getLeagueById(id: string): League {
  return LEAGUES.find((l) => l.id === id) || LEAGUES[0];
}

export function getClubName(club: Club, lang: Lang): string {
  return lang === 'uk' ? club.nameUk : club.nameRu;
}

export function getLeagueName(league: League, lang: Lang): string {
  return lang === 'uk' ? league.nameUk : league.nameRu;
}

export function getNextOpponent(career: CareerSave): { opponent: Club; isHome: boolean } {
  const leagueClubs = CLUBS.filter((c) => c.leagueId === career.leagueId && c.id !== career.clubId);
  const idx = (career.matchday - 1) % leagueClubs.length;
  return {
    opponent: leagueClubs[idx],
    isHome: career.matchday % 2 === 1,
  };
}

export function generateMatchEpisodes(
  league: League,
  stamina: number,
  isQuickMatch = false
): MatchEpisode[] {
  const count = isQuickMatch ? 4 : stamina >= 70 ? 5 : 4;
  const minutes = count === 5 ? [14, 33, 52, 71, 86] : [18, 41, 65, 84];
  const types: EpisodeType[] = ['dribble_to_shot', 'free_kick', 'long_shot', 'one_on_one', 'penalty'];

  const episodes: MatchEpisode[] = [];
  for (let i = 0; i < count; i++) {
    let type: EpisodeType;
    if (i === 0) type = 'dribble_to_shot';
    else if (i === 1) type = 'free_kick';
    else if (i === count - 1) type = Math.random() < 0.38 ? 'penalty' : 'one_on_one';
    else type = types[Math.floor(Math.random() * 4)];

    const isPenalty = type === 'penalty';
    const isFreeKick = type === 'free_kick';
    const isLong = type === 'long_shot';

    episodes.push({
      index: i,
      minute: minutes[i] + Math.floor(Math.random() * 5),
      type,
      distanceMeters: isPenalty ? 11 : isFreeKick ? 21 + Math.random() * 5 : isLong ? 22 + Math.random() * 4 : 18 + Math.random() * 4,
      angleDeg: isPenalty ? 0 : (Math.random() - 0.5) * 32,
      defendersCount: isPenalty || isFreeKick || isLong ? 0 : type === 'one_on_one' ? 1 : 2 + (league.tier >= 3 ? 1 : 0),
      hasWall: isFreeKick,
      gkRating: league.gkDifficulty,
    });
  }
  return episodes;
}

export function buildInitialMatchState(
  career: CareerSave | null,
  isQuickMatch: boolean,
  lang: Lang
): ActiveMatchState {
  if (isQuickMatch || !career) {
    const homeClub = CLUBS.find((c) => c.id === 'c_dynamo_v') || CLUBS[0];
    const awayClub = CLUBS.find((c) => c.id === 'c_real_gal') || CLUBS[1];
    const league = LEAGUES[1];
    const episodes = generateMatchEpisodes(league, 85, true);
    return {
      isQuickMatch: true,
      homeClub,
      awayClub,
      playerIsHome: true,
      homeScore: 0,
      awayScore: 0,
      minute: episodes[0].minute,
      episodes,
      currentEpisodeIndex: 0,
      phase: episodes[0].type === 'dribble_to_shot' || episodes[0].type === 'one_on_one' ? 'dribble' : 'shot',
      playerGoals: 0,
      playerAssists: 0,
      freeKicksScored: 0,
      feintsLanded: 0,
      dribblesWon: 0,
      shotsTaken: 0,
      shotsOnTarget: 0,
      lastOutcome: null,
      commentary: lang === 'uk' ? 'Стартовий свисток! Покажи майстерність!' : 'Стартовый свисток! Покажи своё мастерство!',
      rating: 6.5,
    };
  }

  const playerClub = getClubById(career.clubId);
  const { opponent, isHome } = getNextOpponent(career);
  const league = getLeagueById(career.leagueId);
  const attrs = getEffectiveAttributes(career);
  const episodes = generateMatchEpisodes(league, attrs.stamina, false);

  return {
    isQuickMatch: false,
    homeClub: isHome ? playerClub : opponent,
    awayClub: isHome ? opponent : playerClub,
    playerIsHome: isHome,
    homeScore: 0,
    awayScore: 0,
    minute: episodes[0].minute,
    episodes,
    currentEpisodeIndex: 0,
    phase: episodes[0].type === 'dribble_to_shot' || episodes[0].type === 'one_on_one' ? 'dribble' : 'shot',
    playerGoals: 0,
    playerAssists: 0,
    freeKicksScored: 0,
    feintsLanded: 0,
    dribblesWon: 0,
    shotsTaken: 0,
    shotsOnTarget: 0,
    lastOutcome: null,
    commentary: lang === 'uk' ? `Матч проти ${getClubName(opponent, lang)} розпочався!` : `Матч против ${getClubName(opponent, lang)} начался!`,
    rating: 6.4,
  };
}

export function generateTransferOffers(career: CareerSave): TransferOffer[] {
  const attrs = getEffectiveAttributes(career);
  const ovr = calculateOvr(attrs);
  const eligible = CLUBS.filter((c) => c.id !== career.clubId && ovr >= c.minOvr - 2);
  // Sort closest to player OVR + higher tier
  const sorted = eligible.sort((a, b) => Math.abs(b.rating - ovr) - Math.abs(a.rating - ovr));
  const picks = sorted.slice(0, 4);
  return picks.map((club) => ({
    id: `offer_${club.id}_${career.matchday}`,
    clubId: club.id,
    wagePerMatch: Math.round(club.wagePerMatch * (1 + Math.min(0.3, career.fans / 100000))),
    signingBonus: Math.round(club.wagePerMatch * 2.5),
    contractMatches: 14,
  }));
}

export function getFanMultiplier(career: CareerSave): number {
  let mult = 1.0;
  for (const id of career.ownedItemIds) {
    const item = SHOP_ITEMS.find((i) => i.id === id);
    if (item?.fanMultiplierBonus) mult += item.fanMultiplierBonus;
  }
  return mult;
}
