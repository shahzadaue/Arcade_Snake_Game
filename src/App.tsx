import { useState, useRef, useEffect, useCallback } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { GameHUD } from './components/GameHUD';
import { GameCanvas } from './components/GameCanvas';
import { SpecialFoodBanner } from './components/SpecialFoodBanner';
import { SkinsModal } from './components/SkinsModal';
import { DailyChallengesModal } from './components/DailyChallengesModal';
import { DailyChallengeBar } from './components/DailyChallengeBar';
import { MobileControls } from './components/MobileControls';
import { SettingsModal } from './components/SettingsModal';
import { StatusChartModal } from './components/StatusChartModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { FaqModal } from './components/FaqModal';
import {
  Direction,
  GameState,
  Difficulty,
  SpecialFood,
  ActivePowerUp,
  Skin,
  DailyChallenge,
  SessionStats,
  ComboState,
  StatusChartPoint,
  PastRunSummary,
  SoundTheme,
  LeaderboardScope,
  GlobalLeaderboardEntry,
} from './types/game';
import {
  loadSavedSkins,
  saveUnlockedSkins,
  loadSelectedSkinId,
  saveSelectedSkinId,
  loadSavedCoins,
  saveCoins,
  loadSavedHighScore,
  saveHighScore,
} from './utils/skins';
import {
  loadDailyChallenges,
  saveDailyChallenges,
  evaluateSessionChallenges,
} from './utils/challenges';
import { loadRunHistory, appendRunHistory, clearRunHistory } from './utils/history';
import { audio, loadSavedSoundTheme, saveSoundTheme } from './utils/audio';
import { subscribeGlobalTop10, submitScoreToGlobalLeaderboard } from './utils/leaderboard';
import {
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Palette,
  HelpCircle,
  Trophy,
  CalendarCheck,
  Gift,
  BarChart3,
  MessageCircleQuestion,
  ChevronDown,
  Gamepad2,
  Film,
} from 'lucide-react';

export default function App() {
  // Persistent game states
  const [highScore, setHighScore] = useState<number>(() => loadSavedHighScore());
  const [coins, setCoins] = useState<number>(() => loadSavedCoins());
  const [skins, setSkins] = useState<Skin[]>(() => loadSavedSkins());
  const [selectedSkinId, setSelectedSkinId] = useState<string>(() => loadSelectedSkinId());
  const [runHistory, setRunHistory] = useState<PastRunSummary[]>(() => loadRunHistory());

  // Daily challenges state
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallenge[]>(() =>
    loadDailyChallenges()
  );

  // In-game session state
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [combo, setCombo] = useState<ComboState>({
    count: 0,
    multiplier: 1,
    remainingMs: 0,
    maxMs: 4500,
  });
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [passThroughWalls, setPassThroughWalls] = useState<boolean>(true);

  // Live single-session stats tracking
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    score: 0,
    specialFoodsEaten: 0,
    coinsCollected: 0,
    levelReached: 1,
    ghostModeTriggered: false,
    maxCombo: 1,
    snakeLength: 3,
  });

  // Live Status Chart data points
  const [chartPoints, setChartPoints] = useState<StatusChartPoint[]>([
    { step: 0, timeSec: 0, score: 0, length: 3, combo: 1, level: 1 },
  ]);

  // Floating challenge completion toast
  const [toastNotification, setToastNotification] = useState<{
    id: string;
    title: string;
    reward: number;
    icon: string;
  } | null>(null);

  // Audio & Settings states
  const [soundTheme, setSoundTheme] = useState<SoundTheme>(() => loadSavedSoundTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Modals & Panels
  const [isSkinsOpen, setIsSkinsOpen] = useState<boolean>(false);
  const [isChallengesOpen, setIsChallengesOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isChartOpen, setIsChartOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isFaqOpen, setIsFaqOpen] = useState<boolean>(false);

  // Home toolbar dropdown state
  type HomeDropdown = 'ACTIONS' | 'STATS' | 'FRUITS' | 'POWERS' | null;
  const [openDropdown, setOpenDropdown] = useState<HomeDropdown>(null);
  const toolbarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!openDropdown) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown]);

  // Global Leaderboard & Auth states
  const [leaderboardScope, setLeaderboardScope] = useState<LeaderboardScope>('LOCAL');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [globalEntries, setGlobalEntries] = useState<GlobalLeaderboardEntry[]>([]);
  const [globalLoading, setGlobalLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmittingScore, setIsSubmittingScore] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Special Food & Power-up state
  const [specialFood, setSpecialFood] = useState<SpecialFood | null>(null);
  const [activePowerUp, setActivePowerUp] = useState<ActivePowerUp | null>(null);

  // Direct refs for mobile/keyboard directions & replay/reset actions
  const directionHandlerRef = useRef<(dir: Direction) => void>(() => {});
  const playAgainRef = useRef<() => void>(() => {});
  const restartToMenuRef = useRef<() => void>(() => {});
  const watchReplayRef = useRef<() => void>(() => {});

  // Update persistent high score
  const handleHighScoreChange = useCallback((newHigh: number) => {
    setHighScore(newHigh);
    saveHighScore(newHigh);
  }, []);

  // Update persistent coins
  const handleCoinsChange = useCallback((newCoins: number) => {
    setCoins(newCoins);
    saveCoins(newCoins);
  }, []);

  // Session stats handler called in real-time from GameCanvas
  const handleSessionStatsChange = useCallback((newStats: SessionStats) => {
    setSessionStats(newStats);

    setDailyChallenges((prevChallenges) => {
      const { updatedChallenges, newlyCompleted } = evaluateSessionChallenges(
        prevChallenges,
        newStats
      );

      if (newlyCompleted.length > 0) {
        const top = newlyCompleted[0];
        setToastNotification({
          id: Math.random().toString(),
          title: top.title,
          reward: top.rewardCoins,
          icon: top.icon,
        });

        setTimeout(() => {
          setToastNotification((curr) => (curr?.title === top.title ? null : curr));
        }, 4000);
      }

      return updatedChallenges;
    });
  }, []);

  // Record completed run into status chart history & sync to global leaderboard if signed in
  const handleRunCompleted = useCallback(
    (summary: PastRunSummary) => {
      const updated = appendRunHistory(summary);
      setRunHistory(updated);

      if (currentUser && currentUser.emailVerified && summary.score > 0) {
        submitScoreToGlobalLeaderboard(currentUser, {
          score: summary.score,
          level: summary.level,
          maxCombo: summary.maxCombo,
          specialFoodsEaten: summary.specialFoods,
          difficulty,
          skinId: selectedSkinId,
        })
          .then((res) => {
            if (res.updated) {
              setSyncMessage(`New global record synced: ${res.bestScore} pts!`);
            }
          })
          .catch((err) => {
            setGlobalError(err instanceof Error ? err.message : 'Failed to auto-sync global score.');
          });
      }
    },
    [currentUser, difficulty, selectedSkinId]
  );

  const handleClearHistory = useCallback(() => {
    audio.playClick();
    setRunHistory(clearRunHistory());
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Global Top 10 Firestore live subscription
  useEffect(() => {
    const unsubscribe = subscribeGlobalTop10(
      (entries) => {
        setGlobalEntries(entries);
        setGlobalLoading(false);
        setGlobalError(null);
      },
      (err) => {
        setGlobalLoading(false);
        setGlobalError(err.message || 'Unable to load Global Leaderboard.');
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSignIn = useCallback(async () => {
    setGlobalError(null);
    setSyncMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setGlobalError(null);
    setSyncMessage(null);
    try {
      await signOut(auth);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Sign out failed.');
    }
  }, []);

  const handleSyncScore = useCallback(
    async (customName?: string) => {
      if (!currentUser) return;
      setIsSubmittingScore(true);
      setGlobalError(null);
      setSyncMessage(null);
      try {
        const bestLocalRun = runHistory.reduce<PastRunSummary | null>(
          (best, r) => (!best || r.score > best.score ? r : best),
          null
        );
        const res = await submitScoreToGlobalLeaderboard(currentUser, {
          playerName: customName,
          score: highScore,
          level: bestLocalRun?.level ?? sessionStats.levelReached,
          maxCombo: bestLocalRun?.maxCombo ?? sessionStats.maxCombo,
          specialFoodsEaten: bestLocalRun?.specialFoods ?? sessionStats.specialFoodsEaten,
          difficulty,
          skinId: selectedSkinId,
        });
        setSyncMessage(
          res.updated
            ? `Posted to Global Top 10 tracker (${res.bestScore} pts)!`
            : `Your global best (${res.bestScore} pts) is already up to date.`
        );
      } catch (err) {
        setGlobalError(err instanceof Error ? err.message : 'Could not post score.');
      } finally {
        setIsSubmittingScore(false);
      }
    },
    [currentUser, highScore, runHistory, sessionStats, difficulty, selectedSkinId]
  );

  const handleSelectSoundTheme = useCallback((theme: SoundTheme) => {
    setSoundTheme(theme);
    saveSoundTheme(theme);
    audio.setTheme(theme);
    audio.previewTheme(theme);
  }, []);

  // Claim specific daily challenge
  const handleClaimChallenge = (challengeId: string) => {
    const target = dailyChallenges.find((c) => c.id === challengeId);
    if (!target || !target.completed || target.claimed) return;

    handleCoinsChange(coins + target.rewardCoins);

    const updated = dailyChallenges.map((c) =>
      c.id === challengeId ? { ...c, claimed: true } : c
    );
    setDailyChallenges(updated);
    saveDailyChallenges(updated);
  };

  // Claim all completed daily challenges
  const handleClaimAllChallenges = () => {
    const claimable = dailyChallenges.filter((c) => c.completed && !c.claimed);
    if (claimable.length === 0) return;

    const totalReward = claimable.reduce((sum, c) => sum + c.rewardCoins, 0);
    handleCoinsChange(coins + totalReward);

    const updated = dailyChallenges.map((c) =>
      c.completed && !c.claimed ? { ...c, claimed: true } : c
    );
    setDailyChallenges(updated);
    saveDailyChallenges(updated);
  };

  // Toggle sound
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    audio.setSound(next);
    if (next) audio.playClick();
  };

  // Toggle music
  const handleToggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    audio.setMusic(next);
  };

  // Toggle fullscreen
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Skin actions
  const handleSelectSkin = (skinId: string) => {
    setSelectedSkinId(skinId);
    saveSelectedSkinId(skinId);
  };

  const handleBuySkin = (skinToBuy: Skin) => {
    if (coins >= skinToBuy.price) {
      const remainingCoins = coins - skinToBuy.price;
      handleCoinsChange(remainingCoins);

      const updatedSkins = skins.map((s) => (s.id === skinToBuy.id ? { ...s, unlocked: true } : s));
      setSkins(updatedSkins);
      saveUnlockedSkins(updatedSkins);

      setSelectedSkinId(skinToBuy.id);
      saveSelectedSkinId(skinToBuy.id);

      audio.playSpecialEat();
    }
  };

  const selectedSkin = skins.find((s) => s.id === selectedSkinId) || skins[0];
  const claimableCount = dailyChallenges.filter((c) => c.completed && !c.claimed).length;

  const handleSelectDifficulty = useCallback((d: Difficulty) => {
    setDifficulty(d);
    setPassThroughWalls(d !== 'EXPERT');
  }, []);

  const handleToggleWalls = useCallback(() => {
    setPassThroughWalls((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 pb-12">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-emerald-500/10 blur-[130px] rounded-full" />
        <div className="absolute top-1/2 left-10 w-[450px] h-[450px] bg-cyan-500/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-amber-500/5 blur-[140px] rounded-full" />
      </div>

      {/* Floating In-Game Challenge Completion Toast */}
      {toastNotification && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300 pointer-events-auto">
          <div
            onClick={() => {
              audio.playClick();
              setIsChallengesOpen(true);
            }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border-2 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.5)] cursor-pointer hover:scale-105 transition-transform"
          >
            <div className="text-2xl animate-bounce">{toastNotification.icon}</div>
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                <Gift size={12} /> Challenge Completed!
              </div>
              <div className="text-xs font-bold text-white">
                {toastNotification.title} — <span className="text-amber-300">+{toastNotification.reward} Coins</span>
              </div>
            </div>
            <div className="text-[10px] font-extrabold px-2 py-1 rounded-lg bg-amber-500 text-slate-950 ml-1">
              CLAIM
            </div>
          </div>
        </div>
      )}

      <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-4 flex flex-col gap-3 sm:gap-4">
        {/* HUD Cluster */}
        <GameHUD
          score={score}
          highScore={highScore}
          globalHighScore={globalEntries[0]?.score ?? 0}
          leaderboardScope={leaderboardScope}
          coins={coins}
          level={level}
          multiplier={multiplier}
          combo={combo}
          difficulty={difficulty}
          soundEnabled={soundEnabled}
          musicEnabled={musicEnabled}
          isFullscreen={isFullscreen}
          passThroughWalls={passThroughWalls}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleWalls={() => {
            audio.playClick();
            handleToggleWalls();
          }}
          onSelectDifficulty={(d) => {
            audio.playClick();
            handleSelectDifficulty(d);
          }}
          onToggleLeaderboardScope={(scope) => {
            audio.playClick();
            setLeaderboardScope(scope);
          }}
          onOpenSettings={() => {
            audio.playClick();
            setIsSettingsOpen(true);
          }}
        />

        {/* Daily Challenges Preview Bar */}
        <DailyChallengeBar
          challenges={dailyChallenges}
          onOpenModal={() => setIsChallengesOpen(true)}
        />

        {/* Special Food Timer & Active Powerups Banner */}
        <SpecialFoodBanner
          specialFood={specialFood}
          activePowerUp={activePowerUp}
        />

        {/* Game Canvas Area */}
        <section className="w-full flex justify-center">
          <GameCanvas
            gameState={gameState}
            score={score}
            highScore={highScore}
            coins={coins}
            level={level}
            multiplier={multiplier}
            difficulty={difficulty}
            passThroughWalls={passThroughWalls}
            selectedSkin={selectedSkin}
            specialFood={specialFood}
            activePowerUp={activePowerUp}
            sessionStats={sessionStats}
            claimableChallengesCount={claimableCount}
            onScoreChange={setScore}
            onHighScoreChange={handleHighScoreChange}
            onCoinsChange={handleCoinsChange}
            onLevelChange={setLevel}
            onMultiplierChange={setMultiplier}
            onComboChange={setCombo}
            onSpecialFoodChange={setSpecialFood}
            onActivePowerUpChange={setActivePowerUp}
            onGameStateChange={setGameState}
            onDirectionRef={directionHandlerRef}
            onSessionStatsChange={handleSessionStatsChange}
            onChartPointsChange={setChartPoints}
            onRunCompleted={handleRunCompleted}
            onOpenChallengesModal={() => setIsChallengesOpen(true)}
            onPlayAgainRef={playAgainRef}
            onRestartToMenuRef={restartToMenuRef}
            onWatchReplayRef={watchReplayRef}
          />
        </section>

        {/* Two-Row Home Toolbar: 4 Dropdown Menu Buttons (2 per row) */}
        <section
          ref={toolbarRef}
          aria-label="Game menus and guides"
          className="relative w-full max-w-[620px] mx-auto flex flex-col gap-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            {/* 1. Game Menu (Pause, Restart, Skins, Quests) */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openDropdown === 'ACTIONS'}
                aria-haspopup="menu"
                onClick={() => {
                  audio.playClick();
                  setOpenDropdown((prev) => (prev === 'ACTIONS' ? null : 'ACTIONS'));
                }}
                className={`w-full min-h-[42px] py-2.5 px-2.5 sm:px-3.5 rounded-xl border font-semibold text-[11px] sm:text-xs flex items-center justify-between gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  openDropdown === 'ACTIONS'
                    ? 'bg-slate-800 border-emerald-500/60 text-white'
                    : claimableCount > 0
                      ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/60 text-amber-200'
                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/90 text-slate-100'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Gamepad2 size={15} className="text-emerald-400 shrink-0" />
                  <span>Game Menu</span>
                  {claimableCount > 0 && (
                    <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                      ({claimableCount})
                    </span>
                  )}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                    openDropdown === 'ACTIONS' ? 'rotate-180 text-emerald-400' : ''
                  }`}
                />
              </button>

              {openDropdown === 'ACTIONS' && (
                <div
                  role="menu"
                  className="absolute left-0 right-0 sm:right-auto sm:min-w-[240px] top-full mt-2 z-30 p-1.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col gap-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={gameState === 'REPLAY'}
                    onClick={() => {
                      audio.playClick();
                      if (gameState === 'PLAYING') {
                        setGameState('PAUSED');
                      } else if (gameState === 'PAUSED') {
                        setGameState('PLAYING');
                      } else if (gameState !== 'REPLAY') {
                        playAgainRef.current();
                      }
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-50 flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {gameState === 'PLAYING' ? (
                        <Pause size={15} className="text-amber-400 shrink-0" />
                      ) : (
                        <Play size={15} className="text-emerald-400 shrink-0" />
                      )}
                      <span>
                        {gameState === 'PLAYING'
                          ? 'Pause Game'
                          : gameState === 'GAMEOVER'
                            ? 'Replay Game'
                            : 'Resume / Play'}
                      </span>
                    </span>
                  </button>

                  {gameState === 'GAMEOVER' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        audio.playClick();
                        watchReplayRef.current();
                        setOpenDropdown(null);
                      }}
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-cyan-200 hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Film size={15} className="text-cyan-400 shrink-0" />
                      <span>Watch Replay</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      restartToMenuRef.current();
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw size={15} className="text-cyan-400 shrink-0" />
                    <span>Restart Game</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsSkinsOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Palette size={15} className="text-purple-400 shrink-0" />
                      <span>Snake Skins</span>
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {skins.filter((s) => s.unlocked).length}/{skins.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsChallengesOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <CalendarCheck size={15} className="text-amber-400 shrink-0" />
                      <span>Daily Quests</span>
                    </span>
                    {claimableCount > 0 && (
                      <span className="text-xs font-bold text-amber-400 tabular-nums">
                        {claimableCount} ready
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* 2. Score · Chart · Help · FAQ Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openDropdown === 'STATS'}
                aria-haspopup="menu"
                onClick={() => {
                  audio.playClick();
                  setOpenDropdown((prev) => (prev === 'STATS' ? null : 'STATS'));
                }}
                className={`w-full min-h-[42px] py-2.5 px-2.5 sm:px-3.5 rounded-xl border font-semibold text-[11px] sm:text-xs flex items-center justify-between gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  openDropdown === 'STATS'
                    ? 'bg-slate-800 border-amber-500/60 text-white'
                    : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/90 text-slate-100'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Trophy size={15} className="text-amber-400 shrink-0" />
                  <span className="truncate">Score · Chart · Help · FAQ</span>
                </span>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                    openDropdown === 'STATS' ? 'rotate-180 text-amber-400' : ''
                  }`}
                />
              </button>

              {openDropdown === 'STATS' && (
                <div
                  role="menu"
                  className="absolute left-0 right-0 sm:left-auto sm:right-0 sm:min-w-[240px] top-full mt-2 z-30 p-1.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col gap-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsLeaderboardOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Trophy size={15} className="text-amber-400 shrink-0" />
                      <span>High Scores</span>
                    </span>
                    <span className="text-xs text-amber-300 font-semibold tabular-nums">
                      {leaderboardScope === 'GLOBAL' ? (globalEntries[0]?.score ?? 0) : highScore}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsChartOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <BarChart3 size={15} className="text-emerald-400 shrink-0" />
                      <span>Game Status Chart</span>
                    </span>
                    <span className="text-xs text-emerald-300 font-semibold tabular-nums">
                      {runHistory.length} runs
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsHowToPlayOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <HelpCircle size={15} className="text-emerald-400 shrink-0" />
                    <span>How to Play</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      audio.playClick();
                      setIsFaqOpen(true);
                      setOpenDropdown(null);
                    }}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium text-slate-100 hover:bg-slate-800 flex items-center gap-2.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageCircleQuestion size={15} className="text-cyan-400 shrink-0" />
                    <span>FAQ</span>
                  </button>
                </div>
              )}
            </div>

            {/* 3. Fruits & Nuts Score Values Dropdown Button */}
            <button
              type="button"
              aria-expanded={openDropdown === 'FRUITS'}
              aria-haspopup="true"
              onClick={() => {
                audio.playClick();
                setOpenDropdown((prev) => (prev === 'FRUITS' ? null : 'FRUITS'));
              }}
              className={`w-full min-h-[42px] py-2.5 px-2.5 sm:px-3.5 rounded-xl border font-semibold text-[11px] sm:text-xs flex items-center justify-between gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                openDropdown === 'FRUITS'
                  ? 'bg-slate-800 border-emerald-500/60 text-white'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/90 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <span aria-hidden="true">🍎</span>
                <span className="truncate">Fruits &amp; Nuts</span>
              </span>
              <ChevronDown
                size={14}
                className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                  openDropdown === 'FRUITS' ? 'rotate-180 text-emerald-400' : ''
                }`}
              />
            </button>

            {/* 4. Special Timed Foods & Powers Dropdown Button */}
            <button
              type="button"
              aria-expanded={openDropdown === 'POWERS'}
              aria-haspopup="true"
              onClick={() => {
                audio.playClick();
                setOpenDropdown((prev) => (prev === 'POWERS' ? null : 'POWERS'));
              }}
              className={`w-full min-h-[42px] py-2.5 px-2.5 sm:px-3.5 rounded-xl border font-semibold text-[11px] sm:text-xs flex items-center justify-between gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                openDropdown === 'POWERS'
                  ? 'bg-slate-800 border-amber-500/60 text-white'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/90 text-slate-100'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Sparkles size={14} className="text-amber-400 shrink-0" />
                <span className="truncate">Special Foods &amp; Powers</span>
              </span>
              <ChevronDown
                size={14}
                className={`text-slate-400 shrink-0 transition-transform duration-150 ${
                  openDropdown === 'POWERS' ? 'rotate-180 text-amber-400' : ''
                }`}
              />
            </button>
          </div>

          {/* Dropdown Panel for Fruits & Nuts Score Values */}
          {openDropdown === 'FRUITS' && (
            <div className="w-full p-4 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span aria-hidden="true">🍎</span>
                  Fruits &amp; Nuts Score Values
                </h2>
                <span className="text-xs text-slate-400">8 foods</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-red-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍎</span>
                    <span className="font-semibold text-xs text-red-300">Apple</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+10</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-yellow-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍌</span>
                    <span className="font-semibold text-xs text-yellow-300">Banana</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+15</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-purple-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍇</span>
                    <span className="font-semibold text-xs text-purple-300">Grapes</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+20</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-green-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍐</span>
                    <span className="font-semibold text-xs text-green-300">Guava</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+25</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-rose-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍉</span>
                    <span className="font-semibold text-xs text-rose-300">Watermelon</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+30</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-amber-400/30 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🍈</span>
                    <span className="font-semibold text-xs text-amber-300">Yellow Melon</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+35</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-orange-700/40 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🌰</span>
                    <span className="font-semibold text-xs text-orange-300">Walnut</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+40</span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-amber-500/40 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg">🥜</span>
                    <span className="font-semibold text-xs text-amber-200">Almond</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 tabular-nums">+50</span>
                </div>
              </div>
            </div>
          )}

          {/* Dropdown Panel for Special Timed Foods & Powers */}
          {openDropdown === 'POWERS' && (
            <div className="w-full p-4 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Sparkles size={15} className="text-amber-400" />
                  Special Timed Foods &amp; Powers
                </h2>
                <span className="text-xs text-slate-400">4 power-ups</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-amber-500/30">
                  <div className="text-xl">🌟</div>
                  <div className="font-bold text-xs text-amber-300 mt-1">Golden Star</div>
                  <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    +50 pts, +5 coins, 2x score multiplier for 8s!
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-cyan-500/30">
                  <div className="text-xl">💎</div>
                  <div className="font-bold text-xs text-cyan-300 mt-1">Diamond Jewel</div>
                  <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    +100 pts, +10 coins, spawns coin cluster!
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-yellow-500/30">
                  <div className="text-xl">⚡</div>
                  <div className="font-bold text-xs text-yellow-300 mt-1">Lightning Berry</div>
                  <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    +40 pts, +3 coins, Ghost Mode (pass through tail)!
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/70 border border-blue-500/30">
                  <div className="text-xl">❄️</div>
                  <div className="font-bold text-xs text-blue-300 mt-1">Frost Melon</div>
                  <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    +30 pts, +4 coins, Slow Motion matrix glide!
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Mobile Directional D-Pad Controls */}
        <section className="block sm:hidden my-1">
          <MobileControls onDirectionChange={(dir) => directionHandlerRef.current(dir)} />
        </section>

        {/* Footer */}
        <footer className="w-full text-center py-6 text-xs text-slate-500 border-t border-slate-900 mt-6">
          <p>© 2026 Snake Game - Classic Arcade. All Rights Reserved.</p>
        </footer>
      </main>

      {/* Skins Shop Modal */}
      <SkinsModal
        isOpen={isSkinsOpen}
        skins={skins}
        selectedSkinId={selectedSkinId}
        coins={coins}
        onClose={() => setIsSkinsOpen(false)}
        onSelectSkin={handleSelectSkin}
        onBuySkin={handleBuySkin}
      />

      {/* Daily Challenges Modal */}
      <DailyChallengesModal
        isOpen={isChallengesOpen}
        challenges={dailyChallenges}
        coins={coins}
        onClose={() => setIsChallengesOpen(false)}
        onClaim={handleClaimChallenge}
        onClaimAll={handleClaimAllChallenges}
      />

      {/* Game & Sound Theme Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        soundTheme={soundTheme}
        soundEnabled={soundEnabled}
        musicEnabled={musicEnabled}
        difficulty={difficulty}
        passThroughWalls={passThroughWalls}
        onClose={() => setIsSettingsOpen(false)}
        onSelectSoundTheme={handleSelectSoundTheme}
        onToggleSound={handleToggleSound}
        onToggleMusic={handleToggleMusic}
        onSelectDifficulty={handleSelectDifficulty}
        onToggleWalls={handleToggleWalls}
      />

      {/* High Scores & Global Leaderboard Modal */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        scope={leaderboardScope}
        onScopeChange={setLeaderboardScope}
        localHighScore={highScore}
        runHistory={runHistory}
        globalEntries={globalEntries}
        globalLoading={globalLoading}
        globalError={globalError}
        currentUser={currentUser}
        isSubmitting={isSubmittingScore}
        syncMessage={syncMessage}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSyncScore={handleSyncScore}
      />

      {/* Game Status & Run History Chart Modal */}
      <StatusChartModal
        isOpen={isChartOpen}
        onClose={() => setIsChartOpen(false)}
        chartPoints={chartPoints}
        runHistory={runHistory}
        highScore={highScore}
        sessionStats={sessionStats}
        currentCombo={combo.multiplier}
        onClearHistory={handleClearHistory}
      />

      {/* How to Play & Controls Modal */}
      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />

      {/* FAQ Modal */}
      <FaqModal
        isOpen={isFaqOpen}
        onClose={() => setIsFaqOpen(false)}
      />
    </div>
  );
}
