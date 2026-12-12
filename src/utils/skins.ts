import { Skin } from '../types/game';

export const INITIAL_SKINS: Skin[] = [
  {
    id: 'classic',
    name: 'Classic Emerald',
    description: 'The authentic retro arcade snake look.',
    price: 0,
    headColor: '#10b981',
    bodyColor: '#059669',
    accentColor: '#34d399',
    pattern: 'solid',
    trailColor: '#10b981',
    unlocked: true,
  },
  {
    id: 'neon-cyan',
    name: 'Cyber Neon',
    description: 'Electrified grid snake glowing in futuristic cyan.',
    price: 30,
    headColor: '#06b6d4',
    bodyColor: '#0891b2',
    accentColor: '#67e8f9',
    pattern: 'cyber',
    trailColor: '#00f0ff',
    unlocked: false,
  },
  {
    id: 'golden-king',
    name: 'Golden Dragon',
    description: 'Forged from pure auric energy with shimmering scales.',
    price: 60,
    headColor: '#fbbf24',
    bodyColor: '#d97706',
    accentColor: '#fef08a',
    pattern: 'scales',
    trailColor: '#f59e0b',
    unlocked: false,
  },
  {
    id: 'fire-viper',
    name: 'Fire Viper',
    description: 'Blazing embers and flame-licked scales from volcanic depths.',
    price: 90,
    headColor: '#ef4444',
    bodyColor: '#b91c1c',
    accentColor: '#f97316',
    pattern: 'fire',
    trailColor: '#ff4500',
    unlocked: false,
  },
  {
    id: 'cyber-violet',
    name: 'Synthwave Violet',
    description: 'Retro 80s neon synthwave runner with glowing gradient body.',
    price: 120,
    headColor: '#a855f7',
    bodyColor: '#7e22ce',
    accentColor: '#e879f9',
    pattern: 'stripes',
    trailColor: '#c084fc',
    unlocked: false,
  },
  {
    id: 'rainbow-prism',
    name: 'Rainbow Prism',
    description: 'Cycles dynamically through full chromatic spectrum.',
    price: 160,
    headColor: '#ec4899',
    bodyColor: '#8b5cf6',
    accentColor: '#3b82f6',
    pattern: 'rainbow',
    trailColor: '#38bdf8',
    unlocked: false,
  },
  {
    id: 'cosmic-void',
    name: 'Cosmic Void',
    description: 'Star-speckled deep spacetime serpent from the dark cosmos.',
    price: 220,
    headColor: '#6366f1',
    bodyColor: '#1e1b4b',
    accentColor: '#818cf8',
    pattern: 'galaxy',
    trailColor: '#4f46e5',
    unlocked: false,
  },
];

const SKINS_STORAGE_KEY = 'snake_game_skins_v1';
const SELECTED_SKIN_KEY = 'snake_game_selected_skin_v1';
const COINS_KEY = 'snake_game_coins_v1';
const HIGH_SCORE_KEY = 'snake_game_high_score_v1';

export function loadSavedSkins(): Skin[] {
  try {
    const saved = localStorage.getItem(SKINS_STORAGE_KEY);
    if (!saved) return INITIAL_SKINS;
    const parsed: { id: string; unlocked: boolean }[] = JSON.parse(saved);
    return INITIAL_SKINS.map((skin) => {
      const match = parsed.find((p) => p.id === skin.id);
      return match ? { ...skin, unlocked: skin.unlocked || match.unlocked } : skin;
    });
  } catch {
    return INITIAL_SKINS;
  }
}

export function saveUnlockedSkins(skins: Skin[]) {
  try {
    const data = skins.map((s) => ({ id: s.id, unlocked: s.unlocked }));
    localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadSelectedSkinId(): string {
  try {
    return localStorage.getItem(SELECTED_SKIN_KEY) || 'classic';
  } catch {
    return 'classic';
  }
}

export function saveSelectedSkinId(skinId: string) {
  try {
    localStorage.setItem(SELECTED_SKIN_KEY, skinId);
  } catch {
    // ignore
  }
}

export function loadSavedCoins(): number {
  try {
    const val = localStorage.getItem(COINS_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function saveCoins(coins: number) {
  try {
    localStorage.setItem(COINS_KEY, coins.toString());
  } catch {
    // ignore
  }
}

export function loadSavedHighScore(): number {
  try {
    const val = localStorage.getItem(HIGH_SCORE_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, score.toString());
  } catch {
    // ignore
  }
}
