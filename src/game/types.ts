export type MagicSchool = 'holy' | 'arcane' | 'necrotic' | 'engineering';

export type BuildingType =
  | 'castle'
  | 'tower'
  | 'wall'
  | 'homestead'
  | 'lumberyard'
  | 'quarry'
  | 'mill'
  | 'barracks'
  | 'shrine';

export type EnemyKind =
  | 'imp'
  | 'brute'
  | 'caster'
  | 'bat'
  | 'catapult'
  | 'warden'
  | 'hulk'
  | 'wraith'
  | 'shaman'
  | 'boss';

export type TwistId = 'decrees' | 'tithe' | 'mana_wells' | 'meteor_rain' | 'restless_dead' | 'mutations';

export interface LevelTwist {
  id: TwistId;
  name: string;
  description: string;
  color: string;
}

export interface ChallengeDef {
  id: string;
  levelId: string;
  name: string;
  description: string;
  rewardText: string;
  bonusXp: number;
}

export interface RunContext {
  victory: boolean;
  nightsSurvived: number;
  castleRatio: number;
  wallsBuilt: number;
  buildingsLost: number;
  heroFalls: number;
  campsCleared: number;
  campsTotal: number;
  maxAttunedTowers: number;
  wellsCollected: number;
  titheEarned: number;
  holyKills: number;
  hardModifiers: number;
}

export interface TwistStatus {
  id: TwistId;
  name: string;
  color: string;
  status: string;
  detail: string;
}

export interface ObjectiveStatus {
  index: number;
  total: number;
  title: string;
  reward: string;
  progress: string;
}

export type GamePhase =
  | 'menu'
  | 'day'
  | 'dusk'
  | 'night'
  | 'dawn'
  | 'victory'
  | 'defeat';

export type ScreenOverlay =
  | 'none'
  | 'title'
  | 'levels'
  | 'loadout'
  | 'stats'
  | 'codex'
  | 'help'
  | 'pause';

export type SpellId =
  | 'arcane_nova'
  | 'solar_smite'
  | 'plague_twister'
  | 'meteor_salvo';

export interface Resources {
  wood: number;
  stone: number;
  gold: number;
}

export type RuneInventory = Record<MagicSchool, number>;

export interface BuildingDef {
  type: BuildingType;
  name: string;
  hotkey: string;
  shortDesc: string;
  cost: Resources;
  radius: number;
  maxHp: number;
  maxTier: number;
  upgradeCostMult: number;
  income?: Partial<Resources>;
  villagersAdded?: number;
  soldiersAdded?: number;
  range?: number;
  accentColor: string;
}

export type TowerAttackStyle =
  | 'arrow'
  | 'holy_bolt'
  | 'arcane_bolt'
  | 'necro_bolt'
  | 'catapult'
  | 'laser'
  | 'solar_pillar'
  | 'twister'
  | 'tesla'
  | 'golem_forge'
  | 'blight_mortar'
  | 'aura_spire'
  | 'triune_beam';

export interface TowerRecipe {
  id: string;
  name: string;
  key: string; // sorted canonical schools or pattern id
  exampleRunes: MagicSchool[];
  style: TowerAttackStyle;
  description: string;
  damageMult: number;
  fireRateMult: number;
  rangeMult: number;
  splashRadius: number;
  slowFactor: number; // 0..0.6
  armorShred: number; // 0..0.5
  auraSpeedBonus: number; // buffs nearby towers
  auraDamageBonus: number;
  healPerSec: number;
  spawnsGolem: boolean;
  beamColor: string;
  roofColor: string;
  accentColor: string;
  badgeText: string;
}

export interface ComputedTowerStats {
  recipe: TowerRecipe;
  damage: number;
  fireRate: number; // shots/sec
  range: number;
  splashRadius: number;
  slowFactor: number;
  auraBonus: number;
  healPerSec: number;
  spawnsGolem: boolean;
}

export interface SelectedBuildingInfo {
  id: string;
  type: BuildingType;
  name: string;
  tier: number;
  maxTier: number;
  hp: number;
  maxHp: number;
  runes: MagicSchool[];
  towerStats?: ComputedTowerStats;
  upgradeCost: Resources | null;
  repairCost: Resources | null;
  refund: Resources;
  isDamaged: boolean;
  income?: Partial<Resources>;
  kills: number;
}

export type MountId = 'horse' | 'owl' | 'wolf' | 'spider';
export type HatId = 'cobalt' | 'emerald' | 'halo' | 'necro';
export type CloakId = 'sapphire' | 'crimson' | 'gilded' | 'astral';
export type WandId = 'spark' | 'sunfire' | 'blight' | 'clockwork';

export interface LoadoutItem<T extends string> {
  id: T;
  name: string;
  bonusText: string;
  color: string;
  secondaryColor?: string;
  unlockStars: number;
  unlockHint: string;
  unlockChallenge?: string;
}

export interface WizardLoadout {
  mount: MountId;
  hat: HatId;
  cloak: CloakId;
  wand: WandId;
}

export interface WizardStats {
  vitality: number; // +HP & regen
  dexterity: number; // +speed & attack rate
  intelligence: number; // +wand & spell damage
  wisdom: number; // +cooldown speed & harvest/XP
}

export interface DifficultyModifier {
  id: string;
  name: string;
  description: string;
  scoreMult: number; // e.g., 0.85 or 1.3
  positive: boolean; // true if increases score (harder)
}

export interface WaveGroup {
  kind: EnemyKind;
  count: number;
  lane: number; // index into level.lanes
  delay: number;
}

export interface NightWave {
  night: number;
  title: string;
  groups: WaveGroup[];
  runeReward: MagicSchool[];
}

export interface LevelPalette {
  name: string;
  grassA: string;
  grassB: string;
  grassC: string;
  plateauTop: string;
  pathColor: string;
  cliffTop: string;
  cliffMid: string;
  cliffBot: string;
  waterColor: string;
  waterDeep: string;
  waterEmissive?: string;
  isLava?: boolean;
  treeA: string;
  treeB: string;
  treeC: string;
  rockColor: string;
  daySkyTop: string;
  daySkyHorizon: string;
  daySunColor: string;
  dayAmbientSky: string;
  dayAmbientGround: string;
  dayFog: string;
  nightSkyTop: string;
  nightSkyHorizon: string;
  nightMoonColor: string;
  nightAmbientSky: string;
  nightAmbientGround: string;
  nightFog: string;
}

export interface LevelDef {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  mechanicNote: string;
  totalNights: number; // 0 = endless
  isEndless?: boolean;
  startResources: Resources;
  startRunes: RuneInventory;
  islandHalfW: number;
  islandHalfD: number;
  laneAngles: number[]; // radians around center for bridges/portals
  treeCount: number;
  rockCount: number;
  bushCount: number;
  campCount: number;
  barrelCount: number;
  palette: LevelPalette;
  twist: LevelTwist;
  starThresholds: [number, number, number];
  dayDuration: number;
  waves: NightWave[];
}

export interface DraftCard {
  id: string;
  category: 'rune' | 'spell' | 'building' | 'economy';
  title: string;
  subtitle: string;
  description: string;
  accent: string;
  runes?: Partial<RuneInventory>;
  resources?: Partial<Resources>;
  extraVillagers?: number;
  spellId?: SpellId;
  buffKey?:
    | 'tower_damage'
    | 'tower_range'
    | 'tower_speed'
    | 'castle_fortify'
    | 'blade_mastery'
    | 'gatherer_yield'
    | 'wall_masonry'
    | 'hero_vitality';
  buffAmount?: number;
}

export interface SpellState {
  id: SpellId;
  name: string;
  hotkey: string;
  level: number; // 0 = locked
  cooldown: number;
  maxCooldown: number;
  color: string;
  desc: string;
}

export interface WavePreviewMarker {
  lane: number;
  screenX: number;
  screenY: number;
  totalCount: number;
  hasBoss: boolean;
  hasCatapult: boolean;
  hasFlyers: boolean;
  summary: string;
  visible: boolean;
}

export interface FloatingToast {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
}

export interface FloatingLabel {
  id: string;
  text: string;
  color: string;
  screenX: number;
  screenY: number;
  opacity: number;
}

export interface RunStats {
  levelId: string;
  levelName: string;
  victory: boolean;
  nightsSurvived: number;
  totalNights: number;
  enemiesSlain: number;
  campsCleared: number;
  towersBuilt: number;
  runesSocketed: number;
  resourcesGathered: number;
  castleHpRatio: number;
  baseScore: number;
  modifierMult: number;
  finalScore: number;
  starsEarned: number;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  untouchable: boolean;
  challengesCompleted: string[];
  challengesNew: string[];
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
}

export interface SaveProfile {
  xp: number;
  level: number;
  skillPoints: number;
  stats: WizardStats;
  loadout: WizardLoadout;
  levelStars: Record<string, number>;
  levelBestScore: Record<string, number>;
  endlessBestNight: number;
  achievements: string[];
  challenges: string[];
  discoveredRecipes: string[];
  totalKills: number;
  muted: boolean;
  volume: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelId: string;
  levelName: string;
  isEndless: boolean;
  night: number;
  totalNights: number;
  dayTimer: number;
  dayDuration: number;
  dayTimerPaused: boolean;
  resources: Resources;
  dawnIncome: Resources;
  runes: RuneInventory;
  villagers: number;
  soldiersAlive: number;
  soldiersMax: number;
  rallyFollowing: boolean;
  castleHp: number;
  castleMaxHp: number;
  heroHp: number;
  heroMaxHp: number;
  heroDead: boolean;
  dashCooldown: number;
  dashMaxCooldown: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  buildMode: BuildingType | null;
  selectedBuilding: SelectedBuildingInfo | null;
  draftReady: boolean;
  draftOpen: boolean;
  draftCards: DraftCard[];
  spells: SpellState[];
  speedMult: 1 | 2;
  waveMarkers: WavePreviewMarker[];
  activeModifiers: string[];
  scoreMult: number;
  earlyNightBonus: number;
  bannerMessage: string | null;
  waveTitle: string;
  endStats: RunStats | null;
  showHint: boolean;
  campsRemaining: number;
  shrinesRemaining: number;
  floatingLabels: FloatingLabel[];
  minimap: MinimapSnapshot;
  twist: TwistStatus | null;
  objective: ObjectiveStatus | null;
}

export interface MinimapSnapshot {
  islandHalfW: number;
  islandHalfD: number;
  outline: [number, number][];
  roads: [number, number][][];
  hero: { x: number; z: number; rotY: number };
  buildings: { x: number; z: number; type: BuildingType; color?: string }[];
  enemies: { x: number; z: number; isBoss?: boolean; isNeutral?: boolean }[];
  hazards: { x: number; z: number }[];
  shrines: { x: number; z: number; school: MagicSchool }[];
  camps: { x: number; z: number }[];
  portals: { x: number; z: number }[];
  trees: [number, number][];
  camYaw: number;
}
