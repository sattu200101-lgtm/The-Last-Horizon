export type RegionId =
  | 'greenhaven'
  | 'whispering_forest'
  | 'frostfang'
  | 'sunken_kingdom'
  | 'golden_desert'
  | 'shadowlands'
  | 'celestial_islands'
  | 'forgotten_capital'
  | 'void_realm';

export type DifficultyMode = 'story' | 'explorer' | 'heroic';
export type GraphicsPreset = 'low' | 'medium' | 'high';
export type WeaponStyle = 'sword' | 'bow' | 'staff';

export interface RegionInfo {
  id: RegionId;
  name: string;
  subtitle: string;
  center: [number, number];
  radius: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  ambientMood: 'village' | 'forest' | 'frost' | 'underwater' | 'desert' | 'shadow' | 'celestial' | 'ruins' | 'void';
  crystalName?: string;
  crystalColor?: number;
  recommendedLevel: number;
  description: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  region: RegionId;
  role: 'companion' | 'ally' | 'questgiver' | 'antagonist' | 'mystic' | 'villager';
  personality: string;
  backstory: string;
  appearanceColor: number;
  cloakColor: number;
  position: [number, number];
  isCompanion?: boolean;
  companionBonus?: string;
  initialBond: number;
  personalQuestId?: string;
  dialogueTreeId: string;
}

export interface DialogueChoice {
  label: string;
  nextNodeId?: string;
  bondChange?: number;
  questAction?: {
    type: 'start' | 'advance' | 'complete';
    questId: string;
  };
  giveItem?: string;
  healPlayer?: boolean;
  recruitCompanion?: string;
  triggerEnding?: EndingId;
  actionLabel?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerTitle: string;
  mood: 'calm' | 'urgent' | 'emotional' | 'humorous' | 'ominous' | 'triumphant';
  text: string;
  choices?: DialogueChoice[];
  nextNodeId?: string;
  onEnterAction?: {
    type: 'start_quest' | 'advance_quest' | 'complete_quest' | 'grant_crystal' | 'heal' | 'recruit' | 'unlock_lore';
    targetId: string;
  };
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'talk' | 'defeat' | 'collect' | 'visit' | 'boss' | 'activity';
  targetId: string;
  requiredCount: number;
  targetPos?: [number, number];
  region: RegionId;
}

export interface QuestDef {
  id: string;
  title: string;
  category: 'main' | 'side' | 'companion' | 'mystery';
  chapter?: number;
  region: RegionId;
  giverId: string;
  summary: string;
  objectives: QuestObjective[];
  rewards: {
    xp: number;
    gold: number;
    itemId?: string;
    crystalId?: string;
  };
  prerequisiteQuestId?: string;
}

export interface ItemDef {
  id: string;
  name: string;
  category: 'weapon' | 'outfit' | 'consumable' | 'relic' | 'material';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  description: string;
  attackBonus?: number;
  defenseBonus?: number;
  magicBonus?: number;
  healAmount?: number;
  weaponStyle?: WeaponStyle;
  outfitColor?: number;
  accentColor?: number;
  price: number;
}

export interface EnemySpawn {
  id: string;
  type:
    | 'wolf'
    | 'forest_stalker'
    | 'ancient_warrior'
    | 'flying_drake'
    | 'shadow_beast'
    | 'ice_giant'
    | 'ancient_machine'
    | 'leviathan'
    | 'solar_wyrm'
    | 'aether_warden'
    | 'lord_malakor'
    | 'void_king';
  name: string;
  region: RegionId;
  position: [number, number];
  level: number;
  maxHp: number;
  attack: number;
  speed: number;
  isBoss: boolean;
  crystalDrop?: string;
  loreIntro?: string;
}

export interface WorldPointOfInterest {
  id: string;
  type: 'shrine' | 'chest' | 'fishing' | 'photo' | 'lore' | 'crystal_pedestal';
  name: string;
  region: RegionId;
  position: [number, number];
  description: string;
  rewardItemId?: string;
  loreText?: string;
  crystalId?: string;
}

export type EndingId = 'sacrifice' | 'guardian' | 'dark_truth' | 'true_ending';

export interface EndingDef {
  id: EndingId;
  title: string;
  subtitle: string;
  epilogue: string;
  fateOfLyra: string;
  fateOfWorld: string;
  accentHex: string;
}

export interface GameSettings {
  difficulty: DifficultyMode;
  graphics: GraphicsPreset;
  autoTarget: boolean;
  showHints: boolean;
  subtitles: boolean;
  reducedShake: boolean;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  mouseSensitivity: number;
}

export interface PhotoSnapshot {
  id: string;
  title: string;
  region: string;
  dataUrl: string;
  timestamp: string;
}

export interface GameProgressState {
  playerName: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  echoEnergy: number;
  maxEchoEnergy: number;
  gold: number;
  skillPoints: number;
  upgrades: {
    vitality: number;
    bladeMastery: number;
    arcana: number;
    agility: number;
  };
  equippedWeaponId: string;
  equippedOutfitId: string;
  inventory: Record<string, number>;
  crystalsRecovered: string[];
  activeCompanionId: string | null;
  unlockedCompanions: string[];
  characterBonds: Record<string, number>;
  activeQuestId: string;
  questProgress: Record<string, { stepIndex: number; count: number; completed: boolean }>;
  discoveredRegions: RegionId[];
  discoveredShrines: string[];
  openedChests: string[];
  discoveredLore: string[];
  defeatedBosses: string[];
  fishCaught: number;
  photos: PhotoSnapshot[];
  currentRegion: RegionId;
  playerPosition: [number, number, number];
  isMounted: boolean;
  endingUnlocked: EndingId | null;
  playTimeSeconds: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  echoEnergy: number;
  maxEchoEnergy: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  regionId: RegionId;
  regionName: string;
  regionSubtitle: string;
  headingDeg: number;
  isMounted: boolean;
  isSwimming: boolean;
  isBlocking: boolean;
  isLockedOn: boolean;
  lockedTargetName: string | null;
  weaponStyle: WeaponStyle;
  cooldowns: [number, number, number]; // Solar Cleave, Gale Surge, Starfall Nova
  nearbyPrompt: {
    label: string;
    sublabel: string;
    actionType: string;
    targetId: string;
  } | null;
  activeBoss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  activeQuestTitle: string;
  activeObjectiveText: string;
  activeCompanionName: string | null;
  crystalsCount: number;
  pointerLocked: boolean;
  questDirectionDeg: number | null;
  questDistance: number | null;
}
