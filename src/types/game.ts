export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface Position {
  x: number;
  y: number;
}

export type RegularFoodType =
  | 'APPLE'
  | 'BANANA'
  | 'GRAPES'
  | 'GUAVA'
  | 'WATERMELON'
  | 'YELLOW_MELON'
  | 'WALNUT'
  | 'ALMOND';

export interface RegularFoodConfig {
  type: RegularFoodType;
  name: string;
  emoji: string;
  points: number;
  color: string;
  glowColor: string;
}

export type SpecialFoodType = 'GOLDEN_STAR' | 'DIAMOND' | 'LIGHTNING' | 'FROST';

export interface SpecialFood {
  position: Position;
  type: SpecialFoodType;
  name: string;
  emoji: string;
  points: number;
  coins: number;
  durationMs: number;
  remainingMs: number;
  color: string;
  glowColor: string;
  effect: 'DOUBLE_SCORE' | 'COIN_MAGNET' | 'GHOST_MODE' | 'SLOW_MO';
  effectDurationMs: number;
  description: string;
}

export interface ActivePowerUp {
  type: SpecialFood['effect'];
  name: string;
  emoji: string;
  remainingMs: number;
  totalMs: number;
  color: string;
}

export interface Obstacle {
  x: number;
  y: number;
}

export interface CoinItem {
  id: string;
  x: number;
  y: number;
  value: number;
  rotation: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  alpha: number;
  decay: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
  badge?: boolean;
  emoji?: string;
}

export interface Skin {
  id: string;
  name: string;
  description: string;
  price: number;
  headColor: string;
  bodyColor: string;
  accentColor: string;
  pattern: 'solid' | 'stripes' | 'scales' | 'cyber' | 'rainbow' | 'fire' | 'galaxy';
  trailColor: string;
  unlocked: boolean;
}

export type ChallengeType =
  | 'SCORE_SINGLE'
  | 'SPECIAL_FOOD_SINGLE'
  | 'COINS_COLLECTED_SINGLE'
  | 'LEVEL_REACHED_SINGLE'
  | 'GHOST_MODE_SINGLE';

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: ChallengeType;
  target: number;
  currentProgress: number; // Highest achieved in a single session today
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface SessionStats {
  score: number;
  specialFoodsEaten: number;
  coinsCollected: number;
  levelReached: number;
  ghostModeTriggered: boolean;
  maxCombo: number;
  snakeLength: number;
}

export interface ComboState {
  count: number;
  multiplier: number;
  remainingMs: number;
  maxMs: number;
}

export interface StatusChartPoint {
  step: number;
  timeSec: number;
  score: number;
  length: number;
  combo: number;
  level: number;
  event?: 'EAT' | 'SPECIAL' | 'LEVEL_UP';
}

export interface PastRunSummary {
  id: string;
  score: number;
  level: number;
  specialFoods: number;
  maxCombo: number;
  length: number;
  durationSec: number;
  timestamp: number;
}

export interface ReplayFrame {
  snake: Position[];
  direction: Direction;
  food: Position;
  foodType?: RegularFoodType;
  specialFood: {
    position: Position;
    emoji: string;
    color: string;
    glowColor: string;
    ratio: number;
    remainingMs: number;
  } | null;
  coins: Position[];
  obstacles: Obstacle[];
  score: number;
  level: number;
  combo: number;
  difficulty?: Difficulty;
  isGhost: boolean;
  event?: 'EAT' | 'SPECIAL' | 'COIN' | 'LEVEL_UP' | 'CRASH';
  eventColor?: string;
  eventText?: string;
}

export type GameState = 'START' | 'PLAYING' | 'PAUSED' | 'GAMEOVER' | 'REPLAY';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD' | 'EXPERT';

export type SoundTheme = 'CLASSIC_ARCADE' | 'SYNTHWAVE' | 'NATURE';

export type LeaderboardScope = 'LOCAL' | 'GLOBAL';

export interface GlobalLeaderboardEntry {
  uid: string;
  playerName: string;
  score: number;
  level: number;
  maxCombo: number;
  specialFoodsEaten: number;
  difficulty: Difficulty;
  skinId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

