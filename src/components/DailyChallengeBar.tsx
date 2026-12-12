import React from 'react';
import { DailyChallenge } from '../types/game';
import { Trophy, Gift, ArrowRight } from 'lucide-react';
import { audio } from '../utils/audio';

interface DailyChallengeBarProps {
  challenges: DailyChallenge[];
  onOpenModal: () => void;
}

export const DailyChallengeBar: React.FC<DailyChallengeBarProps> = ({
  challenges,
  onOpenModal,
}) => {
  const readyToClaimCount = challenges.filter((c) => c.completed && !c.claimed).length;

  return (
    <div
      onClick={() => {
        audio.playClick();
        onOpenModal();
      }}
      className={`w-full max-w-[620px] mx-auto rounded-xl px-3 py-2 border transition-all cursor-pointer select-none flex items-center justify-between gap-2 shadow-md ${
        readyToClaimCount > 0
          ? 'bg-gradient-to-r from-amber-950/70 via-slate-900/90 to-amber-950/70 border-amber-500/70 hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-850/80'
      }`}
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-sm ${
            readyToClaimCount > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {readyToClaimCount > 0 ? <Gift size={16} className="animate-bounce" /> : <Trophy size={16} />}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3 overflow-hidden">
          <span className="text-xs font-bold text-slate-200 shrink-0 flex items-center gap-1.5">
            Daily Challenges
            {readyToClaimCount > 0 && (
              <span className="text-[10px] font-black px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 animate-pulse">
                {readyToClaimCount} READY
              </span>
            )}
          </span>

          {/* Mini summary badges for challenges */}
          <div className="flex items-center gap-2 text-[11px] text-slate-400 truncate">
            {challenges.map((c) => {
              const done = c.completed;
              return (
                <span
                  key={c.id}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${
                    done
                      ? 'bg-emerald-500/10 text-emerald-300 font-semibold border border-emerald-500/30'
                      : 'bg-slate-800/80 text-slate-300'
                  }`}
                >
                  <span>{c.icon}</span>
                  <span className="tabular-nums">
                    {Math.min(c.currentProgress, c.target)}/{c.target}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 text-xs font-bold text-amber-400 shrink-0">
        <span className="hidden sm:inline">
          {readyToClaimCount > 0 ? 'Claim Rewards' : 'View Quests'}
        </span>
        <ArrowRight size={14} />
      </div>
    </div>
  );
};
