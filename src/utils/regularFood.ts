import { RegularFoodConfig, RegularFoodType } from '../types/game';

export const REGULAR_FOOD_CATALOG: Record<RegularFoodType, RegularFoodConfig> = {
  APPLE: {
    type: 'APPLE',
    name: 'Apple',
    emoji: '🍎',
    points: 10,
    color: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.42)',
  },
  BANANA: {
    type: 'BANANA',
    name: 'Banana',
    emoji: '🍌',
    points: 15,
    color: '#facc15',
    glowColor: 'rgba(250, 204, 21, 0.42)',
  },
  GRAPES: {
    type: 'GRAPES',
    name: 'Grapes',
    emoji: '🍇',
    points: 20,
    color: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.44)',
  },
  GUAVA: {
    type: 'GUAVA',
    name: 'Guava',
    emoji: '🍐',
    points: 25,
    color: '#4ade80',
    glowColor: 'rgba(74, 222, 128, 0.42)',
  },
  WATERMELON: {
    type: 'WATERMELON',
    name: 'Watermelon',
    emoji: '🍉',
    points: 30,
    color: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.44)',
  },
  YELLOW_MELON: {
    type: 'YELLOW_MELON',
    name: 'Yellow Melon',
    emoji: '🍈',
    points: 35,
    color: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.44)',
  },
  WALNUT: {
    type: 'WALNUT',
    name: 'Walnut',
    emoji: '🌰',
    points: 40,
    color: '#b45309',
    glowColor: 'rgba(180, 83, 9, 0.45)',
  },
  ALMOND: {
    type: 'ALMOND',
    name: 'Almond',
    emoji: '🥜',
    points: 50,
    color: '#d97706',
    glowColor: 'rgba(217, 119, 6, 0.48)',
  },
};

export const REGULAR_FOOD_ORDER: RegularFoodType[] = [
  'APPLE',
  'BANANA',
  'GRAPES',
  'GUAVA',
  'WATERMELON',
  'YELLOW_MELON',
  'WALNUT',
  'ALMOND',
];

export function pickNextRegularFoodType(previousType?: RegularFoodType): RegularFoodType {
  const candidates = previousType
    ? REGULAR_FOOD_ORDER.filter((t) => t !== previousType)
    : REGULAR_FOOD_ORDER;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
