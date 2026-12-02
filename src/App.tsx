import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogueModal } from './components/DialogueModal';
import { EndingModal } from './components/EndingModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { JournalModal } from './components/JournalModal';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapModal } from './components/WorldMapModal';
import { GameEngine } from './game/engine';
import { CHARACTERS, CRYSTALS, DIALOGUE_TREES, getDialogueForCharacter, ITEMS, QUESTS } from './game/storyData';
import {
  DialogueChoice,
  DialogueNode,
  DifficultyMode,
  EndingId,
  EnemySpawn,
  GameProgressState,
  GameSettings,
  HudSnapshot,
  RegionId,
} from './game/types';
import { REGIONS, WORLD_POIS } from './game/worldData';

const SAVE_KEY = 'last_horizon_save_v1';
const SETTINGS_KEY = 'last_horizon_settings_v1';

function createInitialProgress(): GameProgressState {
  const bonds: Record<string, number> = {};
  for (const c of CHARACTERS) bonds[c.id] = c.initialBond;

  return {
    playerName: 'Arin',
    level: 1,
    xp: 0,
    xpToNext: 150,
    hp: 120,
    maxHp: 120,
    stamina: 100,
    maxStamina: 100,
    echoEnergy: 100,
    maxEchoEnergy: 100,
    gold: 75,
    skillPoints: 1,
    upgrades: { vitality: 0, bladeMastery: 0, arcana: 0, agility: 0 },
    equippedWeaponId: 'oak_blade',
    equippedOutfitId: 'traveler_tunic',
    inventory: {
      oak_blade: 1,
      traveler_tunic: 1,
      dawn_elixir: 3,
    },
    crystalsRecovered: [],
    activeCompanionId: null,
    unlockedCompanions: ['kaelen'],
    characterBonds: bonds,
    activeQuestId: 'q_main_1',
    questProgress: {
      q_main_1: { stepIndex: 0, count: 0, completed: false },
    },
    discoveredRegions: ['greenhaven'],
    discoveredShrines: ['shrine_greenhaven'],
    openedChests: [],
    discoveredLore: [],
    defeatedBosses: [],
    fishCaught: 0,
    photos: [],
    currentRegion: 'greenhaven',
    playerPosition: [0, 2.2, 6],
    isMounted: false,
    endingUnlocked: null,
    playTimeSeconds: 0,
  };
}

function createInitialSettings(): GameSettings {
  return {
    difficulty: 'explorer',
    graphics: 'high',
    autoTarget: true,
    showHints: true,
    subtitles: true,
    reducedShake: false,
    musicVolume: 0.45,
    sfxVolume: 0.65,
    muted: false,
    mouseSensitivity: 1.0,
  };
}

const INITIAL_HUD: HudSnapshot = {
  hp: 120,
  maxHp: 120,
  stamina: 100,
  maxStamina: 100,
  echoEnergy: 100,
  maxEchoEnergy: 100,
  level: 1,
  xp: 0,
  xpToNext: 150,
  gold: 75,
  regionId: 'greenhaven',
  regionName: 'Greenhaven Village',
  regionSubtitle: 'Heartland Valley',
  headingDeg: 180,
  isMounted: false,
  isSwimming: false,
  isBlocking: false,
  isLockedOn: false,
  lockedTargetName: null,
  weaponStyle: 'sword',
  cooldowns: [0, 0, 0],
  nearbyPrompt: null,
  activeBoss: null,
  activeQuestTitle: 'Chapter 1: Night of the Crimson Sky',
  activeObjectiveText: 'Speak with Oren the Traveler near the Greenhaven Hearthstone',
  activeCompanionName: null,
  crystalsCount: 0,
  pointerLocked: false,
  questDirectionDeg: null,
  questDistance: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hasSave, setHasSave] = useState<boolean>(() => Boolean(localStorage.getItem(SAVE_KEY)));
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...createInitialSettings(), ...JSON.parse(raw) } : createInitialSettings();
    } catch {
      return createInitialSettings();
    }
  });
  const [progress, setProgress] = useState<GameProgressState>(createInitialProgress);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const [activeModal, setActiveModal] = useState<
    null | 'inventory' | 'map' | 'journal' | 'pause' | 'ending'
  >(null);
  const activeModalRef = useRef(activeModal);
  activeModalRef.current = activeModal;

  const [dialogueState, setDialogueState] = useState<{
    tree: Record<string, DialogueNode>;
    nodeId: string;
    charId?: string;
  } | null>(null);
  const dialogueRef = useRef(dialogueState);
  dialogueRef.current = dialogueState;

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toast, setToast] = useState<{ msg: string; tone: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, tone: string = 'info') => {
    setToast({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const saveGame = useCallback(
    (silent = false) => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(progressRef.current));
        setHasSave(true);
        if (!silent) showToast('Progress saved across the realms.', 'success');
      } catch {
        // ignore storage quota errors
      }
    },
    [showToast]
  );

  const updateProgress = useCallback((updater: (prev: GameProgressState) => GameProgressState) => {
    setProgress((prev) => {
      const next = updater(prev);
      progressRef.current = next;
      engineRef.current?.updateState(next, settingsRef.current);
      return next;
    });
  }, []);

  const grantXpAndGold = useCallback(
    (xpGain: number, goldGain: number, base: GameProgressState): GameProgressState => {
      let { level, xp, xpToNext, maxHp, hp, skillPoints } = base;
      xp += xpGain;
      while (xp >= xpToNext) {
        xp -= xpToNext;
        level += 1;
        xpToNext = Math.round(xpToNext * 1.35);
        maxHp += 20;
        hp = maxHp;
        skillPoints += 1;
        showToast(`Level Up! Arin reached Level ${level} (+1 Skill Point)`, 'success');
      }
      return { ...base, level, xp, xpToNext, maxHp, hp, skillPoints, gold: base.gold + goldGain };
    },
    [showToast]
  );

  const advanceQuestMatch = useCallback(
    (type: string, targetId: string, base: GameProgressState): GameProgressState => {
      let next = { ...base, questProgress: { ...base.questProgress } };
      for (const q of QUESTS) {
        const qp = next.questProgress[q.id];
        if (qp?.completed) continue;
        // Auto-activate main chain if prerequisite met
        if (!qp && q.prerequisiteQuestId && next.questProgress[q.prerequisiteQuestId]?.completed) {
          next.questProgress[q.id] = { stepIndex: 0, count: 0, completed: false };
        }
        const state = next.questProgress[q.id];
        if (!state || state.completed) continue;
        const obj = q.objectives[state.stepIndex];
        if (!obj) continue;

        const matches =
          obj.type === type &&
          (obj.targetId === targetId || (type === 'defeat' && targetId.includes(obj.targetId)));
        if (matches) {
          const newCount = state.count + 1;
          if (newCount >= obj.requiredCount) {
            const nextStep = state.stepIndex + 1;
            if (nextStep >= q.objectives.length) {
              next.questProgress[q.id] = { stepIndex: nextStep, count: 0, completed: true };
              showToast(`Mission Complete: ${q.title}!`, 'success');
              next = grantXpAndGold(q.rewards.xp, q.rewards.gold, next);
              if (q.rewards.itemId) {
                next.inventory = {
                  ...next.inventory,
                  [q.rewards.itemId]: (next.inventory[q.rewards.itemId] || 0) + 1,
                };
              }
              if (q.rewards.crystalId && !next.crystalsRecovered.includes(q.rewards.crystalId)) {
                next.crystalsRecovered = [...next.crystalsRecovered, q.rewards.crystalId];
              }
              // Auto-advance active quest pointer to next main chapter
              const nextMain = QUESTS.find((mq) => mq.prerequisiteQuestId === q.id);
              if (nextMain) {
                next.questProgress[nextMain.id] = { stepIndex: 0, count: 0, completed: false };
                next.activeQuestId = nextMain.id;
              }
            } else {
              next.questProgress[q.id] = { stepIndex: nextStep, count: 0, completed: false };
              showToast(`Objective Updated: ${q.objectives[nextStep].description}`, 'info');
            }
          } else {
            next.questProgress[q.id] = { ...state, count: newCount };
          }
        }
      }
      return next;
    },
    [grantXpAndGold, showToast]
  );

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new GameEngine(mountRef.current, progressRef.current, settingsRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onToast: (msg, tone) => showToast(msg, tone || 'info'),
      onInteractNpc: (charId) => {
        const char = CHARACTERS.find((c) => c.id === charId);
        if (!char) return;
        const tree = getDialogueForCharacter(char);
        setDialogueState({ tree, nodeId: 'start', charId });
        engine.setMode('dialogue', charId);
        updateProgress((prev) => advanceQuestMatch('talk', charId, prev));
      },
      onTriggerVoidChoice: () => {
        setDialogueState({
          tree: DIALOGUE_TREES.dlg_vaelgor_confront,
          nodeId: 'start',
          charId: 'vaelgor_echo',
        });
        engine.setMode('dialogue');
      },
      onOpenChest: (poiId, itemId) => {
        updateProgress((prev) => {
          if (prev.openedChests.includes(poiId)) return prev;
          const inv = { ...prev.inventory };
          if (itemId) inv[itemId] = (inv[itemId] || 0) + 1;
          const next = grantXpAndGold(45, 65, {
            ...prev,
            openedChests: [...prev.openedChests, poiId],
            inventory: inv,
          });
          if (itemId && ITEMS[itemId]) {
            showToast(`Found ${ITEMS[itemId].name}!`, 'success');
          }
          return next;
        });
      },
      onReadLore: (poiId, title, text) => {
        showToast(`${title}: ${text}`, 'lore');
        updateProgress((prev) => {
          const lore = prev.discoveredLore.includes(poiId)
            ? prev.discoveredLore
            : [...prev.discoveredLore, poiId];
          return advanceQuestMatch('activity', poiId, { ...prev, discoveredLore: lore });
        });
      },
      onShrineTouch: (poiId, name) => {
        showToast(`${name} attuned! Vitality restored & Fast Travel unlocked.`, 'success');
        updateProgress((prev) => {
          const shrines = prev.discoveredShrines.includes(poiId)
            ? prev.discoveredShrines
            : [...prev.discoveredShrines, poiId];
          const next = { ...prev, discoveredShrines: shrines };
          try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(next));
            setHasSave(true);
          } catch {
            // ignore
          }
          return next;
        });
      },
      onFishCaught: () => {
        showToast('Caught a Silver River Trout! (+1 Trout, +25 XP)', 'success');
        updateProgress((prev) => {
          const inv = { ...prev.inventory, silver_trout: (prev.inventory.silver_trout || 0) + 1 };
          const withFish = grantXpAndGold(25, 15, {
            ...prev,
            fishCaught: prev.fishCaught + 1,
            inventory: inv,
          });
          return advanceQuestMatch('activity', 'fishing', withFish);
        });
      },
      onPhotoSpot: (_poiId, name) => {
        const dataUrl = engine.capturePhotoDataUrl();
        updateProgress((prev) => {
          const reg = REGIONS[prev.currentRegion];
          const snap = {
            id: `photo_${Date.now()}`,
            title: name,
            region: reg.name,
            dataUrl,
            timestamp: new Date().toLocaleTimeString(),
          };
          showToast(`Saved photograph: ${name}`, 'success');
          return advanceQuestMatch('activity', 'photo', {
            ...prev,
            photos: [snap, ...prev.photos].slice(0, 12),
          });
        });
      },
      onEnemyDefeated: (spawn: EnemySpawn) => {
        updateProgress((prev) => {
          let next = grantXpAndGold(spawn.isBoss ? 240 : 45, spawn.isBoss ? 180 : 25, prev);
          if (spawn.isBoss && !next.defeatedBosses.includes(spawn.id)) {
            next = { ...next, defeatedBosses: [...next.defeatedBosses, spawn.id] };
          }
          if (spawn.crystalDrop && !next.crystalsRecovered.includes(spawn.crystalDrop)) {
            next = {
              ...next,
              crystalsRecovered: [...next.crystalsRecovered, spawn.crystalDrop],
            };
            const cry = CRYSTALS.find((c) => c.id === spawn.crystalDrop);
            if (cry) showToast(`Guardian Crystal Recovered: ${cry.name}!`, 'success');
          }
          next = advanceQuestMatch(spawn.isBoss ? 'boss' : 'defeat', spawn.isBoss ? spawn.id : spawn.type, next);
          if (spawn.id === 'boss_void_king') {
            showToast('Vaelgor staggers! Approach the Shattered Echo Altar (Press E) to choose destiny.', 'lore');
          }
          return next;
        });
      },
      onRegionDiscovered: (regionId: RegionId) => {
        const reg = REGIONS[regionId];
        showToast(`Discovered ${reg.name} — ${reg.subtitle}`, 'lore');
        updateProgress((prev) => ({
          ...prev,
          discoveredRegions: prev.discoveredRegions.includes(regionId)
            ? prev.discoveredRegions
            : [...prev.discoveredRegions, regionId],
        }));
      },
      onPlayerDefeated: () => {
        showToast('Arin’s Echo Mark carried him safely back to the nearest Shrine.', 'warning');
        updateProgress((prev) => {
          const shrineId = prev.discoveredShrines[prev.discoveredShrines.length - 1] || 'shrine_greenhaven';
          const shrine = WORLD_POIS.find((p) => p.id === shrineId) || WORLD_POIS[0];
          engine.teleportTo(shrine.position[0], shrine.position[1] + 2.5);
          return { ...prev, hp: prev.maxHp, stamina: prev.maxStamina, echoEnergy: prev.maxEchoEnergy };
        });
      },
      onKeyCommand: (cmd) => {
        if (screenRef.current !== 'playing') return;
        if (dialogueRef.current) {
          if (cmd === 'pause') {
            setDialogueState(null);
            engine.setMode('playing');
          }
          return;
        }
        if (cmd === 'photo') {
          const dataUrl = engine.capturePhotoDataUrl();
          updateProgress((prev) => {
            const reg = REGIONS[prev.currentRegion];
            const snap = {
              id: `photo_${Date.now()}`,
              title: `${reg.name} Vista`,
              region: reg.name,
              dataUrl,
              timestamp: new Date().toLocaleTimeString(),
            };
            showToast(`Captured Photo: ${snap.title}`, 'success');
            return advanceQuestMatch('activity', 'photo', {
              ...prev,
              photos: [snap, ...prev.photos].slice(0, 12),
            });
          });
          return;
        }
        if (cmd === 'pause') {
          if (activeModalRef.current) {
            setActiveModal(null);
            engine.setMode('playing');
          } else {
            setActiveModal('pause');
            engine.setMode('paused');
          }
          return;
        }
        const nextModal = activeModalRef.current === cmd ? null : cmd;
        setActiveModal(nextModal);
        engine.setMode(nextModal ? 'paused' : 'playing');
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [advanceQuestMatch, grantXpAndGold, showToast, updateProgress]);

  // Auto-save every 30s during play
  useEffect(() => {
    const id = window.setInterval(() => {
      if (screenRef.current === 'playing') saveGame(true);
    }, 30000);
    return () => window.clearInterval(id);
  }, [saveGame]);

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    settingsRef.current = next;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    engineRef.current?.updateState(progressRef.current, next);
  };

  const handleStartNew = () => {
    const fresh = createInitialProgress();
    setProgress(fresh);
    progressRef.current = fresh;
    engineRef.current?.updateState(fresh, settingsRef.current);
    engineRef.current?.teleportTo(0, 6);
    setScreen('playing');
    setActiveModal(null);
    // Start dramatic opening Prologue narrative
    setDialogueState({ tree: DIALOGUE_TREES.prologue_intro, nodeId: 'start' });
    engineRef.current?.setMode('dialogue');
    engineRef.current?.audio.unlock();
  };

  const handleContinue = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = { ...createInitialProgress(), ...JSON.parse(raw) } as GameProgressState;
        setProgress(parsed);
        progressRef.current = parsed;
        engineRef.current?.updateState(parsed, settingsRef.current);
        engineRef.current?.teleportTo(parsed.playerPosition[0], parsed.playerPosition[2]);
        setScreen('playing');
        setActiveModal(null);
        engineRef.current?.setMode('playing');
        engineRef.current?.audio.unlock();
        return;
      }
    } catch {
      // fallback to new
    }
    handleStartNew();
  };

  // Keyboard Enter/Space shortcut on Title Screen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title' && !activeModal && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        if (hasSave) handleContinue();
        else handleStartNew();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleDialogueChoice = (choice: DialogueChoice) => {
    if (!dialogueState) return;
    const charId = dialogueState.charId;

    updateProgress((prev) => {
      let next = { ...prev };
      if (charId && choice.bondChange) {
        next.characterBonds = {
          ...next.characterBonds,
          [charId]: (next.characterBonds[charId] || 1) + choice.bondChange,
        };
      }
      if (choice.giveItem) {
        next.inventory = {
          ...next.inventory,
          [choice.giveItem]: (next.inventory[choice.giveItem] || 0) + 1,
        };
        const item = ITEMS[choice.giveItem];
        if (item) showToast(`Received ${item.name}`, 'success');
      }
      if (choice.healPlayer) {
        next.hp = next.maxHp;
        next.stamina = next.maxStamina;
        next.echoEnergy = next.maxEchoEnergy;
      }
      if (choice.recruitCompanion) {
        const cid = choice.recruitCompanion;
        next.unlockedCompanions = next.unlockedCompanions.includes(cid)
          ? next.unlockedCompanions
          : [...next.unlockedCompanions, cid];
        next.activeCompanionId = cid;
        const comp = CHARACTERS.find((c) => c.id === cid);
        if (comp) showToast(`${comp.name} joined your party!`, 'success');
      }
      if (choice.questAction) {
        const qid = choice.questAction.questId;
        if (choice.questAction.type === 'start' && !next.questProgress[qid]) {
          next.questProgress = {
            ...next.questProgress,
            [qid]: { stepIndex: 0, count: 0, completed: false },
          };
          next.activeQuestId = qid;
        } else if (choice.questAction.type === 'advance') {
          next = advanceQuestMatch('talk', charId || 'oren', next);
        }
      }
      if (choice.triggerEnding) {
        let finalEnding: EndingId = choice.triggerEnding;
        if (finalEnding === 'true_ending' && next.crystalsRecovered.length < 5) {
          showToast('True Ending requires harmonizing at least 5 Guardian Crystals! Ascending as New Guardian instead.', 'warning');
          finalEnding = 'guardian';
        }
        next.endingUnlocked = finalEnding;
      }
      return next;
    });

    if (choice.triggerEnding) {
      let resolved: EndingId = choice.triggerEnding;
      if (resolved === 'true_ending' && progressRef.current.crystalsRecovered.length < 5) {
        resolved = 'guardian';
      }
      setDialogueState(null);
      setActiveModal('ending');
      engineRef.current?.setMode('paused');
      engineRef.current?.audio.playChime(true);
      return;
    }

    if (choice.nextNodeId && dialogueState.tree[choice.nextNodeId]) {
      setDialogueState({ ...dialogueState, nodeId: choice.nextNodeId });
    } else {
      setDialogueState(null);
      engineRef.current?.setMode('playing');
    }
  };

  const handleUseElixir = () => {
    const count = progress.inventory.dawn_elixir || progress.inventory.silver_trout || 0;
    const key = (progress.inventory.dawn_elixir || 0) > 0 ? 'dawn_elixir' : 'silver_trout';
    if (count <= 0) {
      showToast('No healing elixirs left! Visit a Shrine or buy from Supply.', 'warning');
      return;
    }
    const item = ITEMS[key];
    updateProgress((prev) => ({
      ...prev,
      hp: Math.min(prev.maxHp, prev.hp + (item.healAmount || 60)),
      inventory: { ...prev.inventory, [key]: Math.max(0, (prev.inventory[key] || 1) - 1) },
    }));
    engineRef.current?.audio.playChime(false);
    showToast(`Used ${item.name} (+${item.healAmount} HP)`, 'success');
  };

  const currentDialogueNode = dialogueState ? dialogueState.tree[dialogueState.nodeId] : null;
  const totalElixirs = (progress.inventory.dawn_elixir || 0) + (progress.inventory.silver_trout || 0);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0e14]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          difficulty={settings.difficulty}
          onSelectDifficulty={(d: DifficultyMode) => handleUpdateSettings({ ...settings, difficulty: d })}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenSettings={() => setActiveModal('pause')}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && !dialogueState && (
        <GameHUD
          hud={hud}
          muted={settings.muted}
          onToggleMute={() => handleUpdateSettings({ ...settings, muted: !settings.muted })}
          onOpenInventory={() => {
            setActiveModal('inventory');
            engineRef.current?.setMode('paused');
          }}
          onOpenMap={() => {
            setActiveModal('map');
            engineRef.current?.setMode('paused');
          }}
          onOpenJournal={() => {
            setActiveModal('journal');
            engineRef.current?.setMode('paused');
          }}
          onOpenPause={() => {
            setActiveModal('pause');
            engineRef.current?.setMode('paused');
          }}
          onTakePhoto={() => {
            if (!engineRef.current) return;
            const dataUrl = engineRef.current.capturePhotoDataUrl();
            updateProgress((prev) => {
              const reg = REGIONS[prev.currentRegion];
              const snap = {
                id: `photo_${Date.now()}`,
                title: `${reg.name} Vista`,
                region: reg.name,
                dataUrl,
                timestamp: new Date().toLocaleTimeString(),
              };
              showToast(`Captured Photo: ${snap.title}`, 'success');
              return advanceQuestMatch('activity', 'photo', {
                ...prev,
                photos: [snap, ...prev.photos].slice(0, 12),
              });
            });
          }}
          onTriggerSkill={(idx) => engineRef.current?.triggerSkill(idx)}
          onToggleMount={() => engineRef.current?.toggleMount()}
          onUseElixir={handleUseElixir}
          elixirCount={totalElixirs}
          onInteract={() => engineRef.current?.triggerInteract()}
          toast={toast}
        />
      )}

      {/* Cinematic Story / NPC Dialogue */}
      {screen === 'playing' && currentDialogueNode && (
        <DialogueModal
          node={currentDialogueNode}
          bondLevel={dialogueState?.charId ? progress.characterBonds[dialogueState.charId] : undefined}
          onSelectChoice={handleDialogueChoice}
          onAdvance={(nextId) => setDialogueState((d) => (d ? { ...d, nodeId: nextId } : null))}
          onClose={() => {
            setDialogueState(null);
            engineRef.current?.setMode('playing');
          }}
        />
      )}

      {/* World Map & Fast Travel */}
      {activeModal === 'map' && (
        <WorldMapModal
          progress={progress}
          onFastTravel={(x, z, label) => {
            engineRef.current?.teleportTo(x, z);
            showToast(`Fast Traveled to ${label}`, 'info');
          }}
          onClose={() => {
            setActiveModal(null);
            engineRef.current?.setMode('playing');
          }}
        />
      )}

      {/* Inventory & Upgrades */}
      {activeModal === 'inventory' && (
        <InventoryModal
          progress={progress}
          onEquipWeapon={(id) => updateProgress((p) => ({ ...p, equippedWeaponId: id }))}
          onEquipOutfit={(id) => updateProgress((p) => ({ ...p, equippedOutfitId: id }))}
          onUseConsumable={(id) => {
            const item = ITEMS[id];
            if (!item) return;
            updateProgress((p) => ({
              ...p,
              hp: Math.min(p.maxHp, p.hp + (item.healAmount || 60)),
              inventory: { ...p.inventory, [id]: Math.max(0, (p.inventory[id] || 1) - 1) },
            }));
          }}
          onUpgradeStat={(stat) =>
            updateProgress((p) => {
              if (p.skillPoints <= 0) return p;
              const nextMaxHp = stat === 'vitality' ? p.maxHp + 25 : p.maxHp;
              return {
                ...p,
                skillPoints: p.skillPoints - 1,
                maxHp: nextMaxHp,
                hp: stat === 'vitality' ? p.hp + 25 : p.hp,
                upgrades: { ...p.upgrades, [stat]: p.upgrades[stat] + 1 },
              };
            })
          }
          onBuyItem={(id) => {
            const item = ITEMS[id];
            if (!item) return;
            updateProgress((p) => {
              if (p.gold < item.price) return p;
              showToast(`Purchased ${item.name}`, 'success');
              return {
                ...p,
                gold: p.gold - item.price,
                inventory: { ...p.inventory, [id]: (p.inventory[id] || 0) + 1 },
              };
            });
          }}
          onClose={() => {
            setActiveModal(null);
            engineRef.current?.setMode('playing');
          }}
        />
      )}

      {/* Story Journal, 32 Characters, Lore & Photos */}
      {activeModal === 'journal' && (
        <JournalModal
          progress={progress}
          onSetActiveQuest={(id) => updateProgress((p) => ({ ...p, activeQuestId: id }))}
          onSelectCompanion={(id) => {
            updateProgress((p) => ({ ...p, activeCompanionId: id }));
            if (id) {
              const c = CHARACTERS.find((ch) => ch.id === id);
              if (c) showToast(`${c.name} summoned to accompany Arin.`, 'info');
            }
          }}
          onClose={() => {
            setActiveModal(null);
            engineRef.current?.setMode('playing');
          }}
        />
      )}

      {/* Pause & Settings */}
      {activeModal === 'pause' && (
        <PauseSettingsModal
          isPlaying={screen === 'playing'}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onSaveGame={() => saveGame(false)}
          onResume={() => {
            setActiveModal(null);
            if (screen === 'playing') engineRef.current?.setMode('playing');
          }}
          onReturnToTitle={() => {
            saveGame(true);
            setActiveModal(null);
            setScreen('title');
            engineRef.current?.setMode('title');
          }}
        />
      )}

      {/* Multi-Ending Finale */}
      {activeModal === 'ending' && progress.endingUnlocked && (
        <EndingModal
          endingId={progress.endingUnlocked}
          crystalsCount={progress.crystalsRecovered.length}
          playTimeSeconds={progress.playTimeSeconds}
          onContinueExploring={() => {
            setActiveModal(null);
            engineRef.current?.teleportTo(0, 6);
            engineRef.current?.setMode('playing');
          }}
          onReturnToTitle={() => {
            saveGame(true);
            setActiveModal(null);
            setScreen('title');
            engineRef.current?.setMode('title');
          }}
        />
      )}
    </div>
  );
}
