import React from 'react';
import { X, MessageCircleQuestion } from 'lucide-react';
import { audio } from '../utils/audio';

interface FaqModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FaqModal: React.FC<FaqModalProps> = ({ isOpen, onClose }) => {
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
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <MessageCircleQuestion size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100">Frequently Asked Questions</h2>
              <p className="text-xs text-slate-400">Combos, Session Replay, skins &amp; data saving</p>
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
        <div className="p-4 overflow-y-auto space-y-2.5 select-none">
          <details
            open
            className="group rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-300 open:bg-slate-950 transition-colors"
          >
            <summary className="font-semibold text-slate-100 cursor-pointer list-none flex items-center justify-between">
              <span>How does the Combo Multiplier work?</span>
              <span className="text-emerald-400 transition-transform group-open:rotate-180">▼</span>
            </summary>
            <p className="mt-2 text-slate-400 leading-relaxed">
              Each food eaten starts or extends a 4.5-second combo timer. Eating another regular or special food before the timer runs out raises your streak (Combo x2, x3, up to x8), stacking with Golden Star&apos;s 2x bonus!
            </p>
          </details>

          <details className="group rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-300 open:bg-slate-950 transition-colors">
            <summary className="font-semibold text-slate-100 cursor-pointer list-none flex items-center justify-between">
              <span>How does the Session Replay work?</span>
              <span className="text-emerald-400 transition-transform group-open:rotate-180">▼</span>
            </summary>
            <p className="mt-2 text-slate-400 leading-relaxed">
              Every move in your run is recorded automatically. When the game ends, click &ldquo;Watch Replay&rdquo; on the Game Over screen to play back your session with 1x/2x/4x speed controls and a timeline scrubber!
            </p>
          </details>

          <details className="group rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs text-slate-300 open:bg-slate-950 transition-colors">
            <summary className="font-semibold text-slate-100 cursor-pointer list-none flex items-center justify-between">
              <span>Are unlocked skins and run history saved?</span>
              <span className="text-emerald-400 transition-transform group-open:rotate-180">▼</span>
            </summary>
            <p className="mt-2 text-slate-400 leading-relaxed">
              Yes! All unlocked skins, coin balance, high score, run history chart data, and daily challenges are stored automatically in your browser&apos;s localStorage, and you can also sync your best score to the Global Leaderboard via Google Sign-In.
            </p>
          </details>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
