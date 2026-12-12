import React from 'react';
import { Difficulty, SoundTheme } from '../types/game';
import { SOUND_THEMES, audio } from '../utils/audio';
import { X, Volume2, VolumeX, Music, Check, Play, Settings, Shield, Flame } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  soundTheme: SoundTheme;
  soundEnabled: boolean;
  musicEnabled: boolean;
  difficulty: Difficulty;
  passThroughWalls: boolean;
  onClose: () => void;
  onSelectSoundTheme: (theme: SoundTheme) => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onToggleWalls: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  soundTheme,
  soundEnabled,
  musicEnabled,
  difficulty,
  passThroughWalls,
  onClose,
  onSelectSoundTheme,
  onToggleSound,
  onToggleMusic,
  onSelectDifficulty,
  onToggleWalls,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Settings size={18} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-100">Game Settings</h2>
              <p className="text-xs text-slate-400">Customize sound effect packs & gameplay rules</p>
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
        <div className="p-4 overflow-y-auto space-y-5">
          {/* Audio Toggles */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleSound}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                soundEnabled
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                <span>Sound Effects</span>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black/30">
                {soundEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                musicEnabled
                  ? 'bg-indigo-950/50 border-indigo-500/50 text-indigo-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                <Music size={16} />
                <span>Arcade BGM</span>
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black/30">
                {musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Sound Theme Selection Menu */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Sound Theme Pack
              </h3>
              <span className="text-[11px] text-slate-400">Food & collision SFX</span>
            </div>

            <div className="space-y-2">
              {SOUND_THEMES.map((item) => {
                const isSelected = soundTheme === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectSoundTheme(item.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-950/45 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                        : 'bg-slate-950/55 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-center text-xl shrink-0">
                        {item.emoji}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-100">{item.name}</span>
                          {isSelected && (
                            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-0.5">
                              <Check size={10} /> Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSoundTheme(item.id);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer"
                      title={`Preview ${item.name} sound`}
                    >
                      <Play size={11} />
                      <span>Test</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gameplay Rules Quick Settings */}
          <div className="pt-2 border-t border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Gameplay Mode
            </h3>

            <div className="grid grid-cols-4 gap-1.5">
              {(['EASY', 'NORMAL', 'HARD', 'EXPERT'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onSelectDifficulty(d);
                  }}
                  className={`py-2 px-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                    difficulty === d
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                >
                  {d === 'EASY' && '🌱 Slow'}
                  {d === 'NORMAL' && '⚡ Normal'}
                  {d === 'HARD' && '🔥 Fast'}
                  {d === 'EXPERT' && '💀 Insane'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                audio.playClick();
                onToggleWalls();
              }}
              className={`w-full p-3 rounded-xl border flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                passThroughWalls
                  ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
            >
              <span className="flex items-center gap-2">
                {passThroughWalls ? <Shield size={15} /> : <Flame size={15} />}
                <span>{passThroughWalls ? 'Wrap Boundaries (Pass Through Edges)' : 'Solid Walls (Classic Border Crash)'}</span>
              </span>
              <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-black/30">Switch</span>
            </button>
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
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
