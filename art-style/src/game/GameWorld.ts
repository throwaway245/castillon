import * as THREE from 'three';
import {
  createEnemy,
  createFarm,
  createHouse,
  createKeep,
  createPortal,
  createRock,
  createTerrain,
  createTorch,
  createTower,
  createTree,
  createWall,
  createWizard,
  seededRandom,
} from './models';

export type BuildType = 'tower' | 'wall' | 'house' | 'farm';
export type RuneType = 'holy' | 'arcane' | 'necrotic' | 'engineering';
export type Phase = 'menu' | 'day' | 'night' | 'draft' | 'victory' | 'defeat' | 'paused';
type ResourceType = 'wood' | 'stone' | 'gold' | 'food';

export const BUILD_INFO: Record<BuildType, { name: string; description: string; wood: number; stone: number; food: number }> = {
  tower: { name: 'Watchtower', description: 'Fires at enemies in range.', wood: 42, stone: 24, food: 0 },
  wall: { name: 'Stone Wall', description: 'Strengthens the castle.', wood: 18, stone: 20, food: 0 },
  house: { name: 'Cottage', description: 'Grows your village and income.', wood: 32, stone: 8, food: 10 },
  farm: { name: 'Farm', description: 'Produces food each day.', wood: 26, stone: 4, food: 0 },
};

export const RUNE_INFO: Record<RuneType, { name: string; color: string; description: string }> = {
  holy: { name: 'Holy', color: '#e9cc74', description: '+10 damage against invaders' },
  arcane: { name: 'Arcane', color: '#82bfdc', description: '+1.3 attack range' },
  necrotic: { name: 'Necrotic', color: '#c08acf', description: '+8 damage and siphon gold' },
  engineering: { name: 'Engineering', color: '#d7a66d', description: 'Fires 25% faster' },
};

export interface GameSnapshot {
  phase: Phase;
  day: number;
  timeLeft: number;
  waveLeft: number;
  waveTotal: number;
  castleHp: number;
  castleMaxHp: number;
  gold: number;
  wood: number;
  stone: number;
  food: number;
  population: number;
  maxPopulation: number;
  runes: Record<RuneType, number>;
  selectedBuild: BuildType | null;
  selectedTower: { id: number; runes: RuneType[]; damage: number; range: number } | null;
  spellCooldown: number;
  healCooldown: number;
  player: { x: number; z: number };
  enemies: { x: number; z: number }[];
  towers: { x: number; z: number }[];
}

interface TowerEntry {
  id: number;
  group: THREE.Group;
  crystal: THREE.Mesh;
  runes: RuneType[];
  cooldown: number;
  baseDamage: number;
}

interface EnemyEntry {
  group: THREE.Group;
  healthBar: THREE.Group;
  redBar: THREE.Mesh;
  health: number;
  maxHealth: number;
  progress: number;
  speed: number;
  alive: boolean;
}

interface Projectile {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  target: EnemyEntry;
  progress: number;
  duration: number;
  damage: number;
  color: string;
  bonusGold: number;
}

interface ResourceNode {
  group: THREE.Group;
  type: ResourceType;
  cooldown: number;
}

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}

interface Floater {
  sprite: THREE.Sprite;
  life: number;
}

const initialSnapshot = (): GameSnapshot => ({
  phase: 'menu',
  day: 1,
  timeLeft: 85,
  waveLeft: 0,
  waveTotal: 0,
  castleHp: 180,
  castleMaxHp: 180,
  gold: 45,
  wood: 95,
  stone: 68,
  food: 64,
  population: 7,
  maxPopulation: 12,
  runes: { holy: 1, arcane: 1, necrotic: 1, engineering: 1 },
  selectedBuild: null,
  selectedTower: null,
  spellCooldown: 0,
  healCooldown: 0,
  player: { x: 1.2, z: 3.7 },
  enemies: [],
  towers: [],
});

export class GameWorld {
  private container: HTMLDivElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private ambient: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private state = initialSnapshot();
  private onSnapshot: (snapshot: GameSnapshot) => void;
  private onNotice: (message: string) => void;
  private clock = new THREE.Clock();
  private animationFrame = 0;
  private worldTime = 0;
  private hudTime = 0;
  private passiveTime = 0;
  private spawnTime = 0;
  private remainingSpawns = 0;
  private towerId = 1;
  private houses = 4;
  private farms = 1;
  private towerBonus = 0;
  private wizardAttack = 0;
  private route: THREE.CatmullRomCurve3;
  private keep: THREE.Group;
  private wizard: THREE.Group;
  private moveTarget: THREE.Vector3 | null = null;
  private hoverPoint: THREE.Vector3 | null = null;
  private ghost: THREE.Group | null = null;
  private towers: TowerEntry[] = [];
  private enemies: EnemyEntry[] = [];
  private projectiles: Projectile[] = [];
  private resources: ResourceNode[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private occupied: THREE.Vector3[] = [];
  private flags: THREE.Object3D[] = [];
  private flames: THREE.Mesh[] = [];
  private treeTops: THREE.Group[] = [];
  private keys = new Set<string>();
  private phaseBeforePause: 'day' | 'night' = 'day';

  constructor(container: HTMLDivElement, onSnapshot: (snapshot: GameSnapshot) => void, onNotice: (message: string) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.onNotice = onNotice;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#446f69');
    this.scene.fog = new THREE.Fog('#446f69', 32, 75);

    this.camera = new THREE.OrthographicCamera(-20, 20, 11.25, -11.25, 0.1, 150);
    this.camera.position.set(24, 28, 30);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.ambient = new THREE.HemisphereLight('#fff0cb', '#586d79', 1.45);
    this.scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight('#ffe0a5', 2.45);
    this.sun.position.set(-10, 20, 13);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -22;
    this.sun.shadow.camera.right = 22;
    this.sun.shadow.camera.top = 22;
    this.sun.shadow.camera.bottom = -22;
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 65;
    this.sun.shadow.bias = -0.0006;
    this.scene.add(this.sun);

    const terrain = createTerrain();
    this.scene.add(terrain.group);
    this.route = new THREE.CatmullRomCurve3(terrain.route);
    this.decorateWorld();

    const portal = createPortal();
    portal.position.set(-5.7, 0.06, -9.1);
    this.scene.add(portal);
    const portalGlow = new THREE.PointLight('#aa88d4', 0.9, 5, 2);
    portalGlow.position.set(-5.7, 1.4, -9.1);
    this.scene.add(portalGlow);

    this.keep = createKeep();
    this.keep.position.set(4.7, 0.06, 2.5);
    this.keep.userData.nodeType = 'keep';
    this.scene.add(this.keep);
    this.flags = this.keep.children.filter((item) => item.userData.flag);
    this.occupied.push(this.keep.position.clone());

    this.addTower(-4.1, -2.3, true);
    this.addTower(1.1, -2.2, true);

    this.wizard = createWizard();
    this.wizard.position.set(1.2, 0.07, 3.7);
    this.scene.add(this.wizard);

    this.addTorch(2.1, 3.65);
    this.addTorch(7.0, 3.8);
    this.addTorch(-1.9, 1.2);
    this.addTorch(-8.8, -3.8);

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.pointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.pointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.pointerLeave);
    this.renderer.domElement.addEventListener('contextmenu', this.contextMenu);
    this.emit();
    this.tick();
  }

  private decorateWorld() {
    const rng = seededRandom(90210);
    const treeColors = ['#9c9b6c', '#b1a16e', '#869675', '#798774', '#b49a67', '#777e6d', '#ada47c'];
    let addedTrees = 0;
    for (let i = 0; i < 230 && addedTrees < 100; i++) {
      const x = (rng() - 0.5) * 28.5;
      const z = (rng() - 0.5) * 18.5;
      const nearEdge = Math.abs(x) > 8.2 || Math.abs(z) > 6.1;
      if (!nearEdge || this.distanceToRoute(x, z) < 1.65) continue;
      if ((x - 4.7) ** 2 + (z - 2.5) ** 2 < 13) continue;
      const tree = createTree(rng() > 0.67 ? 'pine' : 'broad', treeColors[Math.floor(rng() * treeColors.length)], 0.72 + rng() * 0.58);
      tree.position.set(x, 0.04, z);
      tree.rotation.y = rng() * Math.PI * 2;
      tree.userData.nodeType = 'resource';
      tree.userData.resource = 'wood';
      this.scene.add(tree);
      this.resources.push({ group: tree, type: 'wood', cooldown: 0 });
      this.treeTops.push(tree);
      addedTrees++;
    }

    const fixedTrees: [number, number, string, number][] = [
      [-7.6, 4.5, '#b5a16b', 1.2], [-8.6, 5.4, '#869375', 1.1], [-7.1, 5.9, '#9b9369', 0.95],
      [9.8, -4.0, '#a48d60', 1.18], [10.8, -3.3, '#7f8d71', 1.05], [9.5, -5.8, '#b4a471', 0.94],
      [-11.5, -0.2, '#889878', 1.1], [-12.6, 1.0, '#a59a67', 1.02],
    ];
    fixedTrees.forEach(([x, z, color, size], i) => {
      const tree = createTree(i % 3 === 0 ? 'pine' : 'broad', color, size);
      tree.position.set(x, 0.04, z);
      tree.userData.nodeType = 'resource';
      tree.userData.resource = 'wood';
      this.resources.push({ group: tree, type: 'wood', cooldown: 0 });
      this.treeTops.push(tree);
      this.scene.add(tree);
    });

    for (let i = 0; i < 46; i++) {
      const x = (rng() - 0.5) * 28;
      const z = (rng() - 0.5) * 18;
      if (this.distanceToRoute(x, z) < 1.2 || Math.hypot(x - 4.7, z - 2.5) < 3) continue;
      const rock = createRock(0.32 + rng() * 0.48, i % 3 ? '#a39e89' : '#b2ad9a');
      rock.position.set(x, 0.04, z);
      rock.rotation.y = rng() * 6;
      rock.userData.nodeType = 'resource';
      rock.userData.resource = 'stone';
      this.resources.push({ group: rock, type: 'stone', cooldown: 0 });
      this.scene.add(rock);
    }

    const homes: [number, number, number, string][] = [
      [-5.2, 3.8, 0.85, '#bb6f52'], [-2.45, 4.7, 0.92, '#b7604c'], [0.15, 5.55, 0.85, '#c27a54'],
      [2.7, 6.05, 0.9, '#b65e4d'], [7.95, 5.35, 0.91, '#b9694e'], [9.18, 2.1, 0.79, '#bf7254'],
      [7.68, -1.48, 0.78, '#a95d49'], [-3.32, 2.1, 0.67, '#a9664f'],
    ];
    homes.forEach(([x, z, scale, color], i) => {
      const home = createHouse(color, scale);
      home.position.set(x, 0.06, z);
      home.rotation.y = i % 3 === 0 ? -0.22 : i % 3 === 1 ? 0.32 : 0;
      this.scene.add(home);
      this.occupied.push(home.position.clone());
    });

    const farm = createFarm();
    farm.position.set(-5.55, 0.06, 6.6);
    farm.rotation.y = -0.12;
    this.scene.add(farm);
    this.occupied.push(farm.position.clone());

    for (const x of [-0.25, 1.5, 3.25, 5.0]) {
      const wall = createWall();
      wall.position.set(x, 0.05, -3.7);
      this.scene.add(wall);
      this.occupied.push(wall.position.clone());
    }
    for (const z of [-2.85, -1.15, 0.55]) {
      const wall = createWall();
      wall.position.set(8.55, 0.05, z);
      wall.rotation.y = Math.PI / 2;
      this.scene.add(wall);
      this.occupied.push(wall.position.clone());
    }

    // A few smaller objects give the settlement its lived-in silhouette.
    for (const [x, z] of [[-0.8, 3.1], [6.1, -0.55], [-6.9, 1.0], [8.4, 3.7], [-2.2, 6.4]]) {
      const well = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.49, 0.47, 8), new THREE.MeshStandardMaterial({ color: '#a8a18b', flatShading: true, roughness: 1 }));
      base.position.y = 0.25;
      base.castShadow = true;
      well.add(base);
      const middle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 8), new THREE.MeshStandardMaterial({ color: '#525c60' }));
      middle.position.y = 0.51;
      well.add(middle);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.57, 0.55, 4), new THREE.MeshStandardMaterial({ color: '#b06b4e', flatShading: true }));
      roof.position.y = 1.15;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      well.add(roof);
      for (const sx of [-0.35, 0.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), new THREE.MeshStandardMaterial({ color: '#695b48' }));
        post.position.set(sx, 0.78, 0);
        well.add(post);
      }
      well.position.set(x, 0.04, z);
      well.scale.setScalar(0.8);
      this.scene.add(well);
    }

    const grassMat = new THREE.LineBasicMaterial({ color: '#6c7957', transparent: true, opacity: 0.55 });
    for (let i = 0; i < 260; i++) {
      const x = (rng() - 0.5) * 27.8;
      const z = (rng() - 0.5) * 18;
      if (this.distanceToRoute(x, z) < 0.9) continue;
      const points = [new THREE.Vector3(x - 0.07, 0.055, z), new THREE.Vector3(x, 0.055 + rng() * 0.08, z - 0.1), new THREE.Vector3(x + 0.07, 0.055, z + 0.02)];
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), grassMat));
    }

    for (const [x, z] of [[-10.4, 3.3], [10.7, -5.7], [-8.5, -7.2]]) {
      const crystalGroup = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.25 + i * 0.08, 0), new THREE.MeshStandardMaterial({ color: '#7bbca8', emissive: '#3c8c83', emissiveIntensity: 0.65, flatShading: true }));
        crystal.position.set((i - 1) * 0.37, 0.35 + i * 0.11, (i % 2) * 0.25);
        crystal.castShadow = true;
        crystalGroup.add(crystal);
      }
      crystalGroup.position.set(x, 0.06, z);
      crystalGroup.userData.nodeType = 'resource';
      crystalGroup.userData.resource = 'gold';
      this.resources.push({ group: crystalGroup, type: 'gold', cooldown: 0 });
      this.scene.add(crystalGroup);
    }
  }

  private addTorch(x: number, z: number) {
    const torch = createTorch();
    torch.group.position.set(x, 0.06, z);
    this.scene.add(torch.group);
    this.flames.push(torch.flame);
    const glow = new THREE.PointLight('#f19b51', 0.95, 5.3, 2);
    glow.position.set(x, 1.55, z);
    this.scene.add(glow);
  }

  private addTower(x: number, z: number, original = false) {
    const model = createTower(original ? '#99c4dd' : '#d8bd7e');
    model.group.position.set(x, 0.07, z);
    model.group.userData.nodeType = 'tower';
    model.group.userData.towerId = this.towerId;
    this.scene.add(model.group);
    this.towers.push({ id: this.towerId++, group: model.group, crystal: model.crystal, runes: [], cooldown: Math.random() * 0.6, baseDamage: 17 });
    this.occupied.push(model.group.position.clone());
  }

  private distanceToRoute(x: number, z: number) {
    const route = this.route;
    if (!route) return 10;
    let min = Infinity;
    for (let i = 0; i <= 36; i++) {
      const p = route.getPoint(i / 36);
      min = Math.min(min, Math.hypot(x - p.x, z - p.z));
    }
    return min;
  }

  private resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / h;
    const height = w < 700 ? 26 : 20.5;
    this.camera.left = (-height * aspect) / 2;
    this.camera.right = (height * aspect) / 2;
    this.camera.top = height / 2;
    this.camera.bottom = -height / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private setPointer(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const point = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, point) ? point : null;
  }

  private pointerMove = (event: PointerEvent) => {
    this.hoverPoint = this.setPointer(event);
    if (this.ghost && this.hoverPoint) {
      this.ghost.visible = true;
      this.ghost.position.set(this.hoverPoint.x, 0.08, this.hoverPoint.z);
      const valid = this.validPlacement(this.hoverPoint.x, this.hoverPoint.z);
      this.ghost.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (m instanceof THREE.MeshStandardMaterial) m.opacity = valid ? 0.47 : 0.29;
          });
        }
      });
    }
  };

  private pointerLeave = () => {
    if (this.ghost) this.ghost.visible = false;
  };

  private contextMenu = (event: MouseEvent) => {
    event.preventDefault();
    if (this.state.selectedBuild) this.selectBuild(null);
    else if (this.state.selectedTower) this.selectTower(null);
  };

  private pointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || !['day', 'night'].includes(this.state.phase)) return;
    const point = this.setPointer(event);
    if (!point) return;
    if (this.state.selectedBuild) {
      this.placeBuilding(this.state.selectedBuild, point);
      return;
    }
    const intersections = this.raycaster.intersectObjects(this.scene.children, true);
    for (const hit of intersections) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData.nodeType) obj = obj.parent;
      if (!obj) continue;
      if (obj.userData.nodeType === 'tower') {
        this.selectTower(obj.userData.towerId as number);
        return;
      }
      if (obj.userData.nodeType === 'resource' && this.state.phase === 'day') {
        this.gather(obj as THREE.Group);
        return;
      }
      if (obj.userData.nodeType === 'keep') {
        this.onNotice(`Castle health: ${Math.ceil(this.state.castleHp)} / ${this.state.castleMaxHp}`);
        return;
      }
    }
    this.selectTower(null);
    this.moveTarget = point.clone();
    this.moveTarget.y = 0.07;
    this.createRing(point.x, point.z, '#e6d9ad', 0.8);
  };

  private keyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    this.keys.add(key);
    if (event.repeat) return;
    if (key === 'escape') {
      if (this.state.selectedTower) this.selectTower(null);
      else if (this.state.selectedBuild) this.selectBuild(null);
      else this.togglePause();
    }
    if (this.state.phase === 'day' || this.state.phase === 'night') {
      if (key === '1') this.castSpell();
      if (key === '2') this.healCastle();
      if (key === 'b' && this.state.phase === 'day') this.selectBuild(this.state.selectedBuild ? null : 'tower');
      if (key === ' ' && this.state.phase === 'day') this.beginNight();
    }
  };

  private keyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.key.toLowerCase());
  };

  start() {
    if (this.state.phase !== 'menu') return;
    this.state.phase = 'day';
    this.onNotice('The first day begins. Gather resources and fortify your castle.');
    this.emit();
  }

  togglePause() {
    if (this.state.phase === 'day' || this.state.phase === 'night') {
      this.phaseBeforePause = this.state.phase;
      this.state.phase = 'paused';
      this.emit();
    } else if (this.state.phase === 'paused') {
      this.state.phase = this.phaseBeforePause;
      this.emit();
    }
  }

  selectBuild(type: BuildType | null) {
    if (this.state.phase !== 'day') return;
    this.state.selectedBuild = this.state.selectedBuild === type ? null : type;
    if (this.ghost) {
      this.scene.remove(this.ghost);
      this.ghost = null;
    }
    const selected = this.state.selectedBuild;
    if (selected) {
      const model = selected === 'tower' ? createTower().group : selected === 'wall' ? createWall() : selected === 'house' ? createHouse() : createFarm();
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          child.material = materials.map((m) => {
            const cloned = m.clone();
            cloned.transparent = true;
            cloned.opacity = 0.47;
            cloned.depthWrite = false;
            return cloned;
          });
          if ((child.material as THREE.Material[]).length === 1) child.material = (child.material as THREE.Material[])[0];
          child.castShadow = false;
        }
      });
      this.ghost = model;
      this.ghost.visible = false;
      this.scene.add(this.ghost);
      this.onNotice(`Place ${BUILD_INFO[selected].name.toLowerCase()} on open ground. Right click or Esc to cancel.`);
    }
    this.emit();
  }

  private validPlacement(x: number, z: number) {
    if (Math.abs(x) > 11.8 || Math.abs(z) > 7.55) return false;
    if (Math.hypot(x - 4.7, z - 2.5) < 3.2) return false;
    if (this.distanceToRoute(x, z) < 0.85) return false;
    if (this.occupied.some((p) => Math.hypot(p.x - x, p.z - z) < 1.85)) return false;
    return !this.resources.some((node) => Math.hypot(node.group.position.x - x, node.group.position.z - z) < 0.75);
  }

  private placeBuilding(type: BuildType, point: THREE.Vector3) {
    if (!this.validPlacement(point.x, point.z)) {
      this.onNotice('Choose a clear patch of land inside your realm.');
      return;
    }
    const cost = BUILD_INFO[type];
    if (this.state.wood < cost.wood || this.state.stone < cost.stone || this.state.food < cost.food) {
      this.onNotice(`Not enough resources for a ${cost.name.toLowerCase()}.`);
      return;
    }
    this.state.wood -= cost.wood;
    this.state.stone -= cost.stone;
    this.state.food -= cost.food;
    if (type === 'tower') this.addTower(point.x, point.z);
    if (type === 'wall') {
      const wall = createWall();
      wall.position.set(point.x, 0.07, point.z);
      wall.rotation.y = Math.PI * (Math.round(Math.random() * 2) / 2);
      this.scene.add(wall);
      this.state.castleMaxHp += 16;
      this.state.castleHp = Math.min(this.state.castleMaxHp, this.state.castleHp + 16);
    }
    if (type === 'house') {
      const house = createHouse(Math.random() > 0.5 ? '#bb6a51' : '#ad634e');
      house.position.set(point.x, 0.07, point.z);
      house.rotation.y = Math.random() * 0.6 - 0.3;
      this.scene.add(house);
      this.houses++;
      this.state.population += 2;
      this.state.maxPopulation += 2;
    }
    if (type === 'farm') {
      const farm = createFarm();
      farm.position.set(point.x, 0.07, point.z);
      farm.rotation.y = Math.random() * 0.4;
      this.scene.add(farm);
      this.farms++;
    }
    this.occupied.push(point.clone());
    this.createRing(point.x, point.z, '#f0d27b', 1.3);
    this.burst(point.x, point.z, '#e7d3a3', 9);
    this.floatText(cost.name, point.x, point.z, '#f6e9bd');
    this.onNotice(`${cost.name} built. Your kingdom grows stronger.`);
    this.selectBuild(null);
    this.emit();
  }

  private gather(group: THREE.Group) {
    const node = this.resources.find((r) => r.group === group);
    if (!node) return;
    if (node.cooldown > 0) {
      this.onNotice('This resource needs a little time to replenish.');
      return;
    }
    const amount = node.type === 'wood' ? 13 : node.type === 'stone' ? 9 : node.type === 'gold' ? 12 : 10;
    this.state[node.type] += amount;
    node.cooldown = 13;
    this.moveTarget = group.position.clone().add(new THREE.Vector3(0.6, 0, 0.5));
    this.moveTarget.y = 0.07;
    const color = node.type === 'wood' ? '#d5af70' : node.type === 'stone' ? '#d1d0be' : '#8cddba';
    this.burst(group.position.x, group.position.z, color, 6);
    this.floatText(`+${amount} ${node.type.toUpperCase()}`, group.position.x, group.position.z, color);
    this.emit();
  }

  selectTower(id: number | null) {
    const tower = this.towers.find((t) => t.id === id);
    this.state.selectedTower = tower ? this.towerInfo(tower) : null;
    this.emit();
  }

  private towerInfo(tower: TowerEntry) {
    return {
      id: tower.id,
      runes: [...tower.runes],
      damage: Math.round(tower.baseDamage + this.towerBonus + tower.runes.filter((r) => r === 'holy').length * 10 + tower.runes.filter((r) => r === 'necrotic').length * 8),
      range: 4.25 + tower.runes.filter((r) => r === 'arcane').length * 1.3,
    };
  }

  socketRune(type: RuneType) {
    const selected = this.state.selectedTower;
    if (!selected) return;
    const tower = this.towers.find((t) => t.id === selected.id);
    if (!tower || tower.runes.length >= 3 || this.state.runes[type] <= 0) return;
    this.state.runes[type]--;
    tower.runes.push(type);
    const mat = tower.crystal.material as THREE.MeshStandardMaterial;
    mat.color.set(RUNE_INFO[type].color);
    mat.emissive.set(RUNE_INFO[type].color);
    tower.crystal.scale.setScalar(1 + tower.runes.length * 0.12);
    this.state.selectedTower = this.towerInfo(tower);
    this.burst(tower.group.position.x, tower.group.position.z, RUNE_INFO[type].color, 13);
    this.floatText(`${RUNE_INFO[type].name} Rune`, tower.group.position.x, tower.group.position.z, RUNE_INFO[type].color);
    this.onNotice(`${RUNE_INFO[type].name} magic now flows through this tower.`);
    this.emit();
  }

  beginNight() {
    if (this.state.phase !== 'day') return;
    this.state.phase = 'night';
    this.state.selectedBuild = null;
    if (this.ghost) {
      this.scene.remove(this.ghost);
      this.ghost = null;
    }
    this.state.selectedTower = null;
    this.state.waveTotal = 9 + (this.state.day - 1) * 7;
    this.state.waveLeft = this.state.waveTotal;
    this.remainingSpawns = this.state.waveTotal;
    this.spawnTime = 0;
    this.remainingSpawns--;
    this.spawnEnemy();
    this.onNotice(`Night ${this.state.day}. The invaders are coming!`);
    this.emit();
  }

  private spawnEnemy() {
    const variant = this.remainingSpawns;
    const enemy = createEnemy(variant);
    const start = this.route.getPoint(0);
    enemy.position.set(start.x, 0.08, start.z + (Math.random() - 0.5) * 0.3);
    const healthBar = new THREE.Group();
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.14), new THREE.MeshBasicMaterial({ color: '#342c2b', depthTest: false }));
    const red = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.075), new THREE.MeshBasicMaterial({ color: '#d17879', depthTest: false }));
    red.position.z = 0.01;
    healthBar.add(dark, red);
    healthBar.position.y = 1.74;
    enemy.add(healthBar);
    this.scene.add(enemy);
    const hp = 43 + this.state.day * 15 + (this.state.day - 1) * this.state.day * 3;
    this.enemies.push({ group: enemy, healthBar, redBar: red, health: hp, maxHealth: hp, progress: 0, speed: 0.024 + Math.min(this.state.day, 8) * 0.0018, alive: true });
  }

  private shoot(from: THREE.Vector3, enemy: EnemyEntry, damage: number, color: string, duration = 0.47, bonusGold = 0) {
    const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mat);
    bolt.position.copy(from);
    this.scene.add(bolt);
    this.projectiles.push({ mesh: bolt, from: from.clone(), target: enemy, progress: 0, duration, damage, color, bonusGold });
  }

  private hurtEnemy(enemy: EnemyEntry, damage: number, color: string, bonusGold = 0) {
    if (!enemy.alive) return;
    enemy.health -= damage;
    enemy.redBar.scale.x = Math.max(0.01, enemy.health / enemy.maxHealth);
    enemy.redBar.position.x = -0.39 * (1 - enemy.redBar.scale.x);
    this.burst(enemy.group.position.x, enemy.group.position.z, color, 4);
    if (enemy.health <= 0) {
      enemy.alive = false;
      this.state.gold += 3 + bonusGold;
      this.state.waveLeft = Math.max(0, this.state.waveLeft - 1);
      this.floatText(`+${3 + bonusGold} GOLD`, enemy.group.position.x, enemy.group.position.z, '#e8c77e');
      this.scene.remove(enemy.group);
    }
  }

  castSpell() {
    if (this.state.phase !== 'night' || this.state.spellCooldown > 0) return;
    const inRange = this.enemies.filter((e) => e.alive).sort((a, b) => a.group.position.distanceTo(this.wizard.position) - b.group.position.distanceTo(this.wizard.position));
    if (!inRange.length) {
      this.onNotice('No enemies are close enough to strike.');
      return;
    }
    const target = inRange[0].group.position;
    this.state.spellCooldown = 13;
    this.createRing(target.x, target.z, '#9bdded', 2.5);
    this.burst(target.x, target.z, '#97d7e6', 20);
    this.enemies.forEach((enemy) => {
      if (enemy.alive && enemy.group.position.distanceTo(target) < 2.6) this.hurtEnemy(enemy, 46, '#96d8ec');
    });
    this.onNotice('Arcane burst!');
    this.emit();
  }

  healCastle() {
    if (!['day', 'night'].includes(this.state.phase) || this.state.healCooldown > 0) return;
    if (this.state.castleHp >= this.state.castleMaxHp) {
      this.onNotice('Your castle is already at full health.');
      return;
    }
    this.state.castleHp = Math.min(this.state.castleMaxHp, this.state.castleHp + 36);
    this.state.healCooldown = 28;
    this.createRing(4.7, 2.5, '#f3d893', 3.5);
    this.burst(4.7, 2.5, '#f2dc9b', 16);
    this.onNotice('The keep is mended by holy magic.');
    this.emit();
  }

  chooseDraft(choice: 'might' | 'harvest' | 'ward') {
    if (this.state.phase !== 'draft') return;
    if (choice === 'might') this.towerBonus += 8;
    if (choice === 'harvest') {
      this.state.wood += 50;
      this.state.stone += 28;
      this.state.food += 25;
    }
    if (choice === 'ward') {
      this.state.castleMaxHp += 35;
      this.state.castleHp = Math.min(this.state.castleMaxHp, this.state.castleHp + 65);
    }
    this.state.runes[['holy', 'arcane', 'necrotic', 'engineering'][(this.state.day - 1) % 4] as RuneType]++;
    this.state.phase = 'day';
    this.state.timeLeft = 85;
    this.onNotice(`Day ${this.state.day} begins. A fresh rune has been added to your inventory.`);
    this.emit();
  }

  continueEndless() {
    if (this.state.phase !== 'victory') return;
    this.state.phase = 'draft';
    this.emit();
  }

  private endWave() {
    this.enemies = this.enemies.filter((e) => e.alive);
    if (this.state.day === 3) {
      this.state.day++;
      this.state.phase = 'victory';
    } else {
      this.state.day++;
      this.state.phase = 'draft';
    }
    this.state.waveLeft = 0;
    this.state.gold += 20;
    this.state.food += this.farms * 13;
    this.emit();
  }

  private createRing(x: number, z: number, color: string, size: number) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(size * 0.89, size, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.11, z);
    this.scene.add(ring);
    this.particles.push({ mesh: ring, velocity: new THREE.Vector3(0, 0.01, 0), life: -0.65 });
  }

  private burst(x: number, z: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const piece = new THREE.Mesh(new THREE.OctahedronGeometry(0.045 + Math.random() * 0.07, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false }));
      piece.position.set(x + (Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 1.15, z + (Math.random() - 0.5) * 0.8);
      this.scene.add(piece);
      this.particles.push({ mesh: piece, velocity: new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 1.7, (Math.random() - 0.5) * 2.4), life: 0.7 + Math.random() * 0.5 });
    }
  }

  private floatText(text: string, x: number, z: number, color: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 104;
    const ctx = canvas.getContext('2d')!;
    ctx.font = 'bold 39px Georgia';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#3a3029';
    ctx.strokeText(text, 256, 67);
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 67);
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(3.6, 0.75, 1);
    sprite.position.set(x, 2.3, z);
    this.scene.add(sprite);
    this.floaters.push({ sprite, life: 1.4 });
  }

  private update(dt: number) {
    this.worldTime += dt;
    const active = this.state.phase === 'day' || this.state.phase === 'night';
    const night = this.state.phase === 'night';
    const targetSky = new THREE.Color(night ? '#292d4c' : '#446f69');
    (this.scene.background as THREE.Color).lerp(targetSky, Math.min(1, dt * 1.5));
    (this.scene.fog as THREE.Fog).color.lerp(targetSky, Math.min(1, dt * 1.5));
    this.ambient.intensity += ((night ? 0.72 : 1.45) - this.ambient.intensity) * Math.min(1, dt * 1.7);
    this.sun.intensity += ((night ? 0.68 : 2.45) - this.sun.intensity) * Math.min(1, dt * 1.7);
    this.sun.color.lerp(new THREE.Color(night ? '#9ca9e0' : '#ffe0a5'), Math.min(1, dt * 1.5));

    this.flags.forEach((flag, i) => { flag.rotation.y = -0.12 + Math.sin(this.worldTime * 2.1 + i) * 0.13; });
    this.flames.forEach((flame, i) => { flame.scale.y = 0.82 + Math.sin(this.worldTime * 8.5 + i * 2) * 0.19; });
    this.towers.forEach((tower, i) => { tower.crystal.rotation.y += dt * (0.8 + i * 0.1); tower.crystal.position.y = 2.68 + Math.sin(this.worldTime * 2.3 + i) * 0.055; });
    this.treeTops.forEach((tree, i) => { tree.rotation.z = Math.sin(this.worldTime * 0.65 + i * 1.5) * 0.008; });
    this.wizard.position.y = 0.07 + Math.sin(this.worldTime * 3.3) * 0.035;

    if (active) {
      this.state.spellCooldown = Math.max(0, this.state.spellCooldown - dt);
      this.state.healCooldown = Math.max(0, this.state.healCooldown - dt);
      this.resources.forEach((resource) => { resource.cooldown = Math.max(0, resource.cooldown - dt); });
      this.updateWizard(dt);

      if (this.state.phase === 'day') {
        this.state.timeLeft = Math.max(0, this.state.timeLeft - dt);
        this.passiveTime += dt;
        if (this.passiveTime >= 10) {
          this.passiveTime = 0;
          this.state.food += this.farms * 5;
          this.state.gold += Math.max(1, Math.floor(this.houses / 2));
          this.state.wood += 3;
        }
        if (this.state.timeLeft <= 0) this.beginNight();
      }

      if (this.state.phase === 'night') {
        this.spawnTime += dt;
        const spawnInterval = Math.max(0.72, 1.34 - (this.state.day - 1) * 0.26);
        while (this.remainingSpawns > 0 && this.spawnTime >= spawnInterval) {
          this.spawnTime -= spawnInterval;
          this.remainingSpawns--;
          this.spawnEnemy();
        }
        this.updateEnemies(dt);
        this.updateCombat(dt);
        if (this.remainingSpawns === 0 && this.enemies.every((e) => !e.alive) && this.state.phase === 'night') this.endWave();
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const bolt = this.projectiles[i];
      bolt.progress += dt / bolt.duration;
      const target = bolt.target.group.position.clone().add(new THREE.Vector3(0, 0.85, 0));
      bolt.mesh.position.lerpVectors(bolt.from, target, Math.min(bolt.progress, 1));
      bolt.mesh.position.y += Math.sin(Math.min(bolt.progress, 1) * Math.PI) * 0.55;
      bolt.mesh.rotation.y += dt * 8;
      if (bolt.progress >= 1) {
        if (bolt.target.alive) this.hurtEnemy(bolt.target, bolt.damage, bolt.color, bolt.bonusGold);
        this.scene.remove(bolt.mesh);
        bolt.mesh.geometry.dispose();
        (bolt.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      if (particle.life < 0) {
        particle.life += dt;
        particle.mesh.scale.multiplyScalar(1 + dt * 1.4);
        (particle.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, -particle.life / 0.65);
        if (particle.life >= 0) this.removeParticle(i);
      } else {
        particle.life -= dt;
        particle.velocity.y -= dt * 4;
        particle.mesh.position.addScaledVector(particle.velocity, dt);
        (particle.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, particle.life * 1.8);
        if (particle.life <= 0) this.removeParticle(i);
      }
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const floater = this.floaters[i];
      floater.life -= dt;
      floater.sprite.position.y += dt * 0.7;
      (floater.sprite.material as THREE.SpriteMaterial).opacity = Math.min(1, floater.life * 1.6);
      if (floater.life <= 0) {
        this.scene.remove(floater.sprite);
        (floater.sprite.material as THREE.SpriteMaterial).map?.dispose();
        (floater.sprite.material as THREE.SpriteMaterial).dispose();
        this.floaters.splice(i, 1);
      }
    }

    this.hudTime += dt;
  }

  private removeParticle(index: number) {
    const particle = this.particles[index];
    this.scene.remove(particle.mesh);
    particle.mesh.geometry.dispose();
    (particle.mesh.material as THREE.Material).dispose();
    this.particles.splice(index, 1);
  }

  private updateWizard(dt: number) {
    const direction = new THREE.Vector3();
    if (this.keys.has('w') || this.keys.has('arrowup')) direction.z -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) direction.z += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) direction.x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) direction.x += 1;
    if (direction.lengthSq() > 0) {
      direction.normalize();
      this.moveTarget = null;
      this.wizard.position.addScaledVector(direction, dt * 3.5);
      this.wizard.rotation.y = Math.atan2(direction.x, -direction.z);
    } else if (this.moveTarget) {
      const delta = this.moveTarget.clone().sub(this.wizard.position);
      delta.y = 0;
      if (delta.length() < 0.14) this.moveTarget = null;
      else {
        delta.normalize();
        this.wizard.position.addScaledVector(delta, dt * Math.min(3.4, Math.max(1.8, this.wizard.position.distanceTo(this.moveTarget))));
        this.wizard.rotation.y = Math.atan2(delta.x, -delta.z);
      }
    }
    this.wizard.position.x = THREE.MathUtils.clamp(this.wizard.position.x, -13, 13);
    this.wizard.position.z = THREE.MathUtils.clamp(this.wizard.position.z, -8.7, 8.7);
    this.state.player = { x: this.wizard.position.x, z: this.wizard.position.z };
  }

  private updateEnemies(dt: number) {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.progress += enemy.speed * dt;
      const pos = this.route.getPoint(Math.min(enemy.progress, 1));
      const next = this.route.getPoint(Math.min(enemy.progress + 0.008, 1));
      enemy.group.position.set(pos.x, 0.08 + Math.sin(this.worldTime * 9 + enemy.progress * 18) * 0.035, pos.z);
      enemy.group.rotation.y = Math.atan2(next.x - pos.x, -(next.z - pos.z));
      enemy.healthBar.quaternion.copy(this.camera.quaternion);
      if (enemy.progress >= 1) {
        enemy.alive = false;
        this.scene.remove(enemy.group);
        this.state.waveLeft = Math.max(0, this.state.waveLeft - 1);
        this.state.castleHp = Math.max(0, this.state.castleHp - 19);
        this.createRing(4.7, 2.5, '#d58276', 2.3);
        this.burst(4.7, 2.5, '#e8a076', 7);
        this.onNotice('The castle is under attack!');
        if (this.state.castleHp <= 0) {
          this.state.phase = 'defeat';
          this.emit();
        }
      }
    }
    if (this.enemies.length > 35) this.enemies = this.enemies.filter((e) => e.alive);
  }

  private updateCombat(dt: number) {
    for (const tower of this.towers) {
      tower.cooldown -= dt;
      if (tower.cooldown > 0) continue;
      const info = this.towerInfo(tower);
      const target = this.enemies.filter((e) => e.alive && e.group.position.distanceTo(tower.group.position) < info.range).sort((a, b) => b.progress - a.progress)[0];
      if (!target) continue;
      const lastRune = tower.runes[tower.runes.length - 1];
      this.shoot(tower.group.position.clone().add(new THREE.Vector3(0, 2.62, 0)), target, info.damage, lastRune ? RUNE_INFO[lastRune].color : '#a9d3ed', 0.47, tower.runes.filter((r) => r === 'necrotic').length * 2);
      tower.cooldown = tower.runes.includes('engineering') ? 1.1 : 1.5;
    }
    this.wizardAttack -= dt;
    if (this.wizardAttack <= 0) {
      const nearby = this.enemies.filter((e) => e.alive && e.group.position.distanceTo(this.wizard.position) < 3.3).sort((a, b) => a.group.position.distanceTo(this.wizard.position) - b.group.position.distanceTo(this.wizard.position))[0];
      if (nearby) {
        this.shoot(this.wizard.position.clone().add(new THREE.Vector3(0, 1.8, 0)), nearby, 14, '#9fd9ed', 0.3);
        this.wizardAttack = 1.2;
      }
    }
  }

  private emit() {
    this.state.enemies = this.enemies.filter((e) => e.alive).map((e) => ({ x: e.group.position.x, z: e.group.position.z }));
    this.state.towers = this.towers.map((t) => ({ x: t.group.position.x, z: t.group.position.z }));
    this.onSnapshot({
      ...this.state,
      runes: { ...this.state.runes },
      player: { ...this.state.player },
      enemies: [...this.state.enemies],
      towers: [...this.state.towers],
      selectedTower: this.state.selectedTower ? { ...this.state.selectedTower, runes: [...this.state.selectedTower.runes] } : null,
    });
  }

  private tick = () => {
    const elapsed = Math.min(this.clock.getDelta(), 1.5);
    const steps = Math.max(1, Math.ceil(elapsed / 0.06));
    for (let i = 0; i < steps; i++) this.update(elapsed / steps);
    if (this.hudTime > 0.15) {
      this.hudTime = 0;
      this.emit();
    }
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.tick);
  };

  destroy() {
    cancelAnimationFrame(this.animationFrame);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.keyDown);
    window.removeEventListener('keyup', this.keyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.pointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.pointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.pointerLeave);
    this.renderer.domElement.removeEventListener('contextmenu', this.contextMenu);
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => mat?.dispose());
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}