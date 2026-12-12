import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { Direction } from '../types/game';

interface MobileControlsProps {
  onDirectionChange: (dir: Direction) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({ onDirectionChange }) => {
  const handlePress = (dir: Direction, e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    onDirectionChange(dir);
  };

  return (
    <div className="w-full max-w-[280px] mx-auto select-none my-2">
      <div className="flex flex-col items-center gap-1.5">
        {/* UP */}
        <button
          type="button"
          onTouchStart={(e) => handlePress('UP', e)}
          onMouseDown={(e) => handlePress('UP', e)}
          className="w-16 h-14 bg-slate-800/90 active:bg-emerald-500 active:text-slate-950 border border-slate-700 active:border-emerald-400 text-slate-200 rounded-2xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          aria-label="Move Up"
        >
          <ArrowUp size={28} />
        </button>

        {/* LEFT - DOWN - RIGHT */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onTouchStart={(e) => handlePress('LEFT', e)}
            onMouseDown={(e) => handlePress('LEFT', e)}
            className="w-16 h-14 bg-slate-800/90 active:bg-emerald-500 active:text-slate-950 border border-slate-700 active:border-emerald-400 text-slate-200 rounded-2xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            aria-label="Move Left"
          >
            <ArrowLeft size={28} />
          </button>

          <button
            type="button"
            onTouchStart={(e) => handlePress('DOWN', e)}
            onMouseDown={(e) => handlePress('DOWN', e)}
            className="w-16 h-14 bg-slate-800/90 active:bg-emerald-500 active:text-slate-950 border border-slate-700 active:border-emerald-400 text-slate-200 rounded-2xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            aria-label="Move Down"
          >
            <ArrowDown size={28} />
          </button>

          <button
            type="button"
            onTouchStart={(e) => handlePress('RIGHT', e)}
            onMouseDown={(e) => handlePress('RIGHT', e)}
            className="w-16 h-14 bg-slate-800/90 active:bg-emerald-500 active:text-slate-950 border border-slate-700 active:border-emerald-400 text-slate-200 rounded-2xl flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            aria-label="Move Right"
          >
            <ArrowRight size={28} />
          </button>
        </div>
      </div>
    </div>
  );
};
