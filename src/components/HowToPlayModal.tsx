import React from 'react';
import { X, HelpCircle, Trophy } from 'lucide-react';
import { audio } from '../utils/audio';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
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
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <HelpCircle size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100">How to Play &amp; Win Daily Quests</h2>
              <p className="text-xs text-slate-400">Tips, combos, and keyboard/touch controls</p>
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
        <div className="p-4 overflow-y-auto space-y-4 text-slate-300 text-xs sm:text-sm">
          <p className="text-slate-300 leading-relaxed bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            Control the snake and eat food rapidly within 4.5s to chain{' '}
            <strong className="text-rose-300">Combo xN Streaks</strong> up to 8x! Complete{' '}
            <strong className="text-amber-300">Daily Challenges</strong> for bonus coins, inspect your{' '}
            <strong className="text-emerald-300">Game Status Chart</strong>, and watch an instant{' '}
            <strong className="text-cyan-300">Session Replay</strong> from the Game Over screen.
          </p>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5">
            <h3 className="font-bold text-slate-200 mb-2.5 flex items-center gap-1.5 text-sm">
              <Trophy size={15} className="text-amber-400" /> Controls &amp; Shortcuts
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300 text-xs">
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                ⬆️ <strong>Arrow Up / W</strong> — Move Up
              </li>
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                ⬇️ <strong>Arrow Down / S</strong> — Move Down
              </li>
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                ⬅️ <strong>Arrow Left / A</strong> — Move Left
              </li>
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                ➡️ <strong>Arrow Right / D</strong> — Move Right
              </li>
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                ⏸ <strong>Space / P</strong> — Pause / Resume
              </li>
              <li className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                📱 <strong>Mobile</strong> — D-Pad or Swipe
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={() => {
              audio.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
