import React from 'react';
import { Skin } from '../types/game';
import { X, Check, Lock } from 'lucide-react';
import { audio } from '../utils/audio';

interface SkinsModalProps {
  isOpen: boolean;
  skins: Skin[];
  selectedSkinId: string;
  coins: number;
  onClose: () => void;
  onSelectSkin: (id: string) => void;
  onBuySkin: (skin: Skin) => void;
}

export const SkinsModal: React.FC<SkinsModalProps> = ({
  isOpen,
  skins,
  selectedSkinId,
  coins,
  onClose,
  onSelectSkin,
  onBuySkin,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐍</span>
            <div>
              <h2 className="text-lg font-bold text-slate-100">Snake Skins Shop</h2>
              <p className="text-xs text-slate-400">Unlock custom arcade skins with collected coins</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-sm">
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

        {/* Skins Grid */}
        <div className="p-4 overflow-y-auto space-y-3">
          {skins.map((skin) => {
            const isEquipped = skin.id === selectedSkinId;
            const canAfford = coins >= skin.price;

            return (
              <div
                key={skin.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  isEquipped
                    ? 'bg-emerald-950/40 border-emerald-500/80 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : skin.unlocked
                    ? 'bg-slate-800/60 border-slate-700/80 hover:border-slate-600'
                    : 'bg-slate-950/40 border-slate-800/80 opacity-80'
                }`}
              >
                {/* Visual Preview */}
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center border shadow-inner relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${skin.headColor}, ${skin.bodyColor})`,
                      borderColor: skin.accentColor,
                    }}
                  >
                    {/* Snake head eyes representation */}
                    <div className="flex gap-1.5 items-center">
                      <div className="w-2 h-2 rounded-full bg-white shadow-sm flex items-center justify-center">
                        <div className="w-1 h-1 rounded-full bg-black" />
                      </div>
                      <div className="w-2 h-2 rounded-full bg-white shadow-sm flex items-center justify-center">
                        <div className="w-1 h-1 rounded-full bg-black" />
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-100">{skin.name}</h3>
                      {isEquipped && (
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 leading-tight mt-0.5">{skin.description}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-slate-500 capitalize">Pattern: {skin.pattern}</span>
                      <span className="text-[10px] text-slate-500">•</span>
                      <span className="text-[10px] flex items-center gap-1 text-slate-400">
                        Trail: <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: skin.trailColor }} />
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="ml-3 shrink-0">
                  {skin.unlocked ? (
                    <button
                      onClick={() => {
                        audio.playClick();
                        onSelectSkin(skin.id);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        isEquipped
                          ? 'bg-emerald-500 text-slate-950 shadow-md cursor-default'
                          : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check size={14} /> Equipped
                        </>
                      ) : (
                        'Equip'
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        if (canAfford) {
                          onBuySkin(skin);
                        }
                      }}
                      disabled={!canAfford}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md animate-pulse cursor-pointer'
                          : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <Lock size={12} />
                      <span>{skin.price} Coins</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40 text-center text-xs text-slate-400">
          Eat timed foods & pick up coins on the board to unlock all skins!
        </div>
      </div>
    </div>
  );
};
