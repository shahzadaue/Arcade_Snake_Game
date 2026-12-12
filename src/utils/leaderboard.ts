import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Difficulty, GlobalLeaderboardEntry } from '../types/game';

const LEADERBOARD_COLLECTION = 'leaderboard';

function sanitizePlayerName(rawName: string | null | undefined): string {
  const cleaned = (rawName || 'Snake Player').trim().replace(/\s+/g, ' ');
  return (cleaned.length > 0 ? cleaned : 'Snake Player').slice(0, 24);
}

function sanitizeSkinId(rawSkinId: string): string {
  const cleaned = rawSkinId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
  return cleaned.length > 0 ? cleaned : 'classic';
}

function clampInt(val: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(val) ? val : min);
  return Math.min(max, Math.max(min, rounded));
}

export function subscribeGlobalTop10(
  onData: (entries: GlobalLeaderboardEntry[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, LEADERBOARD_COLLECTION),
    where('score', '>=', 0),
    orderBy('score', 'desc'),
    limit(10)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: GlobalLeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          playerName: String(data.playerName || 'Anonymous'),
          score: Number(data.score || 0),
          level: Number(data.level || 1),
          maxCombo: Number(data.maxCombo || 1),
          specialFoodsEaten: Number(data.specialFoodsEaten || 0),
          difficulty: (data.difficulty as Difficulty) || 'NORMAL',
          skinId: String(data.skinId || 'classic'),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchMyGlobalBest(uid: string): Promise<GlobalLeaderboardEntry | null> {
  const docPath = `${LEADERBOARD_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, LEADERBOARD_COLLECTION, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || uid),
      playerName: String(data.playerName || 'Player'),
      score: Number(data.score || 0),
      level: Number(data.level || 1),
      maxCombo: Number(data.maxCombo || 1),
      specialFoodsEaten: Number(data.specialFoodsEaten || 0),
      difficulty: (data.difficulty as Difficulty) || 'NORMAL',
      skinId: String(data.skinId || 'classic'),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function submitScoreToGlobalLeaderboard(
  user: User,
  params: {
    playerName?: string;
    score: number;
    level: number;
    maxCombo: number;
    specialFoodsEaten: number;
    difficulty: Difficulty;
    skinId: string;
  }
): Promise<{ updated: boolean; bestScore: number }> {
  if (!user.uid || !user.emailVerified) {
    throw new Error('Verified Google sign-in is required to post to the Global Leaderboard.');
  }

  const docRef = doc(db, LEADERBOARD_COLLECTION, user.uid);
  const docPath = `${LEADERBOARD_COLLECTION}/${user.uid}`;

  const safeScore = clampInt(params.score, 0, 1000000);
  const safeLevel = clampInt(params.level, 1, 1000);
  const safeMaxCombo = clampInt(params.maxCombo, 1, 100);
  const safeSpecials = clampInt(params.specialFoodsEaten, 0, 10000);
  const safeName = sanitizePlayerName(params.playerName || user.displayName);
  const safeSkinId = sanitizeSkinId(params.skinId);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        uid: user.uid,
        playerName: safeName,
        score: safeScore,
        level: safeLevel,
        maxCombo: safeMaxCombo,
        specialFoodsEaten: safeSpecials,
        difficulty: params.difficulty,
        skinId: safeSkinId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { updated: true, bestScore: safeScore };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  } else {
    const prev = existingSnap.data();
    const prevScore = Number(prev.score || 0);

    if (safeScore <= prevScore && safeName === prev.playerName) {
      return { updated: false, bestScore: prevScore };
    }

    const nextScore = Math.max(prevScore, safeScore);
    try {
      await updateDoc(docRef, {
        playerName: safeName,
        score: nextScore,
        level: safeScore >= prevScore ? safeLevel : clampInt(Number(prev.level || 1), 1, 1000),
        maxCombo: Math.max(clampInt(Number(prev.maxCombo || 1), 1, 100), safeMaxCombo),
        specialFoodsEaten:
          safeScore >= prevScore
            ? safeSpecials
            : clampInt(Number(prev.specialFoodsEaten || 0), 0, 10000),
        difficulty: safeScore >= prevScore ? params.difficulty : prev.difficulty,
        skinId: safeSkinId,
        updatedAt: serverTimestamp(),
      });
      return { updated: true, bestScore: nextScore };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }
}
