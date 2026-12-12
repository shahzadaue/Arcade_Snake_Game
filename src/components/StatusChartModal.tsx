import React from 'react';
import { X, Activity } from 'lucide-react';
import { StatusChartPoint, PastRunSummary, SessionStats } from '../types/game';
import { GameStatusChart } from './GameStatusChart';
import { audio } from '../utils/audio';

interface StatusChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  chartPoints: StatusChartPoint[];
  runHistory: PastRunSummary[];
  highScore: number;
  sessionStats: SessionStats;
  currentCombo: number;
  onClearHistory: () => void;
}

export const StatusChartModal: React.FC<StatusChartModalProps> = ({
  isOpen,
  onClose,
  chartPoints,
  runHistory,
  highScore,
  sessionStats,
  currentCombo,
  onClearHistory,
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
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Activity size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100">Game Status &amp; Run Chart</h2>
              <p className="text-xs text-slate-400">
                Live session telemetry curve &amp; historical run comparison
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
          <GameStatusChart
            embedded
            chartPoints={chartPoints}
            runHistory={runHistory}
            highScore={highScore}
            sessionStats={sessionStats}
            currentCombo={currentCombo}
            onClearHistory={onClearHistory}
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
            className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
