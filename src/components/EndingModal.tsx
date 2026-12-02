import React from 'react';
import { ENDINGS } from '../game/storyData';
import { EndingId } from '../game/types';

interface EndingModalProps {
  endingId: EndingId;
  crystalsCount: number;
  playTimeSeconds: number;
  onContinueExploring: () => void;
  onReturnToTitle: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  endingId,
  crystalsCount,
  playTimeSeconds,
  onContinueExploring,
  onReturnToTitle,
}) => {
  const ending = ENDINGS[endingId];
  const mins = Math.floor(playTimeSeconds / 60);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6">
      <div className="w-full max-w-2xl bg-[#0c101a] border border-amber-300/35 rounded-2xl p-8 text-center shadow-2xl">
        <div className="text-xs tracking-[0.2em] uppercase mb-2" style={{ color: ending.accentHex }}>
          {ending.subtitle}
        </div>
        <h2 className="font-display text-3xl font-bold text-white mb-5">{ending.title}</h2>

        <p className="text-sm md:text-base text-slate-200 leading-relaxed mb-6">{ending.epilogue}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-7">
          <div className="p-4 rounded-lg bg-white/5 border border-white/10">
            <div className="text-xs font-semibold text-amber-200 mb-1">Fate of Lyra</div>
            <p className="text-xs text-slate-300 leading-relaxed">{ending.fateOfLyra}</p>
          </div>
          <div className="p-4 rounded-lg bg-white/5 border border-white/10">
            <div className="text-xs font-semibold text-amber-200 mb-1">Fate of the Nine Realms</div>
            <p className="text-xs text-slate-300 leading-relaxed">{ending.fateOfWorld}</p>
          </div>
        </div>

        <div className="text-xs font-mono tabular-nums text-slate-400 mb-6">
          Guardian Crystals Recovered: {crystalsCount}/7 · Journey Time: {mins}m
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onContinueExploring}
            className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            Continue Free Exploration
          </button>
          <button
            onClick={onReturnToTitle}
            className="px-6 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium cursor-pointer"
          >
            Return to Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
