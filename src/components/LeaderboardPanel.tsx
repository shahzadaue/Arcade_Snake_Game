import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { GlobalLeaderboardEntry, LeaderboardScope, PastRunSummary } from '../types/game';
import { Trophy, Globe, Laptop, LogIn, LogOut, UploadCloud, RefreshCw, Flame } from 'lucide-react';
import { audio } from '../utils/audio';

interface LeaderboardPanelProps {
  scope: LeaderboardScope;
  onScopeChange: (scope: LeaderboardScope) => void;
  localHighScore: number;
  runHistory: PastRunSummary[];
  globalEntries: GlobalLeaderboardEntry[];
  globalLoading: boolean;
  globalError: string | null;
  currentUser: User | null;
  isSubmitting: boolean;
  syncMessage: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncScore: (customName?: string) => void;
  embedded?: boolean;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  scope,
  onScopeChange,
  localHighScore,
  runHistory,
  globalEntries,
  globalLoading,
  globalError,
  currentUser,
  isSubmitting,
  syncMessage,
  onSignIn,
  onSignOut,
  onSyncScore,
  embedded = false,
}) => {
  const [customName, setCustomName] = useState<string>('');

  const topLocalRuns = [...runHistory]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  return (
    <section
      className={
        embedded
          ? 'w-full select-none'
          : 'w-full max-w-[620px] mx-auto p-4 rounded-2xl bg-slate-900/75 border border-slate-800/90 shadow-lg select-none'
      }
    >
      {/* Header & Local/Global Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
            <Trophy size={17} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 tracking-wide flex items-center gap-2">
              {scope === 'GLOBAL' ? 'Global Top 10 Leaderboard' : 'Local High Scores'}
              {scope === 'GLOBAL' && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Live
                </span>
              )}
            </h2>
            <p className="text-[11px] text-slate-400">
              {scope === 'GLOBAL'
                ? 'Worldwide top scores powered by Firebase Firestore'
                : 'Your personal high scores saved on this device'}
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onScopeChange('LOCAL');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              scope === 'LOCAL'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Laptop size={12} />
            <span>Local</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onScopeChange('GLOBAL');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              scope === 'GLOBAL'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe size={12} />
            <span>Global</span>
          </button>
        </div>
      </div>

      {/* GLOBAL LEADERBOARD VIEW */}
      {scope === 'GLOBAL' ? (
        <div className="space-y-3">
          {/* Player Auth / Sync Bar */}
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
            {currentUser ? (
              <>
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <input
                    type="text"
                    maxLength={24}
                    placeholder={currentUser.displayName || 'Arcade Nickname'}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-36 sm:w-44 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      audio.playClick();
                      onSyncScore(customName.trim() || undefined);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? <RefreshCw size={12} className="animate-spin" /> : <UploadCloud size={13} />}
                    <span>Post Best ({localHighScore})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onSignOut();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  title="Sign out"
                >
                  <LogOut size={12} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  Sign in with Google to submit your <strong className="text-amber-400">{localHighScore}</strong> high score worldwide!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onSignIn();
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white text-slate-950 font-black text-xs flex items-center gap-1.5 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer shadow-sm"
                >
                  <LogIn size={13} />
                  <span>Sign In with Google</span>
                </button>
              </div>
            )}
          </div>

          {syncMessage && (
            <div className="text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-lg px-3 py-1.5">
              {syncMessage}
            </div>
          )}

          {globalError && (
            <div className="text-[11px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-3 py-1.5">
              {globalError}
            </div>
          )}

          {/* Top 10 List */}
          {globalLoading ? (
            <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw size={14} className="animate-spin text-cyan-400" />
              <span>Fetching worldwide top 10 scores...</span>
            </div>
          ) : globalEntries.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/70">
              No global scores yet. Sign in and be the #1 Snake Champion!
            </div>
          ) : (
            <div className="space-y-1.5">
              {globalEntries.map((entry, idx) => {
                const isMe = currentUser?.uid === entry.uid;
                const rankBadge =
                  idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <div
                    key={entry.uid}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all ${
                      isMe
                        ? 'bg-cyan-950/40 border-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                        : idx === 0
                        ? 'bg-amber-950/25 border-amber-500/40'
                        : 'bg-slate-950/60 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 text-center font-black text-sm shrink-0">
                        {rankBadge}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-bold text-slate-100 truncate">
                          <span className="truncate">{entry.playerName}</span>
                          {isMe && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-cyan-500 text-slate-950 shrink-0">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-2">
                          <span>Lv.{entry.level}</span>
                          <span>•</span>
                          <span className="flex items-center gap-0.5 text-amber-300/90">
                            <Flame size={10} /> x{entry.maxCombo}
                          </span>
                          <span>•</span>
                          <span className="uppercase">{entry.difficulty}</span>
                        </div>
                      </div>
                    </div>

                    <div className="font-black text-sm sm:text-base text-emerald-400 tabular-nums shrink-0 ml-2">
                      {entry.score}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* LOCAL LEADERBOARD VIEW */
        <div className="space-y-2">
          <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/35 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-amber-300">
                Device Personal Best
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Stored locally in your browser
              </div>
            </div>
            <div className="text-2xl font-black text-amber-400 tabular-nums">
              {localHighScore}
            </div>
          </div>

          {topLocalRuns.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800/70">
              Complete a game run to populate your local top 10 leaderboard!
            </div>
          ) : (
            <div className="space-y-1.5">
              {topLocalRuns.map((run, idx) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 text-center font-black text-slate-400 tabular-nums">
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                    </span>
                    <div>
                      <div className="font-bold text-slate-200">
                        Level {run.level} · Length {run.length}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Max Combo x{run.maxCombo} · 🌟 {run.specialFoods} Specials · {run.durationSec}s
                      </div>
                    </div>
                  </div>
                  <div className="font-black text-sm text-emerald-400 tabular-nums">
                    {run.score}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
