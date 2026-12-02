import React from 'react';
import { X, Shield, Swords, Sparkles, ArrowUpCircle } from 'lucide-react';
import { CRYSTALS, ITEMS } from '../game/storyData';
import { GameProgressState } from '../game/types';

interface InventoryModalProps {
  progress: GameProgressState;
  onEquipWeapon: (id: string) => void;
  onEquipOutfit: (id: string) => void;
  onUseConsumable: (id: string) => void;
  onUpgradeStat: (stat: keyof GameProgressState['upgrades']) => void;
  onBuyItem: (id: string) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  progress,
  onEquipWeapon,
  onEquipOutfit,
  onUseConsumable,
  onUpgradeStat,
  onBuyItem,
  onClose,
}) => {
  const ownedIds = Object.keys(progress.inventory).filter((id) => (progress.inventory[id] || 0) > 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl bg-[#0c111b] border border-amber-300/25 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-semibold text-amber-100">Equipment, Relics & Progression</h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              Level {progress.level} · XP {progress.xp}/{progress.xpToNext} · {progress.gold} Gold · {progress.skillPoints} Skill Points
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-slate-300 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Inventory & Equipment */}
          <div className="lg:col-span-2 space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-amber-300 mb-3">Arin’s Satchel & Armory</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ownedIds.map((id) => {
                  const item = ITEMS[id];
                  if (!item) return null;
                  const count = progress.inventory[id];
                  const isEquipped =
                    progress.equippedWeaponId === id || progress.equippedOutfitId === id;

                  return (
                    <div
                      key={id}
                      className={`p-3.5 rounded-lg border transition-colors ${
                        isEquipped
                          ? 'bg-amber-400/10 border-amber-400/50'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-white truncate">{item.name}</span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          {item.category === 'consumable' ? `x${count}` : item.rarity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mb-3 leading-relaxed">{item.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono tabular-nums text-amber-200">
                          {item.attackBonus ? `+${item.attackBonus} ATK` : ''}
                          {item.defenseBonus ? `+${item.defenseBonus} DEF` : ''}
                          {item.healAmount ? `+${item.healAmount} HP` : ''}
                        </span>
                        {item.category === 'weapon' && (
                          <button
                            onClick={() => onEquipWeapon(id)}
                            disabled={isEquipped}
                            className="px-3 py-1 rounded text-xs font-medium bg-amber-400 disabled:bg-white/10 text-slate-950 disabled:text-slate-400 cursor-pointer"
                          >
                            {isEquipped ? 'Equipped' : 'Equip'}
                          </button>
                        )}
                        {item.category === 'outfit' && (
                          <button
                            onClick={() => onEquipOutfit(id)}
                            disabled={isEquipped}
                            className="px-3 py-1 rounded text-xs font-medium bg-amber-400 disabled:bg-white/10 text-slate-950 disabled:text-slate-400 cursor-pointer"
                          >
                            {isEquipped ? 'Equipped' : 'Wear'}
                          </button>
                        )}
                        {item.category === 'consumable' && (
                          <button
                            onClick={() => onUseConsumable(id)}
                            className="px-3 py-1 rounded text-xs font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                          >
                            Use
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Traveling Merchant */}
            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-2">Traveling Guild Supply (Instant Trade)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {['dawn_elixir', 'sylvan_bow', 'frostguard_cloak'].map((id) => {
                  const item = ITEMS[id];
                  const canAfford = progress.gold >= item.price;
                  return (
                    <div key={id} className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-semibold text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 mb-2">{item.description}</div>
                      </div>
                      <button
                        onClick={() => onBuyItem(id)}
                        disabled={!canAfford}
                        className="w-full py-1.5 rounded bg-white/10 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-40 text-xs font-mono tabular-nums text-amber-200 transition-colors cursor-pointer"
                      >
                        Buy · {item.price}g
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Guardian Crystals & Skill Upgrades */}
          <div className="space-y-5">
            <div className="p-4 rounded-lg bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <ArrowUpCircle className="w-4 h-4" />
                  Echo Upgrades
                </h3>
                <span className="text-xs font-mono tabular-nums text-white">
                  {progress.skillPoints} SP Available
                </span>
              </div>
              <div className="space-y-2.5">
                {(
                  [
                    { key: 'vitality', label: 'Vitality (+25 Max HP)', icon: Shield },
                    { key: 'bladeMastery', label: 'Blade Mastery (+6 ATK)', icon: Swords },
                    { key: 'arcana', label: 'Echo Arcana (+14% Skill DMG)', icon: Sparkles },
                    { key: 'agility', label: 'Wind Stride (+6% Speed)', icon: ArrowUpCircle },
                  ] as const
                ).map((u) => (
                  <div key={u.key} className="flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="text-slate-100">{u.label}</div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400">
                        Rank {progress.upgrades[u.key]}
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeStat(u.key)}
                      disabled={progress.skillPoints <= 0}
                      className="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 text-slate-950 disabled:text-slate-500 font-semibold cursor-pointer"
                    >
                      +1
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-white/5 border border-white/10">
              <h3 className="text-xs font-semibold text-amber-300 mb-3">
                Seven Guardian Crystals ({progress.crystalsRecovered.length}/7)
              </h3>
              <div className="space-y-2">
                {CRYSTALS.map((c) => {
                  const found = progress.crystalsRecovered.includes(c.id);
                  return (
                    <div key={c.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rotate-45 inline-block"
                          style={{ backgroundColor: found ? c.color : '#334155' }}
                        />
                        <span className={found ? 'text-white font-medium' : 'text-slate-500'}>{c.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">{found ? 'Recovered' : c.region}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
