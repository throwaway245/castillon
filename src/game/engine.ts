import * as THREE from 'three';
import { sound } from './audio';
import {
  ACHIEVEMENTS,
  BUILDING_DEFS,
  CHALLENGES,
  DIFFICULTY_MODIFIERS,
  ENDLESS_MUTATIONS,
  evaluateChallenge,
  DRAFT_POOL,
  ENEMY_SPECS,
  LEVELS,
  SCHOOLS,
  SCHOOL_META,
  WANDS,
  buildEndlessWave,
  computeTowerStats,
  createDefaultBuffs,
  getUpgradeCost,
  resolveTowerRecipe,
  type GlobalBuffs,
} from './data';
import {
  createBerryBushMesh,
  createBuildingMesh,
  createCampfireMesh,
  createChestMesh,
  createDraftCircleMesh,
  createEnemyMesh,
  createExplosiveBarrelMesh,
  createIslandDiorama,
  createManaWellMesh,
  createMeteorWarningMesh,
  createMiniBar,
  createRockNodeMesh,
  createRuneShrineMesh,
  createScaffoldingMesh,
  createSkyDome,
  createSoldierMesh,
  createTowerGolemMesh,
  createTreeMesh,
  createTwisterMesh,
  createVillagerMesh,
  createWizardHeroMesh,
  getIslandRadiusAtAngle,
  getRoadCenterPoint,
  getTerrainHeight,
  isPointNearRoad,
  isPointOnIsland,
  matte,
  type IslandHandle,
  type SkyDomeHandle,
} from './meshes';
import { addXpToProfile, saveProfile } from './storage';
import type {
  BuildingType,
  DraftCard,
  EnemyKind,
  FloatingLabel,
  FloatingToast,
  GamePhase,
  HudSnapshot,
  LevelDef,
  MagicSchool,
  MinimapSnapshot,
  NightWave,
  ObjectiveStatus,
  Resources,
  RunContext,
  TwistStatus,
  RuneInventory,
  RunStats,
  SaveProfile,
  SelectedBuildingInfo,
  SpellId,
  SpellState,
  WavePreviewMarker,
} from './types';

interface BuildingEntity {
  id: string;
  type: BuildingType;
  tier: number;
  x: number;
  z: number;
  y: number;
  hp: number;
  maxHp: number;
  runes: MagicSchool[];
  mesh: THREE.Group;
  scaffolding: THREE.Group | null;
  scaffoldTimer: number;
  bar: { group: THREE.Group; fill: THREE.Mesh };
  fireTimer: number;
  catapultAnim: number;
  kills: number;
  popTimer: number;
  glowLight?: THREE.PointLight;
  auraDmgBonus: number;
  auraSpdBonus: number;
  destroyed: boolean;
  daysStanding: number;
}

interface ResourceNode {
  id: string;
  kind: 'wood' | 'stone' | 'berry';
  x: number;
  z: number;
  amount: number;
  maxAmount: number;
  mesh: THREE.Group;
  wobble: number;
  depleted: boolean;
  variant: number;
}

interface RunePickup {
  id: string;
  school: MagicSchool;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  isShrine: boolean;
}

interface LootChest {
  id: string;
  campId: number;
  x: number;
  z: number;
  mesh: THREE.Group;
  opened: boolean;
  rune: MagicSchool;
  gold: number;
  wood: number;
  stone: number;
}

interface ExplosiveBarrel {
  id: string;
  x: number;
  z: number;
  mesh: THREE.Group;
  exploded: boolean;
}

interface VillagerUnit {
  id: string;
  x: number;
  z: number;
  mesh: THREE.Group;
  state: 'seek' | 'harvest' | 'return' | 'shelter';
  targetNodeId: string | null;
  harvestTimer: number;
  carrying: 'wood' | 'stone' | 'gold' | null;
  carryAmount: number;
  bobPhase: number;
}

interface AllyUnit {
  id: string;
  kind: 'soldier' | 'golem';
  ownerBuildingId: string;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  range: number;
  attackTimer: number;
  mesh: THREE.Group;
  bar: { group: THREE.Group; fill: THREE.Mesh };
  dead: boolean;
  swingAnim: number;
  bobPhase: number;
}

interface EnemyUnit {
  id: string;
  kind: EnemyKind;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackRate: number;
  range: number;
  radius: number;
  attackTimer: number;
  slowTimer: number;
  slowAmount: number;
  shredTimer: number;
  shredAmount: number;
  flashTimer: number;
  lane: number;
  roadDist: number;
  isNeutral: boolean;
  campId: number;
  guardX: number;
  guardZ: number;
  mesh: THREE.Group;
  bar: { group: THREE.Group; fill: THREE.Mesh };
  dead: boolean;
  bobPhase: number;
  abilityTimer: number;
  armor: number;
  risen: boolean;
}

interface MeteorStrike {
  x: number;
  z: number;
  timer: number;
  maxTimer: number;
  radius: number;
  warn: THREE.Group;
  rock: THREE.Mesh;
}

interface ManaWell {
  id: string;
  x: number;
  z: number;
  school: MagicSchool;
  mesh: THREE.Group;
  collected: boolean;
}

interface DecreeDef {
  title: string;
  reward: string;
  check: (eng: GameEngine) => boolean;
  progress?: (eng: GameEngine) => string;
  grant: (eng: GameEngine) => void;
}

interface Projectile {
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetEnemyId: string | null;
  fromEnemy: boolean;
  speed: number;
  t: number;
  duration: number;
  arcHeight: number;
  damage: number;
  splashRadius: number;
  slowFactor: number;
  armorShred: number;
  healHeroOnHit: number;
  ownerBuildingId: string | null;
  color: string;
  mesh: THREE.Mesh;
}

interface BeamEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface TwisterEntity {
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damagePerSec: number;
  radius: number;
  slowFactor: number;
  armorShred: number;
  ownerBuildingId: string | null;
  mesh: THREE.Group;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  gravity: number;
  mesh: THREE.Mesh;
}

interface FlyingResource {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  t: number;
  dur: number;
  mesh: THREE.Mesh;
}

interface SpawnQueueItem {
  kind: EnemyKind;
  lane: number;
  spawnAt: number;
}

export interface EngineCallbacks {
  onSnapshot: (snap: HudSnapshot) => void;
  onProfileChange: (profile: SaveProfile) => void;
  onToast: (toast: FloatingToast) => void;
}

let uidCounter = 1;
const uid = (prefix: string) => `${prefix}_${uidCounter++}`;

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private profile: SaveProfile;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sky: SkyDomeHandle;
  private fog: THREE.FogExp2;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private worldGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private ambientMotes: THREE.Points | null = null;
  private island: IslandHandle | null = null;

  // Game state
  private level: LevelDef = LEVELS[0];
  private phase: GamePhase = 'menu';
  private activeModifiers: string[] = [];
  private scoreMult = 1;
  private paused = false;
  private loadoutFocus = false;
  private speedMult: 1 | 2 = 1;

  private night = 1;
  private dayTimer = 60;
  private dayTimerPaused = false;
  private nightBlend = 0; // 0 = day, 1 = night
  private transitionTimer = 0;
  private elapsedTime = 0;
  private waveElapsed = 0;
  private currentWave: NightWave | null = null;
  private spawnQueue: SpawnQueueItem[] = [];
  private enemiesTotalInWave = 0;

  private resources: Resources = { wood: 85, stone: 65, gold: 65 };
  private runes: RuneInventory = { holy: 1, arcane: 1, necrotic: 0, engineering: 1 };
  private buffs: GlobalBuffs = createDefaultBuffs();

  private buildings: BuildingEntity[] = [];
  private nodes: ResourceNode[] = [];
  private pickups: RunePickup[] = [];
  private chests: LootChest[] = [];
  private barrels: ExplosiveBarrel[] = [];
  private villagers: VillagerUnit[] = [];
  private allies: AllyUnit[] = [];
  private enemies: EnemyUnit[] = [];
  private projectiles: Projectile[] = [];
  private beams: BeamEffect[] = [];
  private twisters: TwisterEntity[] = [];
  private particles: Particle[] = [];
  private flyingResources: FlyingResource[] = [];
  private campfires: THREE.Group[] = [];
  private worldLabels: {
    id: string;
    text: string;
    color: string;
    x: number;
    y: number;
    z: number;
    life: number;
    maxLife: number;
  }[] = [];
  private menuNightTarget = 0;
  private menuNightBlend = 0;
  private menuPreviewLevelId = LEVELS[0].id;

  // Hero state
  private heroMesh: THREE.Group | null = null;
  private heroX = 0;
  private heroZ = 6.2;
  private heroRotY = 0;
  private heroVx = 0;
  private heroVz = 0;
  private heroHp = 220;
  private heroMaxHp = 220;
  private heroDead = false;
  private heroAttackTimer = 0;
  private heroHarvestTimer = 0;
  private heroWalkPhase = 0;
  private heroWandKick = 0;
  private heroInvuln = 0;
  private dashCooldown = 0;
  private dashMaxCooldown = 3.2;
  private dashActiveTimer = 0;
  private dashDirX = 0;
  private dashDirZ = 1;
  private heroLight: THREE.PointLight | null = null;

  // Rally / Army control
  private rallyFollowing = false;
  private rallyX = 0;
  private rallyZ = 9;
  private rallyFlagMesh: THREE.Group | null = null;

  // Morning Draft Circle
  private draftCircleMesh: THREE.Group | null = null;
  private draftReady = false;
  private draftOpen = false;
  private draftCards: DraftCard[] = [];

  // Spells
  private spells: SpellState[] = [];

  // Selection & Free Placement
  private buildMode: BuildingType | null = null;
  private selectedBuildingId: string | null = null;
  private previewGroup: THREE.Group | null = null;
  private previewRangeRing: THREE.Mesh | null = null;
  private previewValid = false;
  private selectionRing: THREE.Mesh;
  private selectionRangeRing: THREE.Mesh;
  private hoverWorld = new THREE.Vector3(0, 0, 8);
  private pointerNdc = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Camera
  private camTarget = new THREE.Vector3(0, 0.5, 2);
  private camZoom = 33; // Crisp isometric miniature diorama zoom (FOV 26)
  private camYaw = 0.52; // Classic /art-style 3/4 isometric view (rotatable with [ / ] or middle drag)
  private menuOrbitAngle = 0.58;
  private shakeMag = 0;

  // Input
  private keys = new Set<string>();
  private mouseDownLeft = false;
  private middleDragging = false;
  private lastDragX = 0;

  // Run telemetry
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private enemiesSlain = 0;
  private campsCleared = 0;
  private towersBuilt = 0;
  private runesSocketed = 0;
  private resourcesGathered = 0;
  private endStats: RunStats | null = null;
  private showHint = true;

  // Challenge telemetry
  public wallsBuilt = 0;
  private buildingsLost = 0;
  private buildingsLostTonight = 0;
  private heroFalls = 0;
  private campsTotal = 0;
  private maxAttunedTowers = 0;
  private wellsCollected = 0;
  private titheEarned = 0;
  private holyKills = 0;
  public draftsPicked = 0;
  public upgradesDone = 0;

  // Level twist state
  private meteors: MeteorStrike[] = [];
  private meteorTimer = 6;
  private wells: ManaWell[] = [];
  private mutations: string[] = [];
  private risenCount = 0;
  private risenTonight = 0;
  private decreesDone: boolean[] = [];

  // Loop
  private rafId = 0;
  private lastFrameMs = 0;
  private snapshotAccum = 0;
  private disposed = false;

  // Cached minimap static terrain geometry per level
  private minimapOutline: [number, number][] = [];
  private minimapRoads: [number, number][][] = [];

  // Shared lightweight particle geometries
  private boxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  private octaGeo = new THREE.OctahedronGeometry(0.22, 0);
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    profile: SaveProfile,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.profile = profile;
    this.callbacks = callbacks;

    sound.setMuted(profile.muted);
    sound.setVolume(profile.volume);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#446f69');
    this.fog = new THREE.FogExp2('#446f69', 0.0042);
    this.scene.fog = this.fog;

    // Tight 26° FOV captures /art-style's flat-projection miniature storybook diorama look!
    this.camera = new THREE.PerspectiveCamera(26, w / h, 1, 340);

    this.sky = createSkyDome();
    this.scene.add(this.sky.mesh);

    this.hemiLight = new THREE.HemisphereLight('#fff0cb', '#586d79', 1.38);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe0a5', 2.28);
    this.sunLight.position.set(-22, 42, 28);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 140;
    const d = 44;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);

    // Subtle cool sky rim so flat-shaded inked facets stay luminous and crisp
    this.rimLight = new THREE.DirectionalLight('#b4cfe0', 0.28);
    this.rimLight.position.set(28, 22, -26);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.fxGroup);

    // Antique gold parchment selection indicators
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.86, 28),
      new THREE.MeshBasicMaterial({
        color: '#f1d994',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.selectionRangeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.978, 1.0, 56),
      new THREE.MeshBasicMaterial({
        color: '#e8d29a',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.selectionRangeRing.rotation.x = -Math.PI / 2;
    this.selectionRangeRing.visible = false;
    this.scene.add(this.selectionRangeRing);

    this.createAmbientMotes();
    this.buildMenuDiorama();
    this.bindEvents();

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private createAmbientMotes(): void {
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 62;
      pos[i * 3 + 1] = 1.2 + Math.random() * 11;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#fff6c7',
      size: 0.36,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.ambientMotes = new THREE.Points(geo, mat);
    this.scene.add(this.ambientMotes);
  }

  // ------------------------------------------------------------------
  // Public API invoked by React UI
  // ------------------------------------------------------------------
  public updateProfile(profile: SaveProfile): void {
    const loadoutChanged =
      JSON.stringify(this.profile.loadout) !== JSON.stringify(profile.loadout);
    this.profile = profile;
    sound.setMuted(profile.muted);
    sound.setVolume(profile.volume);
    if (loadoutChanged) {
      this.rebuildHeroMesh();
    }
    this.recomputeHeroMaxHp();
  }

  public setLoadoutFocus(focused: boolean): void {
    this.loadoutFocus = focused;
  }

  public setMenuNightPreview(isNight: boolean): void {
    this.menuNightTarget = isNight ? 1 : 0;
  }

  public previewMenuLevel(levelId: string): void {
    if (this.phase !== 'menu') return;
    if (this.menuPreviewLevelId === levelId) return;
    this.menuPreviewLevelId = levelId;
    this.buildMenuDiorama(levelId);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.emitSnapshot();
  }

  public setSpeed(mult: 1 | 2): void {
    this.speedMult = mult;
    sound.click();
    this.emitSnapshot();
  }

  public toggleDayTimerPaused(): void {
    this.dayTimerPaused = !this.dayTimerPaused;
    sound.click();
    this.emitSnapshot();
  }

  public rotateCamera(delta: number): void {
    this.camYaw += delta;
  }

  public returnToMenu(): void {
    this.paused = false;
    this.loadoutFocus = false;
    this.setBuildMode(null);
    this.selectedBuildingId = null;
    this.draftOpen = false;
    this.endStats = null;
    this.buildMenuDiorama(this.menuPreviewLevelId);
    sound.setMusicMode('menu');
    this.emitSnapshot();
  }

  public startLevel(levelId: string, modifiers: string[]): void {
    sound.unlock();
    sound.click();
    const def = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    this.level = def;
    this.activeModifiers = [...modifiers];
    this.scoreMult = modifiers.reduce((acc, id) => {
      const m = DIFFICULTY_MODIFIERS.find((x) => x.id === id);
      return m ? acc * m.scoreMult : acc;
    }, 1);
    this.scoreMult = Number(this.scoreMult.toFixed(2));

    this.clearWorld();
    this.phase = 'day';
    this.paused = false;
    this.loadoutFocus = false;
    this.speedMult = 1;
    this.night = 1;
    this.dayTimer = def.dayDuration;
    this.dayTimerPaused = false;
    this.nightBlend = 0;
    this.endStats = null;
    this.draftReady = false;
    this.draftOpen = false;
    this.draftCards = [];
    this.buildMode = null;
    this.selectedBuildingId = null;
    this.rallyFollowing = false;
    this.enemiesSlain = 0;
    this.campsCleared = 0;
    this.towersBuilt = 0;
    this.runesSocketed = 0;
    this.resourcesGathered = 0;
    this.showHint = true;
    this.buffs = createDefaultBuffs();
    this.dashMaxCooldown = 3.2;
    this.wallsBuilt = 0;
    this.buildingsLost = 0;
    this.buildingsLostTonight = 0;
    this.heroFalls = 0;
    this.campsTotal = 0;
    this.maxAttunedTowers = 0;
    this.wellsCollected = 0;
    this.titheEarned = 0;
    this.holyKills = 0;
    this.draftsPicked = 0;
    this.upgradesDone = 0;
    this.meteors = [];
    this.meteorTimer = 6;
    this.wells = [];
    this.mutations = [];
    this.risenCount = 0;
    this.risenTonight = 0;
    this.decreesDone = [];

    const bountiful = modifiers.includes('bountiful');
    this.resources = {
      wood: Math.round(def.startResources.wood * (bountiful ? 1.4 : 1)),
      stone: Math.round(def.startResources.stone * (bountiful ? 1.4 : 1)),
      gold: Math.round(def.startResources.gold * (bountiful ? 1.4 : 1)),
    };
    this.runes = { ...def.startRunes };
    if (bountiful) this.runes.arcane += 1;

    this.spells = [
      {
        id: 'arcane_nova',
        name: 'Arcane Burst',
        hotkey: 'Q',
        level: 1,
        cooldown: 0,
        maxCooldown: 7.5,
        color: '#82bfdc',
        desc: 'Pulse ring blasting & pushing back nearby invaders.',
      },
      {
        id: 'solar_smite',
        name: 'Solar Mend',
        hotkey: 'E',
        level: 1,
        cooldown: 0,
        maxCooldown: 10.5,
        color: '#e9cc74',
        desc: 'Radiant beam smiting foes & healing your Wizard + knights.',
      },
      {
        id: 'plague_twister',
        name: 'Wraith Vortex',
        hotkey: 'F',
        level: 0,
        cooldown: 0,
        maxCooldown: 13.5,
        color: '#c08acf',
        desc: 'Summon a wandering cyclone (unlock via Dawn Blessing).',
      },
      {
        id: 'meteor_salvo',
        name: 'Ember Salvo',
        hotkey: 'C',
        level: 0,
        cooldown: 0,
        maxCooldown: 15.0,
        color: '#d7a66d',
        desc: 'Rain 4 blazing meteors onto foes (unlock via Dawn Blessing).',
      },
    ];

    this.island = createIslandDiorama(def);
    this.worldGroup.add(this.island.group);
    this.cacheMinimapTerrain(def);

    // Cozy lived-in starter town layout directly inspired by /art-style!
    const castle = this.spawnBuildingEntity('castle', 0, 0, 1, false);
    if (modifiers.includes('fragile_keep')) {
      castle.maxHp = Math.round(castle.maxHp * 0.7);
      castle.hp = castle.maxHp;
    }

    const canPlaceStarter = (type: BuildingType, x: number, z: number): boolean => {
      const r = BUILDING_DEFS[type].radius;
      if (!isPointOnIsland(def, x, z, r + 2.4)) return false;
      if (isPointNearRoad(def, x, z, r + 1.3)) return false;
      if (Math.hypot(x, z - 5.2) < r + 2.1) return false; // keep front gate & draft circle clear
      for (const b of this.buildings) {
        if (Math.hypot(b.x - x, b.z - z) < BUILDING_DEFS[b.type].radius + r + 1.1) return false;
      }
      return true;
    };

    const placeStarterNear = (
      type: BuildingType,
      baseAngle: number,
      radius: number,
      rotY?: number
    ): void => {
      const offsets = [0, 0.14, -0.14, 0.28, -0.28, 0.44, -0.44, 0.62, -0.62];
      for (const da of offsets) {
        const a = baseAngle + da;
        const px = Math.cos(a) * radius;
        const pz = Math.sin(a) * radius;
        if (canPlaceStarter(type, px, pz)) {
          const ent = this.spawnBuildingEntity(type, px, pz, 1, false);
          if (rotY !== undefined && type !== 'wall') {
            ent.mesh.rotation.y = rotY;
          }
          return;
        }
      }
    };

    // 2 iconic starter Watchtowers flanking primary approach lanes (ready for rune socketing!)
    const lane0 = def.laneAngles[0];
    const lane1 = def.laneAngles[1 % def.laneAngles.length];
    placeStarterNear('tower', lane0 + 0.36, 9.8);
    placeStarterNear('tower', lane1 - 0.36, 9.8);

    // 2 warm terracotta starter Cottages tucked warmly along the village plaza
    placeStarterNear('homestead', Math.PI * 0.36, 10.8, -0.24);
    placeStarterNear('homestead', Math.PI * 0.68, 10.6, 0.3);

    // 1 charming starter Farm & Windmill nestled beside the cottages
    placeStarterNear('mill', Math.PI * 1.18, 11.4, -0.14);

    // 2 defensive Stone Wall curtain segments framing the northern flank
    placeStarterNear('wall', Math.PI * 1.66, 9.3);
    placeStarterNear('wall', Math.PI * 1.82, 9.3);

    // Reset player-built tower telemetry after placing the 2 kingdom starter towers
    this.towersBuilt = 0;
    this.wallsBuilt = 0;

    // Add 2 core villagers alongside the cottage workers (6 total, bustling village feel!)
    for (let i = 0; i < 2; i++) {
      this.spawnVillager();
    }

    // Populate lush diorama trees, stone boulders, berry bushes, rune shrines, neutral demon camps & explosive barrels
    this.populateMap(def);

    // Place mounted Wizard Hero in front of the Castle gate
    this.heroX = 0;
    this.heroZ = 6.2;
    this.heroRotY = 0;
    this.heroDead = false;
    this.recomputeHeroMaxHp();
    this.heroHp = this.heroMaxHp;
    this.rebuildHeroMesh();

    // Create morning draft circle (hidden until first dawn)
    this.draftCircleMesh = createDraftCircleMesh();
    this.draftCircleMesh.position.set(0, getTerrainHeight(0, 4.9), 4.9);
    this.draftCircleMesh.visible = false;
    this.worldGroup.add(this.draftCircleMesh);

    // Create rally banner flag (hidden until soldiers stationed)
    this.rallyFlagMesh = this.createRallyFlagMesh();
    this.rallyFlagMesh.visible = false;
    this.worldGroup.add(this.rallyFlagMesh);

    this.campsTotal = new Set(
      this.enemies.filter((e) => e.isNeutral && e.campId > 0).map((e) => e.campId)
    ).size;
    if (def.twist.id === 'mana_wells') this.spawnManaWells(3);

    this.currentWave = this.getWaveForNight(1);
    this.camTarget.set(0, 0.5, 4);
    this.camZoom = 34;
    this.applyAtmosphere(0);
    this.showBanner(`DAY 1 — ${def.name.toUpperCase()}`, 3.2);
    window.setTimeout(() => {
      if (this.phase === 'menu' || this.level.id !== def.id) return;
      this.callbacks.onToast({
        id: uid('twist'),
        title: `Realm Twist: ${def.twist.name}`,
        subtitle: def.twist.description,
        accent: def.twist.color,
      });
    }, 1400);
    sound.setMusicMode('day');
    this.emitSnapshot();
  }

  public setBuildMode(type: BuildingType | null): void {
    sound.unlock();
    if (this.buildMode === type) {
      this.buildMode = null;
    } else {
      this.buildMode = type;
      if (type) {
        this.selectedBuildingId = null;
        this.showHint = false;
      }
    }
    this.rebuildPreviewMesh();
    this.emitSnapshot();
  }

  public deselectBuilding(): void {
    this.selectedBuildingId = null;
    this.emitSnapshot();
  }

  public startNightEarly(): void {
    if (this.phase !== 'day') return;
    sound.unlock();
    const bonus = this.computeEarlyNightBonus();
    if (bonus > 0) {
      this.resources.gold += bonus;
      this.resourcesGathered += bonus;
      this.spawnFlyingResource(this.heroX, 1.5, this.heroZ, '#f7c948', 3);
    }
    this.beginDusk();
  }

  public openDraft(): void {
    if (!this.draftReady) return;
    sound.unlock();
    sound.click();
    this.draftOpen = true;
    this.emitSnapshot();
  }

  public closeDraft(): void {
    this.draftOpen = false;
    this.emitSnapshot();
  }

  public pickDraftCard(cardId: string): void {
    const card = this.draftCards.find((c) => c.id === cardId);
    if (!card) return;
    sound.socketRune();
    if (card.runes) {
      for (const s of SCHOOLS) {
        const amt = card.runes[s] ?? 0;
        if (amt > 0) this.runes[s] += amt;
      }
    }
    if (card.resources) {
      const w = card.resources.wood ?? 0;
      const st = card.resources.stone ?? 0;
      const g = card.resources.gold ?? 0;
      this.resources.wood += w;
      this.resources.stone += st;
      this.resources.gold += g;
      this.resourcesGathered += w + st + g;
      this.spawnFlyingResource(0, 3.2, 4.8, '#f7c948', 6);
    }
    if (card.extraVillagers) {
      for (let i = 0; i < card.extraVillagers; i++) {
        this.spawnVillager();
      }
    }
    if (card.spellId) {
      const sp = this.spells.find((x) => x.id === card.spellId);
      if (sp) {
        sp.level += 1;
        sp.cooldown = 0;
      }
    }
    if (card.buffKey && card.buffAmount) {
      if (card.buffKey === 'tower_damage') this.buffs.towerDamage += card.buffAmount;
      if (card.buffKey === 'tower_speed') {
        this.buffs.towerSpeed += card.buffAmount;
        this.buffs.towerRange += 0.1;
      }
      if (card.buffKey === 'castle_fortify') {
        this.buffs.castleHp += card.buffAmount;
        this.buffs.wallHp += 0.25;
        const c = this.getCastle();
        if (c) {
          c.maxHp += 300;
          c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.5));
          this.triggerScaffolding(c, 1.3);
        }
        for (const b of this.buildings) {
          if (b.type === 'wall' && !b.destroyed) {
            b.maxHp = Math.round(b.maxHp * 1.25);
            b.hp = b.maxHp;
          }
        }
      }
      if (card.buffKey === 'blade_mastery') {
        this.buffs.soldierPower += card.buffAmount;
        for (const a of this.allies) {
          a.maxHp = Math.round(a.maxHp * 1.25);
          a.hp = a.maxHp;
          a.damage = Math.round(a.damage * 1.25);
        }
      }
      if (card.buffKey === 'gatherer_yield') {
        this.buffs.gathererYield += card.buffAmount;
      }
      if (card.buffKey === 'tower_range') {
        this.buffs.towerRange += card.buffAmount;
      }
      if (card.buffKey === 'wall_masonry') {
        this.buffs.wallHp += card.buffAmount;
        for (const b of this.buildings) {
          if (b.type === 'wall') {
            b.maxHp = Math.round(b.maxHp * (1 + card.buffAmount));
            b.hp = b.maxHp;
            b.destroyed = false;
            b.mesh.visible = true;
            this.triggerScaffolding(b, 1.0);
          }
        }
      }
      if (card.buffKey === 'hero_vitality') {
        this.buffs.heroHp += card.buffAmount;
        this.dashMaxCooldown *= 0.8;
        this.recomputeHeroMaxHp();
        this.heroHp = this.heroMaxHp;
      }
    }

    this.draftsPicked += 1;
    this.draftReady = false;
    this.draftOpen = false;
    this.draftCards = [];
    if (this.draftCircleMesh) this.draftCircleMesh.visible = false;
    this.spawnBurst(0, 1.6, 4.9, card.accent, 18);
    this.showBanner(`DRAFTED: ${card.title.toUpperCase()}`, 2.2);
    this.emitSnapshot();
  }

  public socketRuneOnSelected(school: MagicSchool): void {
    const b = this.buildings.find((x) => x.id === this.selectedBuildingId);
    if (!b || b.type !== 'tower' || b.destroyed) return;
    if (b.runes.length >= 3) return;
    if (this.runes[school] <= 0) return;

    this.runes[school] -= 1;
    b.runes.push(school);
    this.runesSocketed += 1;
    this.rebuildBuildingVisual(b);
    this.triggerScaffolding(b, 0.85);
    this.spawnBurst(b.x, b.y + 4.4, b.z, SCHOOL_META[school].color, 20);
    sound.socketRune();

    const recipe = resolveTowerRecipe(b.runes);
    // Record discovered recipe!
    if (!this.profile.discoveredRecipes.includes(recipe.id)) {
      this.mutateProfile((p) => ({
        ...p,
        discoveredRecipes: [...p.discoveredRecipes, recipe.id],
      }));
    }
    this.unlockAchievement('first_rune');
    if (b.runes.length === 3) {
      this.unlockAchievement('fully_attuned');
    }
    this.maxAttunedTowers = Math.max(
      this.maxAttunedTowers,
      this.buildings.filter((t) => t.type === 'tower' && !t.destroyed && t.runes.length >= 3).length
    );

    // Spawn Crystal Tower Golem if this tower became a Golem Forge!
    this.syncTowerGolem(b);
    this.recomputeTowerAuras();
    this.showBanner(`${recipe.name.toUpperCase()} FORGED!`, 1.8);
    this.emitSnapshot();
  }

  public removeRuneFromSelected(index: number): void {
    const b = this.buildings.find((x) => x.id === this.selectedBuildingId);
    if (!b || b.type !== 'tower' || index < 0 || index >= b.runes.length) return;
    const [removed] = b.runes.splice(index, 1);
    this.runes[removed] += 1;
    this.rebuildBuildingVisual(b);
    this.syncTowerGolem(b);
    this.recomputeTowerAuras();
    sound.click();
    this.emitSnapshot();
  }

  public upgradeSelectedBuilding(): void {
    const b = this.buildings.find((x) => x.id === this.selectedBuildingId);
    if (!b || b.destroyed) return;
    const cost = getUpgradeCost(b.type, b.tier);
    if (!cost || !this.canAfford(cost)) return;
    this.spend(cost);
    b.tier += 1;
    this.upgradesDone += 1;
    const baseHp = BUILDING_DEFS[b.type].maxHp;
    const hpBoost = b.type === 'castle' ? 420 : Math.round(baseHp * 0.55);
    b.maxHp += hpBoost;
    b.hp = b.maxHp; // Heal to full on upgrade (per Castillon changelog!)
    this.rebuildBuildingVisual(b);
    this.triggerScaffolding(b, 1.4);
    this.spawnBurst(b.x, b.y + 2.8, b.z, '#f7c948', 22);
    sound.build();

    if (b.type === 'homestead') {
      this.spawnVillager();
      this.spawnVillager();
    }
    if (b.type === 'barracks') {
      this.spawnSoldierForBarracks(b);
      this.spawnSoldierForBarracks(b);
    }
    if (b.type === 'castle' && b.tier >= 3) {
      this.unlockAchievement('fortress');
    }
    this.recomputeTowerAuras();
    this.emitSnapshot();
  }

  public repairSelectedBuilding(): void {
    const b = this.buildings.find((x) => x.id === this.selectedBuildingId);
    if (!b || b.hp >= b.maxHp) return;
    const cost = this.getRepairCost(b);
    if (!cost || !this.canAfford(cost)) return;
    this.spend(cost);
    b.hp = b.maxHp;
    b.destroyed = false;
    b.mesh.visible = true;
    this.triggerScaffolding(b, 1.15);
    this.spawnBurst(b.x, b.y + 2.0, b.z, '#7ef5b8', 14);
    sound.build();
    this.emitSnapshot();
  }

  public recycleSelectedBuilding(): void {
    const idx = this.buildings.findIndex((x) => x.id === this.selectedBuildingId);
    if (idx === -1) return;
    const b = this.buildings[idx];
    if (b.type === 'castle') return;

    // Return 100% of socketed runes! (per Castillon patch note)
    for (const r of b.runes) {
      this.runes[r] += 1;
    }
    const refund = this.getRefundAmount(b);
    this.resources.wood += refund.wood;
    this.resources.stone += refund.stone;
    this.resources.gold += refund.gold;

    // Remove any owned allies
    for (let i = this.allies.length - 1; i >= 0; i--) {
      if (this.allies[i].ownerBuildingId === b.id) {
        this.worldGroup.remove(this.allies[i].mesh);
        this.worldGroup.remove(this.allies[i].bar.group);
        this.allies.splice(i, 1);
      }
    }

    this.spawnBurst(b.x, b.y + 1.5, b.z, '#d9cbb0', 14);
    this.worldGroup.remove(b.mesh);
    this.worldGroup.remove(b.bar.group);
    if (b.glowLight) this.worldGroup.remove(b.glowLight);
    this.buildings.splice(idx, 1);
    this.selectedBuildingId = null;
    this.recomputeTowerAuras();
    sound.click();
    this.emitSnapshot();
  }

  public toggleRally(): void {
    if (this.phase === 'menu') return;
    sound.unlock();
    sound.rally();
    this.rallyFollowing = !this.rallyFollowing;
    if (!this.rallyFollowing) {
      this.rallyX = this.heroX;
      this.rallyZ = this.heroZ;
      if (this.rallyFlagMesh) {
        this.rallyFlagMesh.position.set(
          this.rallyX,
          getTerrainHeight(this.rallyX, this.rallyZ),
          this.rallyZ
        );
        this.rallyFlagMesh.visible = this.allies.length > 0;
      }
      for (const a of this.allies) {
        if (a.kind === 'soldier') {
          const ang = Math.random() * Math.PI * 2;
          a.homeX = this.rallyX + Math.cos(ang) * 1.6;
          a.homeZ = this.rallyZ + Math.sin(ang) * 1.6;
        }
      }
      this.showBanner('KNIGHTS: HOLD POSITION', 1.4);
    } else {
      if (this.rallyFlagMesh) this.rallyFlagMesh.visible = false;
      this.showBanner('KNIGHTS: FOLLOW WIZARD!', 1.4);
    }
    this.emitSnapshot();
  }

  public castSpell(id: SpellId): void {
    if (this.phase !== 'day' && this.phase !== 'night' && this.phase !== 'dusk') return;
    if (this.heroDead || this.paused) return;
    const sp = this.spells.find((x) => x.id === id);
    if (!sp || sp.level <= 0 || sp.cooldown > 0) return;

    sound.unlock();
    sound.spell();
    const wisdomMult = Math.max(0.55, 1 - (this.profile.stats.wisdom - 1) * 0.05);
    const hatCd = this.profile.loadout.hat === 'necro' ? 0.85 : 1;
    sp.cooldown = sp.maxCooldown * wisdomMult * hatCd;

    const intelMult =
      (1 + (this.profile.stats.intelligence - 1) * 0.14) *
      (this.profile.loadout.hat === 'necro' ? 1.24 : 1) *
      (1 + (sp.level - 1) * 0.4);

    if (id === 'arcane_nova') {
      const radius = 8.2 + (sp.level - 1) * 1.1;
      const dmg = Math.round(78 * intelMult);
      this.spawnShockwaveRing(this.heroX, this.heroZ, radius, '#d97aff');
      this.spawnBurst(this.heroX, 1.2, this.heroZ, '#d97aff', 26);
      this.shakeMag = Math.max(this.shakeMag, 0.35);
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - this.heroX, e.z - this.heroZ);
        if (d <= radius) {
          this.damageEnemy(e, dmg, null, 'arcane');
          if (d > 0.1 && !ENEMY_SPECS[e.kind].isBoss) {
            const push = 3.2;
            e.x += ((e.x - this.heroX) / d) * push;
            e.z += ((e.z - this.heroZ) / d) * push;
          }
        }
      }
      this.checkBarrelBlastAt(this.heroX, this.heroZ, radius * 0.8);
    } else if (id === 'solar_smite') {
      // Pick densest enemy near hero or cursor
      const target = this.findNearestEnemy(this.hoverWorld.x, this.hoverWorld.z, 18) ??
        this.findNearestEnemy(this.heroX, this.heroZ, 18);
      const tx = target ? target.x : this.heroX;
      const tz = target ? target.z : this.heroZ;
      const dmg = Math.round(135 * intelMult);
      this.spawnSolarPillar(tx, tz, 4.6, '#ffe470');
      this.spawnBurst(tx, 1.5, tz, '#ffd54f', 24);
      this.shakeMag = Math.max(this.shakeMag, 0.4);
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - tx, e.z - tz) <= 4.8) {
          this.damageEnemy(e, dmg, null, 'holy');
        }
      }
      this.checkBarrelBlastAt(tx, tz, 4.4);
      // Heal hero and nearby allies!
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + Math.round(65 * (1 + (sp.level - 1) * 0.35)));
      for (const a of this.allies) {
        if (!a.dead && Math.hypot(a.x - this.heroX, a.z - this.heroZ) <= 12) {
          a.hp = Math.min(a.maxHp, a.hp + 75);
        }
      }
    } else if (id === 'plague_twister') {
      const target = this.findNearestEnemy(this.hoverWorld.x, this.hoverWorld.z, 22) ??
        this.findNearestEnemy(this.heroX, this.heroZ, 22);
      const ang = target
        ? Math.atan2(target.z - this.heroZ, target.x - this.heroX)
        : this.heroRotY;
      this.spawnTwister(
        this.heroX + Math.cos(ang) * 2.2,
        this.heroZ + Math.sin(ang) * 2.2,
        Math.cos(ang) * 4.4,
        Math.sin(ang) * 4.4,
        6.5,
        Math.round(58 * intelMult),
        3.6,
        0.45,
        0.35,
        '#34eb83',
        null
      );
    } else if (id === 'meteor_salvo') {
      const count = 4 + sp.level;
      const dmg = Math.round(98 * intelMult);
      for (let i = 0; i < count; i++) {
        const alive = this.enemies.filter((e) => !e.dead);
        const pick = alive.length > 0 ? alive[i % alive.length] : null;
        const tx = pick
          ? pick.x + (Math.random() - 0.5) * 2.5
          : this.hoverWorld.x + (Math.random() - 0.5) * 7;
        const tz = pick
          ? pick.z + (Math.random() - 0.5) * 2.5
          : this.hoverWorld.z + (Math.random() - 0.5) * 7;
        this.spawnProjectile({
          sx: tx - 5,
          sy: 16 + i * 2.4,
          sz: tz - 5,
          tx,
          ty: getTerrainHeight(tx, tz),
          tz,
          targetEnemyId: null,
          fromEnemy: false,
          speed: 22,
          arcHeight: 1.5,
          damage: dmg,
          splashRadius: 3.8,
          slowFactor: 0,
          armorShred: 0.2,
          healHeroOnHit: 0,
          ownerBuildingId: null,
          color: '#ff6f21',
          size: 0.52,
        });
      }
      sound.explosion(false);
    }

    this.emitSnapshot();
  }

  public triggerDash(): void {
    if (this.heroDead || this.paused || this.phase === 'menu') return;
    if (this.dashCooldown > 0) return;
    const cloakMult = this.profile.loadout.cloak === 'astral' ? 0.7 : 1;
    this.dashCooldown = this.dashMaxCooldown * cloakMult;
    this.dashActiveTimer = 0.2;
    this.heroInvuln = 0.35;
    const len = Math.hypot(this.heroVx, this.heroVz);
    if (len > 0.2) {
      this.dashDirX = this.heroVx / len;
      this.dashDirZ = this.heroVz / len;
    } else {
      this.dashDirX = Math.sin(this.heroRotY);
      this.dashDirZ = Math.cos(this.heroRotY);
    }
    this.spawnBurst(this.heroX, 1.0, this.heroZ, '#ffe994', 12);
    sound.click();
  }

  public unstickHero(): void {
    this.heroX = 0;
    this.heroZ = 6.2;
    this.showBanner('WIZARD RETURNED TO CASTLE GATE', 1.6);
  }

  public getGlobalBuffs(): GlobalBuffs {
    return this.buffs;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.unbindEvents();
    this.resizeObserver?.disconnect();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  // ------------------------------------------------------------------
  // Menu Live 3D Showcase Diorama
  // ------------------------------------------------------------------
  private buildMenuDiorama(levelId?: string): void {
    this.clearWorld();
    this.phase = 'menu';
    const def = LEVELS.find((l) => l.id === (levelId ?? this.menuPreviewLevelId)) ?? LEVELS[0];
    this.level = def;
    this.menuPreviewLevelId = def.id;
    this.nightBlend = this.menuNightBlend;

    this.island = createIslandDiorama(this.level);
    this.worldGroup.add(this.island.group);
    this.cacheMinimapTerrain(this.level);

    // Rich storybook mini-kingdom modeled after /art-style's cozy lived-in island village!
    this.spawnBuildingEntity('castle', 0, 0, 2, false);

    const t1 = this.spawnBuildingEntity('tower', -7.2, 5.2, 2, false);
    t1.runes = ['holy', 'holy', 'holy'];
    this.rebuildBuildingVisual(t1);

    const t2 = this.spawnBuildingEntity('tower', 7.4, 4.9, 2, false);
    t2.runes = ['arcane', 'arcane', 'arcane'];
    this.rebuildBuildingVisual(t2);

    const t3 = this.spawnBuildingEntity('tower', -6.8, -6.5, 1, false);
    t3.runes = ['engineering', 'engineering', 'engineering'];
    this.rebuildBuildingVisual(t3);

    const t4 = this.spawnBuildingEntity('tower', 7.8, -5.8, 1, false);
    t4.runes = ['necrotic', 'necrotic', 'necrotic'];
    this.rebuildBuildingVisual(t4);

    // Arc of warm terracotta cottages framing the central square
    const menuHomes: [number, number, number][] = [
      [-10.8, 4.2, -0.22],
      [-5.6, 10.6, 0.3],
      [4.8, 11.1, -0.18],
      [11.2, 0.2, 0.26],
      [10.2, -9.2, -0.32],
    ];
    for (const [hx, hz, rot] of menuHomes) {
      if (isPointNearRoad(this.level, hx, hz, 2.3)) continue;
      const h = this.spawnBuildingEntity('homestead', hx, hz, 1, false);
      h.mesh.rotation.y = rot;
    }

    const mill = this.spawnBuildingEntity('mill', -11.4, -1.6, 2, false);
    mill.mesh.rotation.y = -0.14;
    this.spawnBuildingEntity('lumberyard', -11.2, 9.0, 2, false);
    this.spawnBuildingEntity('barracks', 11.4, 8.6, 1, false);

    // Fortified curtain wall segments framing the front & north terraces
    const wallPts: [number, number][] = [
      [-3.7, 7.6],
      [3.7, 7.6],
      [-3.5, -8.2],
      [3.5, -8.2],
    ];
    for (const [wx, wz] of wallPts) {
      if (!isPointNearRoad(this.level, wx, wz, 2.0)) {
        this.spawnBuildingEntity('wall', wx, wz, 1, false);
      }
    }

    // Lush /art-style perimeter grove of olive, ochre & sage inked trees
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2 + (i % 2) * 0.06;
      const edge = getIslandRadiusAtAngle(this.level, ang);
      const dist = edge - 2.3 - (i % 3) * 2.4;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isPointOnIsland(this.level, x, z, 2.0) || isPointNearRoad(this.level, x, z, 2.7)) continue;
      if (this.buildings.some((b) => Math.hypot(b.x - x, b.z - z) < 3.4)) continue;
      const m = createTreeMesh(this.level.palette, i);
      m.position.set(x, getTerrainHeight(x, z), z);
      m.rotation.y = i * 1.17;
      const sc = 0.8 + (i % 4) * 0.14;
      m.scale.setScalar(sc);
      this.worldGroup.add(m);
      this.nodes.push({
        id: uid('mt'),
        kind: 'wood',
        x,
        z,
        amount: 30,
        maxAmount: 30,
        mesh: m,
        wobble: 0,
        depleted: false,
        variant: i,
      });
    }

    // Scattered warm limestone boulders & glowing teal-jade crystal outcrops
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.35;
      const dist = 13.8 + (i % 3) * 2.8;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (!isPointOnIsland(this.level, x, z, 2.4) || isPointNearRoad(this.level, x, z, 2.4)) continue;
      if (this.buildings.some((b) => Math.hypot(b.x - x, b.z - z) < 3.0)) continue;
      const isCrystal = i % 4 === 0;
      const m = isCrystal ? createBerryBushMesh() : createRockNodeMesh(this.level.palette.rockColor);
      m.position.set(x, getTerrainHeight(x, z), z);
      m.rotation.y = i * 1.9;
      m.scale.setScalar(isCrystal ? 0.95 : 0.55 + (i % 3) * 0.2);
      this.worldGroup.add(m);
    }

    // Handsome articulated mounted Wizard & steed standing heroically before the gate
    this.heroX = 0;
    this.heroZ = 6.2;
    this.heroRotY = 0.28;
    this.rebuildHeroMesh();

    // Cheerful villagers bustling through the town
    for (let i = 0; i < 5; i++) this.spawnVillager();

    this.applyAtmosphere(this.menuNightBlend);

    // Snap camera immediately so frame 1 showcases the kingdom right beside the title
    const r = 52;
    const gx = Math.sin(this.menuOrbitAngle) * r;
    const gz = Math.cos(this.menuOrbitAngle) * r;
    const rightX = Math.cos(this.menuOrbitAngle);
    const rightZ = -Math.sin(this.menuOrbitAngle);
    const shiftLeft = this.container.clientWidth > 860 ? -8.5 : 0;
    this.camTarget.set(rightX * shiftLeft, 0.8, rightZ * shiftLeft + 0.4);
    this.camera.position.set(gx + rightX * shiftLeft, 36.5, gz + rightZ * shiftLeft);
    this.camera.lookAt(this.camTarget);
  }

  private clearWorld(): void {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    if (this.previewGroup) {
      this.scene.remove(this.previewGroup);
      this.previewGroup = null;
    }
    if (this.previewRangeRing) {
      this.scene.remove(this.previewRangeRing);
      this.previewRangeRing = null;
    }
    this.buildings = [];
    this.nodes = [];
    this.pickups = [];
    this.chests = [];
    this.barrels = [];
    this.villagers = [];
    this.allies = [];
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.twisters = [];
    this.particles = [];
    this.flyingResources = [];
    this.campfires = [];
    this.worldLabels = [];
    this.spawnQueue = [];
    this.meteors = [];
    this.wells = [];
    this.heroMesh = null;
    this.heroLight = null;
    this.draftCircleMesh = null;
    this.rallyFlagMesh = null;
    this.selectionRing.visible = false;
    this.selectionRangeRing.visible = false;
  }

  // ------------------------------------------------------------------
  // Map Population: Trees, Stone Rocks, Berry Bushes, Camps & Shrines
  // ------------------------------------------------------------------
  private populateMap(level: LevelDef): void {
    const canPlaceProp = (x: number, z: number, minDist: number): boolean => {
      if (Math.hypot(x, z) < 9.2) return false;
      if (!isPointOnIsland(level, x, z, 2.3)) return false;
      if (isPointNearRoad(level, x, z, 2.7)) return false;
      for (const b of this.buildings) {
        if (Math.hypot(b.x - x, b.z - z) < BUILDING_DEFS[b.type].radius + minDist + 0.8) return false;
      }
      for (const n of this.nodes) {
        if (Math.hypot(n.x - x, n.z - z) < minDist) return false;
      }
      for (const c of this.chests) {
        if (Math.hypot(c.x - x, c.z - z) < minDist + 1.5) return false;
      }
      return true;
    };

    const randPoint = (minR: number, maxRFrac = 0.9) => {
      const ang = Math.random() * Math.PI * 2;
      const edge = getIslandRadiusAtAngle(level, ang) * maxRFrac;
      const r = minR + Math.random() * Math.max(2, edge - minR);
      return { x: Math.cos(ang) * r, z: Math.sin(ang) * r };
    };

    // Starter free Rune Shrines near mid-island rewarding immediate curiosity
    const freeShrines = 2;
    for (let i = 0; i < freeShrines; i++) {
      for (let t = 0; t < 40; t++) {
        const pt = randPoint(11.5, 0.72);
        if (!canPlaceProp(pt.x, pt.z, 2.8)) continue;
        const school = SCHOOLS[(level.index + i) % 4];
        const mesh = createRuneShrineMesh(school);
        mesh.position.set(pt.x, getTerrainHeight(pt.x, pt.z), pt.z);
        this.worldGroup.add(mesh);
        this.pickups.push({
          id: uid('shrine'),
          school,
          x: pt.x,
          z: pt.z,
          mesh,
          collected: false,
          isShrine: true,
        });
        break;
      }
    }

    // Neutral Demon Camps with golden Loot Chests & Rune rewards!
    for (let ci = 0; ci < level.campCount; ci++) {
      for (let t = 0; t < 50; t++) {
        const pt = randPoint(15.5, 0.85);
        if (!canPlaceProp(pt.x, pt.z, 4.2)) continue;
        const rune = SCHOOLS[(ci + level.index + 1) % 4];
        const chestMesh = createChestMesh();
        chestMesh.position.set(pt.x, getTerrainHeight(pt.x, pt.z), pt.z);
        chestMesh.rotation.y = Math.atan2(-pt.x, -pt.z);
        this.worldGroup.add(chestMesh);
        this.chests.push({
          id: uid('chest'),
          campId: ci + 1,
          x: pt.x,
          z: pt.z,
          mesh: chestMesh,
          opened: false,
          rune,
          gold: 28 + level.index * 5,
          wood: 22,
          stone: 18,
        });
        // Cozy stone-ring flickering campfire marking the neutral demon camp!
        const fire = createCampfireMesh();
        const fx = pt.x + 1.35;
        const fz = pt.z + 1.1;
        fire.position.set(fx, getTerrainHeight(fx, fz), fz);
        this.worldGroup.add(fire);
        this.campfires.push(fire);

        const guards: EnemyKind[] = ci === 0 ? ['imp', 'imp'] : ['imp', 'imp', 'brute'];
        guards.forEach((kind, gi) => {
          const ga = (gi / guards.length) * Math.PI * 2;
          const gx = pt.x + Math.cos(ga) * 2.1;
          const gz = pt.z + Math.sin(ga) * 2.1;
          this.spawnEnemy(kind, 0, true, ci + 1, gx, gz);
        });
        break;
      }
    }

    // Explosive Barrels placed near lane roads / bridge chokepoints!
    for (let bi = 0; bi < level.barrelCount; bi++) {
      const la = level.laneAngles[bi % level.laneAngles.length];
      const edge = getIslandRadiusAtAngle(level, la);
      const dist = 12 + (Math.floor(bi / level.laneAngles.length) * 5.2 + Math.random() * 2.2);
      if (dist > edge - 1.5) continue;
      const rc = getRoadCenterPoint(la, dist);
      const side = bi % 2 === 0 ? 1.55 : -1.55;
      const bx = rc.x - Math.sin(la) * side;
      const bz = rc.z + Math.cos(la) * side;
      const mesh = createExplosiveBarrelMesh();
      mesh.position.set(bx, getTerrainHeight(bx, bz), bz);
      this.worldGroup.add(mesh);
      this.barrels.push({
        id: uid('barrel'),
        x: bx,
        z: bz,
        mesh,
        exploded: false,
      });
    }

    // Trees — ~72% form /art-style's lush perimeter woodland framing the cliffs, keeping inner village meadow spacious!
    for (let i = 0; i < level.treeCount; i++) {
      const preferRim = i < Math.floor(level.treeCount * 0.72);
      for (let t = 0; t < 36; t++) {
        const pt = preferRim ? randPoint(15.2, 0.94) : randPoint(11.6, 0.86);
        if (!canPlaceProp(pt.x, pt.z, preferRim ? 2.1 : 2.65)) continue;
        const mesh = createTreeMesh(level.palette, i);
        mesh.position.set(pt.x, getTerrainHeight(pt.x, pt.z), pt.z);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        const s = 0.76 + Math.random() * 0.44;
        mesh.scale.setScalar(s);
        this.worldGroup.add(mesh);
        this.nodes.push({
          id: uid('tree'),
          kind: 'wood',
          x: pt.x,
          z: pt.z,
          amount: 36,
          maxAmount: 36,
          mesh,
          wobble: 0,
          depleted: false,
          variant: i,
        });
        break;
      }
    }

    // Stone Outcrops
    for (let i = 0; i < level.rockCount; i++) {
      for (let t = 0; t < 35; t++) {
        const pt = randPoint(10.2, 0.88);
        if (!canPlaceProp(pt.x, pt.z, 2.5)) continue;
        const mesh = createRockNodeMesh(level.palette.rockColor);
        mesh.position.set(pt.x, getTerrainHeight(pt.x, pt.z), pt.z);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        this.worldGroup.add(mesh);
        this.nodes.push({
          id: uid('rock'),
          kind: 'stone',
          x: pt.x,
          z: pt.z,
          amount: 42,
          maxAmount: 42,
          mesh,
          wobble: 0,
          depleted: false,
          variant: i,
        });
        break;
      }
    }

    // Berry Bushes (harvest for Gold!)
    for (let i = 0; i < level.bushCount; i++) {
      for (let t = 0; t < 35; t++) {
        const pt = randPoint(9.5, 0.84);
        if (!canPlaceProp(pt.x, pt.z, 2.1)) continue;
        const mesh = createBerryBushMesh();
        mesh.position.set(pt.x, getTerrainHeight(pt.x, pt.z), pt.z);
        mesh.rotation.y = Math.random() * Math.PI * 2;
        this.worldGroup.add(mesh);
        this.nodes.push({
          id: uid('bush'),
          kind: 'berry',
          x: pt.x,
          z: pt.z,
          amount: 24,
          maxAmount: 24,
          mesh,
          wobble: 0,
          depleted: false,
          variant: i,
        });
        break;
      }
    }
  }

  private createRallyFlagMesh(): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 2.7, 5),
      matte('#f5c245', 0.4, 0.5)
    );
    pole.position.y = 1.35;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.65),
      new THREE.MeshBasicMaterial({ color: '#4d8bff', side: THREE.DoubleSide })
    );
    banner.position.set(0.58, 2.35, 0);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 20),
      new THREE.MeshBasicMaterial({
        color: '#6da8ff',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(pole, banner, ring);
    return g;
  }

  // ------------------------------------------------------------------
  // Entity Spawners & Visual Builders
  // ------------------------------------------------------------------
  private spawnBuildingEntity(
    type: BuildingType,
    x: number,
    z: number,
    tier: number,
    withScaffold: boolean
  ): BuildingEntity {
    const def = BUILDING_DEFS[type];
    const y = getTerrainHeight(x, z);
    const runes: MagicSchool[] = [];
    const recipe = type === 'tower' ? resolveTowerRecipe(runes) : undefined;
    const mesh = createBuildingMesh(type, tier, runes, recipe);
    mesh.position.set(x, y, z);

    // Orient walls tangentially around center so defensive arcs snap organically!
    if (type === 'wall') {
      mesh.rotation.y = -Math.atan2(z, x) + Math.PI / 2;
    }

    this.worldGroup.add(mesh);

    const bar = createMiniBar(type === 'castle' ? 3.2 : 1.7, '#8ec99a');
    const barY = type === 'castle' ? 8.1 : type === 'tower' ? 4.8 : 3.2;
    bar.group.position.set(x, y + barY, z);
    this.worldGroup.add(bar.group);

    let maxHp = def.maxHp;
    if (type === 'wall') maxHp = Math.round(maxHp * this.buffs.wallHp);
    if (type === 'castle') maxHp = Math.round(maxHp * this.buffs.castleHp);

    // Warm non-shadow-casting point light for cozy night diorama glow!
    let glowLight: THREE.PointLight | undefined;
    if (type === 'castle' || type === 'tower' || type === 'shrine') {
      glowLight = new THREE.PointLight(
        type === 'shrine' ? '#4ef5db' : '#ffbe59',
        0,
        type === 'castle' ? 22 : 13,
        1.6
      );
      glowLight.castShadow = false;
      glowLight.position.set(x, y + (type === 'castle' ? 5.0 : 4.2), z);
      this.worldGroup.add(glowLight);
    }

    const entity: BuildingEntity = {
      id: uid(type),
      type,
      tier,
      x,
      z,
      y,
      hp: maxHp,
      maxHp,
      runes,
      mesh,
      scaffolding: null,
      scaffoldTimer: 0,
      bar,
      fireTimer: Math.random() * 0.3,
      catapultAnim: 0,
      kills: 0,
      popTimer: withScaffold ? 0.28 : 0,
      glowLight,
      auraDmgBonus: 0,
      auraSpdBonus: 0,
      destroyed: false,
      daysStanding: 0,
    };

    if (withScaffold) {
      this.triggerScaffolding(entity, 1.15);
    }

    this.buildings.push(entity);

    if (type === 'homestead' && this.phase !== 'menu') {
      const add = def.villagersAdded ?? 2;
      for (let i = 0; i < add; i++) this.spawnVillager();
    }
    if (type === 'barracks') {
      const add = def.soldiersAdded ?? 3;
      for (let i = 0; i < add; i++) this.spawnSoldierForBarracks(entity);
    }
    if (type === 'wall' && this.phase !== 'menu') this.wallsBuilt += 1;
    if (type === 'tower' && this.phase !== 'menu') {
      this.towersBuilt += 1;
      const aliveTowers = this.buildings.filter((b) => b.type === 'tower').length;
      if (aliveTowers >= 6) this.unlockAchievement('forest_of_spires');
    }

    this.recomputeTowerAuras();
    return entity;
  }

  private rebuildBuildingVisual(b: BuildingEntity): void {
    const oldRot = b.mesh.rotation.y;
    this.worldGroup.remove(b.mesh);
    const recipe = b.type === 'tower' ? resolveTowerRecipe(b.runes) : undefined;
    const mesh = createBuildingMesh(b.type, b.tier, b.runes, recipe);
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.y = oldRot;
    b.mesh = mesh;
    b.popTimer = 0.24;
    this.worldGroup.add(mesh);
    if (b.glowLight && recipe && b.runes.length > 0) {
      b.glowLight.color.set(recipe.beamColor);
    }
    if (b.scaffolding) {
      b.mesh.add(b.scaffolding);
    }
  }

  private triggerScaffolding(b: BuildingEntity, duration: number): void {
    if (b.scaffolding) {
      b.mesh.remove(b.scaffolding);
    }
    const r = BUILDING_DEFS[b.type].radius;
    const h = b.type === 'castle' ? 6.5 : b.type === 'tower' ? 4.4 : 2.6;
    b.scaffolding = createScaffoldingMesh(r, h);
    b.mesh.add(b.scaffolding);
    b.scaffoldTimer = duration;
  }

  private rebuildHeroMesh(): void {
    if (this.heroMesh) this.worldGroup.remove(this.heroMesh);
    if (this.heroLight) this.worldGroup.remove(this.heroLight);
    this.heroMesh = createWizardHeroMesh(this.profile.loadout);
    this.heroMesh.position.set(this.heroX, getTerrainHeight(this.heroX, this.heroZ), this.heroZ);
    this.heroMesh.rotation.y = this.heroRotY;
    this.worldGroup.add(this.heroMesh);

    this.heroLight = new THREE.PointLight('#ffe08c', 0, 12, 1.5);
    this.heroLight.castShadow = false;
    this.worldGroup.add(this.heroLight);
  }

  private recomputeHeroMaxHp(): void {
    const mountMult =
      this.profile.loadout.mount === 'spider'
        ? 1.45
        : this.profile.loadout.mount === 'owl'
          ? 0.9
          : 1.0;
    const cloakFlat = this.profile.loadout.cloak === 'sapphire' ? 25 : 0;
    const oldMax = this.heroMaxHp;
    this.heroMaxHp = Math.round(
      (190 + (this.profile.stats.vitality - 1) * 34 + cloakFlat) *
        mountMult *
        this.buffs.heroHp
    );
    if (this.heroMaxHp > oldMax && !this.heroDead) {
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + (this.heroMaxHp - oldMax));
    }
  }

  private spawnVillager(): void {
    const a = Math.random() * Math.PI * 2;
    const x = Math.cos(a) * 4.2;
    const z = Math.sin(a) * 4.2;
    const mesh = createVillagerMesh();
    mesh.position.set(x, getTerrainHeight(x, z), z);
    this.worldGroup.add(mesh);
    this.villagers.push({
      id: uid('vil'),
      x,
      z,
      mesh,
      state: 'seek',
      targetNodeId: null,
      harvestTimer: 0,
      carrying: null,
      carryAmount: 0,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnSoldierForBarracks(b: BuildingEntity): void {
    const ang = Math.random() * Math.PI * 2;
    const hx = b.x + Math.cos(ang) * 2.5;
    const hz = b.z + Math.sin(ang) * 2.5;
    const mesh = createSoldierMesh();
    mesh.position.set(hx, getTerrainHeight(hx, hz), hz);
    this.worldGroup.add(mesh);
    const bar = createMiniBar(1.0, '#4ea2ff');
    this.worldGroup.add(bar.group);
    const tierScale = 1 + (b.tier - 1) * 0.35;
    const maxHp = Math.round(115 * tierScale * this.buffs.soldierPower);
    this.allies.push({
      id: uid('sol'),
      kind: 'soldier',
      ownerBuildingId: b.id,
      x: hx,
      z: hz,
      homeX: hx,
      homeZ: hz,
      hp: maxHp,
      maxHp,
      damage: Math.round(18 * tierScale * this.buffs.soldierPower),
      speed: 5.4,
      range: 1.55,
      attackTimer: 0,
      mesh,
      bar,
      dead: false,
      swingAnim: 0,
      bobPhase: Math.random() * 6,
    });
  }

  private syncTowerGolem(b: BuildingEntity): void {
    const recipe = resolveTowerRecipe(b.runes);
    const existing = this.allies.find(
      (a) => a.kind === 'golem' && a.ownerBuildingId === b.id
    );
    if (recipe.spawnsGolem && !existing && !b.destroyed) {
      const ang = Math.atan2(b.z, b.x);
      const gx = b.x + Math.cos(ang) * 2.5;
      const gz = b.z + Math.sin(ang) * 2.5;
      const mesh = createTowerGolemMesh();
      mesh.position.set(gx, getTerrainHeight(gx, gz), gz);
      this.worldGroup.add(mesh);
      const bar = createMiniBar(1.5, '#ff82e8');
      this.worldGroup.add(bar.group);
      const maxHp = Math.round(380 * (1 + (b.tier - 1) * 0.4) * this.buffs.soldierPower);
      this.allies.push({
        id: uid('golem'),
        kind: 'golem',
        ownerBuildingId: b.id,
        x: gx,
        z: gz,
        homeX: gx,
        homeZ: gz,
        hp: maxHp,
        maxHp,
        damage: Math.round(42 * (1 + (b.tier - 1) * 0.4) * this.buffs.soldierPower),
        speed: 3.4,
        range: 2.2,
        attackTimer: 0,
        mesh,
        bar,
        dead: false,
        swingAnim: 0,
        bobPhase: 0,
      });
      this.spawnBurst(gx, 1.5, gz, '#ff82e8', 16);
    } else if (!recipe.spawnsGolem && existing) {
      this.worldGroup.remove(existing.mesh);
      this.worldGroup.remove(existing.bar.group);
      this.allies = this.allies.filter((a) => a.id !== existing.id);
    }
  }

  private spawnEnemy(
    kind: EnemyKind,
    lane: number,
    isNeutral = false,
    campId = 0,
    customX?: number,
    customZ?: number
  ): void {
    const spec = ENEMY_SPECS[kind];
    const la = this.level.laneAngles[lane % this.level.laneAngles.length];
    const startDist = getIslandRadiusAtAngle(this.level, la) + 10.6;
    const x = customX ?? Math.cos(la) * startDist + (Math.random() - 0.5) * 2.0;
    const z = customZ ?? Math.sin(la) * startDist + (Math.random() - 0.5) * 2.0;

    const hpMod = this.activeModifiers.includes('iron_legion') ? 1.3 : 1;
    const spdMod = this.activeModifiers.includes('swift_night') ? 1.2 : 1;
    const endlessScale = this.level.isEndless ? 1 + (this.night - 1) * 0.14 : 1 + (this.night - 1) * 0.08;
    const neutralScale = isNeutral ? 0.72 : 1;
    const mut = (id: string) => (isNeutral ? 0 : this.mutations.filter((m) => m === id).length);
    const mutHp = 1 + mut('thick_hide') * 0.25;
    const mutSpd = 1 + mut('frenzy') * 0.12;
    const mutDmg = 1 + mut('savagery') * 0.25;
    const armor = Math.min(0.8, (spec.armor ?? 0) + mut('iron_skin') * 0.15);

    const maxHp = Math.round(spec.hp * hpMod * endlessScale * neutralScale * mutHp);
    const mesh = createEnemyMesh(kind);
    mesh.position.set(x, getTerrainHeight(x, z), z);
    this.worldGroup.add(mesh);

    const bar = createMiniBar(spec.isBoss ? 2.8 : spec.siege ? 2.0 : 1.05, '#ff455b');
    this.worldGroup.add(bar.group);

    this.enemies.push({
      id: uid('en'),
      kind,
      x,
      z,
      hp: maxHp,
      maxHp,
      speed: spec.speed * (isNeutral ? 0.85 : spdMod) * mutSpd,
      damage: Math.round(spec.damage * (isNeutral ? 0.7 : 1 + (this.night - 1) * 0.06) * mutDmg),
      attackRate: spec.attackRate,
      range: spec.range,
      radius: spec.radius,
      attackTimer: 0.4,
      slowTimer: 0,
      slowAmount: 0,
      shredTimer: 0,
      shredAmount: 0,
      flashTimer: 0,
      lane,
      roadDist: startDist,
      isNeutral,
      campId,
      guardX: x,
      guardZ: z,
      mesh,
      bar,
      dead: false,
      bobPhase: Math.random() * Math.PI * 2,
      abilityTimer: 1.5 + Math.random(),
      armor,
      risen: false,
    });
  }

  private spawnRuneDrop(x: number, z: number, school: MagicSchool): void {
    const mesh = createRuneShrineMesh(school);
    // Smaller glowing pickup pedestal-less style
    mesh.scale.setScalar(0.8);
    mesh.position.set(x, getTerrainHeight(x, z), z);
    this.worldGroup.add(mesh);
    this.pickups.push({
      id: uid('rdrop'),
      school,
      x,
      z,
      mesh,
      collected: false,
      isShrine: false,
    });
  }

  // ------------------------------------------------------------------
  // Day / Dusk / Night / Dawn State Transitions
  // ------------------------------------------------------------------
  private getWaveForNight(n: number): NightWave {
    if (this.level.isEndless) {
      return buildEndlessWave(n, this.level.laneAngles.length);
    }
    return this.level.waves[Math.min(n - 1, this.level.waves.length - 1)];
  }

  private beginDusk(): void {
    this.phase = 'dusk';
    this.transitionTimer = 1.65;
    this.draftOpen = false;
    sound.warHorn();
    sound.setMusicMode('night');

    const wave = this.getWaveForNight(this.night);
    this.currentWave = wave;
    this.spawnQueue = [];
    this.waveElapsed = 0;
    this.buildingsLostTonight = 0;
    this.risenTonight = 0;
    this.meteorTimer = 4.5;
    if (this.level.twist.id === 'mutations' && this.night % 3 === 0) {
      const m = ENDLESS_MUTATIONS[Math.floor(Math.random() * ENDLESS_MUTATIONS.length)];
      this.mutations.push(m.id);
      this.callbacks.onToast({
        id: uid('mut'),
        title: `Mutation: ${m.name}`,
        subtitle: m.desc,
        accent: '#ff6f8a',
      });
    }

    const bloodMoon = this.activeModifiers.includes('blood_moon');
    for (const grp of wave.groups) {
      const count = bloodMoon && grp.kind !== 'boss' ? Math.ceil(grp.count * 1.25) : grp.count;
      for (let i = 0; i < count; i++) {
        this.spawnQueue.push({
          kind: grp.kind,
          lane: grp.lane,
          spawnAt: grp.delay + i * (grp.kind === 'catapult' ? 2.2 : 0.72),
        });
      }
    }
    this.spawnQueue.sort((a, b) => a.spawnAt - b.spawnAt);
    this.enemiesTotalInWave = this.spawnQueue.length;
    this.showBanner(`NIGHT ${this.night} — ${wave.title.toUpperCase()}`, 2.6);
    this.emitSnapshot();
  }

  private beginDawn(): void {
    // Check victory on campaign levels!
    if (!this.level.isEndless && this.night >= this.level.totalNights) {
      this.finishRun(true);
      return;
    }

    this.phase = 'dawn';
    this.transitionTimer = 1.75;
    sound.dawnFanfare();
    sound.setMusicMode('day');

    // Grant wave rune reward!
    if (this.currentWave) {
      for (const r of this.currentWave.runeReward) {
        this.runes[r] += 1;
      }
    }

    // Level twist dawn effects
    for (const m of this.meteors) {
      this.worldGroup.remove(m.warn);
      this.worldGroup.remove(m.rock);
    }
    this.meteors = [];
    if (this.level.twist.id === 'tithe') {
      if (this.buildingsLostTonight === 0) {
        this.titheEarned += 1;
        this.runes.holy += 1;
        this.resources.gold += 25;
        this.resourcesGathered += 25;
        this.spawnBurst(0, 4.5, 0, '#f3e6a6', 26);
        this.callbacks.onToast({
          id: uid('tithe'),
          title: "Templar's Tithe Granted",
          subtitle: `No building fell tonight: +1 Holy Rune & +25 Gold (${this.titheEarned} earned)`,
          accent: '#f3e6a6',
        });
      } else {
        this.callbacks.onToast({
          id: uid('tithe'),
          title: 'Tithe Forfeited',
          subtitle: `${this.buildingsLostTonight} building(s) fell. Defend every wall to earn the Templars' favor.`,
          accent: '#a8957a',
        });
      }
    }
    if (this.level.twist.id === 'mana_wells') {
      this.spawnManaWells(2);
    }

    // Collect dawn income from surviving buildings + animate flying resource orbs to Castle!
    const income = this.computeDawnIncome();
    this.resources.wood += income.wood;
    this.resources.stone += income.stone;
    this.resources.gold += income.gold;
    this.resourcesGathered += income.wood + income.stone + income.gold;

    for (const b of this.buildings) {
      b.daysStanding += 1;
      if (b.destroyed) {
        // Auto-rebuild damaged/destroyed structures at 50% HP with wooden scaffolding (Thronefall/Castillon touch!)
        b.destroyed = false;
        b.mesh.visible = true;
        b.hp = Math.round(b.maxHp * 0.6);
        this.triggerScaffolding(b, 1.7);
      } else if (b.hp < b.maxHp) {
        b.hp = Math.min(b.maxHp, b.hp + Math.round(b.maxHp * 0.35));
      }

      const def = BUILDING_DEFS[b.type];
      if (def.income && b.type !== 'castle') {
        const col = def.income.wood ? '#8c5a30' : def.income.stone ? '#b4c2d1' : '#f7c948';
        this.spawnFlyingResource(b.x, b.y + 2.2, b.z, col, 3);
      }
    }

    // Respawn fallen Wizard & Knights & Tower Golems at dawn!
    if (this.heroDead) {
      this.heroDead = false;
      this.heroX = 0;
      this.heroZ = 6.2;
      if (this.heroMesh) this.heroMesh.visible = true;
    }
    this.heroHp = this.heroMaxHp;

    for (const a of this.allies) {
      a.dead = false;
      a.hp = a.maxHp;
      a.x = a.homeX;
      a.z = a.homeZ;
      a.mesh.visible = true;
      a.mesh.position.set(a.x, getTerrainHeight(a.x, a.z), a.z);
    }

    // Replenish trees & berry bushes at dawn (stone rocks remain finite — faithful to Castillon!)
    for (const n of this.nodes) {
      if (n.kind === 'wood' || n.kind === 'berry') {
        n.amount = n.maxAmount;
        n.depleted = false;
        n.mesh.visible = true;
        n.mesh.scale.setScalar(1);
      }
    }

    // Advance night counter & prepare Morning Draft Circle!
    this.night += 1;
    this.dayTimer = this.level.dayDuration;
    this.currentWave = this.getWaveForNight(this.night);
    this.prepareMorningDraft();

    if (this.level.isEndless && this.night - 1 > this.profile.endlessBestNight) {
      this.mutateProfile((p) => ({ ...p, endlessBestNight: this.night - 1 }));
    }

    this.showBanner(`DAWN OF DAY ${this.night} — CHOOSE YOUR DRAFT!`, 3.0);
    this.emitSnapshot();
  }

  private prepareMorningDraft(): void {
    const pool = [...DRAFT_POOL].sort(() => Math.random() - 0.5);
    // Guarantee variety across categories
    const chosen: DraftCard[] = [];
    const seenCat = new Set<string>();
    for (const c of pool) {
      if (chosen.length >= 3) break;
      if (!seenCat.has(c.category)) {
        chosen.push(c);
        seenCat.add(c.category);
      }
    }
    while (chosen.length < 3 && pool.length > chosen.length) {
      const next = pool.find((x) => !chosen.includes(x));
      if (next) chosen.push(next);
      else break;
    }
    this.draftCards = chosen;
    this.draftReady = true;
    if (this.draftCircleMesh) this.draftCircleMesh.visible = true;
  }

  private finishRun(victory: boolean): void {
    this.phase = victory ? 'victory' : 'defeat';
    this.setBuildMode(null);
    this.selectedBuildingId = null;
    this.draftOpen = false;
    if (victory) {
      sound.dawnFanfare();
    } else {
      sound.defeat();
    }
    sound.setMusicMode('menu');

    const castle = this.getCastle();
    const castleRatio = castle && victory ? Math.max(0, castle.hp / castle.maxHp) : 0;
    const nightsSurvived = victory ? this.level.totalNights : Math.max(0, this.night - 1);
    const baseScore = Math.round(
      nightsSurvived * 340 +
        this.enemiesSlain * 32 +
        this.campsCleared * 240 +
        Math.round(castleRatio * 950) +
        (this.resources.wood + this.resources.stone + this.resources.gold) * 2
    );
    const finalScore = Math.round(baseScore * this.scoreMult);

    let starsEarned = 0;
    if (victory || this.level.isEndless) {
      const [s1, s2, s3] = this.level.starThresholds;
      if (victory) starsEarned = 1;
      if (finalScore >= s1) starsEarned = Math.max(starsEarned, 1);
      if (finalScore >= s2) starsEarned = 2;
      if (finalScore >= s3) starsEarned = 3;
    }

    const wisdomXpMult = 1 + (this.profile.stats.wisdom - 1) * 0.1;
    const xpEarned = Math.round(
      (70 + nightsSurvived * 48 + this.enemiesSlain * 3 + this.campsCleared * 35 + (victory ? 120 : 0)) *
        wisdomXpMult
    );

    const untouchable = victory && castleRatio >= 0.9;

    // Level Challenges
    const ctx: RunContext = {
      victory,
      nightsSurvived,
      castleRatio,
      wallsBuilt: this.wallsBuilt,
      buildingsLost: this.buildingsLost,
      heroFalls: this.heroFalls,
      campsCleared: this.campsCleared,
      campsTotal: this.campsTotal,
      maxAttunedTowers: this.maxAttunedTowers,
      wellsCollected: this.wellsCollected,
      titheEarned: this.titheEarned,
      holyKills: this.holyKills,
      hardModifiers: this.activeModifiers.filter(
        (id) => DIFFICULTY_MODIFIERS.find((m) => m.id === id)?.positive
      ).length,
    };
    const levelChallenges = CHALLENGES.filter((c) => c.levelId === this.level.id);
    const challengesCompleted = levelChallenges
      .filter((c) => evaluateChallenge(c.id, ctx))
      .map((c) => c.id);
    const challengesNew = challengesCompleted.filter(
      (id) => !this.profile.challenges.includes(id)
    );
    const bonusXp = challengesNew.reduce(
      (acc, id) => acc + (CHALLENGES.find((c) => c.id === id)?.bonusXp ?? 0),
      0
    );
    const totalXp = xpEarned + bonusXp;

    const xpRes = addXpToProfile(this.profile, totalXp);
    const nextProfile: SaveProfile = {
      ...xpRes.profile,
      challenges: Array.from(new Set([...this.profile.challenges, ...challengesNew])),
      totalKills: this.profile.totalKills + this.enemiesSlain,
      levelStars: {
        ...this.profile.levelStars,
        [this.level.id]: Math.max(this.profile.levelStars[this.level.id] ?? 0, starsEarned),
      },
      levelBestScore: {
        ...this.profile.levelBestScore,
        [this.level.id]: Math.max(this.profile.levelBestScore[this.level.id] ?? 0, finalScore),
      },
      endlessBestNight: this.level.isEndless
        ? Math.max(this.profile.endlessBestNight, nightsSurvived)
        : this.profile.endlessBestNight,
    };

    this.profile = nextProfile;
    saveProfile(nextProfile);
    this.callbacks.onProfileChange(nextProfile);

    if (victory) {
      if (this.level.id === 'glade') this.unlockAchievement('win_glade');
      if (this.level.id === 'templars_rest') this.unlockAchievement('win_templars');
      if (this.level.id === 'mage_haven') this.unlockAchievement('win_mage_haven');
      if (this.level.id === 'fire_and_brimstone') this.unlockAchievement('win_fire');
      if (this.level.id === 'necropolis') this.unlockAchievement('win_necropolis');
      if (untouchable) this.unlockAchievement('untouchable');
    }
    if (this.profile.totalKills >= 200) {
      this.unlockAchievement('legions_bane');
    }

    this.endStats = {
      levelId: this.level.id,
      levelName: this.level.name,
      victory,
      nightsSurvived,
      totalNights: this.level.totalNights,
      enemiesSlain: this.enemiesSlain,
      campsCleared: this.campsCleared,
      towersBuilt: this.towersBuilt,
      runesSocketed: this.runesSocketed,
      resourcesGathered: this.resourcesGathered,
      castleHpRatio: castleRatio,
      baseScore,
      modifierMult: this.scoreMult,
      finalScore,
      starsEarned,
      xpEarned: totalXp,
      leveledUp: xpRes.leveledUp,
      newLevel: nextProfile.level,
      untouchable,
      challengesCompleted,
      challengesNew,
    };
    for (const id of challengesNew) {
      const c = CHALLENGES.find((x) => x.id === id);
      if (!c) continue;
      this.callbacks.onToast({
        id: uid('chal'),
        title: `Challenge Complete: ${c.name}`,
        subtitle: c.rewardText,
        accent: '#ebd08a',
      });
    }
    this.emitSnapshot();
  }

  // ------------------------------------------------------------------
  // Main Loop & Simulation Update
  // ------------------------------------------------------------------
  private loop = (nowMs: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    const simDt =
      this.paused || this.draftOpen
        ? 0
        : rawDt * (this.phase === 'night' || this.phase === 'day' ? this.speedMult : 1);

    this.elapsedTime += rawDt;
    this.updateWaterAndEnvironment(rawDt);

    if (this.phase === 'menu') {
      this.updateMenuDiorama(rawDt);
    } else if (simDt > 0 && (this.phase === 'day' || this.phase === 'dusk' || this.phase === 'night' || this.phase === 'dawn')) {
      this.updateSimulation(simDt);
    }

    this.updateCamera(rawDt);
    this.updateVisualFX(rawDt);
    this.updateBillboards();
    this.renderer.render(this.scene, this.camera);

    this.snapshotAccum += rawDt;
    if (this.snapshotAccum >= 0.085) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }
  };

  private updateMenuDiorama(dt: number): void {
    this.menuOrbitAngle += dt * 0.055;
    const goalNight = this.loadoutFocus ? 0 : this.menuNightTarget;
    if (Math.abs(this.menuNightBlend - goalNight) > 0.002) {
      this.menuNightBlend += (goalNight - this.menuNightBlend) * Math.min(1, dt * 2.6);
      this.nightBlend = this.menuNightBlend;
      this.applyAtmosphere(this.menuNightBlend);
    }
    if (this.heroMesh) {
      this.animateHeroMesh(dt, this.loadoutFocus ? 0.55 : 0.25);
      if (this.loadoutFocus) {
        this.heroMesh.rotation.y += dt * 0.7;
      } else {
        this.heroMesh.rotation.y = Math.sin(this.elapsedTime * 0.6) * 0.35;
      }
    }
    this.updateBuildingAnimations(dt);
    this.updateVillagers(dt * 0.7);
  }

  private updateSimulation(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }

    // Phase timers & lighting blend
    if (this.phase === 'day') {
      if (!this.dayTimerPaused) {
        this.dayTimer -= dt;
        if (this.dayTimer <= 0) {
          this.dayTimer = 0;
          this.beginDusk();
        }
      }
      this.applyAtmosphere(0);
    } else if (this.phase === 'dusk') {
      this.transitionTimer -= dt;
      const frac = 1 - Math.max(0, this.transitionTimer / 1.65);
      this.nightBlend = frac;
      this.applyAtmosphere(frac);
      if (this.transitionTimer <= 0) {
        this.phase = 'night';
        this.nightBlend = 1;
        this.applyAtmosphere(1);
      }
    } else if (this.phase === 'night') {
      this.waveElapsed += dt;
      while (
        this.spawnQueue.length > 0 &&
        this.spawnQueue[0].spawnAt <= this.waveElapsed
      ) {
        const item = this.spawnQueue.shift()!;
        this.spawnEnemy(item.kind, item.lane, false);
      }
      // Sort not needed unless unsorted — ensure earliest first
      const activeWaveEnemies = this.enemies.filter((e) => !e.dead && !e.isNeutral).length;
      if (this.spawnQueue.length === 0 && activeWaveEnemies === 0) {
        this.beginDawn();
      }
      this.applyAtmosphere(1);
    } else if (this.phase === 'dawn') {
      this.transitionTimer -= dt;
      const frac = Math.max(0, this.transitionTimer / 1.75);
      this.nightBlend = frac;
      this.applyAtmosphere(frac);
      if (this.transitionTimer <= 0) {
        this.phase = 'day';
        this.nightBlend = 0;
        this.applyAtmosphere(0);
      }
    }

    // Spell cooldowns
    for (const sp of this.spells) {
      if (sp.cooldown > 0) sp.cooldown = Math.max(0, sp.cooldown - dt);
    }

    this.updateHero(dt);
    this.updateVillagers(dt);
    this.updateAllies(dt);
    this.updateEnemies(dt);
    this.updateTowersAndShrines(dt);
    this.updateBuildingAnimations(dt);
    this.updateProjectiles(dt);
    this.updateTwisters(dt);
    this.updatePickupsAndChests(dt);
    this.updateLevelTwist(dt);
    this.updateDecrees();
    this.updatePreviewMesh();

    // Check Castle defeat condition
    const castle = this.getCastle();
    if (castle && castle.hp <= 0) {
      this.finishRun(false);
    }
  }

  private updateHero(dt: number): void {
    if (!this.heroMesh) return;
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.heroInvuln > 0) this.heroInvuln = Math.max(0, this.heroInvuln - dt);

    if (this.heroDead) {
      this.heroMesh.visible = false;
      return;
    }
    this.heroMesh.visible = true;

    // Gentle HP regeneration scaled by Vitality
    const regen = 3.2 + (this.profile.stats.vitality - 1) * 1.4;
    if (this.heroHp < this.heroMaxHp) {
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + regen * dt);
    }

    // Movement input oriented to camera yaw
    let ix = 0;
    let iz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    const ilen = Math.hypot(ix, iz);
    if (ilen > 0) {
      ix /= ilen;
      iz /= ilen;
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      const rx = ix * cos + iz * sin;
      const rz = -ix * sin + iz * cos;
      ix = rx;
      iz = rz;
    }

    const mountSpd =
      this.profile.loadout.mount === 'owl'
        ? 1.18
        : this.profile.loadout.mount === 'wolf'
          ? 1.14
          : this.profile.loadout.mount === 'spider'
            ? 0.92
            : 1.0;
    const baseSpeed =
      (9.0 + (this.profile.stats.dexterity - 1) * 0.45) * mountSpd;

    if (this.dashActiveTimer > 0) {
      this.dashActiveTimer -= dt;
      this.heroVx = this.dashDirX * baseSpeed * 2.55;
      this.heroVz = this.dashDirZ * baseSpeed * 2.55;
      if (Math.random() < 0.7) {
        this.spawnParticle(this.heroX, 0.9, this.heroZ, '#ffe37a', 0.25, 0);
      }
    } else {
      const targetVx = ix * baseSpeed;
      const targetVz = iz * baseSpeed;
      const accel = 1 - Math.exp(-14 * dt);
      this.heroVx += (targetVx - this.heroVx) * accel;
      this.heroVz += (targetVz - this.heroVz) * accel;
    }

    let nx = this.heroX + this.heroVx * dt;
    let nz = this.heroZ + this.heroVz * dt;

    // Keep hero on island (or walking across stone bridges)
    if (!this.isWalkableForHero(nx, nz)) {
      if (this.isWalkableForHero(nx, this.heroZ)) nz = this.heroZ;
      else if (this.isWalkableForHero(this.heroX, nz)) nx = this.heroX;
      else {
        nx = this.heroX;
        nz = this.heroZ;
      }
    }

    // Smooth circle collision against buildings (except snow owl glides lightly close)
    const heroR = 0.72;
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      const minD = BUILDING_DEFS[b.type].radius + heroR - 0.15;
      const dx = nx - b.x;
      const dz = nz - b.z;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 0.001) {
        nx = b.x + (dx / d) * minD;
        nz = b.z + (dz / d) * minD;
      }
    }

    this.heroX = nx;
    this.heroZ = nz;
    const hy = getTerrainHeight(nx, nz);
    this.heroMesh.position.set(nx, hy, nz);
    if (this.heroLight) {
      this.heroLight.position.set(nx, hy + 2.8, nz);
    }

    const spd = Math.hypot(this.heroVx, this.heroVz);
    if (spd > 0.4) {
      const desired = Math.atan2(this.heroVx, this.heroVz);
      const diff = Math.atan2(
        Math.sin(desired - this.heroRotY),
        Math.cos(desired - this.heroRotY)
      );
      this.heroRotY += diff * Math.min(1, dt * 14);
      this.heroMesh.rotation.y = this.heroRotY;
    }

    this.animateHeroMesh(dt, spd / baseSpeed);

    // Subtle gallop dust puff
    if (spd > 4.5 && this.profile.loadout.mount !== 'owl' && Math.random() < dt * 7) {
      this.spawnParticle(
        nx + (Math.random() - 0.5) * 0.5,
        hy + 0.15,
        nz + (Math.random() - 0.5) * 0.5,
        '#e8dec3',
        0.35,
        0.8
      );
    }

    // Check golden Morning Draft Circle proximity!
    if (this.draftReady && !this.draftOpen) {
      if (Math.hypot(nx - 0, nz - 4.9) < 2.2) {
        this.draftOpen = true;
        sound.click();
        this.emitSnapshot();
      }
    }

    // Auto-harvest nearby resource nodes (Castillon's snappy hands-on RTS!)
    this.heroHarvestTimer -= dt;
    if (this.heroHarvestTimer <= 0) {
      let closest: ResourceNode | null = null;
      let bestD = 3.25;
      for (const n of this.nodes) {
        if (n.depleted) continue;
        const d = Math.hypot(n.x - nx, n.z - nz);
        if (d < bestD) {
          bestD = d;
          closest = n;
        }
      }
      if (closest) {
        this.heroHarvestTimer = 0.46;
        const hatBonus = this.profile.loadout.hat === 'emerald' ? 1.3 : 1.0;
        const wisBonus = 1 + (this.profile.stats.wisdom - 1) * 0.08;
        const baseTake = Math.min(closest.amount, 5);
        const yieldAmt = Math.max(1, Math.round(baseTake * hatBonus * wisBonus));
        closest.amount -= baseTake;
        closest.wobble = 0.32;
        this.heroWandKick = 0.2;

        if (closest.kind === 'wood') {
          this.resources.wood += yieldAmt;
          sound.harvest('wood');
          this.spawnBurst(closest.x, 1.3, closest.z, '#9c6839', 4);
          this.spawnFlyingResource(closest.x, 1.4, closest.z, '#9c6839', 1);
          this.addWorldLabel(closest.x, 2.2, closest.z, `+${yieldAmt} Wood`, '#f5d2a4');
        } else if (closest.kind === 'stone') {
          this.resources.stone += yieldAmt;
          sound.harvest('stone');
          this.spawnBurst(closest.x, 0.9, closest.z, '#b5c1cf', 4);
          this.spawnFlyingResource(closest.x, 1.1, closest.z, '#b5c1cf', 1);
          this.addWorldLabel(closest.x, 1.8, closest.z, `+${yieldAmt} Stone`, '#dce6f2');
        } else {
          this.resources.gold += yieldAmt;
          sound.harvest('gold');
          this.spawnBurst(closest.x, 0.7, closest.z, '#f54266', 4);
          this.spawnFlyingResource(closest.x, 0.9, closest.z, '#f7c948', 1);
          this.addWorldLabel(closest.x, 1.6, closest.z, `+${yieldAmt} Gold`, '#ffe066');
        }
        this.resourcesGathered += yieldAmt;

        if (closest.amount <= 0) {
          closest.depleted = true;
          closest.mesh.visible = false;
        } else {
          const frac = 0.55 + 0.45 * (closest.amount / closest.maxAmount);
          closest.mesh.scale.setScalar(frac);
        }
      }
    }

    // Hero Wand Attack (auto-targets nearest enemy in range OR manual click aim!)
    this.heroAttackTimer -= dt;
    const dexRate = 1 + (this.profile.stats.dexterity - 1) * 0.09;
    const wandId = this.profile.loadout.wand;
    const attackCd = (wandId === 'clockwork' ? 0.62 : wandId === 'blight' ? 0.56 : 0.4) / dexRate;

    if (this.heroAttackTimer <= 0) {
      const nearest = this.findNearestEnemy(nx, nz, 12.2);
      if (nearest) {
        this.fireHeroWand(nearest.x, nearest.z, nearest.id);
        this.heroAttackTimer = attackCd;
      } else if (this.mouseDownLeft && !this.buildMode && !this.selectedBuildingId) {
        this.fireHeroWand(this.hoverWorld.x, this.hoverWorld.z, null);
        this.heroAttackTimer = attackCd;
      }
    }
  }

  private fireHeroWand(tx: number, tz: number, targetEnemyId: string | null): void {
    const wandId = this.profile.loadout.wand;
    const wandDef = WANDS.find((w) => w.id === wandId) ?? WANDS[0];
    const intelDmg = 1 + (this.profile.stats.intelligence - 1) * 0.14;
    const wolfBonus = this.profile.loadout.mount === 'wolf' ? 1.12 : 1;
    const spdBonus = this.profile.loadout.hat === 'cobalt' ? 1.12 : 1;
    const baseDmg = Math.round(24 * intelDmg * wolfBonus);
    const hy = getTerrainHeight(this.heroX, this.heroZ) + 2.1;

    this.heroWandKick = 0.25;
    sound.shoot(wandId === 'sunfire' ? 'holy' : wandId === 'blight' ? 'necro' : 'wand');

    if (wandId === 'clockwork') {
      const baseAng = Math.atan2(tz - this.heroZ, tx - this.heroX);
      for (const spread of [-0.22, 0, 0.22]) {
        const dist = 10.5;
        this.spawnProjectile({
          sx: this.heroX,
          sy: hy,
          sz: this.heroZ,
          tx: this.heroX + Math.cos(baseAng + spread) * dist,
          ty: 0.9,
          tz: this.heroZ + Math.sin(baseAng + spread) * dist,
          targetEnemyId: spread === 0 ? targetEnemyId : null,
          fromEnemy: false,
          speed: 25 * spdBonus,
          arcHeight: 0.4,
          damage: Math.round(baseDmg * 0.68),
          splashRadius: 1.4,
          slowFactor: 0,
          armorShred: 0,
          healHeroOnHit: 0,
          ownerBuildingId: null,
          color: wandDef.color,
          size: 0.22,
        });
      }
    } else {
      this.spawnProjectile({
        sx: this.heroX,
        sy: hy,
        sz: this.heroZ,
        tx,
        ty: 1.0,
        tz,
        targetEnemyId,
        fromEnemy: false,
        speed: 24 * spdBonus,
        arcHeight: 0.6,
        damage: wandId === 'blight' ? Math.round(baseDmg * 1.1) : baseDmg,
        splashRadius: wandId === 'blight' ? 2.6 : 0.7,
        slowFactor: wandId === 'blight' ? 0.32 : 0,
        armorShred: wandId === 'blight' ? 0.15 : 0,
        healHeroOnHit: wandId === 'sunfire' ? 5 : 0,
        ownerBuildingId: null,
        color: wandDef.color,
        size: wandId === 'blight' ? 0.3 : 0.24,
      });
    }
  }

  private animateHeroMesh(dt: number, moveFrac: number): void {
    if (!this.heroMesh) return;
    const rate = 2.5 + moveFrac * 10.5;
    this.heroWalkPhase += dt * rate;
    const amp = 0.08 + moveFrac * 0.58;
    const legs = (this.heroMesh.userData.legs as THREE.Object3D[]) ?? [];
    const wings = (this.heroMesh.userData.wings as THREE.Object3D[]) ?? [];
    const cloak = this.heroMesh.userData.cloak as THREE.Object3D | undefined;
    const wandPivot = this.heroMesh.userData.wandPivot as THREE.Object3D | undefined;
    const mountGroup = this.heroMesh.userData.mountGroup as THREE.Object3D | undefined;

    if (this.heroMesh.userData.isOwl) {
      if (mountGroup) {
        mountGroup.position.y = Math.sin(this.elapsedTime * 4.5) * 0.18;
      }
      wings.forEach((w, i) => {
        const s = i === 0 ? 1 : -1;
        w.rotation.z = s * Math.sin(this.elapsedTime * (7 + moveFrac * 5)) * 0.48;
      });
    } else if (this.heroMesh.userData.isSpider) {
      legs.forEach((l, i) => {
        l.rotation.y = Math.sin(this.heroWalkPhase * 1.5 + i * 1.2) * amp * 0.65;
      });
    } else {
      // Galloping horse / bounding wolf gait
      legs.forEach((l, i) => {
        const offset = i < 2 ? 0 : Math.PI;
        const side = i % 2 === 0 ? 0.25 : -0.25;
        l.rotation.x = Math.sin(this.heroWalkPhase + offset + side) * amp;
      });
      if (mountGroup) {
        mountGroup.position.y = Math.abs(Math.sin(this.heroWalkPhase)) * 0.12 * moveFrac;
      }
    }

    if (cloak) {
      cloak.rotation.x = 0.15 + moveFrac * 0.52 + Math.sin(this.elapsedTime * 7) * 0.06;
    }
    if (wandPivot) {
      if (this.heroWandKick > 0) this.heroWandKick = Math.max(0, this.heroWandKick - dt);
      wandPivot.rotation.x = this.heroWandKick * 2.2 + Math.sin(this.elapsedTime * 3) * 0.06;
    }
  }

  private isWalkableForHero(x: number, z: number): boolean {
    if (isPointOnIsland(this.level, x, z, 1.0)) return true;
    // Allow riding onto bridge approaches
    for (const la of this.level.laneAngles) {
      const dx = Math.cos(la);
      const dz = Math.sin(la);
      const proj = x * dx + z * dz;
      const edge = getIslandRadiusAtAngle(this.level, la);
      const perp = Math.abs(-x * dz + z * dx);
      if (proj > edge - 2 && proj < edge + 8.5 && perp < 1.65) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------
  // Autonomous RTS Villagers
  // ------------------------------------------------------------------
  private updateVillagers(dt: number): void {
    const isNight = this.phase === 'night' || this.phase === 'dusk';
    for (const v of this.villagers) {
      v.bobPhase += dt * 10;
      const bundle = v.mesh.userData.bundle as THREE.Mesh | undefined;

      if (isNight) {
        // Shelter calmly inside the Castle Keep during demon attacks
        const d = Math.hypot(v.x, v.z);
        if (d < 3.0) {
          v.mesh.visible = false;
          continue;
        }
        v.mesh.visible = true;
        const spd = 4.5;
        v.x -= (v.x / d) * spd * dt;
        v.z -= (v.z / d) * spd * dt;
        v.mesh.rotation.y = Math.atan2(-v.x, -v.z);
        v.mesh.position.set(v.x, getTerrainHeight(v.x, v.z) + Math.abs(Math.sin(v.bobPhase)) * 0.08, v.z);
        continue;
      }

      v.mesh.visible = true;
      if (v.state === 'seek') {
        if (bundle) bundle.visible = false;
        let target = this.nodes.find((n) => n.id === v.targetNodeId && !n.depleted);
        if (!target) {
          // Pick a nearby available node (avoiding neutral enemies)
          const avail = this.nodes.filter((n) => !n.depleted);
          if (avail.length > 0) {
            avail.sort(
              (a, b) =>
                Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z)
            );
            target = avail[Math.floor(Math.random() * Math.min(5, avail.length))];
            v.targetNodeId = target.id;
          }
        }
        if (target) {
          const dx = target.x - v.x;
          const dz = target.z - v.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.7) {
            v.state = 'harvest';
            v.harvestTimer = 2.0;
          } else {
            const spd = 3.2;
            v.x += (dx / d) * spd * dt;
            v.z += (dz / d) * spd * dt;
            v.mesh.rotation.y = Math.atan2(dx, dz);
          }
        }
      } else if (v.state === 'harvest') {
        const target = this.nodes.find((n) => n.id === v.targetNodeId && !n.depleted);
        if (!target) {
          v.state = 'seek';
          continue;
        }
        v.harvestTimer -= dt;
        v.mesh.rotation.z = Math.sin(v.bobPhase * 1.4) * 0.14;
        if (v.harvestTimer <= 0) {
          v.mesh.rotation.z = 0;
          const take = Math.min(target.amount, 5);
          if (this.phase !== 'menu') {
            target.amount -= take;
            target.wobble = 0.25;
            if (target.amount <= 0) {
              target.depleted = true;
              target.mesh.visible = false;
            }
          }
          v.carrying = target.kind === 'berry' ? 'gold' : target.kind;
          v.carryAmount = take;
          v.state = 'return';
          if (bundle) {
            bundle.visible = true;
            (bundle.material as THREE.MeshStandardMaterial).color.set(
              v.carrying === 'wood'
                ? '#9c6839'
                : v.carrying === 'stone'
                  ? '#aeb8c4'
                  : '#f7c948'
            );
          }
        }
      } else if (v.state === 'return') {
        const d = Math.hypot(v.x, v.z);
        if (d < 3.6) {
          if (this.phase !== 'menu' && v.carrying) {
            this.resources[v.carrying] += v.carryAmount;
            this.resourcesGathered += v.carryAmount;
          }
          v.carrying = null;
          v.state = 'seek';
          if (bundle) bundle.visible = false;
        } else {
          const spd = 2.95;
          v.x -= (v.x / d) * spd * dt;
          v.z -= (v.z / d) * spd * dt;
          v.mesh.rotation.y = Math.atan2(-v.x, -v.z);
        }
      }

      v.mesh.position.set(
        v.x,
        getTerrainHeight(v.x, v.z) + (v.state === 'harvest' ? 0 : Math.abs(Math.sin(v.bobPhase)) * 0.08),
        v.z
      );
    }
  }

  // ------------------------------------------------------------------
  // Friendly Knights & Tanky Crystal Tower Golems
  // ------------------------------------------------------------------
  private updateAllies(dt: number): void {
    const crimsonBonus = this.profile.loadout.cloak === 'crimson' ? 1.15 : 1.0;

    for (const a of this.allies) {
      if (a.dead) {
        a.mesh.visible = false;
        a.bar.group.visible = false;
        continue;
      }
      a.mesh.visible = true;
      a.attackTimer -= dt;
      a.bobPhase += dt * 9;

      const anchorX =
        a.kind === 'soldier' && this.rallyFollowing ? this.heroX : a.homeX;
      const anchorZ =
        a.kind === 'soldier' && this.rallyFollowing ? this.heroZ : a.homeZ;
      const aggroRange = a.kind === 'golem' ? 10.5 : 9.0;

      // Find nearest threatening enemy
      let target: EnemyUnit | null = null;
      let bestD = aggroRange;
      for (const e of this.enemies) {
        if (e.dead || ENEMY_SPECS[e.kind].flying) continue;
        // During day only fight neutral enemies if following hero nearby
        if (e.isNeutral && Math.hypot(e.x - this.heroX, e.z - this.heroZ) > 9.5) continue;
        const d = Math.hypot(e.x - anchorX, e.z - anchorZ);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }

      if (target) {
        const dx = target.x - a.x;
        const dz = target.z - a.z;
        const d = Math.hypot(dx, dz);
        a.mesh.rotation.y = Math.atan2(dx, dz);

        if (d <= a.range + target.radius) {
          if (a.attackTimer <= 0) {
            a.attackTimer = a.kind === 'golem' ? 1.15 : 0.82;
            a.swingAnim = 0.25;
            const nearHero = Math.hypot(a.x - this.heroX, a.z - this.heroZ) < 10;
            const dmg = Math.round(a.damage * (nearHero ? crimsonBonus : 1));
            this.damageEnemy(target, dmg, a.ownerBuildingId);
            if (a.kind === 'golem') {
              // Chunky AoE ground smash + bright magical pink crystal orb pop!
              this.spawnBurst(target.x, 0.9, target.z, '#ff7ae2', 8);
              for (const other of this.enemies) {
                if (!other.dead && other.id !== target.id && Math.hypot(other.x - target.x, other.z - target.z) < 2.2) {
                  this.damageEnemy(other, Math.round(dmg * 0.55), a.ownerBuildingId);
                }
              }
            }
          }
        } else {
          // Crystal Golem also tosses bright pink magical projectile when closing in!
          if (a.kind === 'golem' && d < 8.8 && a.attackTimer <= 0) {
            a.attackTimer = 1.65;
            this.spawnProjectile({
              sx: a.x,
              sy: getTerrainHeight(a.x, a.z) + 1.9,
              sz: a.z,
              tx: target.x,
              ty: 1.0,
              tz: target.z,
              targetEnemyId: target.id,
              fromEnemy: false,
              speed: 17,
              arcHeight: 1.2,
              damage: Math.round(a.damage * 0.78),
              splashRadius: 2.0,
              slowFactor: 0.15,
              armorShred: 0,
              healHeroOnHit: 0,
              ownerBuildingId: a.ownerBuildingId,
              color: '#ff66e0',
              size: 0.42, // Big, bright, magical makeover per Castillon changelog!
            });
          }
          a.x += (dx / d) * a.speed * dt;
          a.z += (dz / d) * a.speed * dt;
        }
      } else {
        // Return calmly to formation around anchor
        const dx = anchorX - a.x;
        const dz = anchorZ - a.z;
        const d = Math.hypot(dx, dz);
        const stopR = a.kind === 'soldier' && this.rallyFollowing ? 2.4 : 0.7;
        if (d > stopR) {
          a.x += (dx / d) * a.speed * dt;
          a.z += (dz / d) * a.speed * dt;
          a.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }

      if (a.swingAnim > 0) a.swingAnim = Math.max(0, a.swingAnim - dt);
      const sword = a.mesh.userData.sword as THREE.Object3D | undefined;
      if (sword) sword.rotation.x = 0.45 + a.swingAnim * 4.5;
      const armR = a.mesh.userData.armR as THREE.Object3D | undefined;
      if (armR) armR.rotation.x = -a.swingAnim * 4.0;

      const ay = getTerrainHeight(a.x, a.z);
      a.mesh.position.set(a.x, ay, a.z);

      const ratio = Math.max(0, a.hp / a.maxHp);
      a.bar.group.visible = ratio < 0.99;
      a.bar.group.position.set(a.x, ay + (a.kind === 'golem' ? 2.95 : 1.65), a.z);
      a.bar.fill.scale.x = Math.max(0.01, ratio);
    }
  }

  // ------------------------------------------------------------------
  // Demon Enemies AI & Pathing
  // ------------------------------------------------------------------
  private updateEnemies(dt: number): void {
    const castle = this.getCastle();
    for (const e of this.enemies) {
      if (e.dead) continue;
      const spec = ENEMY_SPECS[e.kind];
      e.attackTimer -= dt;
      e.bobPhase += dt * (spec.flying ? 16 : 9);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowAmount = 0;
      }
      if (e.shredTimer > 0) {
        e.shredTimer -= dt;
        if (e.shredTimer <= 0) e.shredAmount = 0;
      }
      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        const sc = 1 + (e.flashTimer / 0.08) * 0.14;
        e.mesh.scale.set(sc, 1 / Math.sqrt(sc), sc);
      } else {
        e.mesh.scale.setScalar(1);
      }

      const curSpeed = e.speed * (1 - e.slowAmount);

      // Special abilities: Blood Shaman healing pulses & Regrowth mutation
      if (!e.isNeutral) {
        if (spec.healer) {
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.8;
            let healed = 0;
            for (const o of this.enemies) {
              if (o.dead || o.isNeutral || o.hp >= o.maxHp) continue;
              if (Math.hypot(o.x - e.x, o.z - e.z) <= 6.5) {
                o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08 + 10);
                healed += 1;
              }
            }
            if (healed > 0) {
              this.spawnShockwaveRing(e.x, e.z, 6.5, '#5dff8a');
              this.spawnBurst(e.x, getTerrainHeight(e.x, e.z) + 2.0, e.z, '#7dff9b', 6);
            }
          }
          const orb = e.mesh.userData.orb as THREE.Object3D | undefined;
          if (orb) orb.rotation.y += dt * 4;
        }
        const regen = this.mutations.filter((m) => m === 'regrowth').length;
        if (regen > 0 && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.015 * regen * dt);
        }
      }
      const floats = Boolean(spec.flying || spec.phasing);

      if (e.isNeutral) {
        // Patrol near neutral chest; aggro if Wizard or knight enters camp
        const dHero = this.heroDead ? 999 : Math.hypot(this.heroX - e.x, this.heroZ - e.z);
        const dGuard = Math.hypot(e.x - e.guardX, e.z - e.guardZ);
        if (dHero < 8.0 && dGuard < 11.0) {
          const dx = this.heroX - e.x;
          const dz = this.heroZ - e.z;
          e.mesh.rotation.y = Math.atan2(dx, dz);
          if (dHero <= e.range + 0.7) {
            if (e.attackTimer <= 0) {
              e.attackTimer = 1 / e.attackRate;
              this.damageHero(e.damage);
            }
          } else {
            e.x += (dx / dHero) * curSpeed * dt;
            e.z += (dz / dHero) * curSpeed * dt;
          }
        } else if (dGuard > 0.9) {
          const dx = e.guardX - e.x;
          const dz = e.guardZ - e.z;
          e.x += (dx / dGuard) * curSpeed * 0.65 * dt;
          e.z += (dz / dGuard) * curSpeed * 0.65 * dt;
          e.mesh.rotation.y = Math.atan2(dx, dz);
        }
      } else {
        // Night invader: engage nearby soldiers/golems/hero OR nearest blocking building/castle
        let tgtX = 0;
        let tgtZ = 0;
        let tgtR = castle ? BUILDING_DEFS.castle.radius : 2.5;
        let attackTarget:
          | { kind: 'building'; b: BuildingEntity }
          | { kind: 'ally'; a: AllyUnit }
          | { kind: 'hero' }
          | null = castle ? { kind: 'building', b: castle } : null;

        // Check nearby blocking allies first (unless siege, flying or phasing)
        if (!spec.siege && !floats) {
          let bestAllyD = 5.4;
          for (const a of this.allies) {
            if (a.dead) continue;
            const d = Math.hypot(a.x - e.x, a.z - e.z);
            if (d < bestAllyD) {
              bestAllyD = d;
              tgtX = a.x;
              tgtZ = a.z;
              tgtR = a.kind === 'golem' ? 0.95 : 0.45;
              attackTarget = { kind: 'ally', a };
            }
          }
          if (!this.heroDead) {
            const dh = Math.hypot(this.heroX - e.x, this.heroZ - e.z);
            if (dh < Math.min(bestAllyD, 4.8)) {
              tgtX = this.heroX;
              tgtZ = this.heroZ;
              tgtR = 0.7;
              attackTarget = { kind: 'hero' };
            }
          }
        }

        // Check nearby buildings along path (walls, towers, gatherers)
        if (!attackTarget || attackTarget.kind === 'building') {
          let bestB: BuildingEntity | null = castle;
          let bestBD = castle ? Math.hypot(castle.x - e.x, castle.z - e.z) : 999;
          for (const b of this.buildings) {
            if (b.destroyed || b.type === 'castle') continue;
            if (floats && b.type === 'wall') continue;
            const d = Math.hypot(b.x - e.x, b.z - e.z) - BUILDING_DEFS[b.type].radius;
            const priority = b.type === 'wall' ? 3.5 : b.type === 'tower' ? 4.8 : 4.0;
            if (d < priority && d + 2.0 < bestBD) {
              bestBD = d;
              bestB = b;
            }
          }
          if (bestB) {
            tgtX = bestB.x;
            tgtZ = bestB.z;
            tgtR = BUILDING_DEFS[bestB.type].radius;
            attackTarget = { kind: 'building', b: bestB };
          }
        }

        const la = this.level.laneAngles[e.lane % this.level.laneAngles.length];
        const edgeR = getIslandRadiusAtAngle(this.level, la);
        const curR = Math.hypot(e.x, e.z);

        // Guide along bridge safely until firmly onto the main island!
        if (curR > edgeR - 0.8 && !floats) {
          const bridgeGoal = getRoadCenterPoint(la, Math.max(edgeR - 2.0, curR - 3.5));
          const dx = bridgeGoal.x - e.x;
          const dz = bridgeGoal.z - e.z;
          const d = Math.hypot(dx, dz) || 1;
          e.x += (dx / d) * curSpeed * dt;
          e.z += (dz / d) * curSpeed * dt;
          e.mesh.rotation.y = Math.atan2(dx, dz);
        } else {
          const dx = tgtX - e.x;
          const dz = tgtZ - e.z;
          const dist = Math.hypot(dx, dz);
          e.mesh.rotation.y = Math.atan2(dx, dz);

          if (dist <= e.range + tgtR) {
            if (e.attackTimer <= 0 && attackTarget) {
              e.attackTimer = 1 / e.attackRate;
              if (e.kind === 'caster' || e.kind === 'catapult' || e.kind === 'shaman') {
                this.spawnProjectile({
                  sx: e.x,
                  sy: getTerrainHeight(e.x, e.z) + (e.kind === 'catapult' ? 2.1 : 1.4),
                  sz: e.z,
                  tx: tgtX,
                  ty: 1.1,
                  tz: tgtZ,
                  targetEnemyId: null,
                  fromEnemy: true,
                  speed: e.kind === 'catapult' ? 12.5 : 15,
                  arcHeight: e.kind === 'catapult' ? 4.8 : 0.7,
                  damage: e.damage,
                  splashRadius: e.kind === 'catapult' ? 2.2 : 0,
                  slowFactor: 0,
                  armorShred: 0,
                  healHeroOnHit: 0,
                  ownerBuildingId: null,
                  color: e.kind === 'catapult' ? '#ff6a26' : e.kind === 'shaman' ? '#7dff9b' : '#ff4d79',
                  size: e.kind === 'catapult' ? 0.42 : 0.22,
                });
              } else if (attackTarget.kind === 'ally') {
                attackTarget.a.hp -= e.damage;
                this.spawnBurst(attackTarget.a.x, 0.9, attackTarget.a.z, '#ff5268', 3);
                if (attackTarget.a.hp <= 0) {
                  attackTarget.a.dead = true;
                  this.spawnBurst(attackTarget.a.x, 1.0, attackTarget.a.z, '#7ab0ff', 9);
                }
              } else if (attackTarget.kind === 'hero') {
                this.damageHero(e.damage);
              } else {
                this.damageBuilding(attackTarget.b, e.damage);
              }
            }
          } else {
            e.x += (dx / dist) * curSpeed * dt;
            e.z += (dz / dist) * curSpeed * dt;
          }
        }
      }

      // Soft separation between enemies so hordes fan out cleanly
      for (const other of this.enemies) {
        if (other === e || other.dead) continue;
        const sx = e.x - other.x;
        const sz = e.z - other.z;
        const sd = Math.hypot(sx, sz);
        const minSep = (e.radius + other.radius) * 0.82;
        if (sd < minSep && sd > 0.001) {
          const push = (minSep - sd) * 0.35;
          e.x += (sx / sd) * push;
          e.z += (sz / sd) * push;
        }
      }

      const ey = getTerrainHeight(e.x, e.z);
      const bob = floats
        ? Math.sin(e.bobPhase * 0.6) * 0.22 + (spec.phasing ? 0.35 : 0)
        : spec.siege
          ? 0
          : Math.abs(Math.sin(e.bobPhase)) * 0.14;
      e.mesh.position.set(e.x, ey + bob, e.z);

      const wings = e.mesh.userData.wings as THREE.Object3D[] | undefined;
      if (wings) {
        wings[0].rotation.z = Math.sin(e.bobPhase) * 0.62;
        wings[1].rotation.z = -Math.sin(e.bobPhase) * 0.62;
      }

      const ratio = Math.max(0, e.hp / e.maxHp);
      e.bar.group.visible = ratio < 0.99 && !spec.isBoss;
      e.bar.group.position.set(
        e.x,
        ey +
          (spec.flying
            ? 3.05
            : spec.siege
              ? 2.85
              : e.kind === 'hulk'
                ? 2.7
                : e.kind === 'brute' || e.kind === 'warden' || e.kind === 'wraith'
                  ? 2.6
                  : e.kind === 'shaman'
                    ? 2.6
                    : 1.6),
        e.z
      );
      e.bar.fill.scale.x = Math.max(0.01, ratio);
    }

    // Prune dead enemies
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private getBuildingSchool(id: string | null): MagicSchool | null {
    if (!id) return null;
    const b = this.buildings.find((x) => x.id === id);
    if (!b || b.runes.length === 0) return null;
    const counts: Record<string, number> = {};
    let best: MagicSchool | null = null;
    let bestN = 0;
    for (const r of b.runes) {
      counts[r] = (counts[r] ?? 0) + 1;
      if (counts[r] > bestN) {
        bestN = counts[r];
        best = r;
      }
    }
    // Any Holy rune consecrates the tower's strikes
    return b.runes.includes('holy') ? 'holy' : best;
  }

  private damageEnemy(
    e: EnemyUnit,
    rawDmg: number,
    ownerBuildingId: string | null,
    schoolOverride?: MagicSchool | null
  ): void {
    if (e.dead) return;
    const spec = ENEMY_SPECS[e.kind];
    const school =
      schoolOverride !== undefined ? schoolOverride : this.getBuildingSchool(ownerBuildingId);
    let armor = e.armor;
    if (armor > 0) {
      if (school === 'arcane') armor = 0;
      else if (!ownerBuildingId && school === null) armor *= 0.5; // hero wand & raw blasts
      armor *= Math.max(0, 1 - e.shredAmount * 2);
    }
    let mult = (1 + e.shredAmount) * (1 - armor);
    if (spec.holyWeak && school === 'holy') mult *= 2;
    const finalDmg = rawDmg * mult;
    e.hp -= finalDmg;
    e.flashTimer = 0.08;
    if (finalDmg >= 6 && e.armor > 0 && armor >= 0.3 && Math.random() < 0.06) {
      this.addWorldLabel(e.x, 2.6, e.z, 'RESISTED', '#b9c6d6');
    } else if (finalDmg >= 6 && spec.holyWeak && school === 'holy' && Math.random() < 0.12) {
      this.addWorldLabel(e.x, 2.8, e.z, 'SMITE ×2', '#ffe680');
    }
    if (e.hp <= 0) {
      e.dead = true;
      if (school === 'holy' && !e.isNeutral) this.holyKills += 1;
      this.worldGroup.remove(e.mesh);
      this.worldGroup.remove(e.bar.group);
      this.spawnBurst(
        e.x,
        getTerrainHeight(e.x, e.z) + 0.9,
        e.z,
        spec.bodyColor,
        spec.isBoss ? 32 : 10
      );
      sound.enemyDie();
      this.enemiesSlain += 1;
      this.resources.gold += spec.goldDrop;
      this.resourcesGathered += spec.goldDrop;
      if (ownerBuildingId) {
        const b = this.buildings.find((x) => x.id === ownerBuildingId);
        if (b) b.kills += 1;
      }

      // Chance to drop bonus Magic Rune on Brute / Catapult / Boss (higher with Blood Moon!)
      const bloodBonus = this.activeModifiers.includes('blood_moon') ? 0.14 : 0;
      const dropChance = spec.isBoss
        ? 1.0
        : spec.siege
          ? 0.45 + bloodBonus
          : e.kind === 'brute'
            ? 0.12 + bloodBonus
            : bloodBonus * 0.3;
      if (!e.isNeutral && Math.random() < dropChance && isPointOnIsland(this.level, e.x, e.z, 1.5)) {
        const school = SCHOOLS[Math.floor(Math.random() * 4)];
        this.spawnRuneDrop(e.x, e.z, school);
      }

      // Bile Hulk splits into Imps
      if (spec.splitsInto && !e.isNeutral) {
        for (let i = 0; i < spec.splitsInto; i++) {
          const a = (i / spec.splitsInto) * Math.PI * 2;
          this.spawnEnemy('imp', e.lane, false, 0, e.x + Math.cos(a) * 0.9, e.z + Math.sin(a) * 0.9);
        }
        this.enemiesTotalInWave += spec.splitsInto;
        this.spawnBurst(e.x, getTerrainHeight(e.x, e.z) + 1.2, e.z, '#cfe36b', 16);
      }

      // Necropolis: Restless Dead rise unless purified by Holy magic
      if (
        this.level.twist.id === 'restless_dead' &&
        !e.isNeutral &&
        !e.risen &&
        school !== 'holy' &&
        !spec.isBoss &&
        !spec.siege &&
        e.kind !== 'wraith' &&
        this.phase === 'night' &&
        this.risenTonight < Math.round(4 + this.night * 1.5) &&
        Math.random() < 0.2
      ) {
        this.risenTonight += 1;
        this.spawnEnemy('wraith', e.lane, false, 0, e.x, e.z);
        const w = this.enemies[this.enemies.length - 1];
        w.risen = true;
        w.hp = w.maxHp * 0.7;
        this.risenCount += 1;
        this.enemiesTotalInWave += 1;
        this.addWorldLabel(e.x, 2.6, e.z, 'RISEN!', '#8ff0d6');
        this.spawnBurst(e.x, getTerrainHeight(e.x, e.z) + 0.6, e.z, '#8ff0d6', 12);
      }

      // Check if neutral camp cleared!
      if (e.isNeutral && e.campId > 0) {
        const left = this.enemies.some(
          (o) => !o.dead && o.isNeutral && o.campId === e.campId
        );
        if (!left) {
          this.campsCleared += 1;
          this.unlockAchievement('camp_breaker');
          this.showBanner('DEMON CAMP CLEARED! CLAIM THE CHEST!', 2.2);
        }
      }
    }
  }

  private damageHero(dmg: number): void {
    if (this.heroDead || this.heroInvuln > 0) return;
    this.heroHp -= dmg;
    this.spawnBurst(this.heroX, 1.3, this.heroZ, '#ff4f5e', 5);
    this.shakeMag = Math.max(this.shakeMag, 0.22);
    if (this.heroHp <= 0) {
      this.heroHp = 0;
      this.heroDead = true;
      this.heroFalls += 1;
      this.spawnBurst(this.heroX, 1.5, this.heroZ, '#ffe066', 18);
      this.showBanner('WIZARD FALLEN! RESPAWNS AT DAWN', 2.8);
    }
  }

  private damageBuilding(b: BuildingEntity, dmg: number): void {
    if (b.destroyed) return;
    b.hp -= dmg;
    this.spawnBurst(b.x, b.y + 1.4, b.z, '#e3d8c1', 4);
    if (b.type === 'castle') {
      this.shakeMag = Math.max(this.shakeMag, 0.24);
    }
    if (b.hp <= 0) {
      b.hp = 0;
      if (b.type === 'castle') {
        this.spawnBurst(0, 3.5, 0, '#ff7326', 36);
        sound.explosion(true);
      } else {
        b.destroyed = true;
        b.mesh.visible = false;
        this.buildingsLost += 1;
        this.buildingsLostTonight += 1;
        this.spawnBurst(b.x, b.y + 1.6, b.z, '#d9cbb0', 18);
        sound.explosion(false);
        this.recomputeTowerAuras();
      }
    }
  }

  // ------------------------------------------------------------------
  // Watchtower Combat, Auras & Healing Shrines
  // ------------------------------------------------------------------
  private recomputeTowerAuras(): void {
    for (const b of this.buildings) {
      b.auraDmgBonus = 0;
      b.auraSpdBonus = 0;
    }
    for (const src of this.buildings) {
      if (src.destroyed || src.type !== 'tower') continue;
      const rec = resolveTowerRecipe(src.runes);
      if (rec.auraDamageBonus <= 0 && rec.auraSpeedBonus <= 0) continue;
      for (const dst of this.buildings) {
        if (dst === src || dst.destroyed || dst.type !== 'tower') continue;
        if (Math.hypot(dst.x - src.x, dst.z - src.z) <= 10.5) {
          dst.auraDmgBonus = Math.max(dst.auraDmgBonus, rec.auraDamageBonus);
          dst.auraSpdBonus = Math.max(dst.auraSpdBonus, rec.auraSpeedBonus);
        }
      }
    }
  }

  private updateTowersAndShrines(dt: number): void {
    const hasHaloHat = this.profile.loadout.hat === 'halo' && !this.heroDead;

    for (const b of this.buildings) {
      if (b.destroyed) {
        b.bar.group.visible = false;
        continue;
      }

      const ratio = Math.max(0, b.hp / b.maxHp);
      b.bar.group.visible = ratio < 0.99;
      b.bar.fill.scale.x = Math.max(0.01, ratio);

      // Healing Shrine heals hero & knights
      if (b.type === 'shrine') {
        const range = 9.5 + (b.tier - 1) * 2.5;
        const hps = 18 * b.tier;
        if (!this.heroDead && Math.hypot(this.heroX - b.x, this.heroZ - b.z) <= range) {
          this.heroHp = Math.min(this.heroMaxHp, this.heroHp + hps * dt);
        }
        for (const a of this.allies) {
          if (!a.dead && Math.hypot(a.x - b.x, a.z - b.z) <= range) {
            a.hp = Math.min(a.maxHp, a.hp + hps * dt);
          }
        }
        continue;
      }

      if (b.type !== 'tower') continue;

      const heroAura =
        hasHaloHat && Math.hypot(this.heroX - b.x, this.heroZ - b.z) <= 10 ? 0.14 : 0;
      const stats = computeTowerStats(
        b.runes,
        b.tier,
        this.buffs,
        b.auraDmgBonus,
        b.auraSpdBonus + heroAura
      );
      const recipe = stats.recipe;

      // Holy / Radiant / Aura tower gentle ally healing
      if (stats.healPerSec > 0) {
        if (!this.heroDead && Math.hypot(this.heroX - b.x, this.heroZ - b.z) <= 9.5) {
          this.heroHp = Math.min(this.heroMaxHp, this.heroHp + stats.healPerSec * dt);
        }
        for (const a of this.allies) {
          if (!a.dead && Math.hypot(a.x - b.x, a.z - b.z) <= 9.5) {
            a.hp = Math.min(a.maxHp, a.hp + stats.healPerSec * dt);
          }
        }
      }

      b.fireTimer -= dt;
      if (b.fireTimer > 0) continue;

      const target = this.findNearestEnemy(b.x, b.z, stats.range, true);
      if (!target) continue;

      b.fireTimer = 1 / Math.max(0.2, stats.fireRate);
      const fireY = b.y + ((b.mesh.userData.fireHeight as number) ?? 4.6);

      // Rotate catapult turret toward target
      const turret = b.mesh.userData.turret as THREE.Object3D | undefined;
      if (turret) {
        turret.rotation.y = Math.atan2(target.x - b.x, target.z - b.z);
      }

      if (recipe.style === 'laser' || recipe.style === 'triune_beam') {
        const targets =
          recipe.style === 'triune_beam'
            ? this.findEnemiesInRange(b.x, b.z, stats.range, 3, true)
            : [target];
        const colors = ['#ffe36e', '#e86bff', '#3ef289'];
        targets.forEach((t, ti) => {
          const col = recipe.style === 'triune_beam' ? colors[ti % 3] : recipe.beamColor;
          this.spawnBeam(
            b.x,
            fireY,
            b.z,
            t.x,
            getTerrainHeight(t.x, t.z) + 1.0,
            t.z,
            col,
            recipe.id === 'prismatic_obelisk' ? 0.22 : 0.14,
            0.22
          );
          this.damageEnemy(t, stats.damage, b.id);
          if (stats.slowFactor > 0) {
            t.slowAmount = Math.max(t.slowAmount, stats.slowFactor);
            t.slowTimer = 2.0;
          }
          if (recipe.armorShred > 0) {
            t.shredAmount = Math.max(t.shredAmount, recipe.armorShred);
            t.shredTimer = 2.5;
          }
          if (stats.splashRadius > 0) {
            for (const o of this.enemies) {
              if (!o.dead && o !== t && Math.hypot(o.x - t.x, o.z - t.z) <= stats.splashRadius) {
                this.damageEnemy(o, Math.round(stats.damage * 0.5), b.id);
              }
            }
          }
          this.spawnBurst(t.x, 1.1, t.z, col, 4);
        });
        sound.shoot('laser');
      } else if (recipe.style === 'solar_pillar') {
        this.spawnSolarPillar(target.x, target.z, stats.splashRadius, recipe.beamColor);
        for (const o of this.enemies) {
          if (!o.dead && Math.hypot(o.x - target.x, o.z - target.z) <= stats.splashRadius) {
            this.damageEnemy(o, stats.damage, b.id);
            o.shredAmount = Math.max(o.shredAmount, recipe.armorShred);
            o.shredTimer = 2.5;
          }
        }
        this.checkBarrelBlastAt(target.x, target.z, stats.splashRadius);
        sound.shoot('holy');
      } else if (recipe.style === 'twister') {
        const ang = Math.atan2(target.z - b.z, target.x - b.x);
        this.spawnTwister(
          target.x - Math.cos(ang) * 1.4,
          target.z - Math.sin(ang) * 1.4,
          Math.cos(ang) * 2.2,
          Math.sin(ang) * 2.2,
          3.4,
          Math.round(stats.damage * 0.95),
          stats.splashRadius,
          stats.slowFactor,
          recipe.armorShred,
          recipe.beamColor,
          b.id
        );
        sound.shoot('necro');
      } else if (recipe.style === 'catapult' || recipe.style === 'blight_mortar') {
        b.catapultAnim = 0.42; // Triggers snappy swinging timber catapult animation!
        this.spawnProjectile({
          sx: b.x,
          sy: fireY + 0.3,
          sz: b.z,
          tx: target.x,
          ty: getTerrainHeight(target.x, target.z) + 0.4,
          tz: target.z,
          targetEnemyId: null,
          fromEnemy: false,
          speed: 14.5,
          arcHeight: 5.5,
          damage: stats.damage,
          splashRadius: stats.splashRadius,
          slowFactor: stats.slowFactor,
          armorShred: recipe.armorShred,
          healHeroOnHit: 0,
          ownerBuildingId: b.id,
          color: recipe.beamColor,
          size: recipe.id === 'siege_bombard' ? 0.52 : 0.38,
        });
        sound.shoot('catapult');
      } else {
        // Arrow / Holy Bolt / Arcane Bolt / Necro Bolt / Tesla / Golem Forge
        this.spawnProjectile({
          sx: b.x,
          sy: fireY,
          sz: b.z,
          tx: target.x,
          ty: getTerrainHeight(target.x, target.z) + 1.0,
          tz: target.z,
          targetEnemyId: target.id,
          fromEnemy: false,
          speed: recipe.style === 'tesla' ? 30 : 23,
          arcHeight: recipe.style === 'arrow' ? 1.5 : 0.65,
          damage: stats.damage,
          splashRadius: stats.splashRadius,
          slowFactor: stats.slowFactor,
          armorShred: recipe.armorShred,
          healHeroOnHit: 0,
          ownerBuildingId: b.id,
          color: recipe.beamColor,
          size: recipe.style === 'golem_forge' ? 0.38 : 0.22,
        });
        if (recipe.style === 'tesla') {
          this.spawnBeam(b.x, fireY, b.z, target.x, 1.1, target.z, '#8ce8ff', 0.08, 0.1);
        }
        sound.shoot(
          recipe.style === 'holy_bolt' || recipe.style === 'aura_spire'
            ? 'holy'
            : recipe.style === 'necro_bolt'
              ? 'necro'
              : 'arcane'
        );
      }
    }
  }

  private updateBuildingAnimations(dt: number): void {
    const t = this.elapsedTime;
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      // Pop-in scale bounce on build / rune socket / upgrade
      if (b.popTimer > 0) {
        b.popTimer = Math.max(0, b.popTimer - dt);
        const p = 1 - b.popTimer / 0.26;
        const s = 1 + Math.sin(p * Math.PI) * 0.16;
        b.mesh.scale.set(s, 0.88 + p * 0.12 + Math.sin(p * Math.PI) * 0.14, s);
        if (b.popTimer === 0) b.mesh.scale.setScalar(1);
      }

      // Scaffolding timer
      if (b.scaffoldTimer > 0 && b.scaffolding) {
        b.scaffoldTimer -= dt;
        b.scaffolding.position.y = Math.sin(t * 24) * 0.03;
        if (b.scaffoldTimer <= 0) {
          b.mesh.remove(b.scaffolding);
          b.scaffolding = null;
        }
      }

      // Orbiting 3 Rune gems around every Watchtower!
      const orbit = b.mesh.userData.runeOrbit as THREE.Object3D | undefined;
      if (orbit) orbit.rotation.y += dt * 1.15;

      const crystal = b.mesh.userData.crystal as THREE.Object3D | undefined;
      if (crystal) {
        if (crystal.userData.baseY === undefined) {
          crystal.userData.baseY = crystal.position.y;
        }
        crystal.rotation.y += dt * 1.15;
        crystal.position.y =
          (crystal.userData.baseY as number) + Math.sin(t * 2.4 + b.x * 0.7) * 0.075;
      }

      const spinRing = b.mesh.userData.spinRing as THREE.Object3D | undefined;
      if (spinRing) {
        spinRing.rotation.z += dt * 1.9;
        spinRing.rotation.x += dt * 0.9;
      }

      const halo = b.mesh.userData.halo as THREE.Object3D | undefined;
      if (halo) halo.rotation.z += dt * 0.7;

      const spinner = b.mesh.userData.spinner as THREE.Object3D | undefined;
      if (spinner) {
        if (b.mesh.userData.spinAxis === 'y') spinner.rotation.y += dt * 7.5;
        else spinner.rotation.z -= dt * 1.55;
      }

      const flags = b.mesh.userData.flags as THREE.Mesh[] | undefined;
      if (flags) {
        flags.forEach((f, i) => {
          f.rotation.y = Math.sin(t * 4.5 + i + b.x) * 0.24;
        });
      }

      // Animated swinging Catapult throwing arm (snaps upward & forward toward target!)
      const arm = b.mesh.userData.catapultArm as THREE.Object3D | undefined;
      if (arm) {
        if (b.catapultAnim > 0) {
          b.catapultAnim = Math.max(0, b.catapultAnim - dt);
          const f = b.catapultAnim / 0.42;
          arm.rotation.x = f > 0.65 ? 0.98 : -0.28 + (f / 0.65) * 1.26;
        } else {
          arm.rotation.x = -0.28;
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // Projectiles, Twisters, Explosive Barrels, Pickups & Visual FX
  // ------------------------------------------------------------------
  private spawnProjectile(cfg: {
    sx: number;
    sy: number;
    sz: number;
    tx: number;
    ty: number;
    tz: number;
    targetEnemyId: string | null;
    fromEnemy: boolean;
    speed: number;
    arcHeight: number;
    damage: number;
    splashRadius: number;
    slowFactor: number;
    armorShred: number;
    healHeroOnHit: number;
    ownerBuildingId: string | null;
    color: string;
    size: number;
  }): void {
    const dist = Math.hypot(cfg.tx - cfg.sx, cfg.tz - cfg.sz);
    const dur = Math.max(0.12, dist / cfg.speed);
    const mesh = new THREE.Mesh(
      this.octaGeo,
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    mesh.scale.setScalar(cfg.size / 0.22);
    mesh.position.set(cfg.sx, cfg.sy, cfg.sz);
    this.fxGroup.add(mesh);

    this.projectiles.push({
      x: cfg.sx,
      y: cfg.sy,
      z: cfg.sz,
      startX: cfg.sx,
      startY: cfg.sy,
      startZ: cfg.sz,
      targetX: cfg.tx,
      targetY: cfg.ty,
      targetZ: cfg.tz,
      targetEnemyId: cfg.targetEnemyId,
      fromEnemy: cfg.fromEnemy,
      speed: cfg.speed,
      t: 0,
      duration: dur,
      arcHeight: cfg.arcHeight,
      damage: cfg.damage,
      splashRadius: cfg.splashRadius,
      slowFactor: cfg.slowFactor,
      armorShred: cfg.armorShred,
      healHeroOnHit: cfg.healHeroOnHit,
      ownerBuildingId: cfg.ownerBuildingId,
      color: cfg.color,
      mesh,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.targetEnemyId) {
        const tgt = this.enemies.find((e) => e.id === p.targetEnemyId && !e.dead);
        if (tgt) {
          p.targetX = tgt.x;
          p.targetZ = tgt.z;
          p.targetY = getTerrainHeight(tgt.x, tgt.z) + (ENEMY_SPECS[tgt.kind].flying ? 2.0 : 1.0);
        }
      }
      p.t += dt / p.duration;
      const u = Math.min(1, p.t);
      p.x = p.startX + (p.targetX - p.startX) * u;
      p.z = p.startZ + (p.targetZ - p.startZ) * u;
      p.y = p.startY + (p.targetY - p.startY) * u + Math.sin(u * Math.PI) * p.arcHeight;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 10;
      p.mesh.rotation.y += dt * 12;

      if (p.t >= 1) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);

        if (p.fromEnemy) {
          this.spawnBurst(p.x, p.y, p.z, p.color, p.splashRadius > 0 ? 12 : 5);
          if (p.splashRadius > 0) sound.explosion(false);
          // Hit closest friendly building or hero
          if (!this.heroDead && Math.hypot(this.heroX - p.x, this.heroZ - p.z) < 1.5 + p.splashRadius) {
            this.damageHero(p.damage);
          }
          for (const b of this.buildings) {
            if (b.destroyed) continue;
            const d = Math.hypot(b.x - p.x, b.z - p.z);
            if (d < BUILDING_DEFS[b.type].radius + 0.9 + p.splashRadius) {
              this.damageBuilding(b, p.damage);
              if (p.splashRadius <= 0) break;
            }
          }
        } else {
          // Player / Tower hit!
          const isBig = p.splashRadius >= 2.6;
          this.spawnBurst(p.x, p.y, p.z, p.color, isBig ? 14 : 5);
          if (isBig) {
            this.spawnShockwaveRing(p.x, p.z, p.splashRadius, p.color);
            sound.explosion(p.splashRadius >= 4);
            this.shakeMag = Math.max(this.shakeMag, p.splashRadius >= 4 ? 0.25 : 0.12);
          }
          let hitAny = false;
          const hitR = Math.max(1.2, p.splashRadius);
          for (const e of this.enemies) {
            if (e.dead) continue;
            const d = Math.hypot(e.x - p.x, e.z - p.z);
            if (e.id === p.targetEnemyId || d <= hitR + e.radius) {
              const falloff = p.splashRadius > 1 && e.id !== p.targetEnemyId ? 0.78 : 1.0;
              this.damageEnemy(e, Math.round(p.damage * falloff), p.ownerBuildingId);
              if (p.slowFactor > 0) {
                e.slowAmount = Math.max(e.slowAmount, p.slowFactor);
                e.slowTimer = 2.4;
              }
              if (p.armorShred > 0) {
                e.shredAmount = Math.max(e.shredAmount, p.armorShred);
                e.shredTimer = 2.6;
              }
              hitAny = true;
              if (p.splashRadius <= 0.8) break;
            }
          }
          if (hitAny && p.healHeroOnHit > 0 && !this.heroDead) {
            this.heroHp = Math.min(this.heroMaxHp, this.heroHp + p.healHeroOnHit);
          }
          this.checkBarrelBlastAt(p.x, p.z, Math.max(1.5, p.splashRadius));
        }
      }
    }
  }

  private checkBarrelBlastAt(x: number, z: number, radius: number): void {
    for (const bar of this.barrels) {
      if (bar.exploded) continue;
      if (Math.hypot(bar.x - x, bar.z - z) <= radius + 0.65) {
        this.detonateBarrel(bar);
      }
    }
  }

  private detonateBarrel(bar: ExplosiveBarrel): void {
    if (bar.exploded) return;
    bar.exploded = true;
    bar.mesh.visible = false;
    sound.explosion(true);
    this.shakeMag = Math.max(this.shakeMag, 0.5);
    this.spawnShockwaveRing(bar.x, bar.z, 6.2, '#ff7324');
    this.spawnBurst(bar.x, 1.2, bar.z, '#ff8e2b', 28);
    this.addWorldLabel(bar.x, 2.4, bar.z, 'BOOM! 195', '#ffab47');
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x - bar.x, e.z - bar.z) <= 6.2) {
        this.damageEnemy(e, 195, null);
      }
    }
    // Chain reaction to adjacent barrels!
    for (const other of this.barrels) {
      if (!other.exploded && Math.hypot(other.x - bar.x, other.z - bar.z) <= 5.8) {
        this.detonateBarrel(other);
      }
    }
  }

  private spawnTwister(
    x: number,
    z: number,
    vx: number,
    vz: number,
    life: number,
    dps: number,
    radius: number,
    slowFactor: number,
    armorShred: number,
    color: string,
    ownerBuildingId: string | null
  ): void {
    const mesh = createTwisterMesh(color);
    mesh.position.set(x, getTerrainHeight(x, z), z);
    this.fxGroup.add(mesh);
    this.twisters.push({
      x,
      z,
      vx,
      vz,
      life,
      damagePerSec: dps,
      radius,
      slowFactor,
      armorShred,
      ownerBuildingId,
      mesh,
    });
  }

  private updateTwisters(dt: number): void {
    for (let i = this.twisters.length - 1; i >= 0; i--) {
      const tw = this.twisters[i];
      tw.life -= dt;
      // Gently steer toward nearby enemies
      const near = this.findNearestEnemy(tw.x, tw.z, 9.5, true);
      if (near) {
        const dx = near.x - tw.x;
        const dz = near.z - tw.z;
        const d = Math.hypot(dx, dz) || 1;
        tw.vx += ((dx / d) * 3.8 - tw.vx) * dt * 2.4;
        tw.vz += ((dz / d) * 3.8 - tw.vz) * dt * 2.4;
      }
      tw.x += tw.vx * dt;
      tw.z += tw.vz * dt;
      tw.mesh.position.set(tw.x, getTerrainHeight(tw.x, tw.z), tw.z);
      tw.mesh.rotation.y += dt * 9.5;
      const sc = tw.life < 0.4 ? Math.max(0.01, tw.life / 0.4) : 1;
      tw.mesh.scale.setScalar(sc);

      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - tw.x, e.z - tw.z);
        if (d <= tw.radius) {
          this.damageEnemy(e, tw.damagePerSec * dt, tw.ownerBuildingId);
          e.slowAmount = Math.max(e.slowAmount, tw.slowFactor);
          e.slowTimer = 1.2;
          e.shredAmount = Math.max(e.shredAmount, tw.armorShred);
          e.shredTimer = 1.5;
          if (!ENEMY_SPECS[e.kind].isBoss && !ENEMY_SPECS[e.kind].siege && d > 0.3) {
            e.x += ((tw.x - e.x) / d) * 2.1 * dt;
            e.z += ((tw.z - e.z) / d) * 2.1 * dt;
          }
        }
      }

      if (tw.life <= 0) {
        this.fxGroup.remove(tw.mesh);
        this.twisters.splice(i, 1);
      }
    }
  }

  private updatePickupsAndChests(dt: number): void {
    const t = this.elapsedTime;
    for (const pk of this.pickups) {
      if (pk.collected) continue;
      const gem = pk.mesh.userData.gem as THREE.Object3D | undefined;
      if (gem) {
        gem.rotation.y += dt * 2.2;
        gem.position.y = 1.48 + Math.sin(t * 3.5 + pk.x) * 0.22;
      }
      if (!this.heroDead && Math.hypot(this.heroX - pk.x, this.heroZ - pk.z) < 2.25) {
        pk.collected = true;
        pk.mesh.visible = false;
        this.runes[pk.school] += 1;
        sound.pickupRune();
        this.spawnBurst(pk.x, 1.5, pk.z, SCHOOL_META[pk.school].color, 18);
        this.addWorldLabel(
          pk.x,
          2.2,
          pk.z,
          `+1 ${SCHOOL_META[pk.school].name} Rune`,
          SCHOOL_META[pk.school].lightColor
        );
        this.showBanner(`+1 ${SCHOOL_META[pk.school].name.toUpperCase()} RUNE!`, 1.7);
      }
    }

    for (const ch of this.chests) {
      if (ch.opened) continue;
      const guarded = this.enemies.some(
        (e) => !e.dead && e.isNeutral && e.campId === ch.campId
      );
      if (!guarded && !this.heroDead && Math.hypot(this.heroX - ch.x, this.heroZ - ch.z) < 2.5) {
        ch.opened = true;
        ch.mesh.visible = false;
        this.resources.gold += ch.gold;
        this.resources.wood += ch.wood;
        this.resources.stone += ch.stone;
        this.resourcesGathered += ch.gold + ch.wood + ch.stone;
        this.runes[ch.rune] += 1;
        sound.pickupRune();
        this.spawnBurst(ch.x, 1.2, ch.z, '#f7c948', 22);
        this.spawnFlyingResource(ch.x, 1.4, ch.z, '#f7c948', 5);
        this.showBanner(
          `TREASURE! +${ch.gold}G & +1 ${SCHOOL_META[ch.rune].name.toUpperCase()} RUNE`,
          2.4
        );
      }
    }

    // Node wobble decay
    for (const n of this.nodes) {
      if (n.wobble > 0) {
        n.wobble = Math.max(0, n.wobble - dt);
        n.mesh.rotation.z = Math.sin(n.wobble * 42) * n.wobble * 0.65;
      } else if (n.kind === 'wood' && !n.depleted) {
        // Gentle sunlit meadow breeze sway!
        n.mesh.rotation.z = Math.sin(t * 1.4 + n.x * 0.4 + n.z * 0.3) * 0.032;
      }
    }

    for (const bar of this.barrels) {
      if (bar.exploded) continue;
      const sp = bar.mesh.userData.spark as THREE.Object3D | undefined;
      if (sp) {
        sp.rotation.y += dt * 6;
        sp.scale.setScalar(0.85 + Math.sin(t * 12 + bar.x) * 0.25);
      }
    }

    if (this.draftCircleMesh && this.draftCircleMesh.visible) {
      const gem = this.draftCircleMesh.userData.gem as THREE.Object3D | undefined;
      if (gem) {
        gem.rotation.y += dt * 2.5;
        gem.position.y = 1.8 + Math.sin(t * 3.8) * 0.24;
      }
      const outer = this.draftCircleMesh.userData.outer as THREE.Object3D | undefined;
      if (outer) {
        const s = 1 + Math.sin(t * 4) * 0.06;
        outer.scale.setScalar(s);
      }
    }
  }

  private spawnBeam(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    color: string,
    radius: number,
    life: number
  ): void {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const len = start.distanceTo(end);
    const geo = new THREE.CylinderGeometry(radius, radius, len, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.lookAt(end);
    this.fxGroup.add(mesh);
    this.beams.push({ mesh, life, maxLife: life });
  }

  private spawnSolarPillar(x: number, z: number, radius: number, color: string): void {
    const geo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.62, 16, 10, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, getTerrainHeight(x, z) + 8, z);
    this.fxGroup.add(mesh);
    this.beams.push({ mesh, life: 0.42, maxLife: 0.42 });
    this.spawnShockwaveRing(x, z, radius, color);
  }

  private spawnShockwaveRing(x: number, z: number, radius: number, color: string): void {
    const geo = new THREE.RingGeometry(radius * 0.72, radius, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, getTerrainHeight(x, z) + 0.14, z);
    this.fxGroup.add(mesh);
    this.beams.push({ mesh, life: 0.34, maxLife: 0.34 });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnParticle(x, y, z, color, 0.35 + Math.random() * 0.35, 11);
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    color: string,
    life: number,
    gravity: number
  ): void {
    if (this.particles.length > 180) return;
    const mesh = new THREE.Mesh(
      this.boxGeo,
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.4 + Math.random() * 4.5;
    this.particles.push({
      x,
      y,
      z,
      vx: Math.cos(ang) * spd,
      vy: 2.2 + Math.random() * 4.2,
      vz: Math.sin(ang) * spd,
      life,
      maxLife: life,
      scale: 0.65 + Math.random() * 0.85,
      gravity,
      mesh,
    });
  }

  private spawnFlyingResource(
    sx: number,
    sy: number,
    sz: number,
    color: string,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        this.boxGeo,
        new THREE.MeshBasicMaterial({ color })
      );
      mesh.scale.setScalar(1.1);
      mesh.position.set(sx, sy, sz);
      this.fxGroup.add(mesh);
      this.flyingResources.push({
        startX: sx + (Math.random() - 0.5) * 0.8,
        startY: sy + i * 0.2,
        startZ: sz + (Math.random() - 0.5) * 0.8,
        endX: 0,
        endY: 4.5,
        endZ: 0,
        t: -i * 0.08,
        dur: 0.68,
        mesh,
      });
    }
  }

  private updateVisualFX(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const bm = this.beams[i];
      bm.life -= dt;
      const frac = Math.max(0, bm.life / bm.maxLife);
      (bm.mesh.material as THREE.MeshBasicMaterial).opacity = frac * 0.88;
      if (bm.life <= 0) {
        this.fxGroup.remove(bm.mesh);
        bm.mesh.geometry.dispose();
        (bm.mesh.material as THREE.Material).dispose();
        this.beams.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08) {
        p.y = 0.08;
        p.vy *= -0.35;
      }
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      p.mesh.scale.setScalar(Math.max(0.01, (p.life / p.maxLife) * p.scale));
      if (p.life <= 0) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.flyingResources.length - 1; i >= 0; i--) {
      const f = this.flyingResources[i];
      f.t += dt / f.dur;
      if (f.t < 0) continue;
      const u = Math.min(1, f.t);
      const ease = u * u * (3 - 2 * u);
      const x = f.startX + (f.endX - f.startX) * ease;
      const z = f.startZ + (f.endZ - f.startZ) * ease;
      const y = f.startY + (f.endY - f.startY) * ease + Math.sin(u * Math.PI) * 3.8;
      f.mesh.position.set(x, y, z);
      f.mesh.rotation.y += dt * 9;
      f.mesh.scale.setScalar(1.15 * (1 - u * 0.55));
      if (f.t >= 1) {
        this.fxGroup.remove(f.mesh);
        (f.mesh.material as THREE.Material).dispose();
        this.flyingResources.splice(i, 1);
      }
    }

    // Selection ring highlight
    const sel = this.buildings.find(
      (b) => b.id === this.selectedBuildingId && !b.destroyed
    );
    if (sel && this.phase !== 'menu') {
      const r = BUILDING_DEFS[sel.type].radius;
      this.selectionRing.visible = true;
      this.selectionRing.position.set(sel.x, sel.y + 0.1, sel.z);
      const pulse = 1 + Math.sin(this.elapsedTime * 5) * 0.05;
      this.selectionRing.scale.setScalar((r / 1.45) * pulse);
      if (sel.type === 'tower' || sel.type === 'shrine') {
        const range =
          sel.type === 'tower'
            ? computeTowerStats(sel.runes, sel.tier, this.buffs, sel.auraDmgBonus, sel.auraSpdBonus).range
            : 9.5 + (sel.tier - 1) * 2.5;
        this.selectionRangeRing.visible = true;
        this.selectionRangeRing.position.set(sel.x, sel.y + 0.12, sel.z);
        this.selectionRangeRing.scale.setScalar(range);
      } else {
        this.selectionRangeRing.visible = false;
      }
    } else {
      this.selectionRing.visible = false;
      this.selectionRangeRing.visible = false;
    }
  }

  private updateWaterAndEnvironment(dt: number): void {
    const t = this.elapsedTime;
    if (this.island) {
      const pos = this.island.waterMesh.geometry.attributes.position;
      const baseY = this.island.waterBaseY;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        pos.setY(
          i,
          baseY[i] + Math.sin(t * 1.45 + vx * 0.16 + vz * 0.13) * 0.22
        );
      }
      pos.needsUpdate = true;
      for (const fm of this.island.foamRings) {
        const sc = 1 + Math.sin(t * 2.1) * 0.012;
        fm.scale.set(sc, 1, sc);
      }
      for (const pg of this.island.portalGlows) {
        pg.emissiveIntensity =
          (0.65 + this.nightBlend * 1.1) + Math.sin(t * 4.2) * 0.22;
      }
      for (const bm of this.island.bannerMeshes) {
        bm.rotation.y = Math.sin(t * 4.5 + bm.position.x) * 0.28;
      }
      // Gently drift flat-shaded low-poly clouds around the diorama horizon
      for (const cg of this.island.clouds) {
        cg.userData.orbitAngle += dt * (cg.userData.orbitSpeed as number);
        const a = cg.userData.orbitAngle as number;
        const dist = cg.userData.orbitDist as number;
        cg.position.x = Math.cos(a) * dist;
        cg.position.z = Math.sin(a) * dist;
        cg.lookAt(0, cg.position.y, 0);
      }
      // Pulse crimson threat beads along active spawn lanes during daytime!
      const activeLanes = new Set<number>();
      if (this.phase === 'day' && this.currentWave) {
        for (const g of this.currentWave.groups) activeLanes.add(g.lane);
      }
      this.island.laneBeads.forEach((beads, li) => {
        const show = activeLanes.has(li);
        beads.forEach((bd, bi) => {
          bd.visible = show;
          if (show) {
            const pulse = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 4.2 + bi * 0.85));
            (bd.material as THREE.MeshBasicMaterial).opacity = pulse;
          }
        });
      });
    }

    // Flicker campfires next to neutral demon camps
    for (const cf of this.campfires) {
      const fl = cf.userData.flame as THREE.Object3D | undefined;
      if (fl) {
        fl.scale.set(
          1 + Math.sin(t * 14 + cf.position.x) * 0.14,
          1 + Math.cos(t * 19 + cf.position.z) * 0.22,
          1 + Math.sin(t * 12) * 0.14
        );
      }
    }

    // Drift world-space floating text labels upward
    for (let i = this.worldLabels.length - 1; i >= 0; i--) {
      const lb = this.worldLabels[i];
      lb.life -= dt;
      lb.y += dt * 2.1;
      if (lb.life <= 0) this.worldLabels.splice(i, 1);
    }

    if (this.ambientMotes) {
      this.ambientMotes.rotation.y += dt * 0.028;
      const mat = this.ambientMotes.material as THREE.PointsMaterial;
      mat.opacity = 0.42 + this.nightBlend * 0.42;
      mat.color.set(
        this.level.palette.isLava
          ? '#ffbe70'
          : this.nightBlend > 0.5
            ? '#ffe785'
            : '#fffbe0'
      );
    }
  }

  // Smooth Day → Sunset Blush → Jewel-Toned Night lighting!
  private applyAtmosphere(nightFrac: number): void {
    const p = this.level.palette;
    const f = Math.max(0, Math.min(1, nightFrac));
    const duskPeak = Math.sin(f * Math.PI); // Peaks at 0.5 for rich golden-coral sunset!

    const cTop = new THREE.Color(p.daySkyTop).lerp(new THREE.Color(p.nightSkyTop), f);
    const cHor = new THREE.Color(p.daySkyHorizon)
      .lerp(new THREE.Color('#8c6c68'), duskPeak * 0.45)
      .lerp(new THREE.Color(p.nightSkyHorizon), f);

    this.sky.topColor.copy(cTop);
    this.sky.horizonColor.copy(cHor);

    this.fog.color
      .set(p.dayFog)
      .lerp(new THREE.Color('#7a6263'), duskPeak * 0.4)
      .lerp(new THREE.Color(p.nightFog), f);
    this.fog.density = 0.0038 + f * 0.0022;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.fog.color);
    }

    this.hemiLight.color
      .set(p.dayAmbientSky)
      .lerp(new THREE.Color(p.nightAmbientSky), f);
    this.hemiLight.groundColor
      .set(p.dayAmbientGround)
      .lerp(new THREE.Color(p.nightAmbientGround), f);
    this.hemiLight.intensity = 1.38 - f * 0.62;

    this.sunLight.color
      .set(p.daySunColor)
      .lerp(new THREE.Color('#f0ab75'), duskPeak * 0.52)
      .lerp(new THREE.Color(p.nightMoonColor), f);
    this.sunLight.intensity = 2.28 - f * 1.46;

    // Warm diagonal storybook sunlight matching /art-style's shadow rhythm
    const sunAngle = -2.22 + f * 0.85;
    this.sunLight.position.set(
      Math.cos(sunAngle) * 32,
      41 - duskPeak * 14 - f * 5,
      Math.abs(Math.sin(sunAngle)) * 28 + 14
    );

    this.rimLight.intensity = 0.26 + f * 0.16;

    // Warm cozy emissive castle windows & point lights ramp up dramatically at night!
    for (const b of this.buildings) {
      if (b.glowLight) {
        const base = b.type === 'castle' ? 3.8 : 2.5;
        b.glowLight.intensity = b.destroyed ? 0 : f * base + (b.runes.length > 0 ? 0.55 : 0);
      }
      const mats = b.mesh.userData.glowMaterials as THREE.MeshStandardMaterial[] | undefined;
      if (mats) {
        for (const m of mats) {
          m.emissiveIntensity = (b.runes.length > 0 ? 0.65 : 0.32) + f * 1.15;
        }
      }
    }
    if (this.heroLight) {
      this.heroLight.intensity = this.heroDead ? 0 : f * 2.2;
    }
    if (this.island) {
      for (const lg of this.island.lanternGlows) {
        lg.emissiveIntensity = 0.35 + f * 1.45;
      }
      for (const ll of this.island.lanternLights) {
        ll.intensity = f * 2.6;
      }
      const firstCloud = this.island.clouds[0];
      if (firstCloud) {
        const mesh = firstCloud.children[0] as THREE.Mesh | undefined;
        const mat = mesh?.material as THREE.MeshStandardMaterial | undefined;
        if (mat) {
          mat.color
            .set(p.isLava ? '#e8c4b0' : '#fffdf7')
            .lerp(new THREE.Color('#ffba8c'), duskPeak * 0.55)
            .lerp(new THREE.Color(p.nightSkyHorizon), f * 0.82);
          mat.opacity = 0.72 - f * 0.25;
        }
      }
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'menu') {
      if (this.loadoutFocus) {
        // Close-up turntable showcase shifted cleanly right beside the left Loadout panel!
        const goalTarget = new THREE.Vector3(this.heroX - 2.2, 1.75, this.heroZ);
        this.camTarget.lerp(goalTarget, 1 - Math.exp(-6 * dt));
        const goalPos = new THREE.Vector3(this.heroX + 0.65, 4.4, this.heroZ + 11.4);
        this.camera.position.lerp(goalPos, 1 - Math.exp(-6 * dt));
        this.camera.lookAt(this.camTarget);
      } else {
        // Frame the sunlit miniature island slightly right-of-center to balance /art-style's editorial left title!
        const r = 52;
        const gx = Math.sin(this.menuOrbitAngle) * r;
        const gz = Math.cos(this.menuOrbitAngle) * r;
        const rightX = Math.cos(this.menuOrbitAngle);
        const rightZ = -Math.sin(this.menuOrbitAngle);
        const shiftLeft = this.container.clientWidth > 860 ? -8.5 : 0;
        const goalTarget = new THREE.Vector3(rightX * shiftLeft, 0.8, rightZ * shiftLeft + 0.4);
        this.camTarget.lerp(goalTarget, 1 - Math.exp(-4 * dt));
        this.camera.position.lerp(
          new THREE.Vector3(gx + rightX * shiftLeft, 36.5, gz + rightZ * shiftLeft),
          1 - Math.exp(-4 * dt)
        );
        this.camera.lookAt(this.camTarget);
      }
      return;
    }

    // Smoothly track midpoint weighted toward mounted Wizard with gentle castle tether
    const tx = this.heroX * 0.78;
    const tz = this.heroZ * 0.78;
    const lerpF = 1 - Math.exp(-5.5 * dt);
    this.camTarget.x += (tx - this.camTarget.x) * lerpF;
    this.camTarget.z += (tz - this.camTarget.z) * lerpF;
    this.camTarget.y = 0.5;

    const pitch = 0.84; // Crisp flat-feel isometric tabletop diorama angle (26° lens)
    const lensScale = 1.24;
    const horiz = Math.cos(pitch) * this.camZoom * 1.25 * lensScale;
    const vert = Math.sin(pitch) * this.camZoom * 1.15 * lensScale;

    let sx = 0;
    let sy = 0;
    if (this.shakeMag > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeMag;
      sy = (Math.random() - 0.5) * this.shakeMag;
      this.shakeMag *= Math.exp(-10 * dt);
    } else {
      this.shakeMag = 0;
    }

    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camYaw) * horiz + sx,
      vert + sy,
      this.camTarget.z + Math.cos(this.camYaw) * horiz
    );
    this.camera.lookAt(this.camTarget);
  }

  private updateBillboards(): void {
    const q = this.camera.quaternion;
    for (const b of this.buildings) {
      if (b.bar.group.visible) b.bar.group.quaternion.copy(q);
    }
    for (const a of this.allies) {
      if (a.bar.group.visible) a.bar.group.quaternion.copy(q);
    }
    for (const e of this.enemies) {
      if (e.bar.group.visible) e.bar.group.quaternion.copy(q);
    }
  }

  // ------------------------------------------------------------------
  // Free Building Placement Hologram & Validation
  // ------------------------------------------------------------------
  private rebuildPreviewMesh(): void {
    if (this.previewGroup) {
      this.scene.remove(this.previewGroup);
      this.previewGroup = null;
    }
    if (this.previewRangeRing) {
      this.scene.remove(this.previewRangeRing);
      this.previewRangeRing = null;
    }
    if (!this.buildMode) return;

    const recipe = this.buildMode === 'tower' ? resolveTowerRecipe([]) : undefined;
    const g = createBuildingMesh(this.buildMode, 1, [], recipe);
    g.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = false;
        c.receiveShadow = false;
        (c as THREE.Mesh).material = new THREE.MeshBasicMaterial({
          color: '#8fd4a4',
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        });
      } else if ((c as THREE.LineSegments).isLineSegments) {
        c.visible = false;
      }
    });
    this.previewGroup = g;
    this.scene.add(g);

    const def = BUILDING_DEFS[this.buildMode];
    if (def.range) {
      const r =
        this.buildMode === 'tower' ? def.range * this.buffs.towerRange : def.range;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.25, r, 48),
        new THREE.MeshBasicMaterial({
          color: '#7efcb0',
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      this.previewRangeRing = ring;
      this.scene.add(ring);
    }
  }

  private isPlacementValid(type: BuildingType, x: number, z: number): boolean {
    const def = BUILDING_DEFS[type];
    if (!this.canAfford(def.cost)) return false;
    if (!isPointOnIsland(this.level, x, z, def.radius + 0.85)) return false;
    // Don't block morning draft circle directly in front of castle gate
    if (Math.hypot(x - 0, z - 4.9) < def.radius + 1.5) return false;
    for (const b of this.buildings) {
      if (Math.hypot(b.x - x, b.z - z) < BUILDING_DEFS[b.type].radius + def.radius + 0.32) {
        return false;
      }
    }
    for (const n of this.nodes) {
      if (n.depleted) continue;
      if (Math.hypot(n.x - x, n.z - z) < def.radius + 0.95) return false;
    }
    return true;
  }

  private updatePreviewMesh(): void {
    if (!this.buildMode || !this.previewGroup) return;
    const x = this.hoverWorld.x;
    const z = this.hoverWorld.z;
    const y = getTerrainHeight(x, z);
    this.previewGroup.position.set(x, y, z);
    if (this.buildMode === 'wall') {
      this.previewGroup.rotation.y = -Math.atan2(z, x) + Math.PI / 2;
    }
    this.previewValid = this.isPlacementValid(this.buildMode, x, z);
    const col = this.previewValid ? '#8fd4a4' : '#db7b72';
    this.previewGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(col);
      }
    });
    if (this.previewRangeRing) {
      this.previewRangeRing.position.set(x, y + 0.14, z);
      (this.previewRangeRing.material as THREE.MeshBasicMaterial).color.set(col);
    }
  }

  private tryPlaceBuilding(): void {
    if (!this.buildMode) return;
    const x = this.hoverWorld.x;
    const z = this.hoverWorld.z;
    if (!this.isPlacementValid(this.buildMode, x, z)) {
      sound.click();
      return;
    }
    const def = BUILDING_DEFS[this.buildMode];
    this.spend(def.cost);
    const created = this.spawnBuildingEntity(this.buildMode, x, z, 1, true);
    this.spawnBurst(x, created.y + 1.0, z, '#e8dcc3', 14);
    sound.build();

    // Auto-nudge Wizard out if built right next to them (Castillon polish!)
    const dx = this.heroX - x;
    const dz = this.heroZ - z;
    const d = Math.hypot(dx, dz);
    const minD = def.radius + 0.95;
    if (d < minD) {
      const ang = d > 0.01 ? Math.atan2(dz, dx) : 0;
      this.heroX = x + Math.cos(ang) * minD;
      this.heroZ = z + Math.sin(ang) * minD;
    }

    // Keep placing walls continuously for fast satisfying fortification!
    if (this.buildMode !== 'wall' && !this.keys.has('ShiftLeft')) {
      this.setBuildMode(null);
      if (created.type === 'tower') {
        this.selectedBuildingId = created.id;
      }
    }
    this.emitSnapshot();
  }

  // ------------------------------------------------------------------
  // Input Events
  // ------------------------------------------------------------------
  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.hoverWorld);

    if (this.middleDragging) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.camYaw -= dx * 0.008;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    sound.unlock();
    if (this.phase === 'menu' || this.paused || this.draftOpen) return;

    if (e.button === 1) {
      this.middleDragging = true;
      this.lastDragX = e.clientX;
      return;
    }
    if (e.button === 2) {
      if (this.buildMode) this.setBuildMode(null);
      else if (this.selectedBuildingId) {
        this.selectedBuildingId = null;
        this.emitSnapshot();
      }
      return;
    }
    if (e.button !== 0) return;

    this.onPointerMove(e);
    this.mouseDownLeft = true;

    if (this.buildMode) {
      this.tryPlaceBuilding();
      return;
    }

    // Check if clicking an existing building to inspect / socket runes!
    let picked: BuildingEntity | null = null;
    let bestD = 999;
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      const r = BUILDING_DEFS[b.type].radius + 0.55;
      const d = Math.hypot(this.hoverWorld.x - b.x, this.hoverWorld.z - b.z);
      if (d <= r && d < bestD) {
        bestD = d;
        picked = b;
      }
    }
    if (picked) {
      this.selectedBuildingId = picked.id;
      this.showHint = false;
      sound.click();
      this.emitSnapshot();
      return;
    }

    // Check if clicking morning draft circle
    if (this.draftReady && Math.hypot(this.hoverWorld.x, this.hoverWorld.z - 4.9) < 2.2) {
      this.openDraft();
      return;
    }

    // Deselect & fire manual aimed wand bolt (great for popping Explosive Barrels!)
    if (this.selectedBuildingId) {
      this.selectedBuildingId = null;
      this.emitSnapshot();
    }
    if (!this.heroDead && this.heroAttackTimer <= 0.12) {
      this.fireHeroWand(this.hoverWorld.x, this.hoverWorld.z, null);
      this.heroAttackTimer = 0.36;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) this.mouseDownLeft = false;
    if (e.button === 1) this.middleDragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase === 'menu') return;
    e.preventDefault();
    this.camZoom = Math.max(20, Math.min(52, this.camZoom + e.deltaY * 0.025));
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.keys.add(e.code);
    if (this.phase === 'menu') return;

    if (e.code === 'Escape') {
      if (this.draftOpen) {
        this.draftOpen = false;
        this.emitSnapshot();
      } else if (this.buildMode) {
        this.setBuildMode(null);
      } else if (this.selectedBuildingId) {
        this.selectedBuildingId = null;
        this.emitSnapshot();
      }
      return;
    }

    if (this.paused || this.draftOpen) return;

    const hotkeyMap: Record<string, BuildingType> = {
      Digit1: 'tower',
      Digit2: 'wall',
      Digit3: 'homestead',
      Digit4: 'lumberyard',
      Digit5: 'quarry',
      Digit6: 'mill',
      Digit7: 'barracks',
      Digit8: 'shrine',
    };
    if (hotkeyMap[e.code]) {
      this.setBuildMode(hotkeyMap[e.code]);
      return;
    }
    if (e.code === 'KeyQ') this.castSpell('arcane_nova');
    if (e.code === 'KeyE') this.castSpell('solar_smite');
    if (e.code === 'KeyF') this.castSpell('plague_twister');
    if (e.code === 'KeyC') this.castSpell('meteor_salvo');
    if (e.code === 'KeyR') this.toggleRally();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!this.buildMode) this.triggerDash();
    }
    if (e.code === 'KeyG' && this.draftReady && !this.draftOpen) {
      this.openDraft();
      return;
    }
    if (e.code === 'Space' && this.phase === 'day') {
      e.preventDefault();
      this.startNightEarly();
    }
    if (e.code === 'BracketLeft') this.rotateCamera(-0.35);
    if (e.code === 'BracketRight') this.rotateCamera(0.35);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: false });
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
  }

  // ------------------------------------------------------------------
  // Helpers & Throttled React HUD Snapshot
  // ------------------------------------------------------------------
  private getCastle(): BuildingEntity | null {
    return this.buildings.find((b) => b.type === 'castle') ?? null;
  }

  private findNearestEnemy(
    x: number,
    z: number,
    range: number,
    ignoreNeutralInDay = false
  ): EnemyUnit | null {
    let best: EnemyUnit | null = null;
    let bestD = range;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (ignoreNeutralInDay && e.isNeutral) continue;
      const d = Math.hypot(e.x - x, e.z - z);
      if (d <= bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private findEnemiesInRange(
    x: number,
    z: number,
    range: number,
    maxCount: number,
    ignoreNeutral = false
  ): EnemyUnit[] {
    return this.enemies
      .filter(
        (e) =>
          !e.dead &&
          (!ignoreNeutral || !e.isNeutral) &&
          Math.hypot(e.x - x, e.z - z) <= range
      )
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      .slice(0, maxCount);
  }

  private canAfford(cost: Resources): boolean {
    return (
      this.resources.wood >= cost.wood &&
      this.resources.stone >= cost.stone &&
      this.resources.gold >= cost.gold
    );
  }

  private spend(cost: Resources): void {
    this.resources.wood -= cost.wood;
    this.resources.stone -= cost.stone;
    this.resources.gold -= cost.gold;
  }

  private getRepairCost(b: BuildingEntity): Resources | null {
    if (b.hp >= b.maxHp) return null;
    const missingFrac = Math.min(1, (b.maxHp - b.hp) / b.maxHp);
    const def = BUILDING_DEFS[b.type];
    return {
      wood: Math.max(b.type === 'castle' ? 8 : 3, Math.round(def.cost.wood * missingFrac * 0.45)),
      stone: Math.max(b.type === 'castle' ? 8 : 2, Math.round(def.cost.stone * missingFrac * 0.45)),
      gold: Math.round(def.cost.gold * missingFrac * 0.35),
    };
  }

  private getRefundAmount(b: BuildingEntity): Resources {
    const def = BUILDING_DEFS[b.type];
    const mult = 0.75 * (1 + (b.tier - 1) * 0.8);
    return {
      wood: Math.round(def.cost.wood * mult),
      stone: Math.round(def.cost.stone * mult),
      gold: Math.round(def.cost.gold * mult),
    };
  }

  private computeDawnIncome(): Resources {
    let wood = 0;
    let stone = 0;
    let gold = this.profile.loadout.cloak === 'gilded' ? 12 : 0;
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      const def = BUILDING_DEFS[b.type];
      if (!def.income) continue;
      // Tier 3 blue-roofed gatherers produce bonus the longer they stand! (Castillon patch note!)
      const isGatherer = b.type === 'lumberyard' || b.type === 'quarry' || b.type === 'mill';
      const standingBonus = isGatherer && b.tier >= 3 ? 1 + b.daysStanding * 0.14 : 1;
      const tierMult = 1 + (b.tier - 1) * 0.65;
      const gMult = isGatherer ? this.buffs.gathererYield * standingBonus : 1;
      wood += Math.round((def.income.wood ?? 0) * tierMult * gMult);
      stone += Math.round((def.income.stone ?? 0) * tierMult * gMult);
      gold += Math.round((def.income.gold ?? 0) * tierMult * gMult);
    }
    return { wood, stone, gold };
  }

  private computeEarlyNightBonus(): number {
    if (this.phase !== 'day') return 0;
    return Math.round((this.dayTimer / this.level.dayDuration) * (10 + this.night * 4));
  }

  private showBanner(text: string, duration: number): void {
    this.bannerMessage = text;
    this.bannerTimer = duration;
  }

  private addWorldLabel(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string
  ): void {
    if (this.worldLabels.length >= 10) this.worldLabels.shift();
    this.worldLabels.push({
      id: uid('lbl'),
      text,
      color,
      x,
      y,
      z,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  private projectFloatingLabels(): FloatingLabel[] {
    if (this.worldLabels.length === 0) return [];
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const p = new THREE.Vector3();
    const out: FloatingLabel[] = [];
    for (const lb of this.worldLabels) {
      p.set(lb.x, lb.y, lb.z).project(this.camera);
      if (p.z > 1) continue;
      out.push({
        id: lb.id,
        text: lb.text,
        color: lb.color,
        screenX: (p.x * 0.5 + 0.5) * w,
        screenY: (-p.y * 0.5 + 0.5) * h,
        opacity: Math.min(1, (lb.life / lb.maxLife) * 1.8),
      });
    }
    return out;
  }

  private mutateProfile(fn: (p: SaveProfile) => SaveProfile): void {
    this.profile = fn(this.profile);
    saveProfile(this.profile);
    this.callbacks.onProfileChange(this.profile);
  }

  private unlockAchievement(id: string): void {
    if (this.profile.achievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    this.mutateProfile((p) => ({
      ...p,
      achievements: [...p.achievements, id],
    }));
    this.callbacks.onToast({
      id: uid('toast'),
      title: `◆ ${def.name}`,
      subtitle: def.description,
      accent: '#f7c948',
    });
  }

  private buildSelectedInfo(): SelectedBuildingInfo | null {
    const b = this.buildings.find((x) => x.id === this.selectedBuildingId);
    if (!b) return null;
    const def = BUILDING_DEFS[b.type];
    const towerStats =
      b.type === 'tower'
        ? computeTowerStats(
            b.runes,
            b.tier,
            this.buffs,
            b.auraDmgBonus,
            b.auraSpdBonus
          )
        : undefined;
    return {
      id: b.id,
      type: b.type,
      name: towerStats ? towerStats.recipe.name : def.name,
      tier: b.tier,
      maxTier: def.maxTier,
      hp: Math.round(b.hp),
      maxHp: b.maxHp,
      runes: [...b.runes],
      towerStats,
      upgradeCost: getUpgradeCost(b.type, b.tier),
      repairCost: this.getRepairCost(b),
      refund: this.getRefundAmount(b),
      isDamaged: b.hp < b.maxHp,
      income: def.income,
      kills: b.kills,
    };
  }

  private computeWaveMarkers(): WavePreviewMarker[] {
    if (this.phase !== 'day' || !this.island || !this.currentWave) return [];
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 10 || h < 10) return [];

    const byLane = new Map<
      number,
      { total: number; boss: boolean; cata: boolean; fly: boolean; kinds: Record<string, number> }
    >();
    const blood = this.activeModifiers.includes('blood_moon');
    for (const g of this.currentWave.groups) {
      const cnt = blood && g.kind !== 'boss' ? Math.ceil(g.count * 1.25) : g.count;
      const cur = byLane.get(g.lane) ?? {
        total: 0,
        boss: false,
        cata: false,
        fly: false,
        kinds: {},
      };
      cur.total += cnt;
      if (g.kind === 'boss') cur.boss = true;
      if (g.kind === 'catapult') cur.cata = true;
      if (g.kind === 'bat' || g.kind === 'wraith') cur.fly = true;
      cur.kinds[g.kind] = (cur.kinds[g.kind] ?? 0) + cnt;
      byLane.set(g.lane, cur);
    }

    const out: WavePreviewMarker[] = [];
    const proj = new THREE.Vector3();
    for (const [lane, info] of byLane.entries()) {
      const pos = this.island.portalPositions[lane];
      if (!pos) continue;
      proj.copy(pos);
      proj.y += 4.2;
      proj.project(this.camera);
      // Clamp cleanly inside viewport padding so offscreen spawn directions stay readable!
      let sx = (proj.x * 0.5 + 0.5) * w;
      let sy = (-proj.y * 0.5 + 0.5) * h;
      if (proj.z > 1) {
        sx = w - sx;
        sy = h - 110;
      }
      sx = Math.max(58, Math.min(w - 58, sx));
      sy = Math.max(88, Math.min(h - 125, sy));

      const parts = Object.entries(info.kinds).map(
        ([k, c]) => `${c} ${ENEMY_SPECS[k as EnemyKind].name.split(' ').pop()}`
      );
      out.push({
        lane,
        screenX: sx,
        screenY: sy,
        totalCount: info.total,
        hasBoss: info.boss,
        hasCatapult: info.cata,
        hasFlyers: info.fly,
        summary: parts.slice(0, 4).join(' · '),
        visible: true,
      });
    }
    return out;
  }

  public emitSnapshot(): void {
    const castle = this.getCastle();
    const activeBoss = this.enemies.find(
      (e) => !e.dead && ENEMY_SPECS[e.kind].isBoss
    );
    const waveAlive =
      this.enemies.filter((e) => !e.dead && !e.isNeutral).length +
      this.spawnQueue.length;

    const snap: HudSnapshot = {
      phase: this.phase,
      levelId: this.level.id,
      levelName: this.level.name,
      isEndless: Boolean(this.level.isEndless),
      night: this.night,
      totalNights: this.level.totalNights,
      dayTimer: this.dayTimer,
      dayDuration: this.level.dayDuration,
      dayTimerPaused: this.dayTimerPaused,
      resources: { ...this.resources },
      dawnIncome: this.computeDawnIncome(),
      runes: { ...this.runes },
      villagers: this.villagers.length,
      soldiersAlive: this.allies.filter((a) => !a.dead).length,
      soldiersMax: this.allies.length,
      rallyFollowing: this.rallyFollowing,
      castleHp: castle ? Math.round(castle.hp) : 0,
      castleMaxHp: castle ? castle.maxHp : 1,
      heroHp: Math.round(this.heroHp),
      heroMaxHp: this.heroMaxHp,
      heroDead: this.heroDead,
      dashCooldown: this.dashCooldown,
      dashMaxCooldown: this.dashMaxCooldown,
      enemiesRemaining: waveAlive,
      enemiesTotal: this.enemiesTotalInWave,
      bossName: activeBoss ? ENEMY_SPECS[activeBoss.kind].name : null,
      bossHp: activeBoss ? Math.round(activeBoss.hp) : 0,
      bossMaxHp: activeBoss ? activeBoss.maxHp : 1,
      buildMode: this.buildMode,
      selectedBuilding: this.buildSelectedInfo(),
      draftReady: this.draftReady,
      draftOpen: this.draftOpen,
      draftCards: this.draftCards,
      spells: this.spells.map((s) => ({ ...s })),
      speedMult: this.speedMult,
      waveMarkers: this.computeWaveMarkers(),
      activeModifiers: [...this.activeModifiers],
      scoreMult: this.scoreMult,
      earlyNightBonus: this.computeEarlyNightBonus(),
      bannerMessage: this.bannerMessage,
      waveTitle: this.currentWave?.title ?? '',
      endStats: this.endStats,
      showHint: this.showHint,
      campsRemaining: this.chests.filter((c) => !c.opened).length,
      shrinesRemaining: this.pickups.filter((p) => !p.collected).length,
      floatingLabels: this.projectFloatingLabels(),
      minimap: this.buildMinimapSnapshot(),
      twist: this.phase === 'menu' ? null : this.computeTwistStatus(),
      objective: this.phase === 'menu' ? null : this.computeObjective(),
    };
    this.callbacks.onSnapshot(snap);
  }

  private cacheMinimapTerrain(def: LevelDef): void {
    const segs = 28;
    const outline: [number, number][] = [];
    for (let s = 0; s < segs; s++) {
      const ang = (s / segs) * Math.PI * 2;
      const r = getIslandRadiusAtAngle(def, ang);
      outline.push([Number((Math.cos(ang) * r).toFixed(1)), Number((Math.sin(ang) * r).toFixed(1))]);
    }
    this.minimapOutline = outline;

    this.minimapRoads = def.laneAngles.map((la) => {
      const edgeR = getIslandRadiusAtAngle(def, la);
      const pts: [number, number][] = [];
      for (let i = 0; i <= 12; i++) {
        const dist = 3.2 + (i / 12) * (edgeR - 2.2);
        const p = getRoadCenterPoint(la, dist);
        pts.push([Number(p.x.toFixed(1)), Number(p.z.toFixed(1))]);
      }
      return pts;
    });
  }

  // ------------------------------------------------------------------
  // Level Twists — unique per-realm mechanics
  // ------------------------------------------------------------------
  private spawnManaWells(count: number): void {
    const active = this.wells.filter((w) => !w.collected).length;
    const toSpawn = Math.min(count, 5 - active);
    for (let n = 0; n < toSpawn; n++) {
      for (let tries = 0; tries < 40; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = 12 + Math.random() * (Math.min(this.level.islandHalfW, this.level.islandHalfD) - 12);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (!isPointOnIsland(this.level, x, z, 2.5)) continue;
        if (isPointNearRoad(this.level, x, z, 1.6)) continue;
        if (this.buildings.some((b) => Math.hypot(b.x - x, b.z - z) < BUILDING_DEFS[b.type].radius + 1.8)) continue;
        if (this.wells.some((w) => !w.collected && Math.hypot(w.x - x, w.z - z) < 6)) continue;
        const school = SCHOOLS[Math.floor(Math.random() * 4)];
        const mesh = createManaWellMesh(SCHOOL_META[school].color);
        mesh.position.set(x, getTerrainHeight(x, z), z);
        this.worldGroup.add(mesh);
        this.wells.push({ id: uid('well'), x, z, school, mesh, collected: false });
        break;
      }
    }
  }

  private updateLevelTwist(dt: number): void {
    const twist = this.level.twist.id;

    // Mana Wells — ride over to claim
    for (const w of this.wells) {
      if (w.collected) continue;
      const core = w.mesh.userData.core as THREE.Object3D | undefined;
      if (core) {
        core.rotation.y += dt * 1.6;
        core.position.y = 1.15 + Math.sin(this.elapsedTime * 2.2 + w.x) * 0.15;
      }
      if (!this.heroDead && Math.hypot(this.heroX - w.x, this.heroZ - w.z) < 2.0) {
        w.collected = true;
        this.worldGroup.remove(w.mesh);
        this.runes[w.school] += 1;
        this.resources.gold += 15;
        this.resourcesGathered += 15;
        this.wellsCollected += 1;
        this.spawnBurst(w.x, 1.6, w.z, SCHOOL_META[w.school].color, 22);
        this.spawnShockwaveRing(w.x, w.z, 3.2, SCHOOL_META[w.school].color);
        this.addWorldLabel(w.x, 2.8, w.z, `+1 ${SCHOOL_META[w.school].name} Rune`, SCHOOL_META[w.school].color);
        sound.socketRune();
      }
    }
    this.wells = this.wells.filter((w) => !w.collected);

    // Meteor Rain — telegraphed strikes during the night
    if (twist === 'meteor_rain' && this.phase === 'night') {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0) {
        this.meteorTimer = Math.max(3.2, 7.2 - this.night * 0.45) + Math.random() * 1.5;
        this.queueMeteor();
      }
    }
    for (const m of this.meteors) {
      m.timer -= dt;
      const frac = 1 - Math.max(0, m.timer / m.maxTimer);
      const fill = m.warn.userData.fill as THREE.Mesh | undefined;
      if (fill) {
        fill.scale.setScalar(Math.max(0.05, frac));
        (fill.material as THREE.MeshBasicMaterial).opacity = 0.15 + frac * 0.3;
      }
      const ring = m.warn.userData.ring as THREE.Mesh | undefined;
      if (ring) (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(this.elapsedTime * 14) * 0.3;
      const fallT = Math.max(0, Math.min(1, (0.75 - m.timer) / 0.75));
      m.rock.visible = m.timer < 0.75;
      const gy = getTerrainHeight(m.x, m.z);
      m.rock.position.set(m.x - 6 * (1 - fallT), gy + 24 * (1 - fallT), m.z - 6 * (1 - fallT));
      m.rock.rotation.x += dt * 6;
      if (m.timer <= 0) this.detonateMeteor(m);
    }
    this.meteors = this.meteors.filter((m) => m.timer > 0);
  }

  private queueMeteor(): void {
    let x = 0;
    let z = 0;
    const roll = Math.random();
    const targets = this.buildings.filter((b) => !b.destroyed && b.type !== 'castle');
    const foes = this.enemies.filter((e) => !e.dead && !e.isNeutral && isPointOnIsland(this.level, e.x, e.z, 1));
    if (roll < 0.45 && targets.length > 0) {
      const b = targets[Math.floor(Math.random() * targets.length)];
      x = b.x + (Math.random() - 0.5) * 3;
      z = b.z + (Math.random() - 0.5) * 3;
    } else if (roll < 0.8 && foes.length > 0) {
      const e = foes[Math.floor(Math.random() * foes.length)];
      x = e.x;
      z = e.z;
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 14;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    }
    if (!isPointOnIsland(this.level, x, z, 0.5)) return;
    const radius = 2.8;
    const warn = createMeteorWarningMesh(radius);
    warn.position.set(x, getTerrainHeight(x, z) + 0.08, z);
    this.worldGroup.add(warn);
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.75, 0),
      matte('#5a3a30', 0.9, 0, '#ff5a1f', 1.1)
    );
    rock.visible = false;
    this.worldGroup.add(rock);
    this.meteors.push({ x, z, timer: 2.6, maxTimer: 2.6, radius, warn, rock });
  }

  private detonateMeteor(m: MeteorStrike): void {
    this.worldGroup.remove(m.warn);
    this.worldGroup.remove(m.rock);
    const gy = getTerrainHeight(m.x, m.z);
    this.spawnBurst(m.x, gy + 0.8, m.z, '#ff7a2e', 26);
    this.spawnBurst(m.x, gy + 0.5, m.z, '#5a3a30', 10);
    this.spawnShockwaveRing(m.x, m.z, m.radius + 0.6, '#ff8a4a');
    this.shakeMag = Math.max(this.shakeMag, 0.42);
    sound.explosion(false);
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x - m.x, e.z - m.z) <= m.radius + e.radius) {
        this.damageEnemy(e, 160, null, 'engineering');
      }
    }
    for (const b of this.buildings) {
      if (b.destroyed) continue;
      if (Math.hypot(b.x - m.x, b.z - m.z) <= m.radius + BUILDING_DEFS[b.type].radius * 0.6) {
        this.damageBuilding(b, b.type === 'castle' ? 45 : 85);
      }
    }
    if (!this.heroDead && Math.hypot(this.heroX - m.x, this.heroZ - m.z) <= m.radius + 0.4) {
      this.damageHero(40);
    }
    this.checkBarrelBlastAt(m.x, m.z, m.radius);
  }

  private computeTwistStatus(): TwistStatus {
    const t = this.level.twist;
    let status = '';
    let detail = '';
    if (t.id === 'decrees') {
      const done = this.decreesDone.filter(Boolean).length;
      status = done >= GameEngine.DECREES.length ? 'All decrees fulfilled!' : `Decrees fulfilled ${done}/${GameEngine.DECREES.length}`;
      detail = 'Complete royal decrees for bonus supplies.';
    } else if (t.id === 'tithe') {
      status =
        this.phase === 'night' || this.phase === 'dusk'
          ? this.buildingsLostTonight === 0
            ? 'Tithe intact — lose nothing tonight'
            : `Tithe forfeited (${this.buildingsLostTonight} lost)`
          : 'Survive the night with no losses';
      detail = `Tithes earned: ${this.titheEarned}`;
    } else if (t.id === 'mana_wells') {
      const n = this.wells.filter((w) => !w.collected).length;
      status = n > 0 ? `${n} Mana Well${n === 1 ? '' : 's'} on the isle` : 'New wells surface at dawn';
      detail = `Claimed: ${this.wellsCollected} • ride over a well to claim it`;
    } else if (t.id === 'meteor_rain') {
      status =
        this.phase === 'night'
          ? `Next meteor in ~${Math.max(0, Math.ceil(this.meteorTimer))}s`
          : 'Skies calm until nightfall';
      detail = 'Steer clear of glowing red circles!';
    } else if (t.id === 'restless_dead') {
      status =
        this.phase === 'night' || this.phase === 'dusk'
          ? `Risen tonight: ${this.risenTonight} / ${Math.round(4 + this.night * 1.5)}`
          : 'The dead stir at nightfall';
      detail = `Total risen: ${this.risenCount} • Holy kills stay down`;
    } else if (t.id === 'mutations') {
      const names = Array.from(new Set(this.mutations)).map((id) => {
        const m = ENDLESS_MUTATIONS.find((x) => x.id === id);
        const c = this.mutations.filter((x) => x === id).length;
        return `${m?.name ?? id}${c > 1 ? ` ×${c}` : ''}`;
      });
      status = names.length > 0 ? names.join(', ') : 'No mutations yet';
      const next = Math.ceil((this.night + (this.phase === 'night' ? 1 : 0)) / 3) * 3 || 3;
      detail = `Next mutation on Night ${Math.max(3, next)}`;
    }
    return { id: t.id, name: t.name, color: t.color, status, detail };
  }

  // ------------------------------------------------------------------
  // Royal Decrees — guided objective chain (The Glade)
  // ------------------------------------------------------------------
  private static DECREES: DecreeDef[] = [
    {
      title: 'Build a Lumberyard near the forest',
      reward: '+30 Gold',
      check: (g) => g.countBuildings('lumberyard') > 0,
      grant: (g) => g.grant({ gold: 30 }),
    },
    {
      title: 'Socket a Rune into a Watchtower',
      reward: '+1 Holy Rune',
      check: (g) => g.runesSocketedCount() >= 1,
      grant: (g) => g.grantRune('holy'),
    },
    {
      title: 'Raise a new Watchtower',
      reward: '+35 Stone',
      check: (g) => g.towersBuiltCount() >= 1,
      grant: (g) => g.grant({ stone: 35 }),
    },
    {
      title: 'Survive the first Night',
      reward: '+40 Gold',
      check: (g) => g.currentNight() >= 2,
      grant: (g) => g.grant({ gold: 40 }),
    },
    {
      title: 'Choose a Dawn Draft at the circle',
      reward: '+1 Arcane Rune',
      check: (g) => g.draftsPicked >= 1,
      grant: (g) => g.grantRune('arcane'),
    },
    {
      title: 'Clear a demon camp in the wilds',
      reward: '+50 Gold',
      check: (g) => g.campsClearedCount() >= 1,
      grant: (g) => g.grant({ gold: 50 }),
    },
    {
      title: 'Upgrade any building',
      reward: '+40 Wood',
      check: (g) => g.upgradesDone >= 1,
      grant: (g) => g.grant({ wood: 40 }),
    },
    {
      title: 'Build a Swordsman Barracks',
      reward: '+1 Engineering Rune',
      check: (g) => g.countBuildings('barracks') > 0,
      grant: (g) => g.grantRune('engineering'),
    },
    {
      title: 'Fill all 3 rune sockets on one tower',
      reward: '+60 Gold',
      check: (g) => g.attunedTowers() >= 1,
      grant: (g) => g.grant({ gold: 60 }),
    },
  ];

  public countBuildings(type: BuildingType): number {
    return this.buildings.filter((b) => b.type === type && !b.destroyed).length;
  }
  public runesSocketedCount(): number {
    return this.runesSocketed;
  }
  public towersBuiltCount(): number {
    return this.towersBuilt;
  }
  public currentNight(): number {
    return this.night;
  }
  public campsClearedCount(): number {
    return this.campsCleared;
  }
  public attunedTowers(): number {
    return this.buildings.filter((b) => b.type === 'tower' && b.runes.length >= 3).length;
  }
  public grant(r: Partial<Resources>): void {
    this.resources.wood += r.wood ?? 0;
    this.resources.stone += r.stone ?? 0;
    this.resources.gold += r.gold ?? 0;
    this.resourcesGathered += (r.wood ?? 0) + (r.stone ?? 0) + (r.gold ?? 0);
    this.spawnFlyingResource(this.heroX, 1.6, this.heroZ, '#f7c948', 4);
  }
  public grantRune(school: MagicSchool): void {
    this.runes[school] += 1;
    this.spawnBurst(this.heroX, 1.8, this.heroZ, SCHOOL_META[school].color, 14);
  }

  private updateDecrees(): void {
    if (this.level.twist.id !== 'decrees') return;
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    GameEngine.DECREES.forEach((d, i) => {
      if (this.decreesDone[i] || !d.check(this)) return;
      this.decreesDone[i] = true;
      d.grant(this);
      sound.dawnFanfare();
      this.callbacks.onToast({
        id: uid('decree'),
        title: `Decree Fulfilled: ${d.title}`,
        subtitle: `Reward: ${d.reward}`,
        accent: '#ebd08a',
      });
    });
  }

  private computeObjective(): ObjectiveStatus | null {
    if (this.level.twist.id !== 'decrees') return null;
    const idx = GameEngine.DECREES.findIndex((_, i) => !this.decreesDone[i]);
    const d = GameEngine.DECREES[idx];
    if (!d) return null;
    return {
      index: this.decreesDone.filter(Boolean).length + 1,
      total: GameEngine.DECREES.length,
      title: d.title,
      reward: d.reward,
      progress: d.progress ? d.progress(this) : '',
    };
  }

  private buildMinimapSnapshot(): MinimapSnapshot {
    return {
      islandHalfW: this.level.islandHalfW,
      islandHalfD: this.level.islandHalfD,
      outline: this.minimapOutline,
      roads: this.minimapRoads,
      hero: { x: this.heroX, z: this.heroZ, rotY: this.heroRotY },
      buildings: this.buildings
        .filter((b) => !b.destroyed)
        .map((b) => ({
          x: b.x,
          z: b.z,
          type: b.type,
          color:
            b.type === 'tower' && b.runes.length > 0
              ? SCHOOL_META[b.runes[b.runes.length - 1]].color
              : undefined,
        })),
      enemies: this.enemies
        .filter((e) => !e.dead)
        .map((e) => ({
          x: e.x,
          z: e.z,
          isBoss: Boolean(ENEMY_SPECS[e.kind].isBoss),
          isNeutral: e.isNeutral,
        })),
      hazards: [
        ...this.meteors.map((m) => ({ x: m.x, z: m.z })),
        ...this.wells.filter((w) => !w.collected).map((w) => ({ x: w.x, z: w.z })),
      ],
      shrines: this.pickups
        .filter((p) => !p.collected)
        .map((p) => ({ x: p.x, z: p.z, school: p.school })),
      camps: this.chests
        .filter((c) => !c.opened)
        .map((c) => ({ x: c.x, z: c.z })),
      portals: this.island
        ? this.island.portalPositions.map((pt) => ({ x: pt.x, z: pt.z }))
        : [],
      trees: this.nodes
        .filter((n) => n.kind === 'wood' && !n.depleted)
        .map((n) => [n.x, n.z] as [number, number]),
      camYaw: this.camYaw,
    };
  }
}
