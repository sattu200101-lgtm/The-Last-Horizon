import React from 'react';
import { DifficultyMode } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  difficulty: DifficultyMode;
  onSelectDifficulty: (d: DifficultyMode) => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  difficulty,
  onSelectDifficulty,
  onStartNew,
  onContinue,
  onOpenSettings,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 bg-gradient-to-b from-black/55 via-black/15 to-black/75 pointer-events-auto">
      {/* Top quiet subtitle bar */}
      <div className="flex items-center justify-between text-xs tracking-[0.22em] text-amber-200/80 uppercase">
        <span>Nine Interconnected Realms · Open-World Action RPG</span>
        <button
          onClick={onOpenSettings}
          className="px-3 py-1.5 text-xs tracking-wider text-slate-200 border border-white/20 rounded hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Settings & Audio
        </button>
      </div>

      {/* Center-Left Hero Title Lockup over calm negative space */}
      <div className="max-w-2xl my-auto">
        <svg
          viewBox="0 0 640 165"
          className="w-full max-w-xl h-auto mb-5 drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)]"
          aria-label="The Last Horizon: Echoes of Destiny"
        >
          <defs>
            <linearGradient id="goldTitle" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          {/* Seven Guardian Crystals Crest */}
          <g transform="translate(26, 18)">
            <polygon points="18,0 26,12 18,24 10,12" fill="#34d399" opacity="0.9" />
            <polygon points="44,4 50,14 44,24 38,14" fill="#38bdf8" opacity="0.9" />
            <polygon points="70,4 76,14 70,24 64,14" fill="#22d3ee" opacity="0.9" />
            <polygon points="96,4 102,14 96,24 90,14" fill="#f59e0b" opacity="0.9" />
            <polygon points="122,4 128,14 122,24 116,14" fill="#c084fc" opacity="0.9" />
            <polygon points="148,4 154,14 148,24 142,14" fill="#fde047" opacity="0.9" />
            <polygon points="174,0 182,12 174,24 166,12" fill="#60a5fa" opacity="0.9" />
            <line x1="0" y1="30" x2="220" y2="30" stroke="#eab308" strokeOpacity="0.45" strokeWidth="1" />
          </g>
          <text
            x="24"
            y="96"
            fill="url(#goldTitle)"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="46"
            fontWeight="700"
            letterSpacing="4"
          >
            THE LAST HORIZON
          </text>
          <text
            x="26"
            y="138"
            fill="#e2e8f0"
            fontFamily="Cinzel, Georgia, serif"
            fontSize="22"
            fontWeight="600"
            letterSpacing="7"
          >
            ECHOES OF DESTINY
          </text>
        </svg>

        <p className="text-sm md:text-base text-slate-200/90 leading-relaxed max-w-xl mb-7">
          When the sky tears crimson above Greenhaven Valley, Arin awakens with an ancient Echo Mark upon his hand. Ride across nine living realms, gather seven Guardian Crystals, fight beside unforgettable companions, and uncover the truth behind your sister’s disappearance.
        </p>

        {/* Difficulty Selector */}
        <div className="mb-6">
          <div className="text-xs text-slate-300/80 mb-2">Experience Mode</div>
          <div className="inline-flex items-center gap-1 p-1 bg-black/65 border border-white/15 rounded-lg">
            {(
              [
                { id: 'story', label: 'Story Mode' },
                { id: 'explorer', label: 'Explorer' },
                { id: 'heroic', label: 'Heroic' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectDifficulty(opt.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  difficulty === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Action CTAs */}
        <div className="flex flex-wrap items-center gap-4">
          {hasSave && (
            <button
              onClick={onContinue}
              className="px-7 py-3.5 text-sm font-semibold tracking-wide bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Continue Journey
            </button>
          )}
          <button
            onClick={onStartNew}
            className={`px-7 py-3.5 text-sm font-semibold tracking-wide rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hasSave
                ? 'bg-[#121824]/90 hover:bg-[#1b2436] text-amber-100 border border-amber-300/35'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg'
            }`}
          >
            {hasSave ? 'Begin New Adventure' : 'Begin Adventure'}
          </button>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300/85 border-t border-white/10 pt-4">
        <span>
          WASD Move · Mouse Look · Left Click Attack · Right Click Bow/Echo · Space Jump · Shift Sprint · C Dodge · V Parry · H Mount · E Interact · M Map
        </span>
        <span className="text-amber-200/80">Press Enter or Click to Begin</span>
      </div>
    </div>
  );
};
