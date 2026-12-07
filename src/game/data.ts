import type {
  AchievementDef,
  ChallengeDef,
  RunContext,
  BuildingDef,
  BuildingType,
  CloakId,
  ComputedTowerStats,
  DifficultyModifier,
  DraftCard,
  EnemyKind,
  HatId,
  LevelDef,
  LoadoutItem,
  MagicSchool,
  MountId,
  NightWave,
  Resources,
  TowerRecipe,
  WandId,
} from './types';

export const SCHOOL_META: Record<
  MagicSchool,
  {
    name: string;
    short: string;
    color: string;
    lightColor: string;
    darkColor: string;
    glow: string;
    trait: string;
  }
> = {
  holy: {
    name: 'Holy',
    short: 'HLY',
    color: '#e9cc74',
    lightColor: '#f8e9b0',
    darkColor: '#9e7d34',
    glow: 'rgba(233, 204, 116, 0.45)',
    trait: 'Smites, radiant beams & healing/buff auras',
  },
  arcane: {
    name: 'Arcane',
    short: 'ARC',
    color: '#82bfdc',
    lightColor: '#bfe3f2',
    darkColor: '#457691',
    glow: 'rgba(130, 191, 220, 0.45)',
    trait: 'High speed, range & prismatic laser beams',
  },
  necrotic: {
    name: 'Necrotic',
    short: 'NEC',
    color: '#c08acf',
    lightColor: '#e2c4eb',
    darkColor: '#6c497a',
    glow: 'rgba(192, 138, 207, 0.45)',
    trait: 'Curses, slows, armor shred & raging twisters',
  },
  engineering: {
    name: 'Engineering',
    short: 'ENG',
    color: '#d7a66d',
    lightColor: '#f0cfa3',
    darkColor: '#8a5d32',
    glow: 'rgba(215, 166, 109, 0.45)',
    trait: 'Animated catapults, splash bombs & tower golems',
  },
};

export const SCHOOLS: MagicSchool[] = ['holy', 'arcane', 'necrotic', 'engineering'];

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  castle: {
    type: 'castle',
    name: 'Castle Keep',
    hotkey: '',
    shortDesc: 'Heart of your kingdom. If it falls, all is lost!',
    cost: { wood: 0, stone: 0, gold: 0 },
    radius: 3.1,
    maxHp: 900,
    maxTier: 3,
    upgradeCostMult: 1.5,
    income: { gold: 18 },
    accentColor: '#3b74d9',
  },
  tower: {
    type: 'tower',
    name: 'Watchtower',
    hotkey: '1',
    shortDesc: '3 Rune sockets. Craft elemental magic towers!',
    cost: { wood: 24, stone: 18, gold: 12 },
    radius: 1.35,
    maxHp: 220,
    maxTier: 3,
    upgradeCostMult: 1.65,
    range: 13.5,
    accentColor: '#c46bff',
  },
  wall: {
    type: 'wall',
    name: 'Stone Wall',
    hotkey: '2',
    shortDesc: 'Sturdy crenelated barrier to block & funnel demons.',
    cost: { wood: 8, stone: 14, gold: 0 },
    radius: 1.25,
    maxHp: 420,
    maxTier: 3,
    upgradeCostMult: 1.5,
    accentColor: '#d9d2c0',
  },
  homestead: {
    type: 'homestead',
    name: 'Homestead',
    hotkey: '3',
    shortDesc: '+2 Villager workers & Gold tax every dawn.',
    cost: { wood: 26, stone: 6, gold: 8 },
    radius: 1.45,
    maxHp: 170,
    maxTier: 3,
    upgradeCostMult: 1.55,
    income: { gold: 16 },
    villagersAdded: 2,
    accentColor: '#e56f49',
  },
  lumberyard: {
    type: 'lumberyard',
    name: 'Lumberyard',
    hotkey: '4',
    shortDesc: 'Produces Wood each dawn (T3 blue-roofed boost).',
    cost: { wood: 18, stone: 8, gold: 10 },
    radius: 1.5,
    maxHp: 180,
    maxTier: 3,
    upgradeCostMult: 1.6,
    income: { wood: 26 },
    accentColor: '#67b952',
  },
  quarry: {
    type: 'quarry',
    name: 'Stone Quarry',
    hotkey: '5',
    shortDesc: 'Produces Stone each dawn (T3 blue-roofed boost).',
    cost: { wood: 24, stone: 6, gold: 14 },
    radius: 1.55,
    maxHp: 210,
    maxTier: 3,
    upgradeCostMult: 1.6,
    income: { stone: 22 },
    accentColor: '#98a6b8',
  },
  mill: {
    type: 'mill',
    name: 'Windmill Silo',
    hotkey: '6',
    shortDesc: 'Harvests grain & berries into generous dawn Gold.',
    cost: { wood: 28, stone: 10, gold: 12 },
    radius: 1.55,
    maxHp: 185,
    maxTier: 3,
    upgradeCostMult: 1.6,
    income: { gold: 28 },
    accentColor: '#f2bf49',
  },
  barracks: {
    type: 'barracks',
    name: 'Swordsman Barracks',
    hotkey: '7',
    shortDesc: 'Trains 3 armored Knights (rally with R).',
    cost: { wood: 30, stone: 18, gold: 22 },
    radius: 1.75,
    maxHp: 280,
    maxTier: 3,
    upgradeCostMult: 1.65,
    soldiersAdded: 3,
    accentColor: '#3b74d9',
  },
  shrine: {
    type: 'shrine',
    name: 'Healing Shrine',
    hotkey: '8',
    shortDesc: 'Radiant marble sanctuary that heals nearby allies.',
    cost: { wood: 14, stone: 22, gold: 24 },
    radius: 1.3,
    maxHp: 210,
    maxTier: 2,
    upgradeCostMult: 1.7,
    range: 9.5,
    accentColor: '#48d6c4',
  },
};

export const BUILDABLE_TYPES: BuildingType[] = [
  'tower',
  'wall',
  'homestead',
  'lumberyard',
  'quarry',
  'mill',
  'barracks',
  'shrine',
];

const RAW_TOWER_RECIPES: TowerRecipe[] = [
  {
    id: 'watchtower',
    name: 'Watchtower',
    key: 'none',
    exampleRunes: [],
    style: 'arrow',
    description: 'Reliable stone sentry firing swift iron bolts. Socket up to 3 Runes to transform it!',
    damageMult: 1.0,
    fireRateMult: 1.0,
    rangeMult: 1.0,
    splashRadius: 0,
    slowFactor: 0,
    armorShred: 0,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#f5e6c4',
    roofColor: '#3b6fc9',
    accentColor: '#d9c69e',
    badgeText: 'Base',
  },
  {
    id: 'arcane_spire',
    name: 'Arcane Spire',
    key: 'arcane',
    exampleRunes: ['arcane'],
    style: 'arcane_bolt',
    description: 'Fires swift violet-pink bolts with extended crystalline range.',
    damageMult: 1.15,
    fireRateMult: 1.28,
    rangeMult: 1.18,
    splashRadius: 0,
    slowFactor: 0,
    armorShred: 0,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#82bfdc',
    roofColor: '#567f99',
    accentColor: '#b4dced',
    badgeText: 'Pure Arcane',
  },
  {
    id: 'blight_mortar',
    name: 'Blight Mortar',
    key: 'engineering+necrotic',
    exampleRunes: ['necrotic', 'engineering'],
    style: 'blight_mortar',
    description: 'Lobs volatile venom-fire bombs that explode in a slowing, armor-shredding cloud.',
    damageMult: 1.65,
    fireRateMult: 0.72,
    rangeMult: 1.12,
    splashRadius: 3.4,
    slowFactor: 0.34,
    armorShred: 0.25,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#c797b8',
    roofColor: '#6f5c68',
    accentColor: '#d7a66d',
    badgeText: 'Necro × Eng',
  },
  {
    id: 'catapult_tower',
    name: 'Catapult Bastion',
    key: 'engineering',
    exampleRunes: ['engineering'],
    style: 'catapult',
    description: 'Swings a heavy timber catapult arm to launch explosive splash boulders.',
    damageMult: 1.75,
    fireRateMult: 0.62,
    rangeMult: 1.12,
    splashRadius: 3.0,
    slowFactor: 0,
    armorShred: 0,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#d7a66d',
    roofColor: '#9c6e46',
    accentColor: '#ebd0a4',
    badgeText: 'Pure Eng',
  },
  {
    id: 'golem_forge',
    name: 'Tower Golem Forge',
    key: 'engineering+holy',
    exampleRunes: ['holy', 'engineering'],
    style: 'golem_forge',
    description: 'Awakens a tanky Crystal Golem sentinel that blocks enemies & hurls bright pink-gold orbs!',
    damageMult: 1.25,
    fireRateMult: 0.9,
    rangeMult: 1.0,
    splashRadius: 1.8,
    slowFactor: 0,
    armorShred: 0,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 6,
    spawnsGolem: true,
    beamColor: '#e4be7a',
    roofColor: '#a68248',
    accentColor: '#f2dba0',
    badgeText: 'Holy × Eng',
  },
  {
    id: 'necro_lantern',
    name: 'Soul Lantern',
    key: 'necrotic',
    exampleRunes: ['necrotic'],
    style: 'necro_bolt',
    description: 'Curses foes with emerald hex-bolts that slow movement and shred armor.',
    damageMult: 1.1,
    fireRateMult: 1.05,
    rangeMult: 1.05,
    splashRadius: 0.9,
    slowFactor: 0.35,
    armorShred: 0.28,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#c08acf',
    roofColor: '#6f557a',
    accentColor: '#d9b5e3',
    badgeText: 'Pure Necro',
  },
  {
    id: 'plague_vortex',
    name: 'Plague Vortex',
    key: 'necrotic*3',
    exampleRunes: ['necrotic', 'necrotic', 'necrotic'],
    style: 'twister',
    description: 'Unleashes raging emerald twisters that swirl through crowds, dragging and shredding demons!',
    damageMult: 1.35,
    fireRateMult: 0.56,
    rangeMult: 1.16,
    splashRadius: 3.3,
    slowFactor: 0.48,
    armorShred: 0.4,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#b982cc',
    roofColor: '#5e466b',
    accentColor: '#dcb9e8',
    badgeText: '3× Necrotic',
  },
  {
    id: 'prism_beacon',
    name: 'Prism Beacon',
    key: 'arcane+holy',
    exampleRunes: ['holy', 'arcane'],
    style: 'laser',
    description: 'Channels a focused golden-violet laser beam that melts armored targets & slows them.',
    damageMult: 1.38,
    fireRateMult: 1.32,
    rangeMult: 1.24,
    splashRadius: 0,
    slowFactor: 0.22,
    armorShred: 0.15,
    auraSpeedBonus: 0.1,
    auraDamageBonus: 0,
    healPerSec: 4,
    spawnsGolem: false,
    beamColor: '#b8d7e0',
    roofColor: '#648394',
    accentColor: '#e9cc74',
    badgeText: 'Holy × Arcane',
  },
  {
    id: 'prismatic_obelisk',
    name: 'Prismatic Obelisk',
    key: 'arcane*3',
    exampleRunes: ['arcane', 'arcane', 'arcane'],
    style: 'laser',
    description: 'Masterwork arcane crystal unleashing a devastating continuous prismatic laser beam!',
    damageMult: 1.65,
    fireRateMult: 1.6,
    rangeMult: 1.38,
    splashRadius: 1.2,
    slowFactor: 0.18,
    armorShred: 0.2,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#91c9e6',
    roofColor: '#4c7794',
    accentColor: '#c2e4f5',
    badgeText: '3× Arcane',
  },
  {
    id: 'radiant_belfry',
    name: 'Radiant Belfry',
    key: 'holy',
    exampleRunes: ['holy'],
    style: 'holy_bolt',
    description: 'Fires purifying golden lances and gently mends nearby knights and your Wizard.',
    damageMult: 1.2,
    fireRateMult: 1.04,
    rangeMult: 1.08,
    splashRadius: 0.6,
    slowFactor: 0,
    armorShred: 0,
    auraSpeedBonus: 0.08,
    auraDamageBonus: 0.08,
    healPerSec: 7,
    spawnsGolem: false,
    beamColor: '#e9cc74',
    roofColor: '#b89448',
    accentColor: '#f6e4a8',
    badgeText: 'Pure Holy',
  },
  {
    id: 'siege_bombard',
    name: 'Siege Bombard',
    key: 'engineering*3',
    exampleRunes: ['engineering', 'engineering', 'engineering'],
    style: 'catapult',
    description: 'Colossal clockwork catapult hurling meteoric fire-boulders with massive blast radius!',
    damageMult: 2.9,
    fireRateMult: 0.54,
    rangeMult: 1.28,
    splashRadius: 4.5,
    slowFactor: 0,
    armorShred: 0.25,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#d9965b',
    roofColor: '#8c5a3c',
    accentColor: '#ecc193',
    badgeText: '3× Engineering',
  },
  {
    id: 'solar_sanctum',
    name: 'Solar Sanctum',
    key: 'holy*3',
    exampleRunes: ['holy', 'holy', 'holy'],
    style: 'solar_pillar',
    description: 'Calls down heavenly sunburst pillars while inspiring nearby towers & healing allies!',
    damageMult: 2.05,
    fireRateMult: 0.92,
    rangeMult: 1.22,
    splashRadius: 3.1,
    slowFactor: 0,
    armorShred: 0.2,
    auraSpeedBonus: 0.22,
    auraDamageBonus: 0.25,
    healPerSec: 16,
    spawnsGolem: false,
    beamColor: '#f0d884',
    roofColor: '#bd9642',
    accentColor: '#faf0c3',
    badgeText: '3× Holy',
  },
  {
    id: 'tesla_coil',
    name: 'Clockwork Tesla',
    key: 'arcane+engineering',
    exampleRunes: ['arcane', 'engineering'],
    style: 'tesla',
    description: 'Rapid-fire crackling arc-bolts that shock tight formations with copper-violet precision.',
    damageMult: 1.15,
    fireRateMult: 1.65,
    rangeMult: 1.16,
    splashRadius: 2.1,
    slowFactor: 0.15,
    armorShred: 0,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#9bd2e3',
    roofColor: '#54738f',
    accentColor: '#d7a66d',
    badgeText: 'Arcane × Eng',
  },
  {
    id: 'triune_spire',
    name: 'Triune Arch-Spire',
    key: 'triune',
    exampleRunes: ['holy', 'arcane', 'necrotic'],
    style: 'triune_beam',
    description: 'Harmonizes 3 distinct magic schools into multi-target elemental rays and a tower aura!',
    damageMult: 1.72,
    fireRateMult: 1.24,
    rangeMult: 1.28,
    splashRadius: 2.0,
    slowFactor: 0.28,
    armorShred: 0.25,
    auraSpeedBonus: 0.18,
    auraDamageBonus: 0.18,
    healPerSec: 9,
    spawnsGolem: false,
    beamColor: '#fff08a',
    roofColor: '#2e7d9e',
    accentColor: '#f7c948',
    badgeText: '3-School',
  },
  {
    id: 'twilight_aura',
    name: 'Twilight Aura Spire',
    key: 'holy+necrotic',
    exampleRunes: ['holy', 'necrotic'],
    style: 'aura_spire',
    description: 'Radiates a powerful enhancement aura empowering nearby towers while smiting cursed foes.',
    damageMult: 1.2,
    fireRateMult: 1.05,
    rangeMult: 1.15,
    splashRadius: 1.4,
    slowFactor: 0.25,
    armorShred: 0.25,
    auraSpeedBonus: 0.3,
    auraDamageBonus: 0.28,
    healPerSec: 10,
    spawnsGolem: false,
    beamColor: '#d9c4b0',
    roofColor: '#7f7268',
    accentColor: '#e9cc74',
    badgeText: 'Holy × Necro',
  },
  {
    id: 'wraith_cyclone',
    name: 'Wraith Cyclone',
    key: 'arcane+necrotic',
    exampleRunes: ['arcane', 'necrotic'],
    style: 'twister',
    description: 'Summons fast astral-emerald twisters that sweep along enemy paths and sap demon strength.',
    damageMult: 1.18,
    fireRateMult: 0.76,
    rangeMult: 1.22,
    splashRadius: 2.8,
    slowFactor: 0.42,
    armorShred: 0.3,
    auraSpeedBonus: 0,
    auraDamageBonus: 0,
    healPerSec: 0,
    spawnsGolem: false,
    beamColor: '#9fb6db',
    roofColor: '#566882',
    accentColor: '#c08acf',
    badgeText: 'Arcane × Necro',
  },
];

export const TOWER_RECIPES: TowerRecipe[] = [...RAW_TOWER_RECIPES].sort((a, b) =>
  a.name.localeCompare(b.name)
);

const RECIPE_BY_KEY = new Map<string, TowerRecipe>(
  TOWER_RECIPES.map((r) => [r.key, r])
);

export function resolveTowerRecipe(runes: MagicSchool[]): TowerRecipe {
  if (runes.length === 0) return RECIPE_BY_KEY.get('none')!;
  const unique = Array.from(new Set(runes)).sort();
  if (unique.length === 1) {
    if (runes.length >= 3) {
      const triple = RECIPE_BY_KEY.get(`${unique[0]}*3`);
      if (triple) return triple;
    }
    return RECIPE_BY_KEY.get(unique[0]) ?? RECIPE_BY_KEY.get('none')!;
  }
  if (unique.length === 2) {
    const pairKey = `${unique[0]}+${unique[1]}`;
    return RECIPE_BY_KEY.get(pairKey) ?? RECIPE_BY_KEY.get('none')!;
  }
  return RECIPE_BY_KEY.get('triune')!;
}

export interface GlobalBuffs {
  towerDamage: number;
  towerRange: number;
  towerSpeed: number;
  castleHp: number;
  soldierPower: number;
  gathererYield: number;
  wallHp: number;
  heroHp: number;
}

export function createDefaultBuffs(): GlobalBuffs {
  return {
    towerDamage: 1,
    towerRange: 1,
    towerSpeed: 1,
    castleHp: 1,
    soldierPower: 1,
    gathererYield: 1,
    wallHp: 1,
    heroHp: 1,
  };
}

export function computeTowerStats(
  runes: MagicSchool[],
  tier: number,
  buffs: GlobalBuffs,
  extraAuraDmg = 0,
  extraAuraSpd = 0
): ComputedTowerStats {
  const recipe = resolveTowerRecipe(runes);
  // Each socketed rune grants flat power scaling too (with subtle school nuance)
  const runeCountScale = 1 + runes.length * 0.24;
  const tierDmgScale = 1 + (tier - 1) * 0.42;
  const tierRangeBonus = (tier - 1) * 1.4;

  // Individual rune fine-tuning bonuses so 2nd/3rd duplicate rune always feels crisp
  let extraDmg = 0;
  let extraSpd = 0;
  let extraRng = 0;
  for (const r of runes) {
    if (r === 'holy') extraDmg += 0.08;
    if (r === 'arcane') {
      extraSpd += 0.09;
      extraRng += 0.05;
    }
    if (r === 'necrotic') extraDmg += 0.06;
    if (r === 'engineering') extraDmg += 0.14;
  }

  const baseDamage = 20;
  const baseFireRate = 1.15;
  const baseRange = BUILDING_DEFS.tower.range ?? 13.5;

  const damage = Math.round(
    baseDamage *
      recipe.damageMult *
      runeCountScale *
      tierDmgScale *
      (1 + extraDmg) *
      buffs.towerDamage *
      (1 + extraAuraDmg)
  );
  const fireRate = Number(
    (
      baseFireRate *
      recipe.fireRateMult *
      (1 + extraSpd) *
      buffs.towerSpeed *
      (1 + extraAuraSpd)
    ).toFixed(2)
  );
  const range = Number(
    (
      (baseRange * recipe.rangeMult * (1 + extraRng) + tierRangeBonus) *
      buffs.towerRange
    ).toFixed(1)
  );

  return {
    recipe,
    damage,
    fireRate,
    range,
    splashRadius: recipe.splashRadius,
    slowFactor: recipe.slowFactor,
    auraBonus: Math.round(
      ((recipe.auraDamageBonus + recipe.auraSpeedBonus) / 2) * 100
    ),
    healPerSec: Math.round(recipe.healPerSec * (1 + (tier - 1) * 0.35)),
    spawnsGolem: recipe.spawnsGolem,
  };
}

export function getUpgradeCost(type: BuildingType, currentTier: number): Resources | null {
  const def = BUILDING_DEFS[type];
  if (currentTier >= def.maxTier) return null;
  if (type === 'castle') {
    const base = currentTier === 1 ? { wood: 55, stone: 50, gold: 45 } : { wood: 95, stone: 90, gold: 85 };
    return base;
  }
  const m = Math.pow(def.upgradeCostMult, currentTier);
  return {
    wood: Math.round(def.cost.wood * m),
    stone: Math.round(def.cost.stone * m),
    gold: Math.round(Math.max(10, def.cost.gold * m + 8 * currentTier)),
  };
}

export const ENEMY_SPECS: Record<
  EnemyKind,
  {
    name: string;
    hp: number;
    speed: number;
    damage: number;
    attackRate: number;
    range: number;
    radius: number;
    goldDrop: number;
    scoreValue: number;
    flying?: boolean;
    siege?: boolean;
    isBoss?: boolean;
    armor?: number; // flat % damage reduction (bypassed by Arcane & shred)
    holyWeak?: boolean; // takes double damage from Holy
    phasing?: boolean; // drifts over walls, ignores knights
    splitsInto?: number; // spawns N imps on death
    healer?: boolean;
    trait: string;
    bodyColor: string;
    accentColor: string;
  }
> = {
  imp: {
    name: 'Crimson Imp',
    trait: 'Swarming fodder. Fast, fragile and numerous.',
    hp: 54,
    speed: 4.5,
    damage: 11,
    attackRate: 1.1,
    range: 1.4,
    radius: 0.45,
    goldDrop: 3,
    scoreValue: 25,
    bodyColor: '#b96c6c',
    accentColor: '#e8d889',
  },
  brute: {
    name: 'Horned Brute',
    trait: 'Sturdy melee bruiser that smashes walls and towers.',
    hp: 195,
    speed: 2.7,
    damage: 24,
    attackRate: 0.75,
    range: 1.75,
    radius: 0.72,
    goldDrop: 7,
    scoreValue: 65,
    bodyColor: '#965156',
    accentColor: '#e8d084',
  },
  caster: {
    name: 'Ash Hellcaster',
    trait: 'Ranged caster — lobs hexes at structures from afar.',
    hp: 86,
    speed: 3.15,
    damage: 16,
    attackRate: 0.78,
    range: 8.2,
    radius: 0.5,
    goldDrop: 6,
    scoreValue: 55,
    bodyColor: '#6d577c',
    accentColor: '#d1a4df',
  },
  bat: {
    name: 'Shadow Fiend',
    trait: 'Flying — soars over walls and knights.',
    hp: 68,
    speed: 5.5,
    damage: 13,
    attackRate: 1.2,
    range: 1.45,
    radius: 0.48,
    goldDrop: 5,
    scoreValue: 45,
    flying: true,
    bodyColor: '#544a66',
    accentColor: '#e5d48a',
  },
  catapult: {
    name: 'Siege Catapult',
    trait: 'Siege — outranges towers. Hunt it down early!',
    hp: 410,
    speed: 1.85,
    damage: 48,
    attackRate: 0.36,
    range: 10.5,
    radius: 1.25,
    goldDrop: 18,
    scoreValue: 160,
    siege: true,
    bodyColor: '#62565c',
    accentColor: '#e59d63',
  },
  warden: {
    name: 'Iron Warden',
    trait: 'Armored — shrugs off 50% damage. Arcane & armor-shred pierce it.',
    hp: 250,
    speed: 2.35,
    damage: 22,
    attackRate: 0.7,
    range: 1.7,
    radius: 0.7,
    goldDrop: 9,
    scoreValue: 80,
    armor: 0.5,
    bodyColor: '#6f747c',
    accentColor: '#9fd7ff',
  },
  hulk: {
    name: 'Bile Hulk',
    trait: 'Bursts into 3 Imps when slain. Splash damage shines here.',
    hp: 330,
    speed: 2.0,
    damage: 30,
    attackRate: 0.6,
    range: 1.9,
    radius: 0.95,
    goldDrop: 10,
    scoreValue: 95,
    splitsInto: 3,
    bodyColor: '#7d8a4f',
    accentColor: '#e2f27a',
  },
  wraith: {
    name: 'Grave Wraith',
    trait: 'Phasing — drifts over walls & knights. Holy deals double damage.',
    hp: 120,
    speed: 3.7,
    damage: 15,
    attackRate: 1.0,
    range: 1.5,
    radius: 0.5,
    goldDrop: 5,
    scoreValue: 50,
    phasing: true,
    holyWeak: true,
    bodyColor: '#8fb8b0',
    accentColor: '#c8fff1',
  },
  shaman: {
    name: 'Blood Shaman',
    trait: 'Healer — mends nearby demons. Prioritise it!',
    hp: 105,
    speed: 2.9,
    damage: 10,
    attackRate: 0.8,
    range: 6.5,
    radius: 0.5,
    goldDrop: 8,
    scoreValue: 70,
    healer: true,
    bodyColor: '#8a4a4f',
    accentColor: '#7dff9b',
  },
  boss: {
    name: 'Brimstone Dreadlord',
    trait: 'Boss — massive health, cleaving blows.',
    hp: 1650,
    speed: 2.15,
    damage: 58,
    attackRate: 0.65,
    range: 2.5,
    radius: 1.35,
    goldDrop: 60,
    scoreValue: 650,
    isBoss: true,
    bodyColor: '#5d3840',
    accentColor: '#f0b169',
  },
};

export const MOUNTS: LoadoutItem<MountId>[] = [
  {
    id: 'horse',
    name: 'Royal Steed',
    bonusText: 'Balanced gallop • +0% HP, 9.2 spd',
    color: '#9e6b46',
    secondaryColor: '#563927',
    unlockStars: 0,
    unlockHint: 'Starter mount',
  },
  {
    id: 'owl',
    name: 'Great Snow Owl',
    bonusText: 'Winged glide • +18% speed, -10% HP',
    color: '#ebe8df',
    secondaryColor: '#7b8a9e',
    unlockStars: 0,
    unlockHint: 'Unlocked by default',
  },
  {
    id: 'wolf',
    name: 'Ironmane Wolf',
    bonusText: 'Swift hunter • +14% speed, +12% wand dmg',
    color: '#5f6c7d',
    secondaryColor: '#d9e0e8',
    unlockStars: 3,
    unlockHint: "Challenge: Win Templar's Rest",
    unlockChallenge: 'templars_win',
  },
  {
    id: 'spider',
    name: 'Dusk Spider',
    bonusText: 'Armored crawler • +45% Max HP, sturdy stance',
    color: '#342c47',
    secondaryColor: '#9c54d4',
    unlockStars: 5,
    unlockHint: "Challenge: Win Fire & Brimstone",
    unlockChallenge: 'fire_win',
  },
];

export const HATS: LoadoutItem<HatId>[] = [
  {
    id: 'cobalt',
    name: 'Cobalt Wizard Hat',
    bonusText: '+10% Arcane & wand velocity',
    color: '#486e91',
    secondaryColor: '#d7b875',
    unlockStars: 0,
    unlockHint: 'Starter hat',
  },
  {
    id: 'emerald',
    name: 'Sage Harvester Hat',
    bonusText: '+30% harvest drops from trees, stone & crystals',
    color: '#547d62',
    secondaryColor: '#d7b875',
    unlockStars: 0,
    unlockHint: 'Unlocked by default',
  },
  {
    id: 'halo',
    name: 'Sunlit Halo Crown',
    bonusText: 'Nearby towers gain +14% attack speed',
    color: '#f5c242',
    secondaryColor: '#fff6c2',
    unlockStars: 2,
    unlockHint: "Challenge: Win The Glade",
    unlockChallenge: 'glade_win',
  },
  {
    id: 'necro',
    name: 'Wraithweaver Hood',
    bonusText: '+24% spell damage & faster cooldowns',
    color: '#294037',
    secondaryColor: '#3ee382',
    unlockStars: 6,
    unlockHint: "Challenge: Arch-Mage (Mage Haven)",
    unlockChallenge: 'mage_attuned',
  },
];

export const CLOAKS: LoadoutItem<CloakId>[] = [
  {
    id: 'sapphire',
    name: 'Royal Slate',
    bonusText: '+15 Max HP & Castle armor pride',
    color: '#4e7496',
    secondaryColor: '#d7b875',
    unlockStars: 0,
    unlockHint: 'Starter cloak',
  },
  {
    id: 'crimson',
    name: 'Terracotta Valor',
    bonusText: 'Knights gain +15% damage nearby',
    color: '#a8564c',
    secondaryColor: '#e2c57e',
    unlockStars: 0,
    unlockHint: 'Unlocked by default',
  },
  {
    id: 'gilded',
    name: 'Gilded Dawn',
    bonusText: '+12 bonus Gold every morning',
    color: '#d99a26',
    secondaryColor: '#fff2ba',
    unlockStars: 4,
    unlockHint: "Challenge: Templar's Favor",
    unlockChallenge: 'templars_tithe',
  },
  {
    id: 'astral',
    name: 'Astral Veil',
    bonusText: 'Blink Dash cooldown -30%',
    color: '#6b32a8',
    secondaryColor: '#e599ff',
    unlockStars: 7,
    unlockHint: "Challenge: Unbroken Wizard (Fire & Brimstone)",
    unlockChallenge: 'fire_hero',
  },
];

export const WANDS: LoadoutItem<WandId>[] = [
  {
    id: 'spark',
    name: 'Arcane Spark Staff',
    bonusText: 'Swift balanced cerulean bolts',
    color: '#8fc5cf',
    secondaryColor: '#6f5c45',
    unlockStars: 0,
    unlockHint: 'Starter wand',
  },
  {
    id: 'sunfire',
    name: 'Sunfire Staff',
    bonusText: 'Golden bolt with small heal pulse on hit',
    color: '#ffd54f',
    secondaryColor: '#d9962b',
    unlockStars: 0,
    unlockHint: 'Unlocked by default',
  },
  {
    id: 'blight',
    name: 'Blight Scepter',
    bonusText: 'Emerald splash orb that slows demons',
    color: '#34d375',
    secondaryColor: '#38303b',
    unlockStars: 3,
    unlockHint: "Challenge: Wild Hunt (The Glade)",
    unlockChallenge: 'glade_camps',
  },
  {
    id: 'clockwork',
    name: 'Clockwork Blunder-Rod',
    bonusText: 'Fires a punchy 3-bolt copper spread!',
    color: '#ff8a34',
    secondaryColor: '#665b54',
    unlockStars: 6,
    unlockHint: "Challenge: Win Mage Haven",
    unlockChallenge: 'mage_win',
  },
];

export const DIFFICULTY_MODIFIERS: DifficultyModifier[] = [
  {
    id: 'bountiful',
    name: 'Bountiful Lands',
    description: '+40% starting Wood, Stone & Gold. +1 extra starting Rune.',
    scoreMult: 0.85,
    positive: false,
  },
  {
    id: 'swift_night',
    name: 'Swift Night',
    description: 'Demon invaders move 20% faster during night waves.',
    scoreMult: 1.2,
    positive: true,
  },
  {
    id: 'iron_legion',
    name: 'Iron Legion',
    description: 'All enemies gain +30% Max HP.',
    scoreMult: 1.3,
    positive: true,
  },
  {
    id: 'fragile_keep',
    name: 'Fragile Keep',
    description: 'Your Castle Keep has 30% less Max HP.',
    scoreMult: 1.25,
    positive: true,
  },
  {
    id: 'blood_moon',
    name: 'Blood Moon',
    description: '+25% wave size — demons drop extra Runes!',
    scoreMult: 1.4,
    positive: true,
  },
];

function buildWaves(
  total: number,
  lanes: number,
  tierOffset: number,
  specials: { kind: EnemyKind; from: number; per: number }[] = []
): NightWave[] {
  const waves: NightWave[] = [];
  const titles = [
    'Scout Skirmish',
    'Imp Surge',
    'Ash & Horn',
    'Midnight Flank',
    'Siege Engines',
    'Demon Vanguard',
    'Crimson Tide',
    'Lord of the Breach',
  ];
  for (let n = 1; n <= total; n++) {
    const groups: NightWave['groups'] = [];
    const s = n + tierOffset;
    const activeLanes = n === 1 ? 1 : n === 2 ? Math.min(2, lanes) : Math.min(lanes, 1 + Math.floor(n / 1.4));
    for (let i = 0; i < activeLanes; i++) {
      const lane = (i + n - 1) % lanes;
      groups.push({
        kind: 'imp',
        count: Math.round(4 + s * 2.1),
        lane,
        delay: i * 1.4,
      });
      if (n >= 2 || tierOffset >= 1) {
        groups.push({
          kind: 'brute',
          count: Math.max(1, Math.floor((s - 0.5) * 0.85)),
          lane,
          delay: 2.2 + i * 1.6,
        });
      }
      if (n >= 3) {
        groups.push({
          kind: 'caster',
          count: Math.max(1, Math.floor((s - 1.5) * 0.7)),
          lane,
          delay: 3.4 + i * 1.2,
        });
      }
      if (n >= 4 && i % 2 === 0) {
        groups.push({
          kind: 'bat',
          count: Math.round(2 + s * 0.8),
          lane,
          delay: 1.8 + i,
        });
      }
      if (n >= 5 && i === 0) {
        groups.push({
          kind: 'catapult',
          count: Math.max(1, Math.floor((s - 3) * 0.45)),
          lane,
          delay: 5.0,
        });
      }
    }
    for (const sp of specials) {
      if (n < sp.from) continue;
      const lanesFor = Math.max(1, Math.min(activeLanes, 1 + Math.floor((n - sp.from) / 2)));
      for (let i = 0; i < lanesFor; i++) {
        groups.push({
          kind: sp.kind,
          count: Math.max(1, Math.round(sp.per + (n - sp.from) * sp.per * 0.5)),
          lane: (i + n) % lanes,
          delay: 2.6 + i * 1.3 + (sp.kind === 'shaman' ? 2.5 : 0),
        });
      }
    }
    if (n === total) {
      groups.push({
        kind: 'boss',
        count: 1,
        lane: 0,
        delay: 4.5,
      });
      if (tierOffset >= 3) {
        groups.push({
          kind: 'catapult',
          count: 2,
          lane: 1 % lanes,
          delay: 6.5,
        });
      }
    }
    const rA = SCHOOLS[(n - 1) % 4];
    const rB = SCHOOLS[(n + tierOffset) % 4];
    waves.push({
      night: n,
      title: n === total ? 'Dreadlord Assault' : titles[(n - 1) % titles.length],
      groups,
      runeReward: n >= 3 ? [rA, rB] : [rA],
    });
  }
  return waves;
}

export function buildEndlessWave(night: number, lanes: number): NightWave {
  const groups: NightWave['groups'] = [];
  const activeLanes = Math.min(lanes, night === 1 ? 2 : night <= 3 ? 3 : lanes);
  for (let i = 0; i < activeLanes; i++) {
    const lane = (i + night) % lanes;
    groups.push({
      kind: 'imp',
      count: Math.round(5 + night * 2.4),
      lane,
      delay: i * 1.1,
    });
    if (night >= 2) {
      groups.push({
        kind: 'brute',
        count: Math.round(1 + night * 0.85),
        lane,
        delay: 2.0 + i * 1.2,
      });
    }
    if (night >= 3) {
      groups.push({
        kind: 'caster',
        count: Math.round(1 + night * 0.65),
        lane,
        delay: 3.1 + i,
      });
    }
    if (night >= 4) {
      groups.push({
        kind: 'bat',
        count: Math.round(2 + night * 0.85),
        lane,
        delay: 1.5 + i * 0.8,
      });
    }
    if (night >= 5 && i % 2 === 0) {
      groups.push({
        kind: 'catapult',
        count: Math.max(1, Math.floor((night - 3) * 0.4)),
        lane,
        delay: 4.8 + i,
      });
    }
  }
  const endlessSpecials: [EnemyKind, number][] = [
    ['warden', 2],
    ['shaman', 3],
    ['hulk', 5],
    ['wraith', 6],
  ];
  for (const [kind, from] of endlessSpecials) {
    if (night < from) continue;
    groups.push({
      kind,
      count: Math.max(1, Math.round(1 + (night - from) * 0.55)),
      lane: (night + from) % lanes,
      delay: 3 + from * 0.4,
    });
  }
  if (night % 4 === 0) {
    groups.push({
      kind: 'boss',
      count: Math.max(1, Math.floor(night / 6)),
      lane: night % lanes,
      delay: 5.5,
    });
  }
  return {
    night,
    title: night % 4 === 0 ? `Boss Surge — Night ${night}` : `Endless Tide ${night}`,
    groups,
    runeReward: [SCHOOLS[night % 4], SCHOOLS[(night + 2) % 4]],
  };
}

export const LEVELS: LevelDef[] = [
  {
    id: 'glade',
    index: 1,
    name: 'The Glade',
    subtitle: 'Sunlit Parchment Isle',
    mechanicNote: 'Warm golden meadows, olive groves, winding sand roads & a cozy walled village.',
    totalNights: 5,
    startResources: { wood: 95, stone: 70, gold: 65 },
    startRunes: { holy: 1, arcane: 1, necrotic: 1, engineering: 1 },
    islandHalfW: 26,
    islandHalfD: 23,
    laneAngles: [0.32, Math.PI - 0.38, Math.PI * 1.48],
    treeCount: 44,
    rockCount: 22,
    bushCount: 12,
    campCount: 3,
    barrelCount: 5,
    starThresholds: [1800, 3100, 4400],
    dayDuration: 68,
    twist: {
      id: 'decrees',
      name: 'Royal Decrees',
      description:
        "A guided chain of royal decrees teaches the realm. Complete each to earn bonus supplies.",
      color: '#ebd08a',
    },
    palette: {
      name: 'Golden Glade',
      grassA: '#b8a778',
      grassB: '#c6b585',
      grassC: '#9b9668',
      plateauTop: '#c4b588',
      pathColor: '#d3b489',
      cliffTop: '#777078',
      cliffMid: '#6b6270',
      cliffBot: '#59515f',
      waterColor: '#426d68',
      waterDeep: '#315f5c',
      treeA: '#9c9b6c',
      treeB: '#b1a16e',
      treeC: '#869675',
      rockColor: '#a39e89',
      daySkyTop: '#3b645f',
      daySkyHorizon: '#446f69',
      daySunColor: '#ffe0a5',
      dayAmbientSky: '#fff0cb',
      dayAmbientGround: '#586d79',
      dayFog: '#446f69',
      nightSkyTop: '#212540',
      nightSkyHorizon: '#292d4c',
      nightMoonColor: '#9ca9e0',
      nightAmbientSky: '#7d89ba',
      nightAmbientGround: '#2f324a',
      nightFog: '#292d4c',
    },
    waves: buildWaves(5, 3, 0),
  },
  {
    id: 'templars_rest',
    index: 2,
    name: "Templar's Rest",
    subtitle: 'Amber Autumn Highlands',
    mechanicNote: 'Three sunlit approaches guarded by armored Iron Wardens.',
    totalNights: 6,
    startResources: { wood: 95, stone: 78, gold: 72 },
    startRunes: { holy: 2, arcane: 0, necrotic: 1, engineering: 1 },
    islandHalfW: 27,
    islandHalfD: 24,
    laneAngles: [0.0, (Math.PI * 2) / 3, (Math.PI * 4) / 3],
    treeCount: 40,
    rockCount: 24,
    bushCount: 12,
    campCount: 4,
    barrelCount: 6,
    starThresholds: [2600, 4200, 5800],
    dayDuration: 64,
    twist: {
      id: 'tithe',
      name: "Templar's Tithe",
      description:
        "Iron Wardens march. Survive a night without losing any building and the Templars tithe you a Holy rune + gold.",
      color: '#f3e6a6',
    },
    palette: {
      name: 'Autumn Highlands',
      grassA: '#bfa06e',
      grassB: '#ceb17e',
      grassC: '#a3895d',
      plateauTop: '#cbb080',
      pathColor: '#dcc39b',
      cliffTop: '#7f6e68',
      cliffMid: '#6b5b58',
      cliffBot: '#564949',
      waterColor: '#3f626e',
      waterDeep: '#2e4e59',
      treeA: '#b8764c',
      treeB: '#c89b58',
      treeC: '#9c5d48',
      rockColor: '#ada695',
      daySkyTop: '#365561',
      daySkyHorizon: '#426570',
      daySunColor: '#ffdfb0',
      dayAmbientSky: '#ffefd0',
      dayAmbientGround: '#666066',
      dayFog: '#426570',
      nightSkyTop: '#222138',
      nightSkyHorizon: '#2f2b4a',
      nightMoonColor: '#b0bce8',
      nightAmbientSky: '#807cad',
      nightAmbientGround: '#30293d',
      nightFog: '#2d2947',
    },
    waves: buildWaves(6, 3, 1, [{ kind: 'warden', from: 2, per: 1 }]),
  },
  {
    id: 'mage_haven',
    index: 3,
    name: 'Mage Haven',
    subtitle: 'Sage Mesa & Ember Sea',
    mechanicNote: 'Rune-rich mesa surrounded by glowing thermal waters. Explore to thrive.',
    totalNights: 6,
    startResources: { wood: 100, stone: 85, gold: 85 },
    startRunes: { holy: 1, arcane: 2, necrotic: 1, engineering: 1 },
    islandHalfW: 28,
    islandHalfD: 25,
    laneAngles: [0.45, Math.PI - 0.45, Math.PI + 0.45, -0.45],
    treeCount: 38,
    rockCount: 22,
    bushCount: 11,
    campCount: 4,
    barrelCount: 7,
    starThresholds: [3200, 5100, 6900],
    dayDuration: 60,
    twist: {
      id: 'mana_wells',
      name: 'Mana Wells',
      description:
        "Each dawn, rune crystals well up across the isle — ride out to claim them. Blood Shamans heal the horde.",
      color: '#b98cff',
    },
    palette: {
      name: 'Crystal Mesa',
      grassA: '#8da191',
      grassB: '#9eb19f',
      grassC: '#758b7d',
      plateauTop: '#9cb09e',
      pathColor: '#cbc2b8',
      cliffTop: '#6c6578',
      cliffMid: '#5a5366',
      cliffBot: '#464052',
      waterColor: '#9e5947',
      waterDeep: '#7d4034',
      waterEmissive: '#b55638',
      isLava: true,
      treeA: '#7a729c',
      treeB: '#978ab3',
      treeC: '#648394',
      rockColor: '#9691a3',
      daySkyTop: '#4e475c',
      daySkyHorizon: '#635361',
      daySunColor: '#ffe5c4',
      dayAmbientSky: '#efe6f5',
      dayAmbientGround: '#634f5e',
      dayFog: '#5d4e5c',
      nightSkyTop: '#1f1b30',
      nightSkyHorizon: '#2e2440',
      nightMoonColor: '#c2b6e8',
      nightAmbientSky: '#7d6ba6',
      nightAmbientGround: '#36232e',
      nightFog: '#2d233d',
    },
    waves: buildWaves(6, 4, 2, [
      { kind: 'shaman', from: 2, per: 1 },
      { kind: 'warden', from: 4, per: 1 },
    ]),
  },
  {
    id: 'fire_and_brimstone',
    index: 4,
    name: 'Fire & Brimstone',
    subtitle: 'Volcanic Basalt Citadel',
    mechanicNote: 'Scarce timber, abundant explosive barrels & fiery siege assaults!',
    totalNights: 7,
    startResources: { wood: 115, stone: 100, gold: 95 },
    startRunes: { holy: 1, arcane: 1, necrotic: 1, engineering: 2 },
    islandHalfW: 28,
    islandHalfD: 25,
    laneAngles: [0.0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
    treeCount: 28,
    rockCount: 26,
    bushCount: 10,
    campCount: 5,
    barrelCount: 10,
    starThresholds: [4000, 6200, 8400],
    dayDuration: 58,
    twist: {
      id: 'meteor_rain',
      name: 'Meteor Rain',
      description:
        "At night, burning meteors crash down on telegraphed spots, scorching buildings and demons alike. Bile Hulks split on death.",
      color: '#ff8a4a',
    },
    palette: {
      name: 'Volcanic Citadel',
      grassA: '#8e7767',
      grassB: '#9e8674',
      grassC: '#786357',
      plateauTop: '#9c8675',
      pathColor: '#c4ae96',
      cliffTop: '#594e54',
      cliffMid: '#483f46',
      cliffBot: '#383037',
      waterColor: '#b85b3b',
      waterDeep: '#8c3d28',
      waterEmissive: '#c4542d',
      isLava: true,
      treeA: '#a86744',
      treeB: '#bf8550',
      treeC: '#7a5449',
      rockColor: '#756c70',
      daySkyTop: '#4f3b40',
      daySkyHorizon: '#6b4c47',
      daySunColor: '#ffd5a8',
      dayAmbientSky: '#f5dfc8',
      dayAmbientGround: '#614138',
      dayFog: '#664844',
      nightSkyTop: '#24181e',
      nightSkyHorizon: '#382226',
      nightMoonColor: '#e8b69c',
      nightAmbientSky: '#8c5652',
      nightAmbientGround: '#3d221c',
      nightFog: '#362124',
    },
    waves: buildWaves(7, 4, 3, [
      { kind: 'hulk', from: 2, per: 1 },
      { kind: 'warden', from: 3, per: 1 },
      { kind: 'shaman', from: 5, per: 1 },
    ]),
  },
  {
    id: 'necropolis',
    index: 5,
    name: 'Necropolis',
    subtitle: 'Twilight Moor Fortress',
    mechanicNote: 'All 4 portals active. Haunted moors where the fallen do not stay down.',
    totalNights: 8,
    startResources: { wood: 120, stone: 110, gold: 110 },
    startRunes: { holy: 2, arcane: 1, necrotic: 2, engineering: 1 },
    islandHalfW: 29,
    islandHalfD: 26,
    laneAngles: [0.3, Math.PI - 0.3, Math.PI + 0.3, -0.3],
    treeCount: 38,
    rockCount: 24,
    bushCount: 12,
    campCount: 5,
    barrelCount: 8,
    starThresholds: [5200, 7800, 10600],
    dayDuration: 58,
    twist: {
      id: 'restless_dead',
      name: 'Restless Dead',
      description:
        "Demons not slain by Holy magic may rise again as Grave Wraiths that phase through walls.",
      color: '#8ff0d6',
    },
    palette: {
      name: 'Twilight Moor',
      grassA: '#829182',
      grassB: '#919f8f',
      grassC: '#6c7c71',
      plateauTop: '#92a192',
      pathColor: '#bab4a8',
      cliffTop: '#5e5c6e',
      cliffMid: '#4c4b5c',
      cliffBot: '#3c3b4a',
      waterColor: '#365859',
      waterDeep: '#264345',
      waterEmissive: '#285452',
      treeA: '#5c756c',
      treeB: '#70877a',
      treeC: '#67617a',
      rockColor: '#8d8e99',
      daySkyTop: '#2d454a',
      daySkyHorizon: '#375357',
      daySunColor: '#f0ebd4',
      dayAmbientSky: '#dce8df',
      dayAmbientGround: '#4a555c',
      dayFog: '#375357',
      nightSkyTop: '#19212e',
      nightSkyHorizon: '#23303d',
      nightMoonColor: '#a6d6cc',
      nightAmbientSky: '#5a8085',
      nightAmbientGround: '#222b33',
      nightFog: '#222e3b',
    },
    waves: buildWaves(8, 4, 4, [
      { kind: 'wraith', from: 1, per: 2 },
      { kind: 'shaman', from: 3, per: 1 },
      { kind: 'warden', from: 4, per: 1 },
      { kind: 'hulk', from: 5, per: 1 },
    ]),
  },
  {
    id: 'endless_spire',
    index: 6,
    name: 'Endless Spire',
    subtitle: 'Infinite Watercolor Isle',
    mechanicNote: 'Survive infinite scaling nights with Tier 3 blue-roofed gatherers & Boss surges!',
    totalNights: 0,
    isEndless: true,
    startResources: { wood: 115, stone: 95, gold: 95 },
    startRunes: { holy: 1, arcane: 1, necrotic: 1, engineering: 1 },
    islandHalfW: 29,
    islandHalfD: 26,
    laneAngles: [0.0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
    treeCount: 44,
    rockCount: 24,
    bushCount: 14,
    campCount: 5,
    barrelCount: 8,
    starThresholds: [3500, 7500, 12500],
    dayDuration: 62,
    twist: {
      id: 'mutations',
      name: 'Demonic Mutations',
      description:
        "Every 3rd night the horde gains a permanent stacking mutation. How long can you hold?",
      color: '#ff6f8a',
    },
    palette: {
      name: 'Sky-Sea Bastion',
      grassA: '#aeb07d',
      grassB: '#bdbe8a',
      grassC: '#90996c',
      plateauTop: '#bcb98c',
      pathColor: '#d9c096',
      cliffTop: '#7a757a',
      cliffMid: '#68636d',
      cliffBot: '#56515c',
      waterColor: '#3f6e73',
      waterDeep: '#2e5961',
      treeA: '#829470',
      treeB: '#a6a36e',
      treeC: '#738570',
      rockColor: '#a6a395',
      daySkyTop: '#355f66',
      daySkyHorizon: '#416f75',
      daySunColor: '#ffe4ad',
      dayAmbientSky: '#fff2cf',
      dayAmbientGround: '#546b75',
      dayFog: '#416f75',
      nightSkyTop: '#1e2540',
      nightSkyHorizon: '#293252',
      nightMoonColor: '#a8bce8',
      nightAmbientSky: '#6e80b5',
      nightAmbientGround: '#2a3047',
      nightFog: '#283150',
    },
    waves: [],
  },
];

export const DRAFT_POOL: DraftCard[] = [
  {
    id: 'rune_holy_pack',
    category: 'rune',
    title: 'Solar Reliquary',
    subtitle: 'Rune Satchel',
    description: 'Receive 2 Holy Runes & 1 Arcane Rune to craft radiant spires or Prism Beacons.',
    accent: '#f7c948',
    runes: { holy: 2, arcane: 1 },
  },
  {
    id: 'rune_arcane_pack',
    category: 'rune',
    title: 'Astral Geode',
    subtitle: 'Rune Satchel',
    description: 'Receive 2 Arcane Runes & 1 Engineering Rune for lasers or Clockwork Teslas.',
    accent: '#c46bff',
    runes: { arcane: 2, engineering: 1 },
  },
  {
    id: 'rune_necro_pack',
    category: 'rune',
    title: 'Emerald Phylactery',
    subtitle: 'Rune Satchel',
    description: 'Receive 2 Necrotic Runes & 1 Arcane Rune to conjure raging twisters.',
    accent: '#34d375',
    runes: { necrotic: 2, arcane: 1 },
  },
  {
    id: 'rune_eng_pack',
    category: 'rune',
    title: 'Artificer Crate',
    subtitle: 'Rune Satchel',
    description: 'Receive 2 Engineering Runes & 1 Holy Rune for catapults or Tower Golems.',
    accent: '#ff8a34',
    runes: { engineering: 2, holy: 1 },
  },
  {
    id: 'rune_quad',
    category: 'rune',
    title: 'Prismatic Compass',
    subtitle: 'Rune Satchel',
    description: 'Receive 1 Rune of every magic school (+1 Holy, Arcane, Necrotic, Engineering).',
    accent: '#63d2ff',
    runes: { holy: 1, arcane: 1, necrotic: 1, engineering: 1 },
  },
  {
    id: 'spell_nova',
    category: 'spell',
    title: 'Arcane Nova +1',
    subtitle: 'Hero Spell [Q]',
    description: 'Empower your ring burst with +40% blast damage & wider knockback radius.',
    accent: '#c46bff',
    spellId: 'arcane_nova',
  },
  {
    id: 'spell_smite',
    category: 'spell',
    title: 'Solar Smite +1',
    subtitle: 'Hero Spell [E]',
    description: 'Learn or upgrade Solar Smite — drops a heaven beam that smites foes & heals allies.',
    accent: '#f7c948',
    spellId: 'solar_smite',
  },
  {
    id: 'spell_twister',
    category: 'spell',
    title: 'Plague Twister',
    subtitle: 'Hero Spell [F]',
    description: 'Summon a wandering emerald cyclone that sucks in & shreds demon packs!',
    accent: '#34d375',
    spellId: 'plague_twister',
  },
  {
    id: 'spell_meteor',
    category: 'spell',
    title: 'Meteor Salvo',
    subtitle: 'Hero Spell [C]',
    description: 'Rain 4 blazing clockwork meteors down onto nearby enemy clusters!',
    accent: '#ff7b2e',
    spellId: 'meteor_salvo',
  },
  {
    id: 'buff_tower_dmg',
    category: 'building',
    title: 'Runic Overcharge',
    subtitle: 'Tower Upgrade',
    description: 'All Watchtowers deal +22% damage permanently this run.',
    accent: '#e87bff',
    buffKey: 'tower_damage',
    buffAmount: 0.22,
  },
  {
    id: 'buff_tower_spd',
    category: 'building',
    title: 'Clockwork Springs',
    subtitle: 'Tower Upgrade',
    description: 'All Watchtowers attack +18% faster & gain +10% range.',
    accent: '#ff9c47',
    buffKey: 'tower_speed',
    buffAmount: 0.18,
  },
  {
    id: 'buff_castle',
    category: 'building',
    title: 'Royal Bastion',
    subtitle: 'Castle Fortify',
    description: 'Castle Keep gains +300 Max HP and heals 50% immediately. Walls +25% HP.',
    accent: '#4d88eb',
    buffKey: 'castle_fortify',
    buffAmount: 0.3,
  },
  {
    id: 'buff_blades',
    category: 'building',
    title: 'Templar Steel',
    subtitle: 'Army Upgrade',
    description: 'Barracks Swordsmen & Tower Golems gain +30% HP and attack damage.',
    accent: '#e05858',
    buffKey: 'blade_mastery',
    buffAmount: 0.3,
  },
  {
    id: 'buff_gather',
    category: 'economy',
    title: 'Blue-Roof Charter',
    subtitle: 'Economy Boost',
    description: 'Lumberyards, Quarries & Windmills produce +35% more resources every dawn!',
    accent: '#3b82f6',
    buffKey: 'gatherer_yield',
    buffAmount: 0.35,
  },
  {
    id: 'buff_range',
    category: 'building',
    title: 'Ley-Line Lenses',
    subtitle: 'Tower Upgrade',
    description: 'All Watchtowers gain +18% attack range permanently this run.',
    accent: '#7fc8e8',
    buffKey: 'tower_range',
    buffAmount: 0.18,
  },
  {
    id: 'buff_masonry',
    category: 'building',
    title: 'Master Masons',
    subtitle: 'Wall Upgrade',
    description: 'Stone Walls gain +50% Max HP and are fully repaired. Receive +40 Stone.',
    accent: '#b4c2d1',
    buffKey: 'wall_masonry',
    buffAmount: 0.5,
    resources: { stone: 40 },
  },
  {
    id: 'buff_vigor',
    category: 'spell',
    title: "Archmage's Vigor",
    subtitle: 'Wizard Upgrade',
    description: 'Your Wizard gains +30% Max HP, heals fully, and Blink Dash recharges 20% faster.',
    accent: '#e05858',
    buffKey: 'hero_vitality',
    buffAmount: 0.3,
  },
  {
    id: 'econ_caravan',
    category: 'economy',
    title: 'Supply Caravan',
    subtitle: 'Instant Delivery',
    description: 'Receive +65 Wood, +55 Stone & +55 Gold straight into your Castle vaults.',
    accent: '#f2bf49',
    resources: { wood: 65, stone: 55, gold: 55 },
  },
  {
    id: 'econ_settlers',
    category: 'economy',
    title: 'Eager Settlers',
    subtitle: 'Workforce Surge',
    description: '+3 Villager workers immediately join your kingdom, plus +35 Wood & +25 Gold.',
    accent: '#63c458',
    extraVillagers: 3,
    resources: { wood: 35, gold: 25 },
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_rune', name: 'First Rune', description: 'Socket your first Magic Rune into a Watchtower.' },
  { id: 'fully_attuned', name: 'Fully Attuned', description: 'Fill all 3 Rune sockets on a single tower.' },
  { id: 'camp_breaker', name: 'Camp Breaker', description: 'Clear a neutral demon camp in the wilds.' },
  { id: 'forest_of_spires', name: 'Forest of Spires', description: 'Command 6 or more Watchtowers at once.' },
  { id: 'fortress', name: 'Fortress', description: 'Upgrade your Castle Keep to Tier 3.' },
  { id: 'untouchable', name: 'Untouchable', description: 'Win a level with your Castle above 90% HP.' },
  { id: 'win_glade', name: 'Win Glade', description: 'Defend The Glade against the Dreadlord.' },
  { id: 'win_templars', name: "Win Templar's Rest", description: "Master Templar's Rest." },
  { id: 'win_mage_haven', name: 'Win Mage Haven', description: 'Master Mage Haven.' },
  { id: 'win_fire', name: 'Win Fire & Brimstone', description: 'Master Fire & Brimstone.' },
  { id: 'win_necropolis', name: 'Win Necropolis', description: 'Conquer the Necropolis.' },
  { id: 'fledgling_wizard', name: 'Fledgling Wizard', description: 'Reach Wizard Level 2 and invest a skill point.' },
  { id: 'legions_bane', name: "Legion's Bane", description: 'Slay 200 demon invaders across your runs.' },
];

export const CHALLENGES: ChallengeDef[] = [
  { id: 'glade_win', levelId: 'glade', name: 'Defend the Glade', description: 'Win The Glade.', rewardText: 'Unlocks Sunlit Halo Crown', bonusXp: 60 },
  { id: 'glade_camps', levelId: 'glade', name: 'Wild Hunt', description: 'Clear every demon camp and win.', rewardText: 'Unlocks Blight Scepter', bonusXp: 80 },
  { id: 'glade_noloss', levelId: 'glade', name: 'Not a Scratch', description: 'Win without losing a single building.', rewardText: '+120 XP', bonusXp: 120 },
  { id: 'templars_win', levelId: 'templars_rest', name: 'Templar Victory', description: "Win Templar's Rest.", rewardText: 'Unlocks Ironmane Wolf', bonusXp: 80 },
  { id: 'templars_tithe', levelId: 'templars_rest', name: "Templar's Favor", description: 'Earn the Tithe on 3 nights in one run.', rewardText: 'Unlocks Gilded Dawn cloak', bonusXp: 90 },
  { id: 'templars_nowalls', levelId: 'templars_rest', name: 'Open Gates', description: 'Win without building any Stone Walls.', rewardText: '+150 XP', bonusXp: 150 },
  { id: 'mage_win', levelId: 'mage_haven', name: 'Haven Secured', description: 'Win Mage Haven.', rewardText: 'Unlocks Clockwork Blunder-Rod', bonusXp: 100 },
  { id: 'mage_attuned', levelId: 'mage_haven', name: 'Arch-Mage', description: 'Command 4 fully attuned (3-rune) towers at once.', rewardText: 'Unlocks Wraithweaver Hood', bonusXp: 100 },
  { id: 'mage_wells', levelId: 'mage_haven', name: 'Well Seeker', description: 'Claim 6 Mana Well crystals in one run.', rewardText: '+150 XP', bonusXp: 150 },
  { id: 'fire_win', levelId: 'fire_and_brimstone', name: 'Through the Fire', description: 'Win Fire & Brimstone.', rewardText: 'Unlocks Dusk Spider', bonusXp: 120 },
  { id: 'fire_hero', levelId: 'fire_and_brimstone', name: 'Unbroken Wizard', description: 'Win without your Wizard ever falling.', rewardText: 'Unlocks Astral Veil', bonusXp: 140 },
  { id: 'fire_hard', levelId: 'fire_and_brimstone', name: 'Forged in Flame', description: 'Win with at least one harder Siege Vow active.', rewardText: '+200 XP', bonusXp: 200 },
  { id: 'necro_win', levelId: 'necropolis', name: 'Lay Them to Rest', description: 'Conquer the Necropolis.', rewardText: '+250 XP', bonusXp: 250 },
  { id: 'necro_holy', levelId: 'necropolis', name: 'Consecrated', description: 'Slay 40 demons with Holy-attuned towers in one run.', rewardText: '+180 XP', bonusXp: 180 },
  { id: 'necro_keep', levelId: 'necropolis', name: 'Unfallen Keep', description: 'Win with your Castle above 75% HP.', rewardText: '+220 XP', bonusXp: 220 },
  { id: 'endless_5', levelId: 'endless_spire', name: 'Spire Initiate', description: 'Survive 5 nights in Endless.', rewardText: '+120 XP', bonusXp: 120 },
  { id: 'endless_10', levelId: 'endless_spire', name: 'Spire Warden', description: 'Survive 10 nights in Endless.', rewardText: '+250 XP', bonusXp: 250 },
  { id: 'endless_15', levelId: 'endless_spire', name: 'Spire Legend', description: 'Survive 15 nights in Endless.', rewardText: '+400 XP', bonusXp: 400 },
];

export function evaluateChallenge(id: string, ctx: RunContext): boolean {
  const v = ctx.victory;
  switch (id) {
    case 'glade_win':
    case 'templars_win':
    case 'mage_win':
    case 'fire_win':
    case 'necro_win':
      return v;
    case 'glade_camps':
      return v && ctx.campsTotal > 0 && ctx.campsCleared >= ctx.campsTotal;
    case 'glade_noloss':
      return v && ctx.buildingsLost === 0;
    case 'templars_tithe':
      return ctx.titheEarned >= 3;
    case 'templars_nowalls':
      return v && ctx.wallsBuilt === 0;
    case 'mage_attuned':
      return ctx.maxAttunedTowers >= 4;
    case 'mage_wells':
      return ctx.wellsCollected >= 6;
    case 'fire_hero':
      return v && ctx.heroFalls === 0;
    case 'fire_hard':
      return v && ctx.hardModifiers > 0;
    case 'necro_holy':
      return ctx.holyKills >= 40;
    case 'necro_keep':
      return v && ctx.castleRatio > 0.75;
    case 'endless_5':
      return ctx.nightsSurvived >= 5;
    case 'endless_10':
      return ctx.nightsSurvived >= 10;
    case 'endless_15':
      return ctx.nightsSurvived >= 15;
    default:
      return false;
  }
}

export function isLoadoutUnlocked(item: LoadoutItem<string>, challenges: string[]): boolean {
  return !item.unlockChallenge || challenges.includes(item.unlockChallenge);
}

export interface EndlessMutation {
  id: string;
  name: string;
  desc: string;
}

export const ENDLESS_MUTATIONS: EndlessMutation[] = [
  { id: 'thick_hide', name: 'Thick Hide', desc: 'Demons gain +25% Max HP.' },
  { id: 'frenzy', name: 'Frenzy', desc: 'Demons move 12% faster.' },
  { id: 'regrowth', name: 'Regrowth', desc: 'Demons regenerate 1.5% HP per second.' },
  { id: 'iron_skin', name: 'Iron Skin', desc: 'All demons gain 15% armor.' },
  { id: 'savagery', name: 'Savagery', desc: 'Demons deal +25% damage.' },
];
