import React from 'react';
import { Volume2, VolumeX, Music, Maximize2, Minimize2, Shield, Flame, Zap, Settings, Globe, Laptop } from 'lucide-react';
import { ComboState, Difficulty, LeaderboardScope } from '../types/game';

interface GameHUDProps {
  score: number;
  highScore: number;
  globalHighScore: number;
  leaderboardScope: LeaderboardScope;
  coins: number;
  level: number;
  multiplier: number;
  combo: ComboState;
  difficulty: Difficulty;
  soundEnabled: boolean;
  musicEnabled: boolean;
  isFullscreen: boolean;
  passThroughWalls: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleFullscreen: () => void;
  onToggleWalls: () => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onToggleLeaderboardScope: (scope: LeaderboardScope) => void;
  onOpenSettings: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  score,
  highScore,
  globalHighScore,
  leaderboardScope,
  coins,
  level,
  multiplier,
  combo,
  difficulty,
  soundEnabled,
  musicEnabled,
  isFullscreen,
  passThroughWalls,
  onToggleSound,
  onToggleMusic,
  onToggleFullscreen,
  onToggleWalls,
  onSelectDifficulty,
  onToggleLeaderboardScope,
  onOpenSettings,
}) => {
  const comboPercent =
    combo.maxMs > 0 ? Math.max(0, Math.min(100, (combo.remainingMs / combo.maxMs) * 100)) : 0;
  const isComboActive = combo.multiplier >= 2 && combo.remainingMs > 0;
  const isComboPrimed = combo.count === 1 && combo.remainingMs > 0;
  const totalMultiplier = multiplier * combo.multiplier;
  const displayedHighScore = leaderboardScope === 'GLOBAL' ? globalHighScore : highScore;

  const comboTierStyle =
    combo.multiplier >= 5
      ? 'from-rose-950/90 via-amber-950/80 to-rose-950/90 border-rose-400/80 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
      : combo.multiplier >= 3
      ? 'from-amber-950/90 via-orange-950/80 to-amber-950/90 border-amber-400/80 text-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.3)]'
      : 'from-emerald-950/80 via-slate-900/90 to-emerald-950/80 border-emerald-400/60 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.2)]';

  return (
    <div className="w-full max-w-[620px] mx-auto flex flex-col gap-3">
      {/* Game Header */}
      <header className="flex items-center justify-between px-2 pt-1">
        <div className="flex items-center gap-3">
          <div className="text-3xl filter drop-shadow-md select-none animate-pulse">🐍</div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-wider text-emerald-400 drop-shadow-[0_2px_10px_rgba(16,185,129,0.4)] flex items-center gap-2">
              Snake Game
              <span className="text-xs uppercase tracking-widest font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Arcade
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">Classic Arcade with Timed Special Foods</p>
          </div>
        </div>

        {/* Audio, Settings and Display Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onOpenSettings}
            type="button"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-emerald-300 transition-all cursor-pointer"
            title="Game & Sound Theme Settings"
          >
            <Settings size={18} />
          </button>

          <button
            onClick={onToggleSound}
            type="button"
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
              soundEnabled
                ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40 hover:bg-slate-700 shadow-sm'
                : 'bg-slate-800/60 text-slate-500 border border-slate-700 hover:text-slate-400'
            }`}
            title={soundEnabled ? 'Mute Sound Effects' : 'Enable Sound Effects'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <button
            onClick={onToggleMusic}
            type="button"
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all ${
              musicEnabled
                ? 'bg-indigo-900/60 text-indigo-300 border border-indigo-500/50 hover:bg-indigo-800/70 shadow-[0_0_12px_rgba(99,102,241,0.3)] animate-pulse'
                : 'bg-slate-800/60 text-slate-500 border border-slate-700 hover:text-slate-400'
            }`}
            title={musicEnabled ? 'Stop Arcade Music' : 'Play Arcade Music'}
          >
            <Music size={18} />
          </button>

          <button
            onClick={onToggleFullscreen}
            type="button"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center bg-slate-800/80 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-white transition-all"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      {/* Mode & Difficulty Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
        {/* Difficulty pills */}
        <div className="flex items-center gap-1">
          <span className="text-slate-400 font-medium mr-1 hidden sm:inline">Speed:</span>
          {(['EASY', 'NORMAL', 'HARD', 'EXPERT'] as Difficulty[]).map((d) => (
            <button
              key={d}
              onClick={() => onSelectDifficulty(d)}
              className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                difficulty === d
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                  : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              {d === 'EASY' && '🌱 Slow'}
              {d === 'NORMAL' && '⚡ Normal'}
              {d === 'HARD' && '🔥 Fast'}
              {d === 'EXPERT' && '💀 Insane'}
            </button>
          ))}
        </div>

        {/* Walls Mode switch */}
        <button
          onClick={onToggleWalls}
          type="button"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium transition-all cursor-pointer ${
            passThroughWalls
              ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/50'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/50'
          }`}
          title="Toggle whether snake wraps through boundaries or crashes"
        >
          {passThroughWalls ? <Shield size={13} /> : <Flame size={13} />}
          <span>{passThroughWalls ? 'Wrap Boundaries' : 'Solid Walls'}</span>
        </button>
      </div>

      {/* Main HUD Stats */}
      <section className="grid grid-cols-4 gap-2 sm:gap-3 select-none">
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-2.5 sm:p-3 text-center shadow-lg relative overflow-hidden">
          <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">Score</div>
          <div className="text-lg sm:text-2xl font-black text-emerald-400 tabular-nums drop-shadow-sm mt-0.5">
            {score}
          </div>
          {totalMultiplier > 1 && (
            <div className="absolute top-1 right-1.5 bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.2 rounded-full flex items-center gap-0.5 animate-bounce tabular-nums">
              <Zap size={9} /> {totalMultiplier}x
            </div>
          )}
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5 text-center shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-center gap-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>{leaderboardScope === 'GLOBAL' ? 'Global Best' : 'Local Best'}</span>
          </div>
          <div
            className={`text-lg sm:text-2xl font-black tabular-nums drop-shadow-sm ${
              leaderboardScope === 'GLOBAL' ? 'text-cyan-400' : 'text-amber-400'
            }`}
          >
            {displayedHighScore}
          </div>
          <div className="inline-flex mx-auto items-center bg-slate-950/90 rounded-lg p-0.5 border border-slate-800 mt-0.5">
            <button
              type="button"
              onClick={() => onToggleLeaderboardScope('LOCAL')}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 transition-all cursor-pointer ${
                leaderboardScope === 'LOCAL'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Show Local High Score"
            >
              <Laptop size={9} />
              <span>Local</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLeaderboardScope('GLOBAL')}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 transition-all cursor-pointer ${
                leaderboardScope === 'GLOBAL'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Show Global High Score"
            >
              <Globe size={9} />
              <span>Global</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-2.5 sm:p-3 text-center shadow-lg">
          <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">Coins</div>
          <div className="text-lg sm:text-2xl font-black text-yellow-400 tabular-nums drop-shadow-sm mt-0.5 flex items-center justify-center gap-1">
            <span>🪙</span>
            <span>{coins}</span>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-2.5 sm:p-3 text-center shadow-lg relative overflow-hidden">
          <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">Level</div>
          <div className="text-lg sm:text-2xl font-black text-cyan-400 tabular-nums drop-shadow-sm mt-0.5">
            {level}
          </div>
          <div className="text-[9px] font-bold text-cyan-300/80 mt-0.5 truncate">
            {level === 1 ? '1.0x Speed' : `+${Math.round((Math.pow(1 / 0.925, level - 1) - 1) * 100)}% Speed`}
          </div>
        </div>
      </section>

      {/* Combo Multiplier Streak Indicator */}
      {(isComboActive || isComboPrimed) && (
        <div
          className={`w-full rounded-xl px-3 py-2 border bg-gradient-to-r transition-all select-none ${
            isComboActive
              ? comboTierStyle
              : 'from-slate-900/90 to-slate-800/80 border-slate-700 text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className={`text-base ${isComboActive ? 'animate-bounce' : ''}`}>
                {combo.multiplier >= 5 ? '💥' : combo.multiplier >= 3 ? '🔥' : '⚡'}
              </span>
              {isComboActive ? (
                <div className="flex items-center gap-2">
                  <span className="font-black tracking-wide text-sm tabular-nums">
                    Combo x{combo.multiplier}
                  </span>
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-black/30 border border-white/15">
                    {combo.count} Streak!
                  </span>
                </div>
              ) : (
                <span className="font-semibold text-slate-300">
                  Streak Primed — Eat another food quickly for <strong className="text-emerald-400">Combo x2</strong>!
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono font-bold text-xs tabular-nums">
                {(combo.remainingMs / 1000).toFixed(1)}s
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-black/40 mt-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-75 ease-linear ${
                combo.multiplier >= 5
                  ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                  : combo.multiplier >= 3
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                  : 'bg-gradient-to-r from-emerald-400 to-cyan-400'
              }`}
              style={{ width: `${comboPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
