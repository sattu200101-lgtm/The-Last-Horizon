import React from 'react';
import { X, Save, RotateCcw } from 'lucide-react';
import { DifficultyMode, GameSettings, GraphicsPreset } from '../game/types';

interface PauseSettingsModalProps {
  isPlaying: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onSaveGame: () => void;
  onResume: () => void;
  onReturnToTitle: () => void;
}

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  isPlaying,
  settings,
  onUpdateSettings,
  onSaveGame,
  onResume,
  onReturnToTitle,
}) => {
  const set = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) => {
    onUpdateSettings({ ...settings, [k]: v });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
      <div className="w-full max-w-2xl bg-[#0c111b] border border-amber-300/25 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-display text-lg font-semibold text-amber-100">
            {isPlaying ? 'Pause & Settings' : 'Settings & Accessibility'}
          </h2>
          <button onClick={onResume} className="p-1.5 rounded hover:bg-white/10 text-slate-300 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Difficulty & Graphics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-2">Difficulty Mode</label>
              <div className="flex gap-1 p-1 bg-white/5 rounded-lg">
                {(['story', 'explorer', 'heroic'] as DifficultyMode[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => set('difficulty', d)}
                    className={`flex-1 py-1.5 rounded text-xs font-medium capitalize cursor-pointer ${
                      settings.difficulty === d ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-2">Graphics Quality</label>
              <div className="flex gap-1 p-1 bg-white/5 rounded-lg">
                {(['low', 'medium', 'high'] as GraphicsPreset[]).map((g) => (
                  <button
                    key={g}
                    onClick={() => set('graphics', g)}
                    className={`flex-1 py-1.5 rounded text-xs font-medium capitalize cursor-pointer ${
                      settings.graphics === g ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Orchestral Music</span>
                <span className="font-mono tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.musicVolume}
                onChange={(e) => set('musicVolume', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Sound Effects</span>
                <span className="font-mono tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.sfxVolume}
                onChange={(e) => set('sfxVolume', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>
          </div>

          {/* Accessibility & Assistance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
            {[
              { key: 'autoTarget', label: 'Auto-Target Nearest Enemy' },
              { key: 'showHints', label: 'Quest Guidance Hints' },
              { key: 'subtitles', label: 'Dialogue Subtitles' },
              { key: 'reducedShake', label: 'Reduced Camera Shake' },
            ].map((item) => {
              const k = item.key as keyof GameSettings;
              const val = Boolean(settings[k]);
              return (
                <button
                  key={item.key}
                  onClick={() => set(k, !val as never)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <span className={val ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                    {val ? 'On' : 'Off'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Controls Summary */}
          <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-amber-200 mb-1">Controls & Gamepad</div>
            <div>Movement: WASD / Arrow Keys · Jump: Space · Sprint: Shift · Dodge: C or Q</div>
            <div>Combat: Left Click / J (Sword Combo) · Right Click / K (Bow/Echo) · V (Block & Timed Parry)</div>
            <div>Skills: 1 (Solar Cleave) · 2 (Gale Heal) · 3 (Starfall Nova) · F (Lock-On)</div>
            <div>World: E (Interact) · H (Mount Breeze) · M (Map) · Tab (Inventory) · L (Journal) · P (Photo)</div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          {isPlaying ? (
            <>
              <div className="flex items-center gap-2">
                <button
                  onClick={onSaveGame}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Progress
                </button>
                <button
                  onClick={onReturnToTitle}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Title Screen
                </button>
              </div>
              <button
                onClick={onResume}
                className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Resume Adventure
              </button>
            </>
          ) : (
            <button
              onClick={onResume}
              className="ml-auto px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
