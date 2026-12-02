import React, { useState } from 'react';
import { X, Compass, Sparkles } from 'lucide-react';
import { GameProgressState, RegionInfo } from '../game/types';
import { ENEMY_SPAWNS, REGION_LIST, REGIONS, WORLD_POIS } from '../game/worldData';

interface WorldMapModalProps {
  progress: GameProgressState;
  onFastTravel: (x: number, z: number, label: string) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ progress, onFastTravel, onClose }) => {
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo>(REGIONS[progress.currentRegion]);

  // Map world coordinates (-140..140 X, -210..130 Z) onto SVG 640x520
  const toMapX = (wx: number) => 320 + wx * 1.95;
  const toMapY = (wz: number) => 310 + wz * 1.38;

  const shrines = WORLD_POIS.filter((p) => p.type === 'shrine');
  const bosses = ENEMY_SPAWNS.filter((e) => e.isBoss);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl bg-[#0c111b] border border-amber-300/25 rounded-xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        {/* Map Viewport */}
        <div className="flex-1 p-5 bg-[#080c14] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-amber-100">World Map of the Nine Realms</h2>
              <p className="text-xs text-slate-400">Click any discovered Shrine diamond to Fast Travel instantly</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-slate-300 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <svg viewBox="0 0 640 500" className="w-full h-auto bg-[#0b1320] rounded-lg border border-white/10">
            {/* Subtle grid lines */}
            <g stroke="rgba(255,255,255,0.04)" strokeWidth="1">
              {[100, 200, 300, 400, 500].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="500" />
              ))}
              {[100, 200, 300, 400].map((y) => (
                <line key={y} x1="0" y1={y} x2="640" y2={y} />
              ))}
            </g>

            {/* Regions */}
            {REGION_LIST.map((r) => {
              const cx = toMapX(r.center[0]);
              const cy = toMapY(r.center[1]);
              const rad = r.radius * 1.45;
              const isSelected = selectedRegion.id === r.id;
              const hex = `#${r.skyColor.toString(16).padStart(6, '0')}`;
              return (
                <g key={r.id} onClick={() => setSelectedRegion(r)} className="cursor-pointer">
                  <circle
                    cx={cx}
                    cy={cy}
                    r={rad}
                    fill={hex}
                    fillOpacity={isSelected ? 0.28 : 0.14}
                    stroke={isSelected ? '#facc15' : hex}
                    strokeWidth={isSelected ? 2 : 1}
                    strokeOpacity={0.65}
                  />
                  <text
                    x={cx}
                    y={cy - rad + 16}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {r.name}
                  </text>
                </g>
              );
            })}

            {/* Boss markers */}
            {bosses.map((b) => {
              const dead = progress.defeatedBosses.includes(b.id);
              const bx = toMapX(b.position[0]);
              const by = toMapY(b.position[1]);
              return (
                <g key={b.id}>
                  <circle
                    cx={bx}
                    cy={by}
                    r="5"
                    fill={dead ? '#475569' : '#f43f5e'}
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                  <title>{`${b.name}${dead ? ' (Defeated)' : ' (Boss)'}`}</title>
                </g>
              );
            })}

            {/* Shrines (Fast Travel) */}
            {shrines.map((s) => {
              const sx = toMapX(s.position[0]);
              const sy = toMapY(s.position[1]);
              const unlocked = progress.discoveredShrines.includes(s.id) || s.id === 'shrine_greenhaven';
              return (
                <g
                  key={s.id}
                  onClick={() => {
                    if (unlocked) {
                      onFastTravel(s.position[0], s.position[1] + 2.5, s.name);
                      onClose();
                    }
                  }}
                  className={unlocked ? 'cursor-pointer' : 'opacity-45'}
                >
                  <polygon
                    points={`${sx},${sy - 7} ${sx + 7},${sy} ${sx},${sy + 7} ${sx - 7},${sy}`}
                    fill={unlocked ? '#38bdf8' : '#64748b'}
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />
                  <title>{unlocked ? `Fast Travel: ${s.name}` : `Undiscovered: ${s.name}`}</title>
                </g>
              );
            })}

            {/* Arin's Current Position */}
            <g>
              <circle
                cx={toMapX(progress.playerPosition[0])}
                cy={toMapY(progress.playerPosition[2])}
                r="7"
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth="2"
              />
            </g>
          </svg>

          <div className="flex flex-wrap items-center gap-5 mt-3 text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" /> Arin
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rotate-45 bg-sky-400" /> Fast-Travel Shrine
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500" /> Mythical Boss
            </span>
          </div>
        </div>

        {/* Region Details & Fast Travel Sidebar */}
        <div className="w-full md:w-80 p-5 border-t md:border-t-0 md:border-l border-white/10 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="text-xs text-amber-300 mb-1">
              {selectedRegion.subtitle} · Recommended Lv {selectedRegion.recommendedLevel}
            </div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">{selectedRegion.name}</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">{selectedRegion.description}</p>

            {selectedRegion.crystalName && (
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 mb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Guardian Crystal: {selectedRegion.crystalName}</span>
                </div>
              </div>
            )}

            <div className="text-xs font-semibold text-slate-200 mb-2">Region Shrines & Travel</div>
            <div className="space-y-2">
              {shrines
                .filter((s) => s.region === selectedRegion.id)
                .map((s) => {
                  const unlocked = progress.discoveredShrines.includes(s.id) || s.id === 'shrine_greenhaven';
                  return (
                    <button
                      key={s.id}
                      onClick={() => {
                        onFastTravel(s.position[0], s.position[1] + 2.5, s.name);
                        onClose();
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-white/5 hover:bg-sky-500/20 border border-white/10 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-sky-200">
                        <span>{s.name}</span>
                        <span>{unlocked ? 'Travel' : 'Scout'}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{s.description}</div>
                    </button>
                  );
                })}
            </div>
          </div>

          <button
            onClick={onClose}
            className="mt-5 w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Compass className="w-4 h-4" />
            Return to Exploration
          </button>
        </div>
      </div>
    </div>
  );
};
