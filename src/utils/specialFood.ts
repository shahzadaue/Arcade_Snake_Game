import { SpecialFood, SpecialFoodType, Position } from '../types/game';

interface SpecialFoodConfig {
  type: SpecialFoodType;
  name: string;
  emoji: string;
  points: number;
  coins: number;
  durationMs: number;
  color: string;
  glowColor: string;
  effect: SpecialFood['effect'];
  effectDurationMs: number;
  description: string;
}

export const SPECIAL_FOOD_CONFIGS: SpecialFoodConfig[] = [
  {
    type: 'GOLDEN_STAR',
    name: 'Golden Star',
    emoji: '🌟',
    points: 50,
    coins: 5,
    durationMs: 10000,
    color: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.8)',
    effect: 'DOUBLE_SCORE',
    effectDurationMs: 8000,
    description: '2x Score Multiplier for 8 seconds!',
  },
  {
    type: 'DIAMOND',
    name: 'Diamond Jewel',
    emoji: '💎',
    points: 100,
    coins: 10,
    durationMs: 8000,
    color: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.85)',
    effect: 'COIN_MAGNET',
    effectDurationMs: 8000,
    description: 'Bonus Coins + Instant Magnet Pull!',
  },
  {
    type: 'LIGHTNING',
    name: 'Lightning Berry',
    emoji: '⚡',
    points: 40,
    coins: 3,
    durationMs: 9000,
    color: '#eab308',
    glowColor: 'rgba(234, 179, 8, 0.85)',
    effect: 'GHOST_MODE',
    effectDurationMs: 6000,
    description: 'Ghost Mode: Pass through your own tail safely!',
  },
  {
    type: 'FROST',
    name: 'Frost Melon',
    emoji: '❄️',
    points: 30,
    coins: 4,
    durationMs: 12000,
    color: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.85)',
    effect: 'SLOW_MO',
    effectDurationMs: 7000,
    description: 'Slow Motion: Relaxed snake speed for tricky moves!',
  },
];

export function createSpecialFood(position: Position): SpecialFood {
  const config = SPECIAL_FOOD_CONFIGS[Math.floor(Math.random() * SPECIAL_FOOD_CONFIGS.length)];
  return {
    ...config,
    position,
    remainingMs: config.durationMs,
  };
}
