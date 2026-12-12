import React from 'react';
import { SpecialFood, ActivePowerUp } from '../types/game';
import { Clock, Sparkles, Shield, Zap } from 'lucide-react';

interface SpecialFoodBannerProps {
  specialFood: SpecialFood | null;
  activePowerUp: ActivePowerUp | null;
}

export const SpecialFoodBanner: React.FC<SpecialFoodBannerProps> = ({
  specialFood,
  activePowerUp,
}) => {
  if (!specialFood && !activePowerUp) {
    return (
      <div className="w-full max-w-[620px] mx-auto h-11 px-3 rounded-xl bg-slate-900/40 border border-slate-800/50 flex items-center justify-between text-xs text-slate-500 select-none">
        <span className="flex items-center gap-1.5">
          <Sparkles size={14} className="text-amber-500/70" />
          <span>Eat regular food to trigger <strong>Special Timed Foods</strong>!</span>
        </span>
        <span className="text-[11px] text-slate-600 hidden sm:inline">🌟 Bonus pts, coins & powers</span>
      </div>
    );
  }

  const secondsLeft = specialFood ? (specialFood.remainingMs / 1000).toFixed(1) : '0';
  const progressPercent = specialFood ? Math.max(0, Math.min(100, (specialFood.remainingMs / specialFood.durationMs) * 100)) : 0;
  const isUrgent = specialFood && specialFood.remainingMs < 3000;

  return (
    <div className="w-full max-w-[620px] mx-auto flex flex-col gap-1.5 select-none">
      {/* Active Special Food Timer Alert */}
      {specialFood && (
        <div
          className={`w-full rounded-xl p-2.5 border transition-all relative overflow-hidden shadow-lg ${
            isUrgent
              ? 'bg-rose-950/70 border-rose-500/80 animate-pulse shadow-rose-900/30'
              : 'bg-gradient-to-r from-amber-950/60 via-slate-900/90 to-amber-950/60 border-amber-500/60 shadow-amber-900/20'
          }`}
        >
          {/* Background timer progress bar */}
          <div
            className={`absolute bottom-0 left-0 top-0 opacity-20 transition-all duration-100 ease-linear ${
              isUrgent ? 'bg-rose-500' : 'bg-amber-400'
            }`}
            style={{ width: `${progressPercent}%` }}
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-2xl filter drop-shadow-md animate-bounce">{specialFood.emoji}</span>
              <div>
                <div className="flex items-center gap-1.5 font-bold text-sm text-amber-300">
                  <span>{specialFood.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                    +{specialFood.points} pts & +{specialFood.coins} coins
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 font-medium">
                  {specialFood.description}
                </div>
              </div>
            </div>

            {/* Countdown Clock */}
            <div className="flex flex-col items-end">
              <div
                className={`flex items-center gap-1 font-mono font-black text-sm sm:text-base px-2 py-0.5 rounded-lg border tabular-nums ${
                  isUrgent
                    ? 'bg-rose-600 text-white border-rose-400 animate-ping'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                }`}
              >
                <Clock size={14} className={isUrgent ? 'animate-spin' : ''} />
                <span>{secondsLeft}s</span>
              </div>
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold mt-0.5">
                {isUrgent ? 'Hurry! Expiring' : 'Special Timer'}
              </span>
            </div>
          </div>

          {/* Bottom thin progress bar line */}
          <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ease-linear rounded-full ${
                isUrgent ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-400 to-yellow-300'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Active Power-up Status Banner */}
      {activePowerUp && (
        <div className="w-full rounded-xl px-3 py-1.5 bg-indigo-950/80 border border-indigo-500/50 flex items-center justify-between text-xs shadow-md">
          <div className="flex items-center gap-2 text-indigo-200 font-medium">
            <span className="text-lg">{activePowerUp.emoji}</span>
            <span>
              <strong>{activePowerUp.name} Active:</strong>{' '}
              {activePowerUp.type === 'GHOST_MODE' && 'Pass safely through tail!'}
              {activePowerUp.type === 'DOUBLE_SCORE' && '2x Points on all eats!'}
              {activePowerUp.type === 'COIN_MAGNET' && 'Magnetized bonus coins!'}
              {activePowerUp.type === 'SLOW_MO' && 'Matrix Slow-Mo active!'}
            </span>
          </div>
          <div className="flex items-center gap-1 font-mono font-bold text-indigo-300 tabular-nums">
            {activePowerUp.type === 'GHOST_MODE' && <Shield size={13} className="text-cyan-400" />}
            {activePowerUp.type === 'DOUBLE_SCORE' && <Zap size={13} className="text-amber-400" />}
            <span>{(activePowerUp.remainingMs / 1000).toFixed(1)}s</span>
          </div>
        </div>
      )}
    </div>
  );
};
