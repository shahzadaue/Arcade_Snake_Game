import React from 'react';
import { User } from 'firebase/auth';
import { X, Trophy } from 'lucide-react';
import { GlobalLeaderboardEntry, LeaderboardScope, PastRunSummary } from '../types/game';
import { LeaderboardPanel } from './LeaderboardPanel';
import { audio } from '../utils/audio';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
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
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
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
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => {
        audio.playClick();
        onClose();
      }}
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Trophy size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100">High Scores &amp; Leaderboard</h2>
              <p className="text-xs text-slate-400">
                Switch between your local device bests &amp; worldwide Top 10 rankings
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto">
          <LeaderboardPanel
            embedded
            scope={scope}
            onScopeChange={onScopeChange}
            localHighScore={localHighScore}
            runHistory={runHistory}
            globalEntries={globalEntries}
            globalLoading={globalLoading}
            globalError={globalError}
            currentUser={currentUser}
            isSubmitting={isSubmitting}
            syncMessage={syncMessage}
            onSignIn={onSignIn}
            onSignOut={onSignOut}
            onSyncScore={onSyncScore}
          />
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
