export type Lang = 'ru' | 'uk';

export type PlayerPosition = 'ST' | 'LW' | 'CAM';

export type SkillMoveId = 'elastico' | 'roulette' | 'stepover' | 'rainbow' | 'nutmeg';

export type AttributeKey = 'shooting' | 'curve' | 'dribbling' | 'pace' | 'skills' | 'stamina';

export type PlayerAttributes = Record<AttributeKey, number>;

export interface PlayerAppearance {
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'curly' | 'mohawk';
  bootColor: string;
}

export interface Club {
  id: string;
  nameRu: string;
  nameUk: string;
  shortCode: string;
  leagueId: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  rating: number; // 58 - 90
  wagePerMatch: number;
  winBonus: number;
  minOvr: number;
}

export interface League {
  id: string;
  tier: number;
  nameRu: string;
  nameUk: string;
  gkDifficulty: number; // 0.45 - 0.92
  defenderSpeed: number;
  rewardMultiplier: number;
}

export interface LeagueStandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface Sponsor {
  id: string;
  name: string;
  descRu: string;
  descUk: string;
  minFans: number;
  cashPerMatch: number;
  goalBonus: number;
  color: string;
}

export interface ShopItem {
  id: string;
  category: 'boots' | 'lifestyle' | 'energy';
  nameRu: string;
  nameUk: string;
  descRu: string;
  descUk: string;
  price: number;
  statBonus?: Partial<PlayerAttributes>;
  fanMultiplierBonus?: number;
  energyRestore?: number;
  bootColor?: string;
}

export interface Trophy {
  id: string;
  titleRu: string;
  titleUk: string;
  descRu: string;
  descUk: string;
  unlocked: boolean;
}

export interface TransferOffer {
  id: string;
  clubId: string;
  wagePerMatch: number;
  signingBonus: number;
  contractMatches: number;
}

export interface CareerStats {
  matchesPlayed: number;
  goals: number;
  assists: number;
  dribblesCompleted: number;
  feintsLanded: number;
  freeKicksScored: number;
  wins: number;
  bestRating: number;
}

export interface CareerSave {
  playerName: string;
  nationality: string;
  position: PlayerPosition;
  jerseyNumber: number;
  appearance: PlayerAppearance;
  clubId: string;
  leagueId: string;
  season: number;
  matchday: number; // 1..14
  energy: number; // 0..100
  cash: number;
  fans: number;
  xp: number;
  level: number;
  attributes: PlayerAttributes;
  equippedBootsId: string | null;
  ownedItemIds: string[];
  activeSponsorId: string | null;
  contractRemaining: number;
  standings: Record<string, LeagueStandingRow[]>;
  stats: CareerStats;
  trophies: string[];
  recentMatches: MatchSummaryRecord[];
}

export interface MatchSummaryRecord {
  id: string;
  season: number;
  matchday: number;
  opponentId: string;
  isHome: boolean;
  homeScore: number;
  awayScore: number;
  playerGoals: number;
  playerAssists: number;
  rating: number;
  cashEarned: number;
  fansEarned: number;
}

export type EpisodeType = 'dribble_to_shot' | 'free_kick' | 'penalty' | 'long_shot' | 'one_on_one';

export interface MatchEpisode {
  index: number;
  minute: number;
  type: EpisodeType;
  distanceMeters: number;
  angleDeg: number; // lateral offset from goal center
  defendersCount: number;
  hasWall: boolean;
  gkRating: number;
}

export type EpisodeOutcome = 'goal' | 'saved' | 'missed' | 'post' | 'tackled' | 'assist_chance';

export type ShotType = 'normal' | 'power' | 'curve' | 'low';

export interface ShotTelemetry {
  power: number; // 0..1
  curve: number; // -1..1
  loft: number; // 0..1
  shotType?: ShotType;
  targetX?: number;
  targetY?: number;
}

export interface ActiveMatchState {
  isQuickMatch: boolean;
  homeClub: Club;
  awayClub: Club;
  playerIsHome: boolean;
  homeScore: number;
  awayScore: number;
  minute: number;
  episodes: MatchEpisode[];
  currentEpisodeIndex: number;
  phase: 'dribble' | 'shot' | 'resolving' | 'finished';
  playerGoals: number;
  playerAssists: number;
  freeKicksScored: number;
  feintsLanded: number;
  dribblesWon: number;
  shotsTaken: number;
  shotsOnTarget: number;
  lastOutcome: EpisodeOutcome | null;
  commentary: string;
  rating: number;
}

export type AppScreen = 'title' | 'career' | 'match' | 'training';
