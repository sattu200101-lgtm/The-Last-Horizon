import { EnemySpawn, RegionId, RegionInfo, WorldPointOfInterest } from './types';

export const WATER_LEVEL = 0.0;

export const REGIONS: Record<RegionId, RegionInfo> = {
  greenhaven: {
    id: 'greenhaven',
    name: 'Greenhaven Village',
    subtitle: 'Heartland Valley',
    center: [0, 0],
    radius: 42,
    skyColor: 0x7cb4df,
    fogColor: 0x9ec6e4,
    fogDensity: 0.0045,
    sunColor: 0xfff1cf,
    sunIntensity: 1.55,
    hemiSky: 0x9bd2ff,
    hemiGround: 0x4a6b3b,
    ambientMood: 'village',
    recommendedLevel: 1,
    description:
      'A peaceful valley of timber cottages, golden fields, and a winding river — where Arin grew up alongside his sister Lyra before the red sky omen changed everything.',
  },
  whispering_forest: {
    id: 'whispering_forest',
    name: 'Whispering Forest',
    subtitle: 'Bioluminescent Canopy',
    center: [-75, -20],
    radius: 44,
    skyColor: 0x305852,
    fogColor: 0x3b6e66,
    fogDensity: 0.0082,
    sunColor: 0xc2ffd8,
    sunIntensity: 1.15,
    hemiSky: 0x62b89a,
    hemiGround: 0x1e3828,
    ambientMood: 'forest',
    crystalName: 'Verdant Heart',
    crystalColor: 0x34d399,
    recommendedLevel: 2,
    description:
      'An ancient woodland lit by luminescent flora, firefly spores, and secret druid shrines guarding the Verdant Heart.',
  },
  frostfang: {
    id: 'frostfang',
    name: 'Frostfang Mountains',
    subtitle: 'Glacial Peaks & Temple',
    center: [-65, -95],
    radius: 46,
    skyColor: 0x9bbbd6,
    fogColor: 0xc8deee,
    fogDensity: 0.0068,
    sunColor: 0xe6f4ff,
    sunIntensity: 1.45,
    hemiSky: 0xcfe8ff,
    hemiGround: 0x5c7388,
    ambientMood: 'frost',
    crystalName: 'Glacial Shard',
    crystalColor: 0x38bdf8,
    recommendedLevel: 4,
    description:
      'Snow-crowned spires and frozen lakes rising into biting winds, home to the Temple of Boreas and the Ice Giant Glacius.',
  },
  sunken_kingdom: {
    id: 'sunken_kingdom',
    name: 'Sunken Kingdom',
    subtitle: 'Submerged Marble Ruins',
    center: [-85, 65],
    radius: 44,
    skyColor: 0x2f8799,
    fogColor: 0x2f8c9c,
    fogDensity: 0.0078,
    sunColor: 0xb8f6ff,
    sunIntensity: 1.35,
    hemiSky: 0x6be0f0,
    hemiGround: 0x164a59,
    ambientMood: 'underwater',
    crystalName: 'Tidal Tear',
    crystalColor: 0x22d3ee,
    recommendedLevel: 5,
    description:
      'A sunken coastal civilization of coral colonnades and pearl domes beneath crystal-clear turquoise waters.',
  },
  golden_desert: {
    id: 'golden_desert',
    name: 'Golden Desert',
    subtitle: 'Dunes of Sunspire',
    center: [80, 35],
    radius: 48,
    skyColor: 0xe6a564,
    fogColor: 0xeec48c,
    fogDensity: 0.0052,
    sunColor: 0xffd28a,
    sunIntensity: 1.75,
    hemiSky: 0xffdeb0,
    hemiGround: 0x8f5b2c,
    ambientMood: 'desert',
    crystalName: 'Solar Ember',
    crystalColor: 0xf59e0b,
    recommendedLevel: 6,
    description:
      'Sweeping amber dunes, stepped sandstone pyramids, and a hidden palm oasis guarding the Solar Ember.',
  },
  shadowlands: {
    id: 'shadowlands',
    name: 'Shadowlands',
    subtitle: 'Ashen Citadel Reach',
    center: [85, -55],
    radius: 45,
    skyColor: 0x2c1b29,
    fogColor: 0x3d2134,
    fogDensity: 0.0085,
    sunColor: 0xff8a7a,
    sunIntensity: 1.05,
    hemiSky: 0x73415f,
    hemiGround: 0x1f141c,
    ambientMood: 'shadow',
    crystalName: 'Umbral Seal',
    crystalColor: 0xc084fc,
    recommendedLevel: 7,
    description:
      'A twilight ash waste of obsidian keeps and drifting embers, ruled by the fallen knight Lord Malakor.',
  },
  celestial_islands: {
    id: 'celestial_islands',
    name: 'Celestial Islands',
    subtitle: 'Skyward Marble Sanctum',
    center: [45, 95],
    radius: 42,
    skyColor: 0x8ec9f2,
    fogColor: 0xcce8fa,
    fogDensity: 0.0042,
    sunColor: 0xfff7dc,
    sunIntensity: 1.65,
    hemiSky: 0xdff3ff,
    hemiGround: 0x859ec4,
    ambientMood: 'celestial',
    crystalName: 'Astral Prism',
    crystalColor: 0xfde047,
    recommendedLevel: 8,
    description:
      'Floating alabaster islands suspended above a sea of clouds, linked by radiant wind-bridges and sky waterfalls.',
  },
  forgotten_capital: {
    id: 'forgotten_capital',
    name: 'The Forgotten Capital',
    subtitle: 'Ruins of the First Architects',
    center: [0, -110],
    radius: 44,
    skyColor: 0x5c6982,
    fogColor: 0x7a859c,
    fogDensity: 0.0062,
    sunColor: 0xffe0b8,
    sunIntensity: 1.3,
    hemiSky: 0x9aa8c4,
    hemiGround: 0x3c404d,
    ambientMood: 'ruins',
    crystalName: 'Echo Core',
    crystalColor: 0x60a5fa,
    recommendedLevel: 9,
    description:
      'The colossal ruined seat of the ancient civilization where the truth of Arin’s bloodline and the Seven Guardians lies carved in stone.',
  },
  void_realm: {
    id: 'void_realm',
    name: 'The Void Realm',
    subtitle: 'Throne of the Shattered Sky',
    center: [0, -180],
    radius: 42,
    skyColor: 0x1a0b1d,
    fogColor: 0x2b102f,
    fogDensity: 0.0092,
    sunColor: 0xff4d6d,
    sunIntensity: 1.25,
    hemiSky: 0x6c246e,
    hemiGround: 0x16091a,
    ambientMood: 'void',
    recommendedLevel: 10,
    description:
      'A fractured obsidian dimension beyond the crimson rift where Vaelgor, the Void King, awaits the final reckoning.',
  },
};

export const REGION_LIST: RegionInfo[] = Object.values(REGIONS);

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function dist2D(x1: number, z1: number, x2: number, z2: number): number {
  const dx = x1 - x2;
  const dz = z1 - z2;
  return Math.sqrt(dx * dx + dz * dz);
}

export function getRegionAt(x: number, z: number): RegionInfo {
  let best: RegionInfo = REGIONS.greenhaven;
  let bestScore = Infinity;
  for (const r of REGION_LIST) {
    const d = dist2D(x, z, r.center[0], r.center[1]) / r.radius;
    if (d < bestScore) {
      bestScore = d;
      best = r;
    }
  }
  return best;
}

/**
 * Continuous analytical terrain heightfield covering all 9 biomes + natural mountain rim.
 */
export function getTerrainHeight(x: number, z: number): number {
  // Base gentle valley undulation
  let h =
    1.8 +
    Math.sin(x * 0.035) * Math.cos(z * 0.035) * 1.4 +
    Math.sin(x * 0.09 + z * 0.06) * 0.45;

  // Greenhaven Village flat cozy meadow + river channel
  const dGreen = dist2D(x, z, 0, 0);
  const wGreen = 1 - smoothstep(14, 38, dGreen);
  h = h * (1 - wGreen) + 2.2 * wGreen;

  // River curving through Greenhaven & south toward Sunken Kingdom
  const riverZ = 16 + Math.sin(x * 0.06) * 10;
  const riverDist = Math.abs(z - riverZ);
  if (x > -55 && x < 45 && riverDist < 6.5) {
    const carve = (1 - smoothstep(1.5, 6.5, riverDist)) * 3.4;
    h -= carve;
  }

  // Whispering Forest rolling mossy hills
  const dForest = dist2D(x, z, -75, -20);
  const wForest = 1 - smoothstep(18, 48, dForest);
  const forestHills = 4.2 + Math.sin(x * 0.08) * 1.8 + Math.cos(z * 0.09) * 1.5;
  h += (forestHills - h) * wForest * 0.75;

  // Frostfang Mountains towering snowy peaks & plateau
  const dFrost = dist2D(x, z, -65, -95);
  const wFrost = 1 - smoothstep(14, 50, dFrost);
  const frostPeak =
    12.5 +
    Math.abs(Math.sin(x * 0.07) * Math.cos(z * 0.07)) * 7.5 -
    (1 - smoothstep(4, 15, dist2D(x, z, -65, -95))) * 3.5; // Flat temple summit arena
  h += (frostPeak - h) * wFrost;

  // Sunken Kingdom submerged bay
  const dSunken = dist2D(x, z, -85, 65);
  const wSunken = 1 - smoothstep(14, 46, dSunken);
  const sunkenFloor = -3.8 + Math.sin(x * 0.1) * 0.6;
  h += (sunkenFloor - h) * wSunken;

  // Golden Desert sweeping dunes + flat oasis at (72, 22)
  const dDesert = dist2D(x, z, 80, 35);
  const wDesert = 1 - smoothstep(16, 52, dDesert);
  const dunes = 3.8 + Math.sin(x * 0.085 + z * 0.04) * 2.8 + Math.cos(z * 0.11) * 1.4;
  h += (dunes - h) * wDesert;
  const dOasis = dist2D(x, z, 70, 22);
  if (dOasis < 11) {
    const oasisCarve = (1 - smoothstep(3, 11, dOasis)) * 4.5;
    h -= oasisCarve;
  }

  // Shadowlands jagged obsidian shelf
  const dShadow = dist2D(x, z, 85, -55);
  const wShadow = 1 - smoothstep(16, 48, dShadow);
  const shadowPlate = 7.2 + Math.sin(x * 0.12) * Math.sin(z * 0.12) * 2.6;
  h += (shadowPlate - h) * wShadow;

  // Celestial Islands elevated sanctum + ascending luminous ramp from (22, 58) -> (45, 95)
  const dCelestial = dist2D(x, z, 45, 95);
  const wCelestial = 1 - smoothstep(14, 34, dCelestial);
  h += (15.5 - h) * wCelestial;
  // Walkable sky-bridge ramp connecting valley to Celestial Islands
  const rampT = ((x - 20) * 25 + (z - 56) * 39) / (25 * 25 + 39 * 39);
  if (rampT >= 0 && rampT <= 1) {
    const projX = 20 + rampT * 25;
    const projZ = 56 + rampT * 39;
    const perp = dist2D(x, z, projX, projZ);
    if (perp < 5.5) {
      const rampH = 2.2 + rampT * 13.3;
      const blend = 1 - smoothstep(3.2, 5.5, perp);
      h = Math.max(h, h * (1 - blend) + rampH * blend);
    }
  }

  // The Forgotten Capital grand terraced citadel
  const dCapital = dist2D(x, z, 0, -110);
  const wCapital = 1 - smoothstep(18, 44, dCapital);
  h += (9.0 - h) * wCapital;

  // Bridge to Void Realm (z from -136 to -162, |x| < 6)
  if (Math.abs(x) < 6.5 && z < -132 && z > -166) {
    const bridgeBlend = 1 - smoothstep(3.8, 6.5, Math.abs(x));
    const bridgeH = 10.5;
    h = h * (1 - bridgeBlend) + bridgeH * bridgeBlend;
  }

  // The Void Realm obsidian arena
  const dVoid = dist2D(x, z, 0, -180);
  const wVoid = 1 - smoothstep(18, 40, dVoid);
  h += (11.5 - h) * wVoid;

  // Natural outer mountain perimeter (prevents falling off edge, no indoor box walls)
  const worldR = dist2D(x, z, 0, -30);
  if (worldR > 185) {
    h += smoothstep(185, 240, worldR) * 34;
  }

  return h;
}

export const WORLD_POIS: WorldPointOfInterest[] = [
  // Shrines (Fast Travel + Healing Checkpoints)
  {
    id: 'shrine_greenhaven',
    type: 'shrine',
    name: 'Greenhaven Hearthstone',
    region: 'greenhaven',
    position: [0, 8],
    description: 'Ancient hearthstone at the center of Greenhaven Village. Restores vitality and serves as a fast-travel anchor.',
  },
  {
    id: 'shrine_forest',
    type: 'shrine',
    name: 'Sylvan Echo Shrine',
    region: 'whispering_forest',
    position: [-68, -14],
    description: 'Moss-draped sanctuary humming with forest spirit melodies.',
  },
  {
    id: 'shrine_frost',
    type: 'shrine',
    name: 'Boreas Summit Waystone',
    region: 'frostfang',
    position: [-56, -82],
    description: 'A wind-carved monolith overlooking the Frostfang glacier.',
  },
  {
    id: 'shrine_sunken',
    type: 'shrine',
    name: 'Pearl Tide Beacon',
    region: 'sunken_kingdom',
    position: [-70, 56],
    description: 'A glowing coral archway marking the descent into the Sunken Kingdom.',
  },
  {
    id: 'shrine_desert',
    type: 'shrine',
    name: 'Sunspire Oasis Obelisk',
    region: 'golden_desert',
    position: [70, 22],
    description: 'A cool palm-shaded shrine beside the Golden Desert oasis.',
  },
  {
    id: 'shrine_shadow',
    type: 'shrine',
    name: 'Ashen Watch Waystone',
    region: 'shadowlands',
    position: [74, -46],
    description: 'A pale lantern pillar standing defiant against the crimson mist.',
  },
  {
    id: 'shrine_celestial',
    type: 'shrine',
    name: 'Skybridge Sanctuary',
    region: 'celestial_islands',
    position: [40, 88],
    description: 'Marble wind-altar floating high above the cloud sea.',
  },
  {
    id: 'shrine_capital',
    type: 'shrine',
    name: 'Imperial Plaza Obelisk',
    region: 'forgotten_capital',
    position: [0, -96],
    description: 'The grand waystone before the shattered gates of the First Architects.',
  },
  {
    id: 'shrine_void',
    type: 'shrine',
    name: 'Threshold of Destiny',
    region: 'void_realm',
    position: [0, -158],
    description: 'The final anchor stone before Vaelgor’s obsidian throne.',
  },

  // Treasure Chests
  {
    id: 'chest_greenhaven',
    type: 'chest',
    name: 'Old Mill Supply Chest',
    region: 'greenhaven',
    position: [-14, 10],
    description: 'Contains traveling supplies and a Dawnblade edge whetstone.',
    rewardItemId: 'dawn_elixir',
  },
  {
    id: 'chest_forest',
    type: 'chest',
    name: 'Druid Hollow Coffer',
    region: 'whispering_forest',
    position: [-86, -28],
    description: 'Ancient wooden chest bound in silver ivy.',
    rewardItemId: 'sylvan_bow',
  },
  {
    id: 'chest_frost',
    type: 'chest',
    name: 'Frostfang Vault',
    region: 'frostfang',
    position: [-76, -104],
    description: 'Frozen reliquary holding enchanted winter mail.',
    rewardItemId: 'frostguard_cloak',
  },
  {
    id: 'chest_sunken',
    type: 'chest',
    name: 'Sunken Royal Coffer',
    region: 'sunken_kingdom',
    position: [-92, 72],
    description: 'Pearl-encrusted chest from the fallen sea palace.',
    rewardItemId: 'abyssal_staff',
  },
  {
    id: 'chest_desert',
    type: 'chest',
    name: 'Pyramid Chamber Reliquary',
    region: 'golden_desert',
    position: [92, 42],
    description: 'Gilded sarcophagus chest of the Sun Kings.',
    rewardItemId: 'sunfire_blade',
  },
  {
    id: 'chest_shadow',
    type: 'chest',
    name: 'Umbral Armory Cache',
    region: 'shadowlands',
    position: [94, -64],
    description: 'Forged obsidian armor cache.',
    rewardItemId: 'nightweaver_coat',
  },
  {
    id: 'chest_celestial',
    type: 'chest',
    name: 'Astral Vault',
    region: 'celestial_islands',
    position: [52, 102],
    description: 'A starlight reliquary of the sky weavers.',
    rewardItemId: 'starlight_greatsword',
  },

  // Fishing Spots
  {
    id: 'fish_greenhaven',
    type: 'fishing',
    name: 'Greenhaven Riverbank',
    region: 'greenhaven',
    position: [12, 16],
    description: 'Cast a line into the clear valley stream to catch Silver Trout and restore vitality.',
  },
  {
    id: 'fish_oasis',
    type: 'fishing',
    name: 'Sunspire Oasis Pool',
    region: 'golden_desert',
    position: [67, 23],
    description: 'Rare Golden Koi swim beneath the desert palms.',
  },
  {
    id: 'fish_sunken',
    type: 'fishing',
    name: 'Coral Lagoon Shoal',
    region: 'sunken_kingdom',
    position: [-65, 58],
    description: 'Luminous Moonfish dart among the sunken marble columns.',
  },

  // Photography Viewpoints
  {
    id: 'photo_greenhaven',
    type: 'photo',
    name: 'Overlook Ridge',
    region: 'greenhaven',
    position: [18, -14],
    description: 'Capture a panoramic view of Greenhaven Village and the crimson sky omen.',
  },
  {
    id: 'photo_celestial',
    type: 'photo',
    name: 'Cloud Sea Spire',
    region: 'celestial_islands',
    position: [48, 86],
    description: 'Take a photograph looking out across the floating islands and waterfalls.',
  },
  {
    id: 'photo_capital',
    type: 'photo',
    name: 'Architects’ Promenade',
    region: 'forgotten_capital',
    position: [10, -104],
    description: 'Frame the colossal broken statues of the Forgotten Capital.',
  },

  // Ancient Lore Mysteries
  {
    id: 'lore_1',
    type: 'lore',
    name: 'Tablet of the Seven Guardians',
    region: 'whispering_forest',
    position: [-72, -30],
    description: 'Carved stone chronicling how seven guardians sealed the Void King.',
    loreText:
      '“Seven Guardians forged seven Echo Crystals from the First Star. Yet when the Void King fell, one Architect refused to destroy his heart — dividing light and shadow into twin bloodlines.”',
  },
  {
    id: 'lore_2',
    type: 'lore',
    name: 'Frozen Chronicle of Boreas',
    region: 'frostfang',
    position: [-58, -98],
    description: 'Runes preserved in eternal ice.',
    loreText:
      '“The blood of the First Architect sleeps in a quiet valley. When the sky bleeds crimson, the Echo Mark shall awaken on the child who carries both light and void.”',
  },
  {
    id: 'lore_3',
    type: 'lore',
    name: 'Sunken Sea-Hymn Stele',
    region: 'sunken_kingdom',
    position: [-84, 58],
    description: 'A waterproof bronze plaque inscribed by the Sea Priestesses.',
    loreText:
      '“The Void King was not born evil; he was the Architect’s grief given crown and blade. Only one who shares his soul can mend what was sundered.”',
  },
  {
    id: 'lore_4',
    type: 'lore',
    name: 'Imperial Truth Monolith',
    region: 'forgotten_capital',
    position: [-8, -116],
    description: 'The central memory pillar of the Forgotten Capital.',
    loreText:
      '“Arin and Lyra are the final descendants of Architect Aurelius. Lyra holds the key of Harmony; Arin bears the Echo Mark — the lost half of Vaelgor’s own fractured essence.”',
  },
];

export const ENEMY_SPAWNS: EnemySpawn[] = [
  // Whispering Forest
  {
    id: 'wolf_1',
    type: 'wolf',
    name: 'Timber Direwolf',
    region: 'whispering_forest',
    position: [-54, -10],
    level: 2,
    maxHp: 90,
    attack: 10,
    speed: 6.2,
    isBoss: false,
  },
  {
    id: 'wolf_2',
    type: 'wolf',
    name: 'Mossfang Wolf',
    region: 'whispering_forest',
    position: [-68, -26],
    level: 2,
    maxHp: 105,
    attack: 11,
    speed: 6.4,
    isBoss: false,
  },
  {
    id: 'boss_forest',
    type: 'forest_stalker',
    name: 'Thornback Elder',
    region: 'whispering_forest',
    position: [-82, -20],
    level: 3,
    maxHp: 340,
    attack: 18,
    speed: 4.5,
    isBoss: true,
    crystalDrop: 'verdant_heart',
    loreIntro: 'Corrupted by the red omen, the ancient forest guardian rises from glowing roots.',
  },

  // Frostfang Mountains
  {
    id: 'drake_frost_1',
    type: 'flying_drake',
    name: 'Rimewing Drake',
    region: 'frostfang',
    position: [-52, -88],
    level: 4,
    maxHp: 140,
    attack: 14,
    speed: 5.5,
    isBoss: false,
  },
  {
    id: 'boss_frost',
    type: 'ice_giant',
    name: 'Glacius, Frost Colossus',
    region: 'frostfang',
    position: [-65, -96],
    level: 5,
    maxHp: 460,
    attack: 22,
    speed: 3.8,
    isBoss: true,
    crystalDrop: 'glacial_shard',
    loreIntro: 'An ancient sentinel of living ice blocks the Temple of Boreas.',
  },

  // Sunken Kingdom
  {
    id: 'warrior_sunken_1',
    type: 'ancient_warrior',
    name: 'Tidebound Sentinel',
    region: 'sunken_kingdom',
    position: [-76, 60],
    level: 5,
    maxHp: 155,
    attack: 15,
    speed: 4.6,
    isBoss: false,
  },
  {
    id: 'boss_sunken',
    type: 'leviathan',
    name: 'Abyssal Leviathan',
    region: 'sunken_kingdom',
    position: [-88, 66],
    level: 6,
    maxHp: 520,
    attack: 24,
    speed: 4.8,
    isBoss: true,
    crystalDrop: 'tidal_tear',
    loreIntro: 'Serpent sovereign of the sunken marble depths.',
  },

  // Golden Desert
  {
    id: 'drake_desert_1',
    type: 'flying_drake',
    name: 'Emberwing Wyvern',
    region: 'golden_desert',
    position: [68, 34],
    level: 6,
    maxHp: 170,
    attack: 17,
    speed: 5.8,
    isBoss: false,
  },
  {
    id: 'boss_desert',
    type: 'solar_wyrm',
    name: 'Ignis, Solar Dragon',
    region: 'golden_desert',
    position: [84, 38],
    level: 7,
    maxHp: 580,
    attack: 26,
    speed: 5.0,
    isBoss: true,
    crystalDrop: 'solar_ember',
    loreIntro: 'A blazing fire dragon circling the Sunspire Pyramid.',
  },

  // Shadowlands
  {
    id: 'shadow_1',
    type: 'shadow_beast',
    name: 'Umbral Stalker',
    region: 'shadowlands',
    position: [72, -48],
    level: 7,
    maxHp: 195,
    attack: 19,
    speed: 6.5,
    isBoss: false,
  },
  {
    id: 'boss_shadow',
    type: 'lord_malakor',
    name: 'Lord Malakor, Ash Betrayer',
    region: 'shadowlands',
    position: [88, -56],
    level: 8,
    maxHp: 640,
    attack: 28,
    speed: 5.4,
    isBoss: true,
    crystalDrop: 'umbral_seal',
    loreIntro: 'Once a sworn protector of the realm, now bound to the Void’s whisper.',
  },

  // Celestial Islands
  {
    id: 'warrior_celestial_1',
    type: 'ancient_warrior',
    name: 'Aether Paladin',
    region: 'celestial_islands',
    position: [38, 86],
    level: 8,
    maxHp: 210,
    attack: 20,
    speed: 5.0,
    isBoss: false,
  },
  {
    id: 'boss_celestial',
    type: 'aether_warden',
    name: 'Seraphim Aether Warden',
    region: 'celestial_islands',
    position: [46, 98],
    level: 9,
    maxHp: 680,
    attack: 29,
    speed: 5.2,
    isBoss: true,
    crystalDrop: 'astral_prism',
    loreIntro: 'Winged celestial construct testing whether Arin is worthy of the Astral Prism.',
  },

  // Forgotten Capital
  {
    id: 'machine_1',
    type: 'ancient_warrior',
    name: 'Imperial Automaton',
    region: 'forgotten_capital',
    position: [12, -104],
    level: 9,
    maxHp: 230,
    attack: 21,
    speed: 4.5,
    isBoss: false,
  },
  {
    id: 'boss_capital',
    type: 'ancient_machine',
    name: 'Chronos Prime Colossus',
    region: 'forgotten_capital',
    position: [0, -114],
    level: 9,
    maxHp: 740,
    attack: 31,
    speed: 4.1,
    isBoss: true,
    crystalDrop: 'echo_core',
    loreIntro: 'The colossal brass-and-crystal guardian of the First Architects’ greatest secret.',
  },

  // Void Realm
  {
    id: 'boss_void_king',
    type: 'void_king',
    name: 'Vaelgor, The Void King',
    region: 'void_realm',
    position: [0, -182],
    level: 10,
    maxHp: 1100,
    attack: 36,
    speed: 5.6,
    isBoss: true,
    loreIntro: 'The ancient sovereign of shattered echoes — and the dark mirror of Arin’s own soul.',
  },
];
