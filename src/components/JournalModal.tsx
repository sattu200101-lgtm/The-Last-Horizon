import React, { useState } from 'react';
import { X, Users, Book, Camera, ScrollText } from 'lucide-react';
import { CHARACTERS, QUESTS } from '../game/storyData';
import { GameProgressState } from '../game/types';
import { WORLD_POIS } from '../game/worldData';

interface JournalModalProps {
  progress: GameProgressState;
  onSetActiveQuest: (id: string) => void;
  onSelectCompanion: (id: string | null) => void;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  progress,
  onSetActiveQuest,
  onSelectCompanion,
  onClose,
}) => {
  const [tab, setTab] = useState<'quests' | 'companions' | 'lore' | 'photos'>('quests');

  const companions = CHARACTERS.filter((c) => c.isCompanion);
  const allLore = WORLD_POIS.filter((p) => p.type === 'lore');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl bg-[#0c111b] border border-amber-300/25 rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-1 p-1 bg-white/5 rounded-lg">
            {[
              { id: 'quests', label: 'Missions', icon: ScrollText },
              { id: 'companions', label: 'Characters (32)', icon: Users },
              { id: 'lore', label: 'Ancient Lore', icon: Book },
              { id: 'photos', label: `Photos (${progress.photos.length})`, icon: Camera },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    tab === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-slate-300 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'quests' && (
            <div className="space-y-3">
              {QUESTS.map((q) => {
                const state = progress.questProgress[q.id];
                const isActive = progress.activeQuestId === q.id;
                const done = Boolean(state?.completed);
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-lg border ${
                      isActive
                        ? 'bg-amber-400/10 border-amber-400/45'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <div className="font-display text-sm font-semibold text-white">
                        {q.title} · <span className="text-amber-300 font-sans text-xs">{q.category.toUpperCase()}</span>
                      </div>
                      {done ? (
                        <span className="text-xs text-emerald-400 font-medium">Completed</span>
                      ) : (
                        <button
                          onClick={() => onSetActiveQuest(q.id)}
                          className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                            isActive ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'
                          }`}
                        >
                          {isActive ? 'Tracked' : 'Track Mission'}
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mb-2">{q.summary}</p>
                    <div className="space-y-1">
                      {q.objectives.map((obj, idx) => {
                        const objDone = done || (state ? state.stepIndex > idx : false);
                        return (
                          <div
                            key={obj.id}
                            className={`text-xs ${objDone ? 'text-emerald-400 line-through' : 'text-slate-200'}`}
                          >
                            - {obj.description}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'companions' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-amber-300 mb-3">Sworn Companions (Accompany Arin in Battle)</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {companions.map((c) => {
                    const unlocked = progress.unlockedCompanions.includes(c.id);
                    const active = progress.activeCompanionId === c.id;
                    const bond = progress.characterBonds[c.id] ?? c.initialBond;
                    return (
                      <div key={c.id} className="p-4 rounded-lg bg-white/5 border border-white/10">
                        <div className="flex items-baseline justify-between mb-1">
                          <span className="font-display text-sm font-semibold text-white">{c.name}</span>
                          <span className="text-xs font-mono tabular-nums text-amber-300">Bond Rank {bond}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mb-2">
                          {c.title} · {c.companionBonus}
                        </div>
                        <p className="text-xs text-slate-300 mb-3">{c.backstory}</p>
                        {unlocked ? (
                          <button
                            onClick={() => onSelectCompanion(active ? null : c.id)}
                            className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                              active ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/20 text-white'
                            }`}
                          >
                            {active ? 'Dismiss Companion' : 'Summon to Party'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Meet in {c.region.replace('_', ' ')} to recruit
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-300 mb-3">All Notable Characters Across the Nine Realms</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {CHARACTERS.map((c) => (
                    <div key={c.id} className="p-3 rounded-lg bg-white/5 border border-white/10">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-100">{c.name}</span>
                        <span className="text-[10px] font-mono tabular-nums text-slate-400">
                          Bond {progress.characterBonds[c.id] ?? c.initialBond}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mb-1">
                        {c.title} · {c.region.replace('_', ' ')}
                      </div>
                      <p className="text-[11px] text-slate-300">{c.personality}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'lore' && (
            <div className="space-y-3">
              {allLore.map((l) => {
                const found = progress.discoveredLore.includes(l.id);
                return (
                  <div key={l.id} className="p-4 rounded-lg bg-white/5 border border-white/10">
                    <div className="text-sm font-display font-semibold text-amber-200 mb-1">
                      {l.name} · {l.region.replace('_', ' ')}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {found
                        ? l.loreText
                        : 'Undiscovered monument. Explore this region and press E near the glowing tablet to record its history.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'photos' && (
            <div>
              {progress.photos.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-400">
                  No photographs captured yet. Press <span className="font-mono text-amber-300">P</span> anytime while exploring to snap a panoramic memory!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {progress.photos.map((ph) => (
                    <div key={ph.id} className="rounded-lg overflow-hidden bg-white/5 border border-white/10">
                      <img src={ph.dataUrl} alt={ph.title} className="w-full h-44 object-cover" />
                      <div className="p-3 flex items-baseline justify-between text-xs">
                        <span className="font-semibold text-white">{ph.title}</span>
                        <span className="text-slate-400">{ph.region}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
