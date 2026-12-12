import React, { useRef, useEffect, useCallback, useState } from 'react';
import {
  Direction,
  Position,
  SpecialFood,
  ActivePowerUp,
  Obstacle,
  CoinItem,
  Particle,
  FloatingText,
  Skin,
  GameState,
  Difficulty,
  SessionStats,
  ComboState,
  StatusChartPoint,
  PastRunSummary,
  ReplayFrame,
  RegularFoodType,
} from '../types/game';
import { audio } from '../utils/audio';
import { createSpecialFood } from '../utils/specialFood';
import { REGULAR_FOOD_CATALOG, pickNextRegularFoodType } from '../utils/regularFood';
import { Film, Pause, Play, RotateCcw, FastForward, ArrowLeft } from 'lucide-react';

const GRID_SIZE = 25;
const CANVAS_SIZE = 600;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE; // 24px
const COMBO_WINDOW_MS = 4500;
const MAX_COMBO_MULTIPLIER = 8;
const MAX_REPLAY_FRAMES = 360;

interface GameCanvasProps {
  gameState: GameState;
  score: number;
  highScore: number;
  coins: number;
  level: number;
  multiplier: number;
  difficulty: Difficulty;
  passThroughWalls: boolean;
  selectedSkin: Skin;
  specialFood: SpecialFood | null;
  activePowerUp: ActivePowerUp | null;
  sessionStats: SessionStats;
  claimableChallengesCount?: number;
  onScoreChange: (newScore: number) => void;
  onHighScoreChange: (newHighScore: number) => void;
  onCoinsChange: (newCoins: number) => void;
  onLevelChange: (newLevel: number) => void;
  onMultiplierChange: (mult: number) => void;
  onComboChange: (combo: ComboState) => void;
  onSpecialFoodChange: (food: SpecialFood | null) => void;
  onActivePowerUpChange: (powerUp: ActivePowerUp | null) => void;
  onGameStateChange: (state: GameState) => void;
  onDirectionRef: React.MutableRefObject<(dir: Direction) => void>;
  onSessionStatsChange: (stats: SessionStats) => void;
  onChartPointsChange: (points: StatusChartPoint[]) => void;
  onRunCompleted: (summary: PastRunSummary) => void;
  onOpenChallengesModal?: () => void;
  onPlayAgainRef?: React.MutableRefObject<() => void>;
  onRestartToMenuRef?: React.MutableRefObject<() => void>;
  onWatchReplayRef?: React.MutableRefObject<() => void>;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gameState,
  score,
  highScore,
  coins,
  level,
  multiplier,
  difficulty,
  passThroughWalls,
  selectedSkin,
  specialFood,
  activePowerUp,
  sessionStats,
  claimableChallengesCount = 0,
  onScoreChange,
  onHighScoreChange,
  onCoinsChange,
  onLevelChange,
  onMultiplierChange,
  onComboChange,
  onSpecialFoodChange,
  onActivePowerUpChange,
  onGameStateChange,
  onDirectionRef,
  onSessionStatsChange,
  onChartPointsChange,
  onRunCompleted,
  onOpenChallengesModal,
  onPlayAgainRef,
  onRestartToMenuRef,
  onWatchReplayRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Prop mirror refs so the 60fps loop doesn't tear down on every score/coin update
  const scoreRef = useRef<number>(score);
  const highScoreRef = useRef<number>(highScore);
  const coinsRef = useRef<number>(coins);
  const levelRef = useRef<number>(level);
  const powerUpMultRef = useRef<number>(multiplier);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);
  useEffect(() => {
    coinsRef.current = coins;
  }, [coins]);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);
  useEffect(() => {
    powerUpMultRef.current = multiplier;
  }, [multiplier]);

  // Session stats ref for tracking single-run challenges
  const sessionStatsRef = useRef<SessionStats>(sessionStats);
  useEffect(() => {
    sessionStatsRef.current = sessionStats;
  }, [sessionStats]);

  // Mutable game simulation state
  const snakeRef = useRef<Position[]>([
    { x: 12, y: 12 },
    { x: 12, y: 13 },
    { x: 12, y: 14 },
  ]);
  const directionRef = useRef<Direction>('UP');
  const nextDirectionRef = useRef<Direction>('UP');
  const foodRef = useRef<Position>({ x: 12, y: 6 });
  const foodTypeRef = useRef<RegularFoodType>('APPLE');
  const specialFoodRef = useRef<SpecialFood | null>(null);
  const activePowerUpRef = useRef<ActivePowerUp | null>(null);
  const coinsOnBoardRef = useRef<CoinItem[]>([]);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const shakeRef = useRef<number>(0);
  const foodEatenCountRef = useRef<number>(0);
  const lastTickSecondRef = useRef<number>(-1);
  const lastMoveTimeRef = useRef<number>(0);
  const animationFrameIdRef = useRef<number>(0);

  // Combo streak refs
  const comboCountRef = useRef<number>(0);
  const comboRemainingMsRef = useRef<number>(0);
  const lastComboEmitRef = useRef<number>(0);

  // Telemetry / Status Chart refs
  const sessionElapsedMsRef = useRef<number>(0);
  const stepCounterRef = useRef<number>(0);
  const chartPointsRef = useRef<StatusChartPoint[]>([
    { step: 0, timeSec: 0, score: 0, length: 3, combo: 1, level: 1 },
  ]);
  const lastChartSampleMsRef = useRef<number>(0);

  // Replay recording & playback state
  const replayBufferRef = useRef<ReplayFrame[]>([]);
  const [savedReplayFrames, setSavedReplayFrames] = useState<ReplayFrame[]>([]);
  const [replayIndex, setReplayIndex] = useState<number>(0);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(true);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 4>(2);
  const replayIndexRef = useRef<number>(0);
  const replayPlayingRef = useRef<boolean>(true);
  const replaySpeedRef = useRef<1 | 2 | 4>(2);
  const lastReplayStepTimeRef = useRef<number>(0);
  const lastReplayEventProcessedRef = useRef<number>(-1);

  useEffect(() => {
    replayPlayingRef.current = replayPlaying;
  }, [replayPlaying]);

  useEffect(() => {
    replaySpeedRef.current = replaySpeed;
  }, [replaySpeed]);

  // Sync specialFood & activePowerUp props to refs
  useEffect(() => {
    specialFoodRef.current = specialFood;
  }, [specialFood]);

  useEffect(() => {
    activePowerUpRef.current = activePowerUp;
  }, [activePowerUp]);

  // Difficulty base intervals (ms per move) with dynamic geometric scaling per level
  const getSpeedInterval = useCallback(() => {
    let base = 120;
    if (difficulty === 'EASY') base = 160;
    if (difficulty === 'NORMAL') base = 120;
    if (difficulty === 'HARD') base = 90;
    if (difficulty === 'EXPERT') base = 70;

    const levelFactor = Math.pow(0.925, levelRef.current - 1);
    const minFloor = difficulty === 'EXPERT' ? 36 : difficulty === 'HARD' ? 42 : 48;
    let speed = Math.max(minFloor, Math.round(base * levelFactor));

    if (activePowerUpRef.current?.type === 'SLOW_MO') {
      speed = Math.round(speed * 1.55);
    }
    return speed;
  }, [difficulty]);

  // Generate difficulty-specific brick barrier layouts (each mode & level has distinct shapes)
  const generateObstacles = useCallback(
    (lvl: number, diff: Difficulty = difficulty): Obstacle[] => {
      const obs: Obstacle[] = [];
      const seen = new Set<string>();
      const addBricks = (coords: Obstacle[]) => {
        coords.forEach((p) => {
          const key = `${p.x},${p.y}`;
          if (!seen.has(key)) {
            seen.add(key);
            obs.push(p);
          }
        });
      };

      if (diff === 'EASY') {
        // Slow: Open spaced corner pairs & wide lanes
        addBricks([
          { x: 3, y: 3 }, { x: 4, y: 3 },
          { x: 20, y: 3 }, { x: 21, y: 3 },
          { x: 3, y: 21 }, { x: 4, y: 21 },
          { x: 20, y: 21 }, { x: 21, y: 21 },
        ]);
        if (lvl >= 2) {
          addBricks([
            { x: 3, y: 12 }, { x: 4, y: 12 },
            { x: 20, y: 12 }, { x: 21, y: 12 },
          ]);
        }
        if (lvl >= 3) {
          addBricks([
            { x: 12, y: 3 }, { x: 12, y: 21 },
          ]);
        }
        if (lvl >= 4) {
          addBricks([
            { x: 7, y: 7 }, { x: 17, y: 7 },
            { x: 7, y: 17 }, { x: 17, y: 17 },
          ]);
        }
      } else if (diff === 'NORMAL') {
        // Normal: Classic 4-corner L-brackets + mid gates
        addBricks([
          { x: 4, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 5 },
          { x: 20, y: 4 }, { x: 19, y: 4 }, { x: 20, y: 5 },
          { x: 4, y: 20 }, { x: 5, y: 20 }, { x: 4, y: 19 },
          { x: 20, y: 20 }, { x: 19, y: 20 }, { x: 20, y: 19 },
        ]);
        if (lvl >= 2) {
          addBricks([
            { x: 12, y: 7 }, { x: 12, y: 8 },
            { x: 12, y: 16 }, { x: 12, y: 17 },
          ]);
        }
        if (lvl >= 3) {
          addBricks([
            { x: 7, y: 12 }, { x: 8, y: 12 },
            { x: 16, y: 12 }, { x: 17, y: 12 },
          ]);
        }
        if (lvl >= 4) {
          addBricks([
            { x: 9, y: 9 }, { x: 15, y: 9 },
            { x: 9, y: 15 }, { x: 15, y: 15 },
          ]);
        }
      } else if (diff === 'HARD') {
        // Fast: Parallel corridor rails + side vertical gates + diamond posts
        addBricks([
          { x: 6, y: 5 }, { x: 7, y: 5 }, { x: 8, y: 5 },
          { x: 16, y: 5 }, { x: 17, y: 5 }, { x: 18, y: 5 },
          { x: 6, y: 19 }, { x: 7, y: 19 }, { x: 8, y: 19 },
          { x: 16, y: 19 }, { x: 17, y: 19 }, { x: 18, y: 19 },
        ]);
        if (lvl >= 2) {
          addBricks([
            { x: 5, y: 10 }, { x: 5, y: 11 }, { x: 5, y: 13 }, { x: 5, y: 14 },
            { x: 19, y: 10 }, { x: 19, y: 11 }, { x: 19, y: 13 }, { x: 19, y: 14 },
          ]);
        }
        if (lvl >= 3) {
          addBricks([
            { x: 9, y: 9 }, { x: 15, y: 9 },
            { x: 9, y: 15 }, { x: 15, y: 15 },
          ]);
        }
        if (lvl >= 4) {
          addBricks([
            { x: 11, y: 6 }, { x: 13, y: 6 },
            { x: 11, y: 18 }, { x: 13, y: 18 },
          ]);
        }
      } else {
        // Insane (EXPERT): Fortified T-bunkers + central cross pillars + perimeter teeth
        addBricks([
          // Four quadrant T-bunkers
          { x: 5, y: 4 }, { x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 5 },
          { x: 19, y: 4 }, { x: 19, y: 5 }, { x: 19, y: 6 }, { x: 18, y: 5 },
          { x: 5, y: 18 }, { x: 5, y: 19 }, { x: 5, y: 20 }, { x: 6, y: 19 },
          { x: 19, y: 18 }, { x: 19, y: 19 }, { x: 19, y: 20 }, { x: 18, y: 19 },
          // Inner cross pillars
          { x: 9, y: 9 }, { x: 10, y: 9 }, { x: 9, y: 10 },
          { x: 15, y: 9 }, { x: 14, y: 9 }, { x: 15, y: 10 },
          { x: 9, y: 15 }, { x: 10, y: 15 }, { x: 9, y: 14 },
          { x: 15, y: 15 }, { x: 14, y: 15 }, { x: 15, y: 14 },
        ]);
        if (lvl >= 2) {
          addBricks([
            { x: 12, y: 3 }, { x: 12, y: 4 },
            { x: 12, y: 20 }, { x: 12, y: 21 },
          ]);
        }
        if (lvl >= 3) {
          addBricks([
            { x: 3, y: 11 }, { x: 3, y: 12 }, { x: 3, y: 13 },
            { x: 21, y: 11 }, { x: 21, y: 12 }, { x: 21, y: 13 },
          ]);
        }
        if (lvl >= 4) {
          addBricks([
            { x: 8, y: 3 }, { x: 16, y: 3 },
            { x: 8, y: 21 }, { x: 16, y: 21 },
          ]);
        }
      }

      return obs;
    },
    [difficulty]
  );

  // Check if a tile has safe clearance from brick barriers (not inside/tucked into L-brick corners)
  const isSafeFromBricks = useCallback((x: number, y: number, obsSet: Set<string>): boolean => {
    if (obsSet.has(`${x},${y}`)) return false;
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let adjacentBricks = 0;
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE || obsSet.has(`${nx},${ny}`)) {
        adjacentBricks++;
      }
    }
    // Require at most 1 adjacent brick/wall so food never spawns tucked into brick corners or pockets
    return adjacentBricks <= 1;
  }, []);

  // Find random empty position on the board strictly outside brick barriers
  const getEmptyPosition = useCallback(
    (avoidBricksStrictly = true): Position => {
      const occupied = new Set<string>();
      const obsSet = new Set<string>();
      snakeRef.current.forEach((s) => occupied.add(`${s.x},${s.y}`));
      obstaclesRef.current.forEach((o) => {
        const key = `${o.x},${o.y}`;
        occupied.add(key);
        obsSet.add(key);
      });
      coinsOnBoardRef.current.forEach((c) => occupied.add(`${c.x},${c.y}`));
      if (foodRef.current) occupied.add(`${foodRef.current.x},${foodRef.current.y}`);
      if (specialFoodRef.current) {
        occupied.add(`${specialFoodRef.current.position.x},${specialFoodRef.current.position.y}`);
      }

      const preferredSlots: Position[] = [];
      const fallbackSlots: Position[] = [];
      for (let x = 1; x < GRID_SIZE - 1; x++) {
        for (let y = 1; y < GRID_SIZE - 1; y++) {
          if (!occupied.has(`${x},${y}`)) {
            if (!avoidBricksStrictly || isSafeFromBricks(x, y, obsSet)) {
              preferredSlots.push({ x, y });
            } else {
              fallbackSlots.push({ x, y });
            }
          }
        }
      }

      if (preferredSlots.length > 0) {
        return preferredSlots[Math.floor(Math.random() * preferredSlots.length)];
      }
      if (fallbackSlots.length > 0) {
        return fallbackSlots[Math.floor(Math.random() * fallbackSlots.length)];
      }

      // Full grid fallback (never inside an obstacle or snake)
      for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
          if (!occupied.has(`${x},${y}`)) {
            return { x, y };
          }
        }
      }
      return { x: 1, y: 1 };
    },
    [isSafeFromBricks]
  );

  // Synchronously update obstacles on level up and relocate any overlapping food/specialFood/coins
  const syncObstaclesForLevel = useCallback(
    (nextLevel: number, currentSnake: Position[]) => {
      const candidateObstacles = generateObstacles(nextLevel);
      const snakeSet = new Set(currentSnake.map((s) => `${s.x},${s.y}`));

      // Also keep 2 tiles ahead of snake's head clear so bricks never spawn directly on its nose
      const head = currentSnake[0];
      if (head) {
        const dir = directionRef.current;
        for (let step = 1; step <= 2; step++) {
          let ax = head.x;
          let ay = head.y;
          if (dir === 'UP') ay -= step;
          if (dir === 'DOWN') ay += step;
          if (dir === 'LEFT') ax -= step;
          if (dir === 'RIGHT') ax += step;
          snakeSet.add(`${ax},${ay}`);
        }
      }

      const safeObstacles = candidateObstacles.filter((o) => !snakeSet.has(`${o.x},${o.y}`));
      obstaclesRef.current = safeObstacles;

      const obsSet = new Set(safeObstacles.map((o) => `${o.x},${o.y}`));

      // Relocate regular food if it overlaps or is tucked inside a newly spawned brick barrier
      if (!isSafeFromBricks(foodRef.current.x, foodRef.current.y, obsSet)) {
        foodRef.current = getEmptyPosition(true);
      }

      // Relocate special food if it overlaps a newly spawned brick barrier
      if (
        specialFoodRef.current &&
        !isSafeFromBricks(specialFoodRef.current.position.x, specialFoodRef.current.position.y, obsSet)
      ) {
        specialFoodRef.current = {
          ...specialFoodRef.current,
          position: getEmptyPosition(true),
        };
        onSpecialFoodChange({ ...specialFoodRef.current });
      }

      // Relocate any coins on brick barriers
      coinsOnBoardRef.current = coinsOnBoardRef.current.map((c) => {
        if (obsSet.has(`${c.x},${c.y}`)) {
          const newPos = getEmptyPosition(true);
          return { ...c, x: newPos.x, y: newPos.y };
        }
        return c;
      });
    },
    [generateObstacles, getEmptyPosition, isSafeFromBricks, onSpecialFoodChange]
  );

  // Keep brick barriers synced with active difficulty & level (including on START screen preview)
  useEffect(() => {
    syncObstaclesForLevel(level, snakeRef.current);
  }, [level, difficulty, syncObstaclesForLevel]);

  // Spawn Coin
  const spawnCoin = useCallback(() => {
    if (coinsOnBoardRef.current.length >= 3) return;
    const pos = getEmptyPosition();
    coinsOnBoardRef.current.push({
      id: Math.random().toString(),
      x: pos.x,
      y: pos.y,
      value: 1,
      rotation: 0,
    });
  }, [getEmptyPosition]);

  // Spawn Special Timed Food
  const triggerSpecialFoodSpawn = useCallback(() => {
    if (specialFoodRef.current) return;
    const pos = getEmptyPosition();
    const newSpecial = createSpecialFood(pos);
    specialFoodRef.current = newSpecial;
    onSpecialFoodChange(newSpecial);
    audio.playSpecialSpawn();

    floatingTextsRef.current.push({
      id: Math.random().toString(),
      x: pos.x * CELL_SIZE + CELL_SIZE / 2,
      y: pos.y * CELL_SIZE - 10,
      text: `${newSpecial.emoji} ${newSpecial.name}!`,
      color: newSpecial.color,
      alpha: 1,
      vy: -1.2,
    });
  }, [getEmptyPosition, onSpecialFoodChange]);

  // Spawn Particle burst
  const addParticles = (x: number, y: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        radius: Math.random() * 3 + 1.5,
        alpha: 1,
        decay: Math.random() * 0.03 + 0.02,
      });
    }
  };

  // Emit combo state helper
  const emitComboState = useCallback(
    (force = false) => {
      const now = performance.now();
      if (!force && now - lastComboEmitRef.current < 80) return;
      lastComboEmitRef.current = now;
      const mult = Math.min(MAX_COMBO_MULTIPLIER, Math.max(1, comboCountRef.current));
      onComboChange({
        count: comboCountRef.current,
        multiplier: mult,
        remainingMs: Math.max(0, comboRemainingMsRef.current),
        maxMs: COMBO_WINDOW_MS,
      });
    },
    [onComboChange]
  );

  // Record chart point helper
  const pushChartPoint = useCallback(
    (event?: StatusChartPoint['event']) => {
      const comboMult = Math.min(MAX_COMBO_MULTIPLIER, Math.max(1, comboCountRef.current));
      const nextPt: StatusChartPoint = {
        step: stepCounterRef.current,
        timeSec: Math.round(sessionElapsedMsRef.current / 100) / 10,
        score: scoreRef.current,
        length: snakeRef.current.length,
        combo: comboMult,
        level: levelRef.current,
        event,
      };
      const updated = [...chartPointsRef.current, nextPt].slice(-120);
      chartPointsRef.current = updated;
      onChartPointsChange(updated);
    },
    [onChartPointsChange]
  );

  // Capture a ReplayFrame snapshot
  const recordReplayFrame = useCallback(
    (
      event?: ReplayFrame['event'],
      eventColor?: string,
      eventText?: string
    ) => {
      const sp = specialFoodRef.current;
      const frame: ReplayFrame = {
        snake: snakeRef.current.map((p) => ({ x: p.x, y: p.y })),
        direction: directionRef.current,
        food: { x: foodRef.current.x, y: foodRef.current.y },
        foodType: foodTypeRef.current,
        specialFood: sp
          ? {
              position: { x: sp.position.x, y: sp.position.y },
              emoji: sp.emoji,
              color: sp.color,
              glowColor: sp.glowColor,
              ratio: Math.max(0, sp.remainingMs / sp.durationMs),
              remainingMs: sp.remainingMs,
            }
          : null,
        coins: coinsOnBoardRef.current.map((c) => ({ x: c.x, y: c.y })),
        obstacles: obstaclesRef.current.map((o) => ({ x: o.x, y: o.y })),
        score: scoreRef.current,
        level: levelRef.current,
        combo: Math.min(MAX_COMBO_MULTIPLIER, Math.max(1, comboCountRef.current)),
        difficulty,
        isGhost: activePowerUpRef.current?.type === 'GHOST_MODE',
        event,
        eventColor,
        eventText,
      };
      replayBufferRef.current.push(frame);
      if (replayBufferRef.current.length > MAX_REPLAY_FRAMES) {
        replayBufferRef.current.shift();
      }
    },
    [difficulty]
  );

  // Finalize game over: save replay frames + record run history
  const finalizeGameOver = useCallback(
    (crashText: string) => {
      audio.playDie();
      shakeRef.current = 14;
      const head = snakeRef.current[0];
      if (head) {
        addParticles(head.x * CELL_SIZE + CELL_SIZE / 2, head.y * CELL_SIZE + CELL_SIZE / 2, '#f43f5e', 22);
      }
      recordReplayFrame('CRASH', '#f43f5e', crashText);

      // Snapshot replay buffer for immediate Game Over playback
      setSavedReplayFrames([...replayBufferRef.current]);
      replayIndexRef.current = 0;
      setReplayIndex(0);

      // Final status chart point + run history summary
      pushChartPoint();
      onRunCompleted({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        score: scoreRef.current,
        level: levelRef.current,
        specialFoods: sessionStatsRef.current.specialFoodsEaten,
        maxCombo: Math.max(1, sessionStatsRef.current.maxCombo),
        length: snakeRef.current.length,
        durationSec: Math.round(sessionElapsedMsRef.current / 1000),
        timestamp: Date.now(),
      });

      onGameStateChange('GAMEOVER');
    },
    [onGameStateChange, onRunCompleted, pushChartPoint, recordReplayFrame]
  );

  // Reset Game
  const resetGame = useCallback(() => {
    snakeRef.current = [
      { x: 12, y: 12 },
      { x: 12, y: 13 },
      { x: 12, y: 14 },
    ];
    directionRef.current = 'UP';
    nextDirectionRef.current = 'UP';
    foodRef.current = { x: 12, y: 6 };
    foodTypeRef.current = 'APPLE';
    specialFoodRef.current = null;
    activePowerUpRef.current = null;
    coinsOnBoardRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];
    foodEatenCountRef.current = 0;
    lastTickSecondRef.current = -1;

    comboCountRef.current = 0;
    comboRemainingMsRef.current = 0;
    sessionElapsedMsRef.current = 0;
    stepCounterRef.current = 0;
    lastChartSampleMsRef.current = 0;

    scoreRef.current = 0;
    levelRef.current = 1;
    powerUpMultRef.current = 1;

    sessionStatsRef.current = {
      score: 0,
      specialFoodsEaten: 0,
      coinsCollected: 0,
      levelReached: 1,
      ghostModeTriggered: false,
      maxCombo: 1,
      snakeLength: 3,
    };

    replayBufferRef.current = [];
    obstaclesRef.current = generateObstacles(1);
    recordReplayFrame();

    const initialPoint: StatusChartPoint = {
      step: 0,
      timeSec: 0,
      score: 0,
      length: 3,
      combo: 1,
      level: 1,
    };
    chartPointsRef.current = [initialPoint];
    onChartPointsChange([initialPoint]);

    onSessionStatsChange({ ...sessionStatsRef.current });
    onScoreChange(0);
    onMultiplierChange(1);
    emitComboState(true);
    onSpecialFoodChange(null);
    onActivePowerUpChange(null);
    onLevelChange(1);
  }, [
    emitComboState,
    generateObstacles,
    onActivePowerUpChange,
    onChartPointsChange,
    onLevelChange,
    onMultiplierChange,
    onScoreChange,
    onSessionStatsChange,
    onSpecialFoodChange,
    recordReplayFrame,
  ]);

  // Enter Replay Mode
  const startReplayPlayback = useCallback(() => {
    if (savedReplayFrames.length < 2) return;
    particlesRef.current = [];
    floatingTextsRef.current = [];
    shakeRef.current = 0;
    replayIndexRef.current = 0;
    lastReplayEventProcessedRef.current = -1;
    lastReplayStepTimeRef.current = performance.now();
    setReplayIndex(0);
    setReplayPlaying(true);
    replayPlayingRef.current = true;
    onGameStateChange('REPLAY');
  }, [onGameStateChange, savedReplayFrames.length]);

  useEffect(() => {
    if (onPlayAgainRef) {
      onPlayAgainRef.current = () => {
        resetGame();
        onGameStateChange('PLAYING');
      };
    }
  }, [onPlayAgainRef, onGameStateChange, resetGame]);

  useEffect(() => {
    if (onRestartToMenuRef) {
      onRestartToMenuRef.current = () => {
        resetGame();
        onGameStateChange('START');
      };
    }
  }, [onRestartToMenuRef, onGameStateChange, resetGame]);

  useEffect(() => {
    if (onWatchReplayRef) {
      onWatchReplayRef.current = () => {
        startReplayPlayback();
      };
    }
  }, [onWatchReplayRef, startReplayPlayback]);

  // Direction Handler
  const handleSetDirection = useCallback((newDir: Direction) => {
    const cur = directionRef.current;
    if (
      (newDir === 'UP' && cur === 'DOWN') ||
      (newDir === 'DOWN' && cur === 'UP') ||
      (newDir === 'LEFT' && cur === 'RIGHT') ||
      (newDir === 'RIGHT' && cur === 'LEFT')
    ) {
      return;
    }
    nextDirectionRef.current = newDir;
  }, []);

  useEffect(() => {
    onDirectionRef.current = handleSetDirection;
  }, [handleSetDirection, onDirectionRef]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameState === 'REPLAY') {
        if (e.key === 'Escape') {
          onGameStateChange('GAMEOVER');
        } else if (e.key === ' ') {
          setReplayPlaying((p) => !p);
        }
        return;
      }

      if (e.key === ' ' || e.key.toLowerCase() === 'p' || e.key === 'Enter') {
        if (e.key === 'Enter' && (gameState === 'PLAYING' || gameState === 'PAUSED')) return;
        if (gameState === 'PLAYING') {
          onGameStateChange('PAUSED');
        } else if (gameState === 'PAUSED') {
          onGameStateChange('PLAYING');
        } else if (gameState === 'START' || gameState === 'GAMEOVER') {
          resetGame();
          onGameStateChange('PLAYING');
        }
        return;
      }

      if (gameState !== 'PLAYING') return;

      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') handleSetDirection('UP');
      if (key === 'arrowdown' || key === 's') handleSetDirection('DOWN');
      if (key === 'arrowleft' || key === 'a') handleSetDirection('LEFT');
      if (key === 'arrowright' || key === 'd') handleSetDirection('RIGHT');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleSetDirection, onGameStateChange, resetGame]);

  // Touch Swipe Gesture Detection
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (gameState !== 'PLAYING') return;
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const dx = touchEndX - touchStartX;
      const dy = touchEndY - touchStartY;

      if (Math.hypot(dx, dy) < 25) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) handleSetDirection('RIGHT');
        else handleSetDirection('LEFT');
      } else {
        if (dy > 0) handleSetDirection('DOWN');
        else handleSetDirection('UP');
      }
    };

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
      canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
    }
    return () => {
      if (canvas) {
        canvas.removeEventListener('touchstart', handleTouchStart);
        canvas.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [gameState, handleSetDirection]);

  // Helper to draw a scene (shared cleanly between Live Play and Replay Playback!)
  const renderBoard = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      currentTime: number,
      params: {
        snake: Position[];
        direction: Direction;
        food: Position;
        foodType: RegularFoodType;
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
        difficulty: Difficulty;
        isGhost: boolean;
        isPlayingParticles: boolean;
      }
    ) => {
      ctx.save();

      if (shakeRef.current > 0) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
      }

      // Background
      ctx.fillStyle = '#0b1329';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Subtle retro arcade grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
      }

      // Brick Barriers (Distinct block design & stone-gray shades per difficulty)
      params.obstacles.forEach((o) => {
        const bx = o.x * CELL_SIZE;
        const by = o.y * CELL_SIZE;

        if (params.difficulty === 'EASY') {
          // Slow: Smooth Rounded Cobble Stone Block
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.roundRect(bx + 1.5, by + 1.5, CELL_SIZE - 3, CELL_SIZE - 3, 6);
          ctx.fill();

          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.roundRect(bx + 3.5, by + 3.5, CELL_SIZE - 7, CELL_SIZE / 2 - 3, 4);
          ctx.fill();

          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx + 1.5, by + 1.5, CELL_SIZE - 3, CELL_SIZE - 3, 6);
          ctx.stroke();
        } else if (params.difficulty === 'NORMAL') {
          // Normal: Classic 2-Row Staggered Masonry Brick
          ctx.fillStyle = '#4b5563';
          ctx.beginPath();
          ctx.roundRect(bx + 1, by + 1, CELL_SIZE - 2, CELL_SIZE - 2, 3);
          ctx.fill();

          ctx.fillStyle = '#6b7280';
          ctx.fillRect(bx + 2, by + 2, CELL_SIZE - 4, CELL_SIZE / 2 - 2);

          ctx.strokeStyle = '#1f2937';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx + 1, by + CELL_SIZE / 2);
          ctx.lineTo(bx + CELL_SIZE - 1, by + CELL_SIZE / 2);
          ctx.moveTo(bx + CELL_SIZE / 2, by + 1);
          ctx.lineTo(bx + CELL_SIZE / 2, by + CELL_SIZE / 2);
          ctx.moveTo(bx + CELL_SIZE * 0.25, by + CELL_SIZE / 2);
          ctx.lineTo(bx + CELL_SIZE * 0.25, by + CELL_SIZE - 1);
          ctx.moveTo(bx + CELL_SIZE * 0.75, by + CELL_SIZE / 2);
          ctx.lineTo(bx + CELL_SIZE * 0.75, by + CELL_SIZE - 1);
          ctx.stroke();

          ctx.strokeStyle = '#9ca3af';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 1.5, by + 1.5, CELL_SIZE - 3, CELL_SIZE - 3);
        } else if (params.difficulty === 'HARD') {
          // Fast: Riveted Steel Plate Block
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.roundRect(bx + 1, by + 1, CELL_SIZE - 2, CELL_SIZE - 2, 2);
          ctx.fill();

          ctx.fillStyle = '#475569';
          ctx.fillRect(bx + 3, by + 3, CELL_SIZE - 6, CELL_SIZE - 6);

          // Metallic diagonal plate seam
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx + 3, by + CELL_SIZE - 3);
          ctx.lineTo(bx + CELL_SIZE - 3, by + 3);
          ctx.stroke();

          // 4 Corner Steel Rivets
          ctx.fillStyle = '#cbd5e1';
          [
            [bx + 5, by + 5],
            [bx + CELL_SIZE - 5, by + 5],
            [bx + 5, by + CELL_SIZE - 5],
            [bx + CELL_SIZE - 5, by + CELL_SIZE - 5],
          ].forEach(([rx, ry]) => {
            ctx.beginPath();
            ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
            ctx.fill();
          });

          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(bx + 1.5, by + 1.5, CELL_SIZE - 3, CELL_SIZE - 3);
        } else {
          // Insane: Heavy X-Braced Iron Fortress Block
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(bx + 1, by + 1, CELL_SIZE - 2, CELL_SIZE - 2);

          // X-brace frame
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx + 2, by + 2);
          ctx.lineTo(bx + CELL_SIZE - 2, by + CELL_SIZE - 2);
          ctx.moveTo(bx + CELL_SIZE - 2, by + 2);
          ctx.lineTo(bx + 2, by + CELL_SIZE - 2);
          ctx.stroke();

          // Armored inner core
          ctx.fillStyle = '#334155';
          ctx.fillRect(bx + 6, by + 6, CELL_SIZE - 12, CELL_SIZE - 12);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 6, by + 6, CELL_SIZE - 12, CELL_SIZE - 12);

          // Outer frame
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(bx + 1.5, by + 1.5, CELL_SIZE - 3, CELL_SIZE - 3);
        }
      });

      // Coins
      params.coins.forEach((c) => {
        const cx = c.x * CELL_SIZE + CELL_SIZE / 2;
        const cy = c.y * CELL_SIZE + CELL_SIZE / 2;
        ctx.save();
        ctx.translate(cx, cy);

        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, CELL_SIZE * 0.8);
        glow.addColorStop(0, 'rgba(251, 191, 36, 0.5)');
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, CELL_SIZE * 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, CELL_SIZE * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 1);
        ctx.restore();
      });

      // Regular Food (8 distinct fruits & nuts with unique scores)
      const foodCfg = REGULAR_FOOD_CATALOG[params.foodType] || REGULAR_FOOD_CATALOG.APPLE;
      const fx = params.food.x * CELL_SIZE + CELL_SIZE / 2;
      const fy = params.food.y * CELL_SIZE + CELL_SIZE / 2;
      const foodPulse = Math.sin(currentTime * 0.006) * 1.1;

      const fGlow = ctx.createRadialGradient(fx, fy, 2, fx, fy, CELL_SIZE * 1.05);
      fGlow.addColorStop(0, foodCfg.glowColor);
      fGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fGlow;
      ctx.beginPath();
      ctx.arc(fx, fy, CELL_SIZE * 1.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(fx, fy);
      const scale = 1 + foodPulse * 0.05;
      ctx.scale(scale, scale);

      if (foodCfg.type === 'APPLE') {
        // Apple: Glossy crimson apple with stem & leaf
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 1, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(-2.8, -2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(1, -10.5);
        ctx.stroke();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(4, -8.5, 3.5, 1.8, -0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (foodCfg.type === 'BANANA') {
        // Banana: Curved golden crescent
        ctx.rotate(-0.35);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, -3);
        ctx.quadraticCurveTo(0, 10, 9, -2);
        ctx.quadraticCurveTo(1, 3.5, -8, -3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#713f12';
        ctx.fillRect(8, -3, 2, 2);
      } else if (foodCfg.type === 'GRAPES') {
        // Grapes: Purple cluster with stem
        const berries = [
          [-3.5, -3], [0, -3], [3.5, -3],
          [-2, 0.5], [2, 0.5],
          [0, 4],
        ];
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(0, -10);
        ctx.stroke();
        berries.forEach(([bx, by], i) => {
          ctx.fillStyle = i % 2 === 0 ? '#a855f7' : '#9333ea';
          ctx.beginPath();
          ctx.arc(bx, by, 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#d8b4fe';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        });
      } else if (foodCfg.type === 'GUAVA') {
        // Guava: Fresh green exterior with pink-coral blush center & leaf
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(0, 1, 8.5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.ellipse(-2.5, -1.5, 3, 2.2, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(1.5, 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(2, -7.5, 3.5, 1.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (foodCfg.type === 'WATERMELON') {
        // Watermelon: Green rind + pink-red slice + dark seeds
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.arc(0, -1, 9.5, 0.15, Math.PI - 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, -1, 7.2, 0.15, Math.PI - 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        [[-2.5, 2], [0, 3.5], [2.5, 2]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.arc(sx, sy, 1, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (foodCfg.type === 'YELLOW_MELON') {
        // Yellow Melon: Golden-canary striped oval melon
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.ellipse(0, 0.5, 9, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0.5, 4.5, 7.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(-3, -2.5, 2.6, 1.3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (foodCfg.type === 'WALNUT') {
        // Walnut: Ridged round brown shell with center seam
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.2, 7.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(-2.5, -1, 3.8, 5.2, 0, 0, Math.PI * 2);
        ctx.ellipse(2.5, -1, 3.8, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -7.5);
        ctx.lineTo(0, 7.5);
        ctx.stroke();
      } else {
        // Almond: Golden-amber teardrop nut with roasted grain lines
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.quadraticCurveTo(8, -1, 5.5, 6);
        ctx.quadraticCurveTo(0, 9.5, -5.5, 6);
        ctx.quadraticCurveTo(-8, -1, 0, -9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(0, 6);
        ctx.moveTo(-2.5, -1);
        ctx.lineTo(-2, 4.5);
        ctx.moveTo(2.5, -1);
        ctx.lineTo(2, 4.5);
        ctx.stroke();
      }
      ctx.restore();

      // Special Timed Food
      if (params.specialFood) {
        const sp = params.specialFood;
        const sx = sp.position.x * CELL_SIZE + CELL_SIZE / 2;
        const sy = sp.position.y * CELL_SIZE + CELL_SIZE / 2;
        const isUrgent = sp.remainingMs < 3000;
        const spPulse = Math.sin(currentTime * (isUrgent ? 0.02 : 0.008)) * 3;

        const sGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, CELL_SIZE * 1.5);
        sGlow.addColorStop(0, sp.glowColor);
        sGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sGlow;
        ctx.beginPath();
        ctx.arc(sx, sy, CELL_SIZE * 1.5 + spPulse, 0, Math.PI * 2);
        ctx.fill();

        const timerRadius = CELL_SIZE * 0.72;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, timerRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        const startAngle = -Math.PI / 2;
        const endAngle = startAngle + Math.PI * 2 * sp.ratio;
        ctx.arc(sx, sy, timerRadius, startAngle, endAngle);
        ctx.strokeStyle = isUrgent ? '#ef4444' : sp.color;
        ctx.lineWidth = isUrgent ? 3.5 : 3;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = `${CELL_SIZE * 0.9}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = isUrgent ? 16 : 8;
        ctx.fillText(sp.emoji, sx, sy + 1);
        ctx.restore();

        ctx.save();
        const timerText = `${(sp.remainingMs / 1000).toFixed(1)}s`;
        ctx.font = 'bold 9px monospace';
        const textWidth = ctx.measureText(timerText).width;
        const badgeX = sx;
        const badgeY = sy - CELL_SIZE * 0.9;

        ctx.fillStyle = isUrgent ? 'rgba(225, 29, 72, 0.9)' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = isUrgent ? '#f43f5e' : sp.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(badgeX - textWidth / 2 - 4, badgeY - 6, textWidth + 8, 12, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(timerText, badgeX, badgeY);
        ctx.restore();
      }

      // Snake trail particles
      if (params.isPlayingParticles && params.snake.length > 0 && Math.random() < 0.25) {
        const tail = params.snake[params.snake.length - 1];
        particlesRef.current.push({
          x: tail.x * CELL_SIZE + CELL_SIZE / 2,
          y: tail.y * CELL_SIZE + CELL_SIZE / 2,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          color: selectedSkin.trailColor,
          radius: Math.random() * 2 + 1,
          alpha: 0.6,
          decay: 0.02,
        });
      }

      // Snake Segments
      params.snake.forEach((segment, idx) => {
        const px = segment.x * CELL_SIZE;
        const py = segment.y * CELL_SIZE;
        const isHead = idx === 0;

        ctx.save();
        if (params.isGhost) {
          ctx.globalAlpha = 0.75;
        }

        if (isHead) {
          ctx.fillStyle = selectedSkin.headColor;
          ctx.beginPath();
          ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 7);
          ctx.fill();

          ctx.strokeStyle = selectedSkin.accentColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const dir = params.direction;
          let eye1X = px + 6;
          let eye1Y = py + 6;
          let eye2X = px + CELL_SIZE - 6;
          let eye2Y = py + 6;

          if (dir === 'DOWN') {
            eye1X = px + 6;
            eye1Y = py + CELL_SIZE - 6;
            eye2X = px + CELL_SIZE - 6;
            eye2Y = py + CELL_SIZE - 6;
          } else if (dir === 'LEFT') {
            eye1X = px + 6;
            eye1Y = py + 6;
            eye2X = px + 6;
            eye2Y = py + CELL_SIZE - 6;
          } else if (dir === 'RIGHT') {
            eye1X = px + CELL_SIZE - 6;
            eye1Y = py + 6;
            eye2X = px + CELL_SIZE - 6;
            eye2Y = py + CELL_SIZE - 6;
          }

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(eye1X, eye1Y, 3, 0, Math.PI * 2);
          ctx.arc(eye2X, eye2Y, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(eye1X, eye1Y, 1.5, 0, Math.PI * 2);
          ctx.arc(eye2X, eye2Y, 1.5, 0, Math.PI * 2);
          ctx.fill();

          if (Math.sin(currentTime * 0.01) > 0.6) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            if (dir === 'UP') {
              ctx.moveTo(px + CELL_SIZE / 2, py + 1);
              ctx.lineTo(px + CELL_SIZE / 2, py - 5);
            } else if (dir === 'DOWN') {
              ctx.moveTo(px + CELL_SIZE / 2, py + CELL_SIZE - 1);
              ctx.lineTo(px + CELL_SIZE / 2, py + CELL_SIZE + 5);
            } else if (dir === 'LEFT') {
              ctx.moveTo(px + 1, py + CELL_SIZE / 2);
              ctx.lineTo(px - 5, py + CELL_SIZE / 2);
            } else if (dir === 'RIGHT') {
              ctx.moveTo(px + CELL_SIZE - 1, py + CELL_SIZE / 2);
              ctx.lineTo(px + CELL_SIZE + 5, py + CELL_SIZE / 2);
            }
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = selectedSkin.bodyColor;
          ctx.beginPath();
          ctx.roundRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4, 5);
          ctx.fill();

          if (selectedSkin.pattern === 'scales') {
            ctx.strokeStyle = selectedSkin.accentColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 4, 0, Math.PI);
            ctx.stroke();
          } else if (selectedSkin.pattern === 'cyber') {
            ctx.strokeStyle = selectedSkin.accentColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 4, py + 4, CELL_SIZE - 8, CELL_SIZE - 8);
          } else if (selectedSkin.pattern === 'stripes' && idx % 2 === 0) {
            ctx.fillStyle = selectedSkin.accentColor;
            ctx.fillRect(px + 4, py + 4, CELL_SIZE - 8, CELL_SIZE - 8);
          } else if (selectedSkin.pattern === 'rainbow') {
            const hue = (idx * 20 + currentTime * 0.1) % 360;
            ctx.fillStyle = `hsl(${hue}, 80%, 55%)`;
            ctx.fillRect(px + 3, py + 3, CELL_SIZE - 6, CELL_SIZE - 6);
          }
        }

        ctx.restore();
      });

      // Particles
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Floating Texts & In-Place Score Badges
      floatingTextsRef.current.forEach((ft) => {
        ctx.save();
        if (ft.badge) {
          const age = 1 - ft.alpha;
          const scale =
            age < 0.16
              ? 0.65 + (age / 0.16) * 0.45
              : Math.max(0.92, 1.1 - (age - 0.16) * 0.22);
          ctx.globalAlpha = Math.min(1, ft.alpha * 1.15);

          const label = ft.emoji ? `${ft.emoji} ${ft.text}` : ft.text;
          ctx.font = '800 13px system-ui, -apple-system, sans-serif';
          const textW = ctx.measureText(label).width;
          const boxW = textW + 16;
          const boxH = 24;
          const padX = boxW / 2 + 6;
          const padY = boxH / 2 + 6;
          const drawX = Math.max(padX, Math.min(CANVAS_SIZE - padX, ft.x));
          const drawY = Math.max(padY, Math.min(CANVAS_SIZE - padY, ft.y));

          ctx.translate(drawX, drawY);
          ctx.scale(scale, scale);

          // Glowing pill badge card
          ctx.shadowColor = ft.color;
          ctx.shadowBlur = 12;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
          ctx.beginPath();
          ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 12);
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.strokeStyle = ft.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Subtle top sheen
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.beginPath();
          ctx.roundRect(-boxW / 2 + 2, -boxH / 2 + 1.5, boxW - 4, boxH / 2 - 2, 8);
          ctx.fill();

          // Score text inside badge
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 0.5);
        } else {
          ctx.globalAlpha = ft.alpha;
          ctx.fillStyle = ft.color;
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.shadowBlur = 4;
          ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.restore();
      });

      ctx.restore();
    },
    [selectedSkin]
  );

  // Main Game Loop (requestAnimationFrame)
  useEffect(() => {
    let lastFrameTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = Math.min(currentTime - lastFrameTime, 50);
      lastFrameTime = currentTime;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      // 1. LIVE PLAYING SIMULATION
      if (gameState === 'PLAYING') {
        sessionElapsedMsRef.current += dt;

        // Periodic status chart sample every 2.5s
        if (sessionElapsedMsRef.current - lastChartSampleMsRef.current >= 2500) {
          lastChartSampleMsRef.current = sessionElapsedMsRef.current;
          stepCounterRef.current += 1;
          pushChartPoint();
        }

        // Combo Streak Timer Decay
        if (comboRemainingMsRef.current > 0) {
          comboRemainingMsRef.current -= dt;
          if (comboRemainingMsRef.current <= 0) {
            comboRemainingMsRef.current = 0;
            comboCountRef.current = 0;
            emitComboState(true);
          } else {
            emitComboState(false);
          }
        }

        // Special Food Countdown
        if (specialFoodRef.current) {
          specialFoodRef.current.remainingMs -= dt;
          const sec = Math.ceil(specialFoodRef.current.remainingMs / 1000);

          if (sec <= 3 && sec > 0 && sec !== lastTickSecondRef.current) {
            lastTickSecondRef.current = sec;
            audio.playTimerTick();
          }

          if (specialFoodRef.current.remainingMs <= 0) {
            addParticles(
              specialFoodRef.current.position.x * CELL_SIZE + CELL_SIZE / 2,
              specialFoodRef.current.position.y * CELL_SIZE + CELL_SIZE / 2,
              '#94a3b8',
              8
            );
            specialFoodRef.current = null;
            onSpecialFoodChange(null);
            lastTickSecondRef.current = -1;
          } else {
            onSpecialFoodChange({ ...specialFoodRef.current });
          }
        }

        // Active PowerUp Countdown
        if (activePowerUpRef.current) {
          activePowerUpRef.current.remainingMs -= dt;
          if (activePowerUpRef.current.remainingMs <= 0) {
            activePowerUpRef.current = null;
            powerUpMultRef.current = 1;
            onActivePowerUpChange(null);
            onMultiplierChange(1);
          } else {
            onActivePowerUpChange({ ...activePowerUpRef.current });
          }
        }

        // Move Snake at speed interval
        const speedInterval = getSpeedInterval();
        if (currentTime - lastMoveTimeRef.current >= speedInterval) {
          lastMoveTimeRef.current = currentTime;
          directionRef.current = nextDirectionRef.current;
          const head = snakeRef.current[0];
          let nextX = head.x;
          let nextY = head.y;

          if (directionRef.current === 'UP') nextY--;
          if (directionRef.current === 'DOWN') nextY++;
          if (directionRef.current === 'LEFT') nextX--;
          if (directionRef.current === 'RIGHT') nextX++;

          // Wall Collision or Wrap (controlled by Wrap Boundaries toggle on any difficulty)
          if (passThroughWalls) {
            if (nextX < 0) nextX = GRID_SIZE - 1;
            if (nextX >= GRID_SIZE) nextX = 0;
            if (nextY < 0) nextY = GRID_SIZE - 1;
            if (nextY >= GRID_SIZE) nextY = 0;
          } else {
            if (nextX < 0 || nextX >= GRID_SIZE || nextY < 0 || nextY >= GRID_SIZE) {
              finalizeGameOver('WALL CRASH!');
              return;
            }
          }

          // Obstacle Collision
          const hitObstacle = obstaclesRef.current.some((o) => o.x === nextX && o.y === nextY);
          if (hitObstacle) {
            finalizeGameOver('OBSTACLE HIT!');
            return;
          }

          // Self Collision (unless Ghost Mode is active)
          const isGhost = activePowerUpRef.current?.type === 'GHOST_MODE';
          const hitSelf = snakeRef.current.some((segment) => segment.x === nextX && segment.y === nextY);
          if (hitSelf && !isGhost) {
            finalizeGameOver('TAIL BITE!');
            return;
          }

          const newHead = { x: nextX, y: nextY };
          const newSnake = [newHead, ...snakeRef.current];

          let grew = false;
          let frameEvent: ReplayFrame['event'] | undefined;
          let frameEventColor: string | undefined;
          let frameEventText: string | undefined;

          // Check Regular Food Eat
          if (nextX === foodRef.current.x && nextY === foodRef.current.y) {
            grew = true;
            foodEatenCountRef.current++;

            // Update Combo Streak!
            if (comboRemainingMsRef.current > 0) {
              comboCountRef.current += 1;
            } else {
              comboCountRef.current = 1;
            }
            comboRemainingMsRef.current = COMBO_WINDOW_MS;
            const comboMult = Math.min(MAX_COMBO_MULTIPLIER, Math.max(1, comboCountRef.current));
            emitComboState(true);

            if (comboCountRef.current >= 2) {
              audio.playComboEat(comboCountRef.current);
            } else {
              audio.playEat();
            }

            const eatenFoodCfg = REGULAR_FOOD_CATALOG[foodTypeRef.current] || REGULAR_FOOD_CATALOG.APPLE;
            const totalMult = comboMult * powerUpMultRef.current;
            const ptsEarned = eatenFoodCfg.points * totalMult;
            const newScore = scoreRef.current + ptsEarned;
            scoreRef.current = newScore;
            onScoreChange(newScore);

            if (newScore > highScoreRef.current) {
              highScoreRef.current = newScore;
              onHighScoreChange(newScore);
            }

            sessionStatsRef.current.score = newScore;
            sessionStatsRef.current.maxCombo = Math.max(sessionStatsRef.current.maxCombo, comboMult);
            sessionStatsRef.current.snakeLength = newSnake.length;
            onSessionStatsChange({ ...sessionStatsRef.current });

            addParticles(
              nextX * CELL_SIZE + CELL_SIZE / 2,
              nextY * CELL_SIZE + CELL_SIZE / 2,
              eatenFoodCfg.color,
              14
            );

            const popText =
              comboMult >= 2
                ? `🔥 x${comboMult}! +${ptsEarned}`
                : `+${ptsEarned}`;
            const popColor = comboMult >= 4 ? '#f43f5e' : comboMult >= 2 ? '#fbbf24' : eatenFoodCfg.color;
            floatingTextsRef.current.push({
              id: Math.random().toString(),
              x: nextX * CELL_SIZE + CELL_SIZE / 2,
              y: nextY * CELL_SIZE + CELL_SIZE / 2,
              text: popText,
              color: popColor,
              alpha: 1,
              vy: 0,
              badge: true,
              emoji: eatenFoodCfg.emoji,
            });

            frameEvent = 'EAT';
            frameEventColor = popColor;
            frameEventText = popText;

            // Check level up (every 60 points) BEFORE relocating regular/special food so obstacles sync first!
            const expectedLevel = Math.floor(newScore / 60) + 1;
            if (expectedLevel > levelRef.current) {
              levelRef.current = expectedLevel;
              syncObstaclesForLevel(expectedLevel, newSnake);
              onLevelChange(expectedLevel);
              audio.playLevelUp();
              sessionStatsRef.current.levelReached = expectedLevel;
              onSessionStatsChange({ ...sessionStatsRef.current });

              shakeRef.current = 8;
              addParticles(CANVAS_SIZE / 2, CANVAS_SIZE / 2, '#38bdf8', 24);

              const speedIncreasePercent = Math.round((Math.pow(1 / 0.925, expectedLevel - 1) - 1) * 100);
              floatingTextsRef.current.push({
                id: Math.random().toString(),
                x: CANVAS_SIZE / 2,
                y: CANVAS_SIZE / 2 - 12,
                text: `⚡ LEVEL ${expectedLevel} — SPEED +${speedIncreasePercent}%! ⚡`,
                color: '#38bdf8',
                alpha: 1,
                vy: -1.0,
              });

              frameEvent = 'LEVEL_UP';
              frameEventColor = '#38bdf8';
              frameEventText = `⚡ LEVEL ${expectedLevel}!`;

              stepCounterRef.current += 1;
              lastChartSampleMsRef.current = sessionElapsedMsRef.current;
              pushChartPoint('LEVEL_UP');
            } else {
              stepCounterRef.current += 1;
              lastChartSampleMsRef.current = sessionElapsedMsRef.current;
              pushChartPoint('EAT');
            }

            foodRef.current = getEmptyPosition(true);
            foodTypeRef.current = pickNextRegularFoodType(foodTypeRef.current);

            if (Math.random() < 0.4) {
              spawnCoin();
            }

            if (!specialFoodRef.current && (foodEatenCountRef.current % 3 === 0 || Math.random() < 0.35)) {
              triggerSpecialFoodSpawn();
            }
          }

          // Check Special Timed Food Eat
          if (
            specialFoodRef.current &&
            nextX === specialFoodRef.current.position.x &&
            nextY === specialFoodRef.current.position.y
          ) {
            grew = true;
            const sp = specialFoodRef.current;
            audio.playSpecialEat();

            // Special food also advances combo streak!
            if (comboRemainingMsRef.current > 0) {
              comboCountRef.current += 1;
            } else {
              comboCountRef.current = 1;
            }
            comboRemainingMsRef.current = COMBO_WINDOW_MS;
            const comboMult = Math.min(MAX_COMBO_MULTIPLIER, Math.max(1, comboCountRef.current));
            emitComboState(true);

            const totalMult = comboMult * powerUpMultRef.current;
            const ptsEarned = sp.points * totalMult;
            const newScore = scoreRef.current + ptsEarned;
            const newCoins = coinsRef.current + sp.coins;
            scoreRef.current = newScore;
            coinsRef.current = newCoins;

            onScoreChange(newScore);
            if (newScore > highScoreRef.current) {
              highScoreRef.current = newScore;
              onHighScoreChange(newScore);
            }
            onCoinsChange(newCoins);

            sessionStatsRef.current.score = newScore;
            sessionStatsRef.current.specialFoodsEaten += 1;
            sessionStatsRef.current.maxCombo = Math.max(sessionStatsRef.current.maxCombo, comboMult);
            sessionStatsRef.current.snakeLength = newSnake.length;
            if (sp.effect === 'GHOST_MODE') {
              sessionStatsRef.current.ghostModeTriggered = true;
            }
            onSessionStatsChange({ ...sessionStatsRef.current });

            const newPowerUp: ActivePowerUp = {
              type: sp.effect,
              name: sp.name,
              emoji: sp.emoji,
              totalMs: sp.effectDurationMs,
              remainingMs: sp.effectDurationMs,
              color: sp.color,
            };
            activePowerUpRef.current = newPowerUp;
            onActivePowerUpChange(newPowerUp);

            if (sp.effect === 'DOUBLE_SCORE') {
              powerUpMultRef.current = 2;
              onMultiplierChange(2);
            }

            if (sp.effect === 'COIN_MAGNET') {
              spawnCoin();
              spawnCoin();
              spawnCoin();
            }

            addParticles(nextX * CELL_SIZE + CELL_SIZE / 2, nextY * CELL_SIZE + CELL_SIZE / 2, sp.color, 24);

            const spText =
              comboMult >= 2
                ? `🔥 x${comboMult}! +${ptsEarned} PTS & +${sp.coins} 🪙`
                : `+${ptsEarned} PTS & +${sp.coins} 🪙!`;
            floatingTextsRef.current.push({
              id: Math.random().toString(),
              x: nextX * CELL_SIZE + CELL_SIZE / 2,
              y: nextY * CELL_SIZE - 10,
              text: spText,
              color: sp.color,
              alpha: 1,
              vy: -1.5,
            });

            frameEvent = 'SPECIAL';
            frameEventColor = sp.color;
            frameEventText = spText;

            specialFoodRef.current = null;
            onSpecialFoodChange(null);
            lastTickSecondRef.current = -1;

            // Check level up from special food points too!
            const expectedLevel = Math.floor(newScore / 60) + 1;
            if (expectedLevel > levelRef.current) {
              levelRef.current = expectedLevel;
              syncObstaclesForLevel(expectedLevel, newSnake);
              onLevelChange(expectedLevel);
              audio.playLevelUp();
              sessionStatsRef.current.levelReached = expectedLevel;
              onSessionStatsChange({ ...sessionStatsRef.current });
            }

            stepCounterRef.current += 1;
            lastChartSampleMsRef.current = sessionElapsedMsRef.current;
            pushChartPoint('SPECIAL');
          }

          // Check Coin Pickups
          const coinIdx = coinsOnBoardRef.current.findIndex((c) => c.x === nextX && c.y === nextY);
          if (coinIdx !== -1) {
            const coin = coinsOnBoardRef.current[coinIdx];
            coinsOnBoardRef.current.splice(coinIdx, 1);
            audio.playCoin();

            const newCoins = coinsRef.current + coin.value;
            coinsRef.current = newCoins;
            onCoinsChange(newCoins);
            sessionStatsRef.current.coinsCollected += coin.value;
            onSessionStatsChange({ ...sessionStatsRef.current });

            addParticles(nextX * CELL_SIZE + CELL_SIZE / 2, nextY * CELL_SIZE + CELL_SIZE / 2, '#fbbf24', 10);
            floatingTextsRef.current.push({
              id: Math.random().toString(),
              x: nextX * CELL_SIZE + CELL_SIZE / 2,
              y: nextY * CELL_SIZE,
              text: `+${coin.value} 🪙`,
              color: '#f59e0b',
              alpha: 1,
              vy: -1,
            });

            if (!frameEvent) {
              frameEvent = 'COIN';
              frameEventColor = '#fbbf24';
              frameEventText = `+${coin.value} 🪙`;
            }
          }

          if (!grew) {
            newSnake.pop();
          }
          snakeRef.current = newSnake;
          sessionStatsRef.current.snakeLength = newSnake.length;

          // Record movement frame for Replay
          recordReplayFrame(frameEvent, frameEventColor, frameEventText);
        }
      }

      // 2. REPLAY PLAYBACK SIMULATION
      if (gameState === 'REPLAY' && savedReplayFrames.length > 0) {
        const stepInterval = Math.max(20, Math.round(95 / replaySpeedRef.current));
        if (replayPlayingRef.current && currentTime - lastReplayStepTimeRef.current >= stepInterval) {
          lastReplayStepTimeRef.current = currentTime;
          if (replayIndexRef.current < savedReplayFrames.length - 1) {
            replayIndexRef.current += 1;
            setReplayIndex(replayIndexRef.current);
          } else {
            replayPlayingRef.current = false;
            setReplayPlaying(false);
          }
        }

        const rIdx = Math.min(replayIndexRef.current, savedReplayFrames.length - 1);
        const rFrame = savedReplayFrames[rIdx];

        if (rFrame && lastReplayEventProcessedRef.current !== rIdx && rFrame.event) {
          lastReplayEventProcessedRef.current = rIdx;
          const head = rFrame.snake[0];
          if (head) {
            const px = head.x * CELL_SIZE + CELL_SIZE / 2;
            const py = head.y * CELL_SIZE + CELL_SIZE / 2;
            if (rFrame.event === 'CRASH') {
              shakeRef.current = 12;
              addParticles(px, py, '#f43f5e', 22);
            } else {
              addParticles(px, py, rFrame.eventColor || '#34d399', rFrame.event === 'SPECIAL' ? 20 : 10);
            }
            if (rFrame.eventText) {
              const isEat = rFrame.event === 'EAT';
              floatingTextsRef.current.push({
                id: Math.random().toString(),
                x: rFrame.event === 'LEVEL_UP' ? CANVAS_SIZE / 2 : px,
                y: rFrame.event === 'LEVEL_UP' ? CANVAS_SIZE / 2 : isEat ? py : py - 10,
                text: rFrame.eventText,
                color: rFrame.eventColor || '#ffffff',
                alpha: 1,
                vy: isEat ? 0 : -1.1,
                badge: isEat,
                emoji: isEat && rFrame.foodType ? REGULAR_FOOD_CATALOG[rFrame.foodType].emoji : undefined,
              });
            }
          }
        }
      }

      // Update Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particlesRef.current.splice(i, 1);
        }
      }

      // Update Floating Texts
      for (let i = floatingTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatingTextsRef.current[i];
        ft.y += ft.vy;
        ft.alpha -= 0.02;
        if (ft.alpha <= 0) {
          floatingTextsRef.current.splice(i, 1);
        }
      }

      // Update Screen Shake
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - 0.8);
      }

      // 3. RENDER CANVAS
      if (ctx) {
        if (gameState === 'REPLAY' && savedReplayFrames.length > 0) {
          const rIdx = Math.min(replayIndexRef.current, savedReplayFrames.length - 1);
          const rFrame = savedReplayFrames[rIdx];
          renderBoard(ctx, currentTime, {
            snake: rFrame.snake,
            direction: rFrame.direction,
            food: rFrame.food,
            foodType: rFrame.foodType || 'APPLE',
            specialFood: rFrame.specialFood,
            coins: rFrame.coins,
            obstacles: rFrame.obstacles,
            difficulty: rFrame.difficulty || difficulty,
            isGhost: rFrame.isGhost,
            isPlayingParticles: replayPlayingRef.current,
          });
        } else {
          const sp = specialFoodRef.current;
          renderBoard(ctx, currentTime, {
            snake: snakeRef.current,
            direction: directionRef.current,
            food: foodRef.current,
            foodType: foodTypeRef.current,
            specialFood: sp
              ? {
                  position: sp.position,
                  emoji: sp.emoji,
                  color: sp.color,
                  glowColor: sp.glowColor,
                  ratio: Math.max(0, sp.remainingMs / sp.durationMs),
                  remainingMs: sp.remainingMs,
                }
              : null,
            coins: coinsOnBoardRef.current,
            obstacles: obstaclesRef.current,
            difficulty,
            isGhost: activePowerUpRef.current?.type === 'GHOST_MODE',
            isPlayingParticles: gameState === 'PLAYING',
          });
        }
      }

      animationFrameIdRef.current = requestAnimationFrame(loop);
    };

    animationFrameIdRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameIdRef.current);
  }, [
    gameState,
    difficulty,
    passThroughWalls,
    savedReplayFrames,
    getSpeedInterval,
    getEmptyPosition,
    onActivePowerUpChange,
    onCoinsChange,
    onHighScoreChange,
    onLevelChange,
    onMultiplierChange,
    onScoreChange,
    onSessionStatsChange,
    onSpecialFoodChange,
    emitComboState,
    pushChartPoint,
    recordReplayFrame,
    finalizeGameOver,
    renderBoard,
    spawnCoin,
    triggerSpecialFoodSpawn,
  ]);

  const currentReplayFrame =
    gameState === 'REPLAY' && savedReplayFrames.length > 0
      ? savedReplayFrames[Math.min(replayIndex, savedReplayFrames.length - 1)]
      : null;

  return (
    <div className="relative w-full max-w-[600px] aspect-square mx-auto rounded-2xl overflow-hidden border-2 border-slate-700/80 shadow-[0_10px_30px_rgba(0,0,0,0.7)] bg-[#0b1329]">
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="w-full h-full block cursor-pointer select-none"
      />

      {/* START OVERLAY */}
      {gameState === 'START' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-6">
          <div className="text-center max-w-sm flex flex-col items-center gap-3">
            <div className="text-5xl filter drop-shadow-[0_4px_12px_rgba(16,185,129,0.5)] animate-bounce">🐍</div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-wide">Snake Game</h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Eat food rapidly to build <strong>Combo xN</strong> multipliers, grab <strong>special timed foods</strong> before time runs out, and unlock skins!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 my-1 text-xs text-amber-300">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">🔥 Combo Streaks</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30">🌟 Timed Foods</span>
              <span className="px-2 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/30">⚡ Ghost Mode</span>
            </div>
            <button
              onClick={() => {
                audio.playClick();
                resetGame();
                onGameStateChange('PLAYING');
              }}
              className="mt-2 w-full py-3 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-base shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              ▶ START PLAYING
            </button>
            <span className="text-[11px] text-slate-400">Press Space or Enter to Start</span>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {gameState === 'PAUSED' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6">
          <div className="text-center max-w-xs flex flex-col items-center gap-3">
            <div className="text-4xl">⏸</div>
            <h2 className="text-2xl font-black text-white">Game Paused</h2>
            <p className="text-slate-400 text-xs">Take a breath, snake master!</p>
            <button
              onClick={() => {
                audio.playClick();
                onGameStateChange('PLAYING');
              }}
              className="mt-2 w-full py-2.5 px-5 rounded-xl bg-emerald-500 text-slate-950 font-black text-sm shadow-lg hover:bg-emerald-400 active:scale-95 transition-all cursor-pointer"
            >
              ▶ RESUME GAME
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState === 'GAMEOVER' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-5 animate-in fade-in duration-200">
          <div className="text-center max-w-sm w-full flex flex-col items-center gap-2.5">
            <div className="text-4xl sm:text-5xl filter drop-shadow-[0_4px_12px_rgba(239,68,68,0.5)]">💀</div>
            <h2 className="text-2xl sm:text-3xl font-black text-rose-500 tracking-wide">Game Over</h2>

            <div className="w-full bg-slate-900/90 border border-slate-800 rounded-xl p-3 grid grid-cols-2 gap-2 my-0.5 text-left">
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Final Score</span>
                <div className="text-xl font-black text-emerald-400 tabular-nums">{score}</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">High Score</span>
                <div className="text-xl font-black text-amber-400 tabular-nums">{highScore}</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Max Combo Streak</span>
                <div className="text-xl font-black text-rose-400 flex items-center gap-1 tabular-nums">
                  <span>🔥</span>
                  <span>x{Math.max(1, sessionStats.maxCombo)}</span>
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-slate-400">Specials & Coins</span>
                <div className="text-base font-black text-yellow-400 flex items-center gap-2 tabular-nums mt-0.5">
                  <span>🌟{sessionStats.specialFoodsEaten}</span>
                  <span>🪙+{sessionStats.coinsCollected}</span>
                </div>
              </div>
            </div>

            {claimableChallengesCount > 0 && (
              <button
                onClick={() => {
                  audio.playClick();
                  onOpenChallengesModal?.();
                }}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-slate-950 font-black text-xs shadow-[0_0_15px_rgba(245,158,11,0.4)] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer animate-pulse"
              >
                <span>🎁</span>
                <span>Daily Challenge Completed! ({claimableChallengesCount} to claim)</span>
              </button>
            )}

            <div className="w-full flex flex-col sm:flex-row gap-2 mt-1">
              {savedReplayFrames.length >= 2 && (
                <button
                  onClick={() => {
                    audio.playClick();
                    startReplayPlayback();
                  }}
                  type="button"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-black text-sm shadow-[0_0_18px_rgba(6,182,212,0.35)] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Film size={16} />
                  <span>WATCH REPLAY</span>
                </button>
              )}

              <button
                onClick={() => {
                  audio.playClick();
                  resetGame();
                  onGameStateChange('PLAYING');
                }}
                type="button"
                className="flex-1 py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                🔄 PLAY AGAIN
              </button>
            </div>
            <span className="text-[11px] text-slate-400">Press Space or Enter to retry</span>
          </div>
        </div>
      )}

      {/* REPLAY PLAYBACK HUD OVERLAY (Non-blocking border bars) */}
      {gameState === 'REPLAY' && (
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-3">
          {/* Top Replay Indicator Bar */}
          <div className="flex items-center justify-between gap-2 pointer-events-auto bg-slate-950/85 border border-cyan-500/40 rounded-xl px-3 py-1.5 shadow-lg">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
              <span className="text-xs font-black tracking-wider text-cyan-300 uppercase">
                Session Replay
              </span>
              {currentReplayFrame && (
                <span className="text-xs font-mono text-slate-200 tabular-nums ml-1">
                  Score <strong className="text-emerald-400">{currentReplayFrame.score}</strong>
                  {currentReplayFrame.combo >= 2 && (
                    <span className="ml-1.5 text-amber-300 font-bold">🔥 x{currentReplayFrame.combo}</span>
                  )}
                </span>
              )}
            </div>

            <button
              onClick={() => {
                audio.playClick();
                onGameStateChange('GAMEOVER');
              }}
              type="button"
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft size={12} />
              <span>Summary</span>
            </button>
          </div>

          {/* Bottom Replay Scrubber & Controls */}
          <div className="pointer-events-auto bg-slate-950/90 border border-slate-700/80 rounded-xl p-2.5 shadow-xl flex flex-col gap-2">
            {/* Scrubber Bar */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-400 tabular-nums w-9">
                {replayIndex + 1}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(0, savedReplayFrames.length - 1)}
                value={replayIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  replayIndexRef.current = idx;
                  lastReplayEventProcessedRef.current = idx;
                  setReplayIndex(idx);
                }}
                className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <span className="text-[10px] font-mono text-slate-400 tabular-nums w-9 text-right">
                {savedReplayFrames.length}
              </span>
            </div>

            {/* Playback Buttons */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    audio.playClick();
                    if (!replayPlaying && replayIndex >= savedReplayFrames.length - 1) {
                      replayIndexRef.current = 0;
                      lastReplayEventProcessedRef.current = -1;
                      setReplayIndex(0);
                      setReplayPlaying(true);
                    } else {
                      setReplayPlaying((p) => !p);
                    }
                  }}
                  type="button"
                  className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
                >
                  {replayPlaying ? <Pause size={13} /> : <Play size={13} />}
                  <span>
                    {replayPlaying
                      ? 'Pause'
                      : replayIndex >= savedReplayFrames.length - 1
                      ? 'Replay Again'
                      : 'Play'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    audio.playClick();
                    setReplaySpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1));
                  }}
                  type="button"
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer tabular-nums"
                >
                  <FastForward size={12} />
                  <span>{replaySpeed}x</span>
                </button>
              </div>

              <button
                onClick={() => {
                  audio.playClick();
                  resetGame();
                  onGameStateChange('PLAYING');
                }}
                type="button"
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={12} />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
