import React, { useState, useEffect } from 'react';
import { DailyChallenge } from '../types/game';
import { getTimeUntilMidnight } from '../utils/challenges';
import { audio } from '../utils/audio';
import { X, Trophy, CheckCircle2, Gift, Clock, Sparkles } from 'lucide-react';

interface DailyChallengesModalProps {
  isOpen: boolean;
  challenges: DailyChallenge[];
  coins: number;
  onClose: () => void;
  onClaim: (challengeId: string) => void;
  onClaimAll: () => void;
}

export const DailyChallengesModal: React.FC<DailyChallengesModalProps> = ({
  isOpen,
  challenges,
  coins,
  onClose,
  onClaim,
  onClaimAll,
}) => {
  const [timeLeft, setTimeLeft] = useState(getTimeUntilMidnight());

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setTimeLeft(getTimeUntilMidnight());
    }, 30000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const claimableCount = challenges.filter((c) => c.completed && !c.claimed).length;
  const totalClaimableCoins = challenges
    .filter((c) => c.completed && !c.claimed)
    .reduce((sum, c) => sum + c.rewardCoins, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl filter drop-shadow">📅</span>
            <div>
              <h2 className="text-lg font-black text-slate-100 flex items-center gap-2">
                Daily Challenges
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Today&apos;s Quests
                </span>
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                <Clock size={12} className="text-cyan-400" />
                <span>
                  Resets in <strong className="text-cyan-300">{timeLeft.hours}h {timeLeft.minutes}m</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-xs sm:text-sm">
              <span>🪙</span>
              <span className="tabular-nums">{coins}</span>
            </div>
            <button
              onClick={() => {
                audio.playClick();
                onClose();
              }}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Claim All Banner if multiple rewards available */}
        {claimableCount > 1 && (
          <div className="bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 px-4 py-2.5 border-b border-amber-500/40 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Gift size={16} className="text-amber-400 animate-bounce" />
              <span>{claimableCount} rewards ready to collect!</span>
            </div>
            <button
              onClick={() => {
                audio.playSpecialEat();
                onClaimAll();
              }}
              className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
            >
              <Sparkles size={13} />
              <span>Claim All (+{totalClaimableCoins} 🪙)</span>
            </button>
          </div>
        )}

        {/* Challenges List */}
        <div className="p-4 overflow-y-auto space-y-3">
          {challenges.map((challenge) => {
            const isReadyToClaim = challenge.completed && !challenge.claimed;
            const progressRatio = Math.min(1, challenge.currentProgress / challenge.target);
            const progressPercent = Math.round(progressRatio * 100);

            return (
              <div
                key={challenge.id}
                className={`p-3.5 rounded-xl border transition-all relative overflow-hidden ${
                  challenge.claimed
                    ? 'bg-slate-950/50 border-slate-800/80 opacity-60'
                    : isReadyToClaim
                    ? 'bg-amber-950/30 border-amber-500/80 shadow-[0_0_15px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/40'
                    : 'bg-slate-850/60 border-slate-700/80 hover:border-slate-600'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  {/* Left: Icon and info */}
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 border ${
                        isReadyToClaim
                          ? 'bg-amber-500/20 border-amber-400/50 shadow-inner'
                          : 'bg-slate-800 border-slate-700'
                      }`}
                    >
                      {challenge.icon}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-slate-100">{challenge.title}</h3>
                        {challenge.claimed ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-0.5">
                            <CheckCircle2 size={11} /> Claimed
                          </span>
                        ) : isReadyToClaim ? (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 animate-pulse">
                            Done!
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            In Single Run
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {challenge.description}
                      </p>

                      {/* Progress readout */}
                      <div className="flex items-center gap-2 mt-2">
                        <div className="w-36 sm:w-44 bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700/60">
                          <div
                            className={`h-full transition-all duration-300 rounded-full ${
                              isReadyToClaim || challenge.claimed
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                : 'bg-gradient-to-r from-amber-500 to-yellow-400'
                            }`}
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums font-semibold">
                          {Math.min(challenge.currentProgress, challenge.target)} / {challenge.target}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Claim or Reward Badge */}
                  <div className="shrink-0 flex flex-col items-end">
                    {isReadyToClaim ? (
                      <button
                        onClick={() => {
                          audio.playSpecialEat();
                          onClaim(challenge.id);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 text-slate-950 font-black text-xs shadow-[0_0_12px_rgba(245,158,11,0.4)] hover:brightness-110 active:scale-95 transition-all flex items-center gap-1 cursor-pointer animate-bounce"
                      >
                        <Gift size={14} />
                        <span>CLAIM +{challenge.rewardCoins} 🪙</span>
                      </button>
                    ) : challenge.claimed ? (
                      <div className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-500 text-xs font-semibold flex items-center gap-1">
                        <CheckCircle2 size={13} className="text-emerald-500" />
                        <span>+{challenge.rewardCoins} 🪙</span>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1">
                        <span>🪙</span>
                        <span>+{challenge.rewardCoins}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 text-center text-xs text-slate-400 flex items-center justify-center gap-1.5">
          <Trophy size={14} className="text-amber-400" />
          <span>Complete all targets in a single run to earn massive bonus coins for the Skin Shop!</span>
        </div>
      </div>
    </div>
  );
};
