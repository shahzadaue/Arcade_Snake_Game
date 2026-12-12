import { DailyChallenge, SessionStats } from '../types/game';

const DAILY_CHALLENGES_KEY = 'snake_game_daily_challenges_v2';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTimeUntilMidnight(): { hours: number; minutes: number } {
  const now = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const diffMs = midnight.getTime() - now.getTime();
  const totalMins = Math.max(0, Math.floor(diffMs / (1000 * 60)));
  const hours = Math.floor(totalMins / 60);
  const minutes = totalMins % 60;
  return { hours, minutes };
}

// Pool of challenge templates
interface ChallengeTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;
  type: DailyChallenge['type'];
  target: number;
  rewardCoins: number;
}

const CHALLENGE_POOL: ChallengeTemplate[] = [
  {
    id: 'special-hunter',
    title: 'Special Food Feast',
    description: 'Eat 3 special timed foods in a single game session',
    icon: '🌟',
    type: 'SPECIAL_FOOD_SINGLE',
    target: 3,
    rewardCoins: 35,
  },
  {
    id: 'score-master',
    title: 'Century Scorer',
    description: 'Score at least 150 points in a single game session',
    icon: '🎯',
    type: 'SCORE_SINGLE',
    target: 150,
    rewardCoins: 30,
  },
  {
    id: 'coin-collector',
    title: 'Coin Harvester',
    description: 'Collect 6 gold coins in a single game session',
    icon: '🪙',
    type: 'COINS_COLLECTED_SINGLE',
    target: 6,
    rewardCoins: 25,
  },
  {
    id: 'level-climber',
    title: 'Level Climber',
    description: 'Reach Level 3 or higher in a single game session',
    icon: '⚡',
    type: 'LEVEL_REACHED_SINGLE',
    target: 3,
    rewardCoins: 30,
  },
  {
    id: 'special-glutton',
    title: 'Time Lord Eater',
    description: 'Eat 5 special timed foods before their timers expire in one run',
    icon: '⏳',
    type: 'SPECIAL_FOOD_SINGLE',
    target: 5,
    rewardCoins: 50,
  },
  {
    id: 'high-scorer',
    title: 'High Roller',
    description: 'Reach 250 points in a single game session',
    icon: '👑',
    type: 'SCORE_SINGLE',
    target: 250,
    rewardCoins: 45,
  },
  {
    id: 'ghost-walker',
    title: 'Ghost In The Machine',
    description: 'Eat a Lightning Berry and trigger Ghost Mode in a run',
    icon: '👻',
    type: 'GHOST_MODE_SINGLE',
    target: 1,
    rewardCoins: 25,
  },
];

// Simple hash from date string to select 3 distinct challenges
function getDailyChallengesForDate(dateStr: string): DailyChallenge[] {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }

  // Pick 3 non-overlapping challenges
  const indices: number[] = [];
  let currentHash = hash;
  while (indices.length < 3) {
    const idx = currentHash % CHALLENGE_POOL.length;
    if (!indices.includes(idx)) {
      indices.push(idx);
    }
    currentHash = (currentHash * 17 + 11) >>> 0;
  }

  return indices.map((idx, i) => {
    const template = CHALLENGE_POOL[idx];
    return {
      id: `${dateStr}-${template.id}-${i}`,
      title: template.title,
      description: template.description,
      icon: template.icon,
      type: template.type,
      target: template.target,
      currentProgress: 0,
      rewardCoins: template.rewardCoins,
      completed: false,
      claimed: false,
    };
  });
}

interface StoredDailyData {
  date: string;
  challenges: DailyChallenge[];
}

export function loadDailyChallenges(): DailyChallenge[] {
  const today = getTodayDateString();
  try {
    const raw = localStorage.getItem(DAILY_CHALLENGES_KEY);
    if (raw) {
      const parsed: StoredDailyData = JSON.parse(raw);
      if (parsed.date === today && Array.isArray(parsed.challenges) && parsed.challenges.length > 0) {
        return parsed.challenges;
      }
    }
  } catch {
    // fallback
  }

  // Generate new challenges for today
  const fresh = getDailyChallengesForDate(today);
  saveDailyChallenges(fresh);
  return fresh;
}

export function saveDailyChallenges(challenges: DailyChallenge[]) {
  try {
    const data: StoredDailyData = {
      date: getTodayDateString(),
      challenges,
    };
    localStorage.setItem(DAILY_CHALLENGES_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/**
 * Updates daily challenges with single session stats.
 * Returns { updatedChallenges, newlyCompletedChallenges }
 */
export function evaluateSessionChallenges(
  currentChallenges: DailyChallenge[],
  stats: SessionStats
): { updatedChallenges: DailyChallenge[]; newlyCompleted: DailyChallenge[] } {
  let changed = false;
  const newlyCompleted: DailyChallenge[] = [];

  const updatedChallenges = currentChallenges.map((challenge) => {
    let sessionValue = 0;
    if (challenge.type === 'SCORE_SINGLE') sessionValue = stats.score;
    if (challenge.type === 'SPECIAL_FOOD_SINGLE') sessionValue = stats.specialFoodsEaten;
    if (challenge.type === 'COINS_COLLECTED_SINGLE') sessionValue = stats.coinsCollected;
    if (challenge.type === 'LEVEL_REACHED_SINGLE') sessionValue = stats.levelReached;
    if (challenge.type === 'GHOST_MODE_SINGLE') sessionValue = stats.ghostModeTriggered ? 1 : 0;

    const newProgress = Math.max(challenge.currentProgress, sessionValue);
    const isNowCompleted = newProgress >= challenge.target;

    if (!challenge.completed && isNowCompleted) {
      changed = true;
      const finished = {
        ...challenge,
        currentProgress: newProgress,
        completed: true,
      };
      newlyCompleted.push(finished);
      return finished;
    }

    if (newProgress !== challenge.currentProgress) {
      changed = true;
      return {
        ...challenge,
        currentProgress: newProgress,
      };
    }

    return challenge;
  });

  if (changed) {
    saveDailyChallenges(updatedChallenges);
  }

  return { updatedChallenges, newlyCompleted };
}
