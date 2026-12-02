import React from 'react';
import {
  BookOpen,
  Camera,
  Compass,
  Map as MapIcon,
  Pause,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Backpack,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenInventory: () => void;
  onOpenMap: () => void;
  onOpenJournal: () => void;
  onOpenPause: () => void;
  onTakePhoto: () => void;
  onTriggerSkill: (idx: 0 | 1 | 2) => void;
  onToggleMount: () => void;
  onUseElixir: () => void;
  elixirCount: number;
  onInteract: () => void;
  toast: { msg: string; tone: string } | null;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  onToggleMute,
  onOpenInventory,
  onOpenMap,
  onOpenJournal,
  onOpenPause,
  onTakePhoto,
  onTriggerSkill,
  onToggleMount,
  onUseElixir,
  elixirCount,
  onInteract,
  toast,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const echoPct = Math.max(0, Math.min(100, (hud.echoEnergy / Math.max(1, hud.maxEchoEnergy)) * 100));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Vitals & Region */}
        <div className="w-64 bg-[#0b1018]/85 border border-white/10 rounded-lg p-3 pointer-events-auto">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="font-display text-sm font-semibold text-amber-100 tracking-wide truncate">
              Arin · Lv {hud.level}
            </span>
            <span className="text-xs font-mono tabular-nums text-amber-300">
              {hud.crystalsCount}/7 Crystals
            </span>
          </div>

          {/* HP */}
          <div className="mb-1.5">
            <div className="flex justify-between text-[11px] text-slate-300 mb-0.5">
              <span>Health</span>
              <span className="font-mono tabular-nums">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-[width] duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Stamina & Echo */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-100"
                  style={{ width: `${stamPct}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400">Stamina</span>
            </div>
            <div>
              <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-[width] duration-100"
                  style={{ width: `${echoPct}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400">Echo Energy</span>
            </div>
          </div>

          <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className="truncate">{hud.regionName}</span>
            {hud.activeCompanionName && (
              <span className="text-amber-300/90 shrink-0 ml-2">+{hud.activeCompanionName}</span>
            )}
          </div>
        </div>

        {/* Top-Center: Active Quest Objective + Boss Bar */}
        <div className="flex-1 max-w-lg flex flex-col items-center gap-2.5">
          <div className="bg-[#0b1018]/82 border border-white/10 rounded-lg px-4 py-2 text-center">
            <div className="flex items-center justify-center gap-2 text-[11px] text-amber-300 font-medium">
              <Compass className="w-3.5 h-3.5" />
              <span>{hud.activeQuestTitle}</span>
              {hud.questDistance !== null && (
                <span className="font-mono tabular-nums text-slate-300">· {hud.questDistance}m</span>
              )}
            </div>
            <p className="text-xs text-slate-100 mt-0.5 line-clamp-1">{hud.activeObjectiveText}</p>
          </div>

          {hud.activeBoss && (
            <div className="w-full bg-[#120b16]/90 border border-rose-500/40 rounded-lg px-4 py-2.5">
              <div className="flex items-baseline justify-between mb-1">
                <span className="font-display text-sm font-semibold text-rose-200 tracking-wide">
                  {hud.activeBoss.name}
                </span>
                <span className="text-xs font-mono tabular-nums text-rose-300">
                  Phase {hud.activeBoss.phase} · {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-slate-900 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-[width] duration-150"
                  style={{ width: `${(hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100}%` }}
                />
              </div>
            </div>
          )}

          {toast && (
            <div className="bg-[#0c121e]/92 border border-amber-300/35 text-amber-100 text-xs px-4 py-2 rounded-lg shadow-lg">
              {toast.msg}
            </div>
          )}
        </div>

        {/* Top-Right: Menu & Shortcuts */}
        <div className="flex items-center gap-1.5 bg-[#0b1018]/85 border border-white/10 rounded-lg p-1.5 pointer-events-auto">
          <button
            onClick={onOpenMap}
            title="World Map (M)"
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenInventory}
            title="Inventory & Upgrades (Tab)"
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenJournal}
            title="Story & Companions (L)"
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            onClick={onTakePhoto}
            title="Take Photo (P)"
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onOpenPause}
            title="Menu & Settings (Esc)"
            className="p-2 rounded hover:bg-white/10 text-slate-200 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER TARGET LOCK / RETICLE HINT */}
      <div className="flex flex-col items-center justify-center gap-2">
        {hud.isLockedOn && hud.lockedTargetName && (
          <div className="text-xs font-medium text-amber-300 bg-[#0b1018]/80 px-3 py-1 rounded border border-amber-400/30">
            Locked: {hud.lockedTargetName}
          </div>
        )}
      </div>

      {/* BOTTOM DOCK: Interaction Prompt + Combat Abilities */}
      <div className="flex flex-col items-center gap-3">
        {hud.nearbyPrompt && (
          <button
            onClick={onInteract}
            className="pointer-events-auto flex items-center gap-3 bg-[#0c121e]/92 hover:bg-[#162033] border border-amber-300/45 rounded-lg px-4 py-2.5 text-left shadow-lg transition-colors cursor-pointer"
          >
            <span className="font-mono text-xs font-semibold bg-amber-400 text-slate-950 px-2 py-0.5 rounded">
              E
            </span>
            <div>
              <div className="text-xs font-semibold text-amber-100">{hud.nearbyPrompt.label}</div>
              <div className="text-[11px] text-slate-300 line-clamp-1">{hud.nearbyPrompt.sublabel}</div>
            </div>
          </button>
        )}

        <div className="pointer-events-auto flex items-center gap-2 bg-[#0b1018]/88 border border-white/12 rounded-lg px-3 py-2">
          <button
            onClick={() => onTriggerSkill(0)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            <span>[1] Solar Cleave</span>
            {hud.cooldowns[0] > 0 && (
              <span className="font-mono tabular-nums text-amber-300">{hud.cooldowns[0]}s</span>
            )}
          </button>
          <button
            onClick={() => onTriggerSkill(1)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>[2] Gale Heal</span>
            {hud.cooldowns[1] > 0 && (
              <span className="font-mono tabular-nums text-emerald-300">{hud.cooldowns[1]}s</span>
            )}
          </button>
          <button
            onClick={() => onTriggerSkill(2)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>[3] Starfall Nova</span>
            {hud.cooldowns[2] > 0 && (
              <span className="font-mono tabular-nums text-sky-300">{hud.cooldowns[2]}s</span>
            )}
          </button>
          <div className="w-px h-5 bg-white/15" />
          <button
            onClick={onUseElixir}
            className="px-2.5 py-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-xs text-rose-200 transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums"
          >
            Elixir ({elixirCount})
          </button>
          <button
            onClick={onToggleMount}
            className={`px-2.5 py-1.5 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
              hud.isMounted
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'bg-white/5 hover:bg-white/10 text-slate-200'
            }`}
          >
            [H] {hud.isMounted ? 'Dismount' : 'Mount Breeze'}
          </button>
        </div>
      </div>
    </div>
  );
};
