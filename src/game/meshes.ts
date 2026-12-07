import * as THREE from 'three';
import {
  CLOAKS,
  ENEMY_SPECS,
  HATS,
  MOUNTS,
  SCHOOL_META,
  WANDS,
} from './data';
import type {
  BuildingType,
  EnemyKind,
  LevelDef,
  MagicSchool,
  TowerRecipe,
  WizardLoadout,
} from './types';

// ------------------------------------------------------------------
// Storybook Hand-Inked Gouache Palette & Material Utilities
// (Directly honoring /art-style's flat-shaded watercolor + sepia ink)
// ------------------------------------------------------------------
const INK_COLOR = 0x39342f;
const edgeMatCache = new Map<string, THREE.LineBasicMaterial>();

function getInkMaterial(opacity = 0.55, color: number = INK_COLOR): THREE.LineBasicMaterial {
  const key = `${color}_${opacity.toFixed(2)}`;
  let mat = edgeMatCache.get(key);
  if (!mat) {
    mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
    });
    edgeMatCache.set(key, mat);
  }
  return mat;
}

export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function matte(
  color: THREE.ColorRepresentation,
  roughness = 0.96,
  metalness = 0.0,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: Math.max(0.84, roughness),
    metalness: Math.min(0.12, metalness),
    flatShading: true,
    ...(emissive ? { emissive, emissiveIntensity } : {}),
  });
}

export function glossy(
  color: THREE.ColorRepresentation,
  roughness = 0.52,
  metalness = 0.18,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    ...(emissive ? { emissive, emissiveIntensity } : {}),
  });
}

function outlined(mesh: THREE.Mesh, opacity = 0.55, threshold = 27): THREE.Mesh {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold),
    getInkMaterial(opacity)
  );
  mesh.add(edges);
  return mesh;
}

function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  x = 0,
  y = 0,
  z = 0,
  edge = true,
  edgeOpacity = 0.55,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    geometry,
    matte(color, 0.96, 0, emissive, emissiveIntensity)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edge) outlined(mesh, edgeOpacity);
  parent.add(mesh);
  return mesh;
}

function boxPart(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  color: THREE.ColorRepresentation,
  x: number,
  y: number,
  z: number,
  edge = true,
  edgeOpacity = 0.55
): THREE.Mesh {
  return addPart(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, edge, edgeOpacity);
}

function cylPart(
  parent: THREE.Object3D,
  top: number,
  bottom: number,
  height: number,
  sides: number,
  color: THREE.ColorRepresentation,
  x: number,
  y: number,
  z: number,
  edge = true,
  edgeOpacity = 0.55
): THREE.Mesh {
  return addPart(
    parent,
    new THREE.CylinderGeometry(top, bottom, height, sides),
    color,
    x,
    y,
    z,
    edge,
    edgeOpacity
  );
}

// /art-style's iconic 3-tone shaded gabled roof, implemented with vertexColors on a
// single MeshStandardMaterial for 1 draw call & clean preview ghost overrides!
function gableRoof(
  parent: THREE.Object3D,
  width: number,
  depth: number,
  base: number,
  height: number,
  color: THREE.ColorRepresentation,
  overhangX = 0.14,
  overhangZ = 0.15
): THREE.Mesh {
  const w = width / 2 + overhangX;
  const d = depth / 2 + overhangZ;
  const peak = base + height;
  const positions = new Float32Array([
    // Left slope (lit)
    -w, base, -d, 0, peak, -d, 0, peak, d,
    -w, base, -d, 0, peak, d, -w, base, d,
    // Right slope (shaded)
    0, peak, -d, w, base, -d, w, base, d,
    0, peak, -d, w, base, d, 0, peak, d,
    // Back & front gables
    -w, base, -d, w, base, -d, 0, peak, -d,
    -w, base, d, 0, peak, d, w, base, d,
  ]);
  const c0 = new THREE.Color(color);
  const c1 = new THREE.Color(color).multiplyScalar(0.82);
  const c2 = new THREE.Color(color).multiplyScalar(0.75);
  const colors = new Float32Array(18 * 3);
  for (let i = 0; i < 18; i++) {
    const c = i < 6 ? c0 : i < 12 ? c1 : c2;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
    roughness: 0.98,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  outlined(mesh, 0.65, 22);
  parent.add(mesh);
  return mesh;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// ------------------------------------------------------------------
// Island Geometry & Terrain Math (Preserved from /base for movement!)
// ------------------------------------------------------------------
export function getIslandRadiusAtAngle(
  level: LevelDef,
  angle: number
): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const a = level.islandHalfW;
  const b = level.islandHalfD;
  const base = (a * b) / Math.sqrt((b * cos) ** 2 + (a * sin) ** 2);
  const wave =
    Math.sin(angle * 3 + level.index * 1.4) * 1.15 +
    Math.cos(angle * 5 - level.index * 0.9) * 0.72;
  let laneBulge = 0;
  for (const la of level.laneAngles) {
    const diff = Math.abs(Math.atan2(Math.sin(angle - la), Math.cos(angle - la)));
    if (diff < 0.34) {
      laneBulge = Math.max(laneBulge, (1 - diff / 0.34) * 1.5);
    }
  }
  return base + wave + laneBulge;
}

export function isPointOnIsland(
  level: LevelDef,
  x: number,
  z: number,
  margin = 1.6
): boolean {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(z, x);
  const maxR = getIslandRadiusAtAngle(level, ang) - margin;
  return r <= maxR;
}

export function isPointNearRoad(
  level: LevelDef,
  x: number,
  z: number,
  width = 2.35
): boolean {
  const r = Math.hypot(x, z);
  if (r < 3.5) return false;
  for (const la of level.laneAngles) {
    const dx = Math.cos(la);
    const dz = Math.sin(la);
    const proj = x * dx + z * dz;
    if (proj < 2.2) continue;
    const edgeFade =
      proj > 20
        ? Math.max(0, 1 - (proj - 20) / 7)
        : proj < 5
          ? Math.max(0, (proj - 2.5) / 2.5)
          : 1;
    const sway = Math.sin(proj * 0.22 + la * 2.0) * 1.25 * edgeFade;
    const signedPerp = -x * dz + z * dx - sway;
    if (Math.abs(signedPerp) < width) return true;
  }
  return false;
}

export function getRoadCenterPoint(
  laneAngle: number,
  dist: number
): { x: number; z: number } {
  const dx = Math.cos(laneAngle);
  const dz = Math.sin(laneAngle);
  const px = -dz;
  const pz = dx;
  const edgeFade =
    dist > 20
      ? Math.max(0, 1 - (dist - 20) / 7)
      : dist < 5
        ? Math.max(0, (dist - 2.5) / 2.5)
        : 1;
  const sway = Math.sin(dist * 0.22 + laneAngle * 2.0) * 1.25 * edgeFade;
  return {
    x: dx * dist + px * sway,
    z: dz * dist + pz * sway,
  };
}

export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r <= 5.2) return 0.34;
  if (r < 8.0) {
    const t = (r - 5.2) / 2.8;
    const smooth = t * t * (3 - 2 * t);
    return 0.34 * (1 - smooth);
  }
  return 0;
}

// ------------------------------------------------------------------
// Sky Dome Gradient Shader (Blends seamlessly into watercolor sea!)
// ------------------------------------------------------------------
export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  topColor: THREE.Color;
  horizonColor: THREE.Color;
}

export function createSkyDome(): SkyDomeHandle {
  const topColor = new THREE.Color('#3b645f');
  const horizonColor = new THREE.Color('#446f69');
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: topColor },
      uHorizon: { value: horizonColor },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = pow(clamp(h * 1.2 + 0.08, 0.0, 1.0), 0.78);
        vec3 col = mix(uHorizon, uTop, t);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(210, 20, 14), mat);
  return { mesh, topColor, horizonColor };
}

// ------------------------------------------------------------------
// Hand-Painted Watercolor Meadow Canvas Texture (from /art-style!)
// ------------------------------------------------------------------
function createWatercolorGroundTexture(palette: LevelDef['palette'], seed: number): THREE.CanvasTexture {
  const rng = seededRandom(seed);
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette.grassA;
  ctx.fillRect(0, 0, w, h);

  const washA = new THREE.Color(palette.grassC);
  const washB = new THREE.Color(palette.grassB);
  const washLight = new THREE.Color(palette.grassB).lerp(new THREE.Color('#f4dca4'), 0.35);
  const strokeDark = new THREE.Color(palette.grassC).multiplyScalar(0.68);
  const strokeLight = new THREE.Color(palette.grassB).lerp(new THREE.Color('#f9e3ac'), 0.48);

  const rgba = (c: THREE.Color, a: number) =>
    `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${a})`;

  // Soft painterly gouache washes
  for (let i = 0; i < 320; i++) {
    const col = i % 3 === 0 ? washA : i % 3 === 1 ? washLight : washB;
    ctx.fillStyle = rgba(col, i % 3 === 0 ? 0.085 : 0.075);
    ctx.beginPath();
    ctx.ellipse(
      rng() * w,
      rng() * h,
      14 + rng() * 82,
      8 + rng() * 44,
      rng() * Math.PI * 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Subtle sunlit warmth across the central town square
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, w * 0.36);
  grad.addColorStop(0, rgba(washLight, 0.16));
  grad.addColorStop(0.6, rgba(washB, 0.04));
  grad.addColorStop(1, rgba(washA, 0.12));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Hand-brushed grass ink ticks (just like /art-style!)
  for (let i = 0; i < 4200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.strokeStyle = rng() > 0.48 ? rgba(strokeDark, 0.22) : rgba(strokeLight, 0.28);
    ctx.lineWidth = 0.65 + rng() * 1.05;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 6, y - 2.5 - rng() * 7);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ------------------------------------------------------------------
// Storybook Town Props: Wishing Well, Torch Brazier, Monolithic Portal
// ------------------------------------------------------------------
export function createWishingWellMesh(): THREE.Group {
  const well = new THREE.Group();
  cylPart(well, 0.52, 0.58, 0.54, 8, '#a8a18b', 0, 0.27, 0, true, 0.5);
  cylPart(well, 0.58, 0.55, 0.12, 8, '#c2baa0', 0, 0.56, 0, true, 0.5);
  cylPart(well, 0.38, 0.38, 0.06, 8, '#4a6063', 0, 0.57, 0, false);
  const roof = cylPart(well, 0, 0.72, 0.62, 4, '#b36b4e', 0, 1.38, 0, true, 0.6);
  roof.rotation.y = Math.PI / 4;
  for (const sx of [-0.42, 0.42]) {
    boxPart(well, 0.09, 0.78, 0.09, '#695b48', sx, 0.88, 0, false);
  }
  boxPart(well, 0.88, 0.06, 0.06, '#584b3b', 0, 0.96, 0, false);
  return well;
}

export function createTorchProp(): {
  group: THREE.Group;
  flameMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  cylPart(group, 0.055, 0.075, 1.18, 5, '#584d40', 0, 0.59, 0, false);
  cylPart(group, 0.22, 0.14, 0.19, 7, '#4f453a', 0, 1.15, 0, true, 0.45);
  const flameMat = new THREE.MeshStandardMaterial({
    color: '#f6bd66',
    emissive: '#eb863e',
    emissiveIntensity: 0.95,
    flatShading: true,
    roughness: 0.4,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 6), flameMat);
  flame.position.set(0, 1.48, 0);
  group.add(flame);
  const light = new THREE.PointLight('#f19b51', 0.45, 9.5, 1.8);
  light.position.set(0, 1.85, 0);
  group.add(light);
  return { group, flameMat, light };
}

function createMonolithPortal(
  portalGlows: THREE.MeshStandardMaterial[],
  isLava?: boolean
): THREE.Group {
  const group = new THREE.Group();
  const baseCol = isLava ? '#574c52' : '#696068';
  const pillarCol = isLava ? '#524950' : '#66616b';
  const capCol = isLava ? '#75666e' : '#827886';
  const lintelCol = isLava ? '#6c5f66' : '#79717b';
  const gemCol = isLava ? '#e39464' : '#a895c8';
  const gemEmissive = isLava ? '#b85328' : '#7158a2';
  const doorCol = isLava ? '#a64d36' : '#6f5b8c';

  boxPart(group, 3.35, 0.36, 1.32, baseCol, 0, 0.18, 0, true, 0.62);
  for (const x of [-1.08, 1.08]) {
    boxPart(group, 0.72, 2.38, 0.98, pillarCol, x, 1.38, 0, true, 0.62);
    boxPart(group, 0.88, 0.42, 1.12, capCol, x, 2.68, 0, true, 0.62);
    const gemMat = new THREE.MeshStandardMaterial({
      color: gemCol,
      emissive: gemEmissive,
      emissiveIntensity: 0.9,
      flatShading: true,
      roughness: 0.45,
    });
    portalGlows.push(gemMat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.31, 0), gemMat);
    gem.position.set(x, 3.22, 0);
    gem.castShadow = true;
    outlined(gem, 0.42);
    group.add(gem);
  }
  boxPart(group, 2.55, 0.56, 1.15, lintelCol, 0, 2.8, 0, true, 0.62);
  boxPart(group, 1.15, 0.28, 1.22, capCol, 0, 3.16, 0, true, 0.58);

  const doorMat = new THREE.MeshStandardMaterial({
    color: doorCol,
    emissive: gemEmissive,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.5,
  });
  portalGlows.push(doorMat);
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 2.15), doorMat);
  doorway.position.set(0, 1.44, 0.04);
  group.add(doorway);

  const glow = new THREE.PointLight(gemCol, 1.25, 9, 1.8);
  glow.position.set(0, 1.9, 0.6);
  group.add(glow);

  return group;
}

// ------------------------------------------------------------------
// Inked Watercolor Diorama Island, Cliffs, Ribbon Roads & Bridges
// ------------------------------------------------------------------
export interface IslandHandle {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterBaseY: Float32Array;
  foamRings: THREE.Mesh[];
  portalGlows: THREE.MeshStandardMaterial[];
  lanternGlows: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  portalPositions: THREE.Vector3[];
  bannerMeshes: THREE.Mesh[];
  clouds: THREE.Group[];
  laneBeads: THREE.Mesh[][];
}

export function createIslandDiorama(level: LevelDef): IslandHandle {
  const p = level.palette;
  const rng = seededRandom(29816 + level.index * 997);
  const group = new THREE.Group();
  const portalGlows: THREE.MeshStandardMaterial[] = [];
  const lanternGlows: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const portalPositions: THREE.Vector3[] = [];
  const foamRings: THREE.Mesh[] = [];
  const bannerMeshes: THREE.Mesh[] = [];
  const clouds: THREE.Group[] = [];
  const laneBeads: THREE.Mesh[][] = [];

  // 1. Painterly Watercolor Sea (gentle animated wave vertices + ripple washes)
  const waterGeo = new THREE.PlaneGeometry(260, 260, 26, 26);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
  const waterBaseY = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) {
    waterBaseY[i] = -3.65;
    wPos.setY(i, -3.65);
  }
  const waterMat = new THREE.MeshStandardMaterial({
    color: p.waterColor,
    flatShading: true,
    roughness: 0.96,
    metalness: 0,
    ...(p.waterEmissive
      ? { emissive: p.waterEmissive, emissiveIntensity: p.isLava ? 0.36 : 0.14 }
      : {}),
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Soft watercolor sea ripple patches directly modeled after /art-style!
  const patchDark = new THREE.Color(p.waterDeep);
  const patchLight = new THREE.Color(p.waterColor).lerp(
    new THREE.Color(p.isLava ? '#e6975c' : '#6c9186'),
    0.34
  );
  const patchMatDark = new THREE.MeshBasicMaterial({
    color: patchDark,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const patchMatLight = new THREE.MeshBasicMaterial({
    color: patchLight,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < 95; i++) {
    const px = (rng() - 0.5) * 145;
    const pz = (rng() - 0.5) * 135;
    if (Math.hypot(px, pz) < level.islandHalfD * 0.78) continue;
    const rad = 2.6 + rng() * 6.8;
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(rad, 8),
      i % 2 === 0 ? patchMatDark : patchMatLight
    );
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = rng() * Math.PI;
    patch.position.set(px, -3.32 + (i % 5) * 0.008, pz);
    patch.scale.set(1.0, 0.42 + rng() * 0.65, 1.0);
    group.add(patch);
  }

  // 2. Polygonal Island Top with Hand-Painted Watercolor Canvas Texture
  const segs = 32;
  const rings = 7;
  const edgePts: [number, number][] = [];
  for (let s = 0; s < segs; s++) {
    const ang = (s / segs) * Math.PI * 2;
    const r = getIslandRadiusAtAngle(level, ang);
    edgePts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }

  const maxSpan = Math.max(level.islandHalfW, level.islandHalfD) * 1.15;
  const topPos: number[] = [];
  const topUvs: number[] = [];
  const topIdx: number[] = [];

  // Center vertex
  topPos.push(0, getTerrainHeight(0, 0), 0);
  topUvs.push(0.5, 0.5);

  const ringFracs = [0.18, 0.28, 0.38, 0.55, 0.72, 0.87, 1.0];
  for (let ri = 0; ri < rings; ri++) {
    const frac = ringFracs[ri];
    for (let s = 0; s < segs; s++) {
      const [ex, ez] = edgePts[s];
      const x = ex * frac;
      const z = ez * frac;
      const y = getTerrainHeight(x, z);
      topPos.push(x, y, z);
      topUvs.push(x / (maxSpan * 2) + 0.5, z / (maxSpan * 2) + 0.5);
    }
  }

  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    topIdx.push(0, 1 + next, 1 + s);
  }
  for (let ri = 0; ri < rings - 1; ri++) {
    const a0 = 1 + ri * segs;
    const b0 = 1 + (ri + 1) * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      topIdx.push(a0 + s, a0 + next, b0 + s);
      topIdx.push(a0 + next, b0 + next, b0 + s);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
  topGeo.setIndex(topIdx);
  topGeo.computeVertexNormals();

  const groundTex = createWatercolorGroundTexture(p, 29816 + level.index * 413);
  const topMesh = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.99,
      metalness: 0,
      side: THREE.DoubleSide,
    })
  );
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // Subtle inked central Keep terrace ring contour
  const terracePts: THREE.Vector3[] = [];
  for (let s = 0; s <= 16; s++) {
    const ang = (s / 16) * Math.PI * 2;
    terracePts.push(new THREE.Vector3(Math.cos(ang) * 5.25, 0.365, Math.sin(ang) * 5.25));
  }
  group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(terracePts),
      getInkMaterial(0.32, 0x5c5245)
    )
  );

  // Warm parchment-sandstone courtyard disc on the central terrace
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(5.15, 16),
    new THREE.MeshStandardMaterial({
      color: p.pathColor,
      transparent: true,
      opacity: 0.56,
      roughness: 1,
      depthWrite: false,
    })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.355;
  plaza.receiveShadow = true;
  group.add(plaza);

  // 3. Faceted Slate-Plum Polygonal Cliff Rim with Crisp Sepia Ink Outlines!
  const cliffCols = [p.cliffBot, p.cliffMid, p.cliffTop];
  const cliffMats = cliffCols.map(
    (col) =>
      new THREE.MeshStandardMaterial({
        color: col,
        side: THREE.DoubleSide,
        flatShading: true,
        roughness: 0.98,
        metalness: 0,
      })
  );

  for (let s = 0; s < segs; s++) {
    const [x1, z1] = edgePts[s];
    const [x2, z2] = edgePts[(s + 1) % segs];
    const midDrop = -2.35 - (s % 3) * 0.25;
    const botDrop = -4.35;
    const flare = 1.035 + (s % 2) * 0.015;

    // Upper crisp vertical cliff facet (outward-facing normal, like /art-style!)
    const upperGeo = new THREE.BufferGeometry();
    upperGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          x1, 0.01, z1, x2, 0.01, z2, x1 * 1.01, midDrop, z1 * 1.01,
          x2, 0.01, z2, x2 * 1.01, midDrop, z2 * 1.01, x1 * 1.01, midDrop, z1 * 1.01,
        ],
        3
      )
    );
    upperGeo.computeVertexNormals();
    const upperMesh = new THREE.Mesh(upperGeo, cliffMats[s % 3]);
    upperMesh.receiveShadow = true;
    outlined(upperMesh, 0.58, 18);
    group.add(upperMesh);

    // Lower submerged rock base ledge (outward-facing normal)
    const lowerGeo = new THREE.BufferGeometry();
    lowerGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [
          x1 * 1.01, midDrop, z1 * 1.01, x2 * 1.01, midDrop, z2 * 1.01, x1 * flare, botDrop, z1 * flare,
          x2 * 1.01, midDrop, z2 * 1.01, x2 * flare, botDrop, z2 * flare, x1 * flare, botDrop, z1 * flare,
        ],
        3
      )
    );
    lowerGeo.computeVertexNormals();
    const lowerMesh = new THREE.Mesh(lowerGeo, cliffMats[(s + 1) % 3]);
    outlined(lowerMesh, 0.45, 22);
    group.add(lowerMesh);
  }

  // Crisp top island edge contour line (signature /art-style detail!)
  const borderPts = edgePts.map(([x, z]) => new THREE.Vector3(x, 0.04, z));
  borderPts.push(borderPts[0].clone());
  group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(borderPts),
      new THREE.LineBasicMaterial({ color: '#4d4642', transparent: true, opacity: 0.85 })
    )
  );

  // Soft shoreline watercolor foam ring around the island base
  const foamVerts: number[] = [];
  const foamIdx: number[] = [];
  for (let s = 0; s <= segs; s++) {
    const [ex, ez] = edgePts[s % segs];
    foamVerts.push(ex * 1.02, -3.28, ez * 1.02);
    foamVerts.push(ex * 1.08, -3.28, ez * 1.08);
    if (s < segs) {
      foamIdx.push(s * 2, s * 2 + 1, s * 2 + 2, s * 2 + 1, s * 2 + 3, s * 2 + 2);
    }
  }
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(foamVerts, 3));
  foamGeo.setIndex(foamIdx);
  const foamMesh = new THREE.Mesh(
    foamGeo,
    new THREE.MeshBasicMaterial({
      color: p.isLava ? '#f2a463' : '#b4cfc2',
      transparent: true,
      opacity: p.isLava ? 0.36 : 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(foamMesh);
  foamRings.push(foamMesh);

  // 4. Small decorative neighboring sea rocks / islets in the watercolor ocean
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.42;
    const tooCloseToLane = level.laneAngles.some(
      (la) => Math.abs(Math.atan2(Math.sin(ang - la), Math.cos(ang - la))) < 0.38
    );
    if (tooCloseToLane) continue;
    const dist = getIslandRadiusAtAngle(level, ang) + 7.5 + (i % 3) * 4.5;
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const islet = new THREE.Group();
    const rock = addPart(
      islet,
      new THREE.DodecahedronGeometry(1.6 + (i % 3) * 0.7, 0),
      i % 2 === 0 ? p.cliffMid : p.cliffTop,
      0,
      -3.05,
      0,
      true,
      0.52
    );
    rock.scale.set(1.4, 0.72, 1.15);
    rock.rotation.y = i * 1.2;
    if (i % 2 === 0) {
      const cap = addPart(
        islet,
        new THREE.CylinderGeometry(1.15, 1.45, 0.3, 6),
        p.grassA,
        0,
        -2.25,
        0,
        true,
        0.4
      );
      cap.rotation.y = i;
    }
    islet.position.set(rx, 0, rz);
    group.add(islet);
  }

  // 5. Winding Dusty-Parchment Ribbon Roads (from /art-style!) + Bridges + Portals
  const roadMat = new THREE.MeshStandardMaterial({
    color: p.pathColor,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    roughness: 1,
    metalness: 0,
    depthWrite: false,
  });
  const roadEdgeMat = new THREE.MeshBasicMaterial({
    color: '#826c58',
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Inner town square promenade loop (connects Keep cottages & gates visually!)
  const loopSamples = 48;
  const loopVerts: number[] = [];
  const loopBorder: number[] = [];
  const loopIdx: number[] = [];
  const loopR = 9.0;
  for (let i = 0; i <= loopSamples; i++) {
    const a = (i / loopSamples) * Math.PI * 2;
    const wobble = Math.sin(a * 4) * 0.25;
    const rIn = loopR - 0.72 + wobble;
    const rOut = loopR + 0.72 + wobble;
    const y = 0.028;
    loopVerts.push(Math.cos(a) * rIn, y, Math.sin(a) * rIn);
    loopVerts.push(Math.cos(a) * rOut, y, Math.sin(a) * rOut);
    loopBorder.push(Math.cos(a) * (rIn - 0.28), y - 0.008, Math.sin(a) * (rIn - 0.28));
    loopBorder.push(Math.cos(a) * (rOut + 0.28), y - 0.008, Math.sin(a) * (rOut + 0.28));
    if (i < loopSamples) {
      loopIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
  }
  const loopBorderGeo = new THREE.BufferGeometry();
  loopBorderGeo.setAttribute('position', new THREE.Float32BufferAttribute(loopBorder, 3));
  loopBorderGeo.setIndex(loopIdx);
  const loopBorderMesh = new THREE.Mesh(
    loopBorderGeo,
    new THREE.MeshBasicMaterial({
      color: '#826c58',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(loopBorderMesh);

  const loopGeo = new THREE.BufferGeometry();
  loopGeo.setAttribute('position', new THREE.Float32BufferAttribute(loopVerts, 3));
  loopGeo.setIndex(loopIdx);
  loopGeo.computeVertexNormals();
  const loopMesh = new THREE.Mesh(
    loopGeo,
    new THREE.MeshStandardMaterial({
      color: p.pathColor,
      transparent: true,
      opacity: 0.54,
      side: THREE.DoubleSide,
      roughness: 1,
      depthWrite: false,
    })
  );
  loopMesh.receiveShadow = true;
  group.add(loopMesh);

  // Each approach lane road + stone bridge + /art-style monolithic portal
  level.laneAngles.forEach((la) => {
    const edgeR = getIslandRadiusAtAngle(level, la);
    const samples = 44;
    const ribVerts: number[] = [];
    const bordVerts: number[] = [];
    const ribIdx: number[] = [];

    for (let i = 0; i <= samples; i++) {
      const dist = 3.8 + (i / samples) * (edgeR - 3.6);
      const pt = getRoadCenterPoint(la, dist);
      const nextPt = getRoadCenterPoint(la, dist + 0.35);
      const tx = nextPt.x - pt.x;
      const tz = nextPt.z - pt.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;
      const w = 1.25 + Math.sin(i * 0.72) * 0.13;
      const y = getTerrainHeight(pt.x, pt.z);
      for (const sign of [-1, 1]) {
        ribVerts.push(pt.x + nx * w * sign, y + 0.042, pt.z + nz * w * sign);
        bordVerts.push(pt.x + nx * (w + 0.38) * sign, y + 0.024, pt.z + nz * (w + 0.38) * sign);
      }
      if (i < samples) {
        ribIdx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bordVerts, 3));
    bGeo.setIndex(ribIdx);
    group.add(new THREE.Mesh(bGeo, roadEdgeMat));

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribVerts, 3));
    rGeo.setIndex(ribIdx);
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, roadMat);
    rMesh.receiveShadow = true;
    group.add(rMesh);

    // Subtle stone bridge slab & portal landing pad right at island edge
    const landingR = edgeR + 3.8;
    const bridgeGroup = new THREE.Group();
    const bridgeMidR = edgeR + 1.5;
    bridgeGroup.position.set(Math.cos(la) * bridgeMidR, 0, Math.sin(la) * bridgeMidR);
    bridgeGroup.rotation.y = -la + Math.PI / 2;

    // Inked stone bridge deck
    boxPart(bridgeGroup, 3.1, 0.44, 4.4, '#b5ae99', 0, -0.18, 0, true, 0.56);
    for (const sx of [-1.42, 1.42]) {
      boxPart(bridgeGroup, 0.28, 0.52, 4.2, '#9d9682', sx, 0.25, 0, true, 0.55);
      for (const pz of [-1.6, 0, 1.6]) {
        boxPart(bridgeGroup, 0.38, 0.72, 0.38, '#c2baa0', sx, 0.35, pz, true, 0.55);
      }
    }
    // Bridge support piers into watercolor sea
    for (const sx of [-1.1, 1.1]) {
      boxPart(bridgeGroup, 0.56, 3.8, 0.72, p.cliffMid, sx, -2.05, 0.6, true, 0.52);
    }
    group.add(bridgeGroup);

    // Portal stone islet pad
    const px = Math.cos(la) * landingR;
    const pz = Math.sin(la) * landingR;
    const pad = new THREE.Group();
    pad.position.set(px, 0, pz);
    cylPart(pad, 3.25, 3.65, 0.42, 8, p.grassC, 0, -0.18, 0, true, 0.55);
    cylPart(pad, 3.55, 3.9, 3.6, 8, p.cliffMid, 0, -2.18, 0, true, 0.55);
    group.add(pad);

    // /art-style Monolithic Portal with glowing amethyst gems!
    const portal = createMonolithPortal(portalGlows, p.isLava);
    portal.position.set(px, 0.03, pz);
    portal.rotation.y = -la + Math.PI / 2;
    group.add(portal);

    portalPositions.push(new THREE.Vector3(px, 0.05, pz));

    // Roadside flickering brazier torch flanking each approach near village edge
    const torchPt = getRoadCenterPoint(la, 12.2);
    const nx = -Math.sin(la);
    const nz = Math.cos(la);
    const tPosX = torchPt.x + nx * 2.15;
    const tPosZ = torchPt.z + nz * 2.15;
    const torch = createTorchProp();
    torch.group.position.set(tPosX, getTerrainHeight(tPosX, tPosZ), tPosZ);
    group.add(torch.group);
    lanternGlows.push(torch.flameMat);
    lanternLights.push(torch.light);

    // Subtle day-phase pulsing threat beads along active spawn lanes
    const beads: THREE.Mesh[] = [];
    for (let bi = 0; bi < 6; bi++) {
      const bdDist = edgeR - 1.5 - bi * 2.3;
      const bPt = getRoadCenterPoint(la, bdDist);
      const bead = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({
          color: '#d97a70',
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      );
      bead.scale.set(1, 0.42, 1);
      bead.position.set(bPt.x, getTerrainHeight(bPt.x, bPt.z) + 0.16, bPt.z);
      bead.visible = false;
      group.add(bead);
      beads.push(bead);
    }
    laneBeads.push(beads);
  });

  // 6. Central Keep Courtyard Torches (cozy golden twilight pools!)
  const keepTorches: [number, number][] = [
    [-3.15, 4.05],
    [3.15, 4.05],
    [-4.35, -2.5],
    [4.35, -2.5],
  ];
  for (const [tx, tz] of keepTorches) {
    const torch = createTorchProp();
    torch.group.position.set(tx, getTerrainHeight(tx, tz), tz);
    group.add(torch.group);
    lanternGlows.push(torch.flameMat);
    lanternLights.push(torch.light);
  }

  // 7. Two Charming Decorative Stone Wishing Wells tucked safely around the inner village
  const wellAngles = [Math.PI * 0.72, Math.PI * 1.88];
  for (const wa of wellAngles) {
    const wx = Math.cos(wa) * 7.25;
    const wz = Math.sin(wa) * 7.25;
    if (isPointNearRoad(level, wx, wz, 2.0)) continue;
    const well = createWishingWellMesh();
    well.position.set(wx, getTerrainHeight(wx, wz), wz);
    well.rotation.y = wa + 0.4;
    well.scale.setScalar(0.86);
    group.add(well);
  }

  // 8. Batched Hand-Inked Grass Tuft Strokes across the meadow (from /art-style!)
  const grassPositions: number[] = [];
  for (let i = 0; i < 420; i++) {
    const ang = rng() * Math.PI * 2;
    const maxR = getIslandRadiusAtAngle(level, ang) - 1.3;
    const r = 6.0 + Math.sqrt(rng()) * (maxR - 6.0);
    const gx = Math.cos(ang) * r;
    const gz = Math.sin(ang) * r;
    if (isPointNearRoad(level, gx, gz, 1.6)) continue;
    const gy = getTerrainHeight(gx, gz) + 0.04;
    const h = 0.09 + rng() * 0.14;
    grassPositions.push(gx - 0.11, gy, gz, gx, gy + h, gz - 0.14);
    grassPositions.push(gx, gy + h, gz - 0.14, gx + 0.11, gy, gz + 0.04);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(grassPositions, 3));
  const grassLineCol = new THREE.Color(p.grassC).multiplyScalar(0.7);
  group.add(
    new THREE.LineSegments(
      grassGeo,
      new THREE.LineBasicMaterial({ color: grassLineCol, transparent: true, opacity: 0.5 })
    )
  );

  // 9. Very subtle, quiet drifting parchment clouds way off on the horizon
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#f2ead4',
    flatShading: true,
    roughness: 1,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  for (let ci = 0; ci < 5; ci++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), cloudMat);
    p1.scale.set(1.6, 0.55, 0.9);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), cloudMat);
    p2.position.set(2.8, -0.2, 0.3);
    p2.scale.set(1.3, 0.5, 0.85);
    cg.add(p1, p2);
    const ang = (ci / 5) * Math.PI * 2 + 0.3;
    const dist = 68 + (ci % 2) * 14;
    cg.position.set(Math.cos(ang) * dist, 18 + (ci % 3) * 3.5, Math.sin(ang) * dist);
    cg.lookAt(0, cg.position.y, 0);
    cg.userData.orbitAngle = ang;
    cg.userData.orbitDist = dist;
    cg.userData.orbitSpeed = 0.008 + (ci % 3) * 0.003;
    group.add(cg);
    clouds.push(cg);
  }

  return {
    group,
    waterMesh,
    waterBaseY,
    foamRings,
    portalGlows,
    lanternGlows,
    lanternLights,
    portalPositions,
    bannerMeshes,
    clouds,
    laneBeads,
  };
}

// ------------------------------------------------------------------
// Campfire & Scaffolding
// ------------------------------------------------------------------
export function createCampfireMesh(): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rock = addPart(
      g,
      new THREE.DodecahedronGeometry(0.18, 0),
      '#7a746c',
      Math.cos(a) * 0.42,
      0.1,
      Math.sin(a) * 0.42,
      true,
      0.45
    );
    rock.scale.y = 0.7;
  }
  for (let i = 0; i < 2; i++) {
    const log = cylPart(g, 0.08, 0.09, 0.85, 5, '#5e4b3c', 0, 0.12, 0, false);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = i * 1.1 + 0.3;
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.65, 6),
    new THREE.MeshStandardMaterial({
      color: '#f5b85d',
      emissive: '#e07a34',
      emissiveIntensity: 1.4,
      flatShading: true,
      roughness: 0.4,
    })
  );
  flame.position.y = 0.44;
  g.add(flame);
  g.userData.flame = flame;
  return g;
}

export function createScaffoldingMesh(radius: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const r = radius * 1.04;
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(ang) * r;
    const pz = Math.sin(ang) * r;
    cylPart(g, 0.06, 0.075, height, 5, '#8f7250', px, height * 0.5, pz, false);
  }
  for (const frac of [0.35, 0.72]) {
    const y = height * frac;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const bar = boxPart(
        g,
        r * 1.48,
        0.09,
        0.16,
        '#a8885e',
        Math.cos(ang) * r * 0.72,
        y,
        Math.sin(ang) * r * 0.72,
        true,
        0.38
      );
      bar.rotation.y = -ang + Math.PI / 2;
    }
  }
  return g;
}

// ------------------------------------------------------------------
// Castle Keep (Directly modeled on /art-style's gorgeous createKeep!)
// ------------------------------------------------------------------
function addKeepTurret(
  parent: THREE.Group,
  x: number,
  z: number,
  height: number,
  roofColor: string,
  tier: number,
  winMat: THREE.MeshStandardMaterial
): void {
  cylPart(parent, 0.49, 0.55, height, 8, '#c9c3a7', x, height / 2, z, true, 0.55);
  cylPart(parent, 0.62, 0.57, 0.18, 8, '#aaa68d', x, height + 0.04, z, true, 0.55);
  cylPart(parent, 0, 0.66, 0.88, 8, roofColor, x, height + 0.57, z, true, 0.6);

  if (tier >= 2) {
    // Gilded finial tip
    cylPart(parent, 0, 0.08, 0.24, 5, '#d7b875', x, height + 1.08, z, false);
  }

  const outZ = z >= 0 ? 0.53 : -0.53;
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.4, 0.07), winMat);
  slit.position.set(x, height * 0.64, z + outZ);
  parent.add(slit);
  boxPart(parent, 0.34, 0.075, 0.08, '#ddd6bb', x, height * 0.44, z + outZ, false);
}

export function createCastleMesh(tier: number): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const flags: THREE.Mesh[] = [];

  const winMat = new THREE.MeshStandardMaterial({
    color: '#636866',
    emissive: '#f2ba66',
    emissiveIntensity: 0.28,
    flatShading: true,
    roughness: 0.7,
  });
  glowMaterials.push(winMat);

  // Octagonal stone plinth & cream central hall
  cylPart(inner, 2.72, 2.9, 0.38, 8, '#918c79', 0, 0.16, 0, true, 0.56);
  boxPart(inner, 3.16, 1.88, 2.48, '#c8c4aa', 0, 1.1, 0, true, 0.58);

  const mainRoofCol = tier >= 3 ? '#416282' : '#516d8b';
  gableRoof(inner, 3.1, 2.42, 2.02, 1.1, mainRoofCol, 0.14, 0.14);

  // 4 Octagonal Corner Turrets
  const backH = tier >= 3 ? 2.95 : tier === 2 ? 2.74 : 2.56;
  const frontH = tier >= 3 ? 2.68 : tier === 2 ? 2.52 : 2.38;
  addKeepTurret(inner, -1.43, -1.03, backH, '#7894ab', tier, winMat);
  addKeepTurret(inner, 1.43, -1.03, backH, '#7894ab', tier, winMat);
  addKeepTurret(inner, -1.43, 1.03, frontH, '#738ca8', tier, winMat);
  addKeepTurret(inner, 1.43, 1.03, frontH, '#738ca8', tier, winMat);

  // Central cream spire keep tower
  const spireH = tier >= 3 ? 3.72 : tier === 2 ? 3.42 : 3.18;
  cylPart(inner, 0.75, 0.84, spireH, 8, '#e0d9b9', 0, spireH * 0.5 + 0.04, -0.3, true, 0.56);
  if (tier >= 2) {
    cylPart(inner, 0.88, 0.8, 0.18, 8, '#c5be9f', 0, spireH + 0.06, -0.3, true, 0.54);
  }
  cylPart(
    inner,
    0,
    0.88,
    0.96,
    8,
    tier >= 3 ? '#5a7d9e' : '#a9b7b5',
    0,
    spireH + 0.56,
    -0.3,
    true,
    0.6
  );

  // Arched dark timber front gate with golden brass ring/handle
  boxPart(inner, 0.66, 1.04, 0.1, '#544a40', 0, 0.76, 1.28, true, 0.55);
  const arch = cylPart(inner, 0.33, 0.33, 0.1, 12, '#544a40', 0, 1.28, 1.29, false);
  arch.rotation.x = Math.PI / 2;
  boxPart(inner, 0.11, 0.22, 0.12, '#d4ad64', 0.21, 0.78, 1.36, false);

  // Stone gatehouse frame
  boxPart(inner, 0.96, 0.16, 0.18, '#b2ac94', 0, 0.34, 1.32, true, 0.45);

  // Front & back glowing windows with warm cream sills
  for (const x of [-0.91, 0.91]) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.08), winMat);
    wf.position.set(x, 1.36, 1.28);
    inner.add(wf);
    boxPart(inner, 0.26, 0.08, 0.1, '#eee2bd', x, 1.1, 1.3, false);

    const wb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.08), winMat);
    wb.position.set(x, 1.36, -1.28);
    inner.add(wb);
    boxPart(inner, 0.26, 0.08, 0.1, '#eee2bd', x, 1.1, -1.3, false);
  }

  // Flagpole & waving golden storybook banner!
  cylPart(inner, 0.036, 0.036, 1.18, 6, '#615443', 0, spireH + 1.38, -0.3, false);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.48),
    new THREE.MeshStandardMaterial({
      color: '#c9a658',
      side: THREE.DoubleSide,
      roughness: 0.95,
    })
  );
  flag.position.set(0.42, spireH + 1.69, -0.3);
  flag.rotation.y = -0.15;
  inner.add(flag);
  flags.push(flag);

  // Tier 2+: Twin side buttresses & flanking banners
  if (tier >= 2) {
    for (const sx of [-1.72, 1.72]) {
      boxPart(inner, 0.34, 1.25, 0.65, '#b6b097', sx, 0.84, 0, true, 0.5);
    }
    for (const sx of [-1.43, 1.43]) {
      cylPart(inner, 0.025, 0.025, 0.68, 5, '#615443', sx, frontH + 1.28, 1.03, false);
      const sf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.28),
        new THREE.MeshStandardMaterial({
          color: tier >= 3 ? '#d8b768' : '#738ca8',
          side: THREE.DoubleSide,
          roughness: 0.95,
        })
      );
      sf.position.set(sx + 0.23, frontH + 1.48, 1.03);
      inner.add(sf);
      flags.push(sf);
    }
  }

  // Tier 3: Radiant brass floating halo crown around central spire
  if (tier >= 3) {
    const haloMat = glossy('#e9cc74', 0.38, 0.3, '#d7b45a', 0.45);
    glowMaterials.push(haloMat);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.06, 6, 20), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, spireH + 0.45, -0.3);
    inner.add(halo);
    g.userData.halo = halo;
  }

  // Scale cleanly to /base's radius 3.1 castle courtyard footprint
  inner.scale.setScalar(1.36);
  g.add(inner);

  g.userData.glowMaterials = glowMaterials;
  g.userData.flags = flags;
  return g;
}

// ------------------------------------------------------------------
// Watchtower (Directly modeled on /art-style's createTower + 13 recipes!)
// ------------------------------------------------------------------
export function createTowerMesh(
  tier: number,
  runes: MagicSchool[],
  recipe: TowerRecipe
): THREE.Group {
  const g = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];

  const shaftH = 2.4 + (tier - 1) * 0.48;
  const crownY = shaftH + 0.52;

  // Determine crystal/accent color harmonized to /art-style
  const lastRune = runes[runes.length - 1];
  const crystalCol =
    runes.length === 0
      ? '#94bad1'
      : runes.length === 1
        ? SCHOOL_META[lastRune].color
        : recipe.beamColor;

  // Stepped octagonal base & sandstone shaft (direct /art-style proportions)
  cylPart(g, 1.02, 1.16, 0.48, 8, '#8d8977', 0, 0.24, 0, true, 0.56);
  cylPart(g, 0.78, 0.9, shaftH, 8, '#b8b29b', 0, 0.44 + shaftH * 0.5, 0, true, 0.56);

  if (tier >= 2) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pil = boxPart(
        g,
        0.28,
        shaftH * 0.72,
        0.28,
        '#a6a088',
        Math.sin(a) * 0.82,
        0.45 + shaftH * 0.36,
        Math.cos(a) * 0.82,
        true,
        0.48
      );
      pil.rotation.y = a;
    }
  }

  // Warm flared stone battlement ledge
  cylPart(g, 1.08, 0.92, 0.34, 8, '#d4c9aa', 0, crownY - 0.04, 0, true, 0.58);

  // 8 Inked merlons around top rim
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const m = boxPart(
      g,
      0.36,
      0.42,
      0.28,
      tier >= 3 ? '#c6bea4' : '#b7b097',
      Math.sin(a) * 0.82,
      crownY + 0.31,
      Math.cos(a) * 0.82,
      true,
      0.56
    );
    m.rotation.y = a;
  }

  // Arrow slits on front & back
  const slitMat = new THREE.MeshStandardMaterial({
    color: '#524f49',
    emissive: runes.length > 0 ? crystalCol : '#e8b663',
    emissiveIntensity: runes.length > 0 ? 0.35 : 0.18,
    flatShading: true,
    roughness: 0.75,
  });
  glowMaterials.push(slitMat);
  for (const sz of [0.82, -0.82]) {
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, 0.09), slitMat);
    slit.position.set(0, shaftH * 0.56 + 0.3, sz);
    g.add(slit);
  }

  // Signature /art-style horizontal golden brass collar ring crowning the battlements
  const brassMat = matte(tier >= 3 ? '#d8bc74' : '#b6a06c', 0.78, 0.14);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.062, 5, 22), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = crownY + 0.52;
  g.add(ring);

  // Recipe-specific storybook crown atop the tower!
  const runeMat = new THREE.MeshStandardMaterial({
    color: crystalCol,
    emissive: crystalCol,
    emissiveIntensity: 0.75,
    flatShading: true,
    roughness: 0.35,
  });
  glowMaterials.push(runeMat);

  if (recipe.style === 'catapult') {
    const turret = new THREE.Group();
    turret.position.set(0, crownY + 0.25, 0);
    boxPart(turret, 0.9, 0.18, 1.05, '#7a6147', 0, 0.12, 0, true, 0.52);
    for (const sx of [-0.36, 0.36]) {
      boxPart(turret, 0.14, 0.65, 0.18, '#66503a', sx, 0.45, 0.1, true, 0.48);
    }
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 0.65, 0.1);
    boxPart(armPivot, 0.14, 0.14, 1.45, '#8a6c4c', 0, 0, -0.45, true, 0.48);
    cylPart(armPivot, 0.26, 0.18, 0.2, 6, '#5c4b3b', 0, 0.12, -1.08, true, 0.48);
    const stone = addPart(
      armPivot,
      new THREE.DodecahedronGeometry(0.2, 0),
      '#d7a66d',
      0,
      0.24,
      -1.08,
      true,
      0.45,
      '#c77a38',
      0.3
    );
    stone.castShadow = false;
    turret.add(armPivot);
    g.add(turret);
    g.userData.turret = turret;
    g.userData.catapultArm = armPivot;
  } else if (recipe.style === 'solar_pillar') {
    const sunDisc = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), runeMat);
    sunDisc.position.set(0, crownY + 0.95, 0);
    sunDisc.scale.set(1, 1.28, 1);
    outlined(sunDisc, 0.35);
    g.add(sunDisc);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.075, 5, 16), runeMat);
    halo.position.set(0, crownY + 0.95, 0);
    g.add(halo);
    g.userData.crystal = sunDisc;
    g.userData.spinRing = halo;
  } else if (recipe.style === 'tesla') {
    cylPart(g, 0.16, 0.24, 0.9, 6, '#87694b', 0, crownY + 0.68, 0, true, 0.5);
    for (const cy of [0.55, 0.85]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 5, 14), brassMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = crownY + cy;
      g.add(coil);
    }
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), runeMat);
    orb.position.set(0, crownY + 1.24, 0);
    outlined(orb, 0.32);
    g.add(orb);
    g.userData.crystal = orb;
  } else if (recipe.style === 'blight_mortar') {
    cylPart(g, 0.56, 0.38, 0.62, 7, '#574e59', 0, crownY + 0.52, 0, true, 0.55);
    const gem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), runeMat);
    gem.position.set(0, crownY + 0.95, 0);
    outlined(gem, 0.35);
    g.add(gem);
    g.userData.crystal = gem;
  } else if (recipe.style === 'golem_forge') {
    boxPart(g, 0.82, 0.24, 0.56, '#696266', 0, crownY + 0.38, 0, true, 0.55);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), runeMat);
    core.position.set(0, crownY + 0.92, 0);
    outlined(core, 0.38);
    g.add(core);
    g.userData.crystal = core;
  } else if (recipe.style === 'triune_beam' || recipe.style === 'laser' || recipe.style === 'aura_spire') {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), runeMat);
    crystal.position.set(0, crownY + 1.0, 0);
    crystal.scale.set(0.85, 1.42, 0.85);
    outlined(crystal, 0.34);
    g.add(crystal);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 5, 18), brassMat);
    ring2.position.y = crownY + 0.98;
    ring2.rotation.x = Math.PI / 3;
    g.add(ring2);
    g.userData.crystal = crystal;
    g.userData.spinRing = ring2;
  } else {
    // Classic /art-style floating faceted rune crystal!
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(tier >= 2 ? 0.48 : 0.44, 0),
      runeMat
    );
    crystal.position.set(0, crownY + 0.86, 0);
    crystal.castShadow = true;
    outlined(crystal, 0.32);
    g.add(crystal);
    g.userData.crystal = crystal;
  }

  // Orbiting mini rune gems showing socketed schools visibly right on the tower!
  const runeOrbit = new THREE.Group();
  runeOrbit.position.y = crownY + 0.72;
  runes.forEach((school, idx) => {
    const a = (idx / Math.max(1, runes.length)) * Math.PI * 2;
    const sm = SCHOOL_META[school];
    const rMat = new THREE.MeshStandardMaterial({
      color: sm.color,
      emissive: sm.color,
      emissiveIntensity: 0.75,
      flatShading: true,
      roughness: 0.3,
    });
    glowMaterials.push(rMat);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), rMat);
    orb.position.set(Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98);
    outlined(orb, 0.35);
    runeOrbit.add(orb);
  });
  g.add(runeOrbit);

  g.userData.runeOrbit = runeOrbit;
  g.userData.fireHeight = crownY + 1.25;
  g.userData.glowMaterials = glowMaterials;
  return g;
}

// ------------------------------------------------------------------
// Cottages, Walls, Farms/Mills & Economy/Military Buildings
// ------------------------------------------------------------------
let houseVariantCounter = 0;
const HOUSE_ROOF_COLORS = ['#b9664d', '#bb6f52', '#b7604c', '#c27a54', '#a95d49'];

export function createBuildingMesh(
  type: BuildingType,
  tier = 1,
  runes: MagicSchool[] = [],
  recipe?: TowerRecipe
): THREE.Group {
  if (type === 'castle') return createCastleMesh(tier);
  if (type === 'tower' && recipe) return createTowerMesh(tier, runes, recipe);

  const g = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const winMat = new THREE.MeshStandardMaterial({
    color: '#50483f',
    emissive: '#f2ba66',
    emissiveIntensity: 0.25,
    flatShading: true,
    roughness: 0.7,
  });
  glowMaterials.push(winMat);

  if (type === 'wall') {
    // Direct /art-style createWall() scaled nicely to radius 1.25!
    const h = tier >= 3 ? 1.85 : tier === 2 ? 1.58 : 1.32;
    const w = 2.48;
    const d = tier >= 2 ? 0.76 : 0.66;
    boxPart(g, w, h, d, '#aaa58d', 0, h * 0.5, 0, true, 0.56);
    boxPart(g, w + 0.14, 0.25, d + 0.16, '#c2baa0', 0, h + 0.1, 0, true, 0.56);
    for (const x of [-0.94, -0.31, 0.32, 0.95]) {
      boxPart(g, 0.38, 0.34, d + 0.18, '#b7ad96', x, h + 0.38, 0, true, 0.56);
    }
    if (tier >= 3) {
      for (const x of [-1.06, 1.06]) {
        boxPart(g, 0.34, h * 0.92, d + 0.26, '#8d8977', x, h * 0.46, 0, true, 0.52);
      }
      boxPart(g, w * 0.85, 0.08, d + 0.22, '#c9a658', 0, h + 0.02, 0, false);
    }
  } else if (type === 'homestead') {
    // Direct /art-style createHouse() with warm terracotta roof (T3 turns royal slate-blue!)
    const house = new THREE.Group();
    const roofCol =
      tier >= 3
        ? '#516d8b'
        : tier === 2
          ? '#c47b4e'
          : HOUSE_ROOF_COLORS[houseVariantCounter++ % HOUSE_ROOF_COLORS.length];

    boxPart(house, 1.64, 0.92, 1.3, '#c3b695', 0, 0.46, 0, true, 0.55);
    boxPart(house, 1.74, 0.13, 1.39, '#a69879', 0, 0.065, 0, true, 0.55);
    gableRoof(house, 1.64, 1.3, 0.91, 0.84, roofCol);

    // Timber door + brass knob
    boxPart(house, 0.32, 0.6, 0.06, '#5d5142', -0.36, 0.34, 0.675, true, 0.5);
    boxPart(house, 0.065, 0.065, 0.065, '#ddb668', -0.25, 0.36, 0.725, false);

    // Cross-mullioned glowing cottage window (front & back!)
    for (const wz of [0.67, -0.67]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.06), winMat);
      pane.position.set(0.42, 0.58, wz);
      house.add(pane);
      const mullZ = wz > 0 ? 0.715 : -0.715;
      boxPart(house, 0.055, 0.28, 0.055, '#bba984', 0.42, 0.58, mullZ, false);
      boxPart(house, 0.28, 0.055, 0.055, '#bba984', 0.42, 0.58, mullZ, false);
    }

    // Brick chimney
    boxPart(house, 0.21, 0.45, 0.21, '#8e7b66', 0.49, 1.54, -0.28, true, 0.52);
    boxPart(house, 0.26, 0.085, 0.26, '#61564d', 0.49, 1.79, -0.28, true, 0.52);

    if (tier >= 2) {
      // Cute side wing / annex properly aligned over its walls
      boxPart(house, 0.66, 0.66, 0.88, '#bdb08f', -1.08, 0.34, -0.04, true, 0.52);
      const annexRoof = gableRoof(house, 0.66, 0.88, 0.66, 0.42, roofCol, 0.08, 0.08);
      annexRoof.position.set(-1.08, 0, -0.04);
    }
    if (tier >= 3) {
      // Projecting front attic gable dormer window with slate roof
      boxPart(house, 0.46, 0.34, 0.42, '#d4c9aa', 0, 1.24, 0.62, true, 0.5);
      const dormerRoof = gableRoof(house, 0.46, 0.42, 1.41, 0.28, '#738ca8', 0.06, 0.07);
      dormerRoof.position.set(0, 0, 0.62);
      const dp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.05), winMat);
      dp.position.set(0, 1.24, 0.84);
      house.add(dp);
    }
    house.scale.setScalar(1.22);
    g.add(house);
  } else if (type === 'mill') {
    // Combines /art-style's lush furrowed crop Farm plot + charming inked Windmill!
    const farm = new THREE.Group();
    boxPart(farm, 2.85, 0.1, 2.25, '#867448', 0, 0.04, 0.25, true, 0.46);
    const rng = seededRandom(150 + tier * 17);
    for (let row = 0; row < 4; row++) {
      boxPart(farm, 2.5, 0.08, 0.25, '#a28a53', 0, 0.12, -0.52 + row * 0.49, false);
      for (let j = 0; j < 7; j++) {
        const cx = -0.96 + j * 0.32 + (rng() - 0.5) * 0.06;
        const cz = -0.52 + row * 0.49;
        // Keep back-left corner clear for windmill base
        if (cx < -0.15 && cz < 0.1) continue;
        cylPart(
          farm,
          0,
          0.12,
          0.35 + rng() * 0.16,
          4,
          tier >= 2 && row % 2 === 0 ? '#c4ab58' : row % 2 ? '#82934e' : '#728849',
          cx,
          0.29,
          cz,
          false
        );
      }
    }
    for (const fx of [-1.42, 1.42]) {
      for (const fz of [-0.88, 1.36]) {
        cylPart(farm, 0.04, 0.05, 0.56, 5, '#6d5a43', fx, 0.31, fz, false);
      }
    }
    g.add(farm);

    // Compact storybook sandstone windmill in back-left of plot
    const millH = 1.65 + (tier - 1) * 0.32;
    const mx = -0.68;
    const mz = -0.35;
    cylPart(g, 0.52, 0.72, millH, 8, '#cbc1a4', mx, millH * 0.5 + 0.08, mz, true, 0.55);
    const roofCol = tier >= 3 ? '#516d8b' : '#b86a4e';
    cylPart(g, 0, 0.68, 0.68, 8, roofCol, mx, millH + 0.42, mz, true, 0.6);

    const hub = new THREE.Group();
    hub.position.set(mx, millH - 0.1, mz + 0.58);
    cylPart(hub, 0.11, 0.11, 0.24, 6, '#5c4d3e', 0, 0, 0, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      boxPart(arm, 0.07, 1.05, 0.06, '#6b5842', 0, 0.52, 0.06, false);
      boxPart(arm, 0.28, 0.72, 0.03, '#e8dfc5', 0.15, 0.66, 0.08, true, 0.42);
      hub.add(arm);
    }
    g.add(hub);
    g.userData.spinner = hub;
    g.userData.spinAxis = 'z';
  } else if (type === 'lumberyard') {
    const roofCol = tier >= 3 ? '#516d8b' : '#9c6848';
    boxPart(g, 2.3, 0.16, 1.85, '#9b8d72', 0, 0.08, 0, true, 0.5);
    boxPart(g, 1.35, 1.0, 1.18, '#b8a98a', -0.32, 0.66, -0.18, true, 0.55);
    const lRoof = gableRoof(g, 1.35, 1.18, 1.16, 0.68, roofCol);
    lRoof.position.set(-0.32, 0, -0.18);

    // Timber doorway & warm window
    boxPart(g, 0.34, 0.58, 0.06, '#5d5142', -0.5, 0.46, 0.42, true, 0.48);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.06), winMat);
    pane.position.set(0.02, 0.72, 0.42);
    g.add(pane);

    // Stacked cut pine logs
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 3 - r; i++) {
        const log = cylPart(
          g,
          0.14,
          0.14,
          0.95,
          6,
          '#755c42',
          0.68 + i * 0.25 + r * 0.12,
          0.3 + r * 0.23,
          -0.25,
          true,
          0.42
        );
        log.rotation.x = Math.PI / 2;
      }
    }

    // Spinning brass-steel saw table
    boxPart(g, 0.88, 0.42, 0.56, '#7a634b', 0.55, 0.36, 0.56, true, 0.48);
    const saw = cylPart(g, 0.32, 0.32, 0.06, 10, '#c8c5b8', 0.55, 0.61, 0.56, true, 0.52);
    g.userData.spinner = saw;
    g.userData.spinAxis = 'y';
  } else if (type === 'quarry') {
    const roofCol = tier >= 3 ? '#516d8b' : '#7b878c';
    cylPart(g, 1.48, 1.58, 0.22, 8, '#8d897c', 0, 0.11, 0, true, 0.54);
    cylPart(g, 0.92, 0.82, 0.1, 8, '#5f5c57', -0.25, 0.23, 0.18, false);
    // Cut ashlar limestone blocks
    boxPart(g, 0.62, 0.54, 0.54, '#b8b29b', -0.58, 0.49, 0.2, true, 0.56);
    boxPart(g, 0.52, 0.42, 0.46, '#c7c1aa', -0.1, 0.43, 0.55, true, 0.56);
    boxPart(g, 0.44, 0.38, 0.42, '#a39e89', -0.5, 0.94, 0.2, true, 0.52);

    // Mason's stone hut
    boxPart(g, 1.08, 0.84, 0.96, '#bdb6a0', 0.56, 0.64, -0.32, true, 0.55);
    const qRoof = gableRoof(g, 1.08, 0.96, 1.06, 0.56, roofCol);
    qRoof.position.set(0.56, 0, -0.32);

    // Wooden quarry crane hoist
    cylPart(g, 0.075, 0.095, 1.72, 5, '#6d5841', -0.22, 1.05, -0.68, false);
    const boom = boxPart(g, 0.1, 0.1, 1.35, '#7e664b', -0.22, 1.76, -0.12, false);
    boom.rotation.x = -0.22;
    boxPart(g, 0.32, 0.28, 0.32, '#d4c9aa', -0.22, 1.25, 0.42, true, 0.48);
  } else if (type === 'barracks') {
    const roofCol = tier >= 3 ? '#436282' : '#59748f';
    boxPart(g, 2.55, 0.22, 2.05, '#918c79', 0, 0.11, 0, true, 0.56);
    boxPart(g, 2.25, 1.28, 1.68, '#c5be9f', 0, 0.86, 0, true, 0.58);
    gableRoof(g, 2.25, 1.68, 1.5, 0.82, roofCol);

    // Corner fortified turret stub
    cylPart(g, 0.44, 0.48, 1.85 + (tier - 1) * 0.25, 8, '#bab398', -1.08, 1.02, 0.72, true, 0.55);
    cylPart(g, 0, 0.56, 0.64, 8, '#738ca8', -1.08, 2.22 + (tier - 1) * 0.25, 0.72, true, 0.58);

    // Wide garrison gate & shield crests
    boxPart(g, 0.64, 0.82, 0.08, '#544a40', 0.15, 0.62, 0.86, true, 0.52);
    for (const sx of [-0.42, 0.72]) {
      const shield = cylPart(g, 0.2, 0.14, 0.07, 6, '#b8624d', sx, 0.96, 0.88, true, 0.45);
      shield.rotation.x = Math.PI / 2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.06), winMat);
      win.position.set(sx, 0.96, -0.86);
      g.add(win);
    }

    // Waving brass-crimson garrison pennant
    const poleH = 2.68 + (tier - 1) * 0.25;
    cylPart(g, 0.035, 0.04, 1.05, 5, '#615443', 0.92, poleH, -0.58, false);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.38),
      new THREE.MeshStandardMaterial({
        color: '#c4664e',
        side: THREE.DoubleSide,
        roughness: 0.95,
      })
    );
    flag.position.set(1.27, poleH + 0.3, -0.58);
    g.add(flag);
    g.userData.flags = [flag];
  } else if (type === 'shrine') {
    cylPart(g, 1.24, 1.38, 0.28, 8, '#9d9783', 0, 0.14, 0, true, 0.55);
    cylPart(g, 0.98, 1.08, 0.22, 8, '#d4cbae', 0, 0.38, 0, true, 0.55);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      cylPart(g, 0.13, 0.15, 1.55, 6, '#e0d9be', Math.cos(a) * 0.78, 1.22, Math.sin(a) * 0.78, true, 0.5);
    }
    const dome = cylPart(g, 0, 1.15, 0.72, 8, tier >= 2 ? '#59828f' : '#85a6a1', 0, 2.34, 0, true, 0.56);
    dome.castShadow = true;

    const cMat = new THREE.MeshStandardMaterial({
      color: '#88ccb8',
      emissive: '#4fa898',
      emissiveIntensity: 0.8,
      flatShading: true,
      roughness: 0.3,
    });
    glowMaterials.push(cMat);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), cMat);
    crystal.position.set(0, 1.32, 0);
    outlined(crystal, 0.3);
    g.add(crystal);
    g.userData.crystal = crystal;
  }

  g.userData.glowMaterials = glowMaterials;
  return g;
}

// ------------------------------------------------------------------
// Player Wizard & Articulated Mounts — PRESERVED FROM /base!
// (With portrait-accurate chestnut horse blaze, curled hat tip,
//  gold buckle & subtle storybook sepia ink edges!)
// ------------------------------------------------------------------
export function createWizardHeroMesh(loadout: WizardLoadout): THREE.Group {
  const g = new THREE.Group();
  const mountDef = MOUNTS.find((m) => m.id === loadout.mount) ?? MOUNTS[0];
  const hatDef = HATS.find((h) => h.id === loadout.hat) ?? HATS[0];
  const cloakDef = CLOAKS.find((c) => c.id === loadout.cloak) ?? CLOAKS[0];
  const wandDef = WANDS.find((w) => w.id === loadout.wand) ?? WANDS[0];

  const mountGroup = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let riderY = 1.05;

  const mMain = matte(mountDef.color, 0.9, 0.02);
  const mSec = matte(mountDef.secondaryColor ?? '#563927', 0.92, 0.02);

  if (loadout.mount === 'horse' || loadout.mount === 'wolf') {
    const isWolf = loadout.mount === 'wolf';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isWolf ? 0.74 : 0.78, isWolf ? 0.62 : 0.7, isWolf ? 1.55 : 1.52),
      mMain
    );
    body.position.y = isWolf ? 0.82 : 0.92;
    outlined(body, 0.38);
    mountGroup.add(body);

    // Saddle cloth & subtle gold trim
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.16, 0.74),
      matte(cloakDef.color, 0.88)
    );
    saddle.position.y = isWolf ? 1.14 : 1.28;
    outlined(saddle, 0.36);
    mountGroup.add(saddle);

    const saddleTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.05, 0.76),
      matte(cloakDef.secondaryColor ?? '#d7b875', 0.74, 0.15)
    );
    saddleTrim.position.y = isWolf ? 1.08 : 1.21;
    mountGroup.add(saddleTrim);

    // Expressive neck & sculpted head (+Z forward)
    const neck = new THREE.Mesh(
      new THREE.BoxGeometry(isWolf ? 0.56 : 0.44, isWolf ? 0.5 : 0.74, 0.5),
      isWolf ? mSec : mMain
    );
    neck.position.set(0, isWolf ? 1.08 : 1.38, isWolf ? 0.68 : 0.6);
    neck.rotation.x = isWolf ? 0.45 : 0.26;
    outlined(neck, 0.36);
    mountGroup.add(neck);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.36, 0.74),
      mMain
    );
    head.position.set(0, isWolf ? 1.24 : 1.69, isWolf ? 1.04 : 0.91);
    head.rotation.x = isWolf ? 0.08 : 0.28;
    outlined(head, 0.38);
    mountGroup.add(head);

    // Expressive dark horse/wolf eyes + portrait-matching white forehead blaze on horse!
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#261f1c' });
    for (const sx of [-0.215, 0.215]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.08), eyeMat);
      eye.position.set(sx, isWolf ? 1.3 : 1.74, isWolf ? 1.06 : 0.92);
      mountGroup.add(eye);
    }

    if (!isWolf) {
      // Soft cream forehead blaze matching wizard-portrait.jpg!
      const blaze = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.05, 0.52),
        matte('#efe6d2', 0.94)
      );
      blaze.position.set(0, 1.85, 0.98);
      blaze.rotation.x = 0.28;
      mountGroup.add(blaze);

      // Leather muzzle bridle & flowing dark mane
      const bridle = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.1, 0.1),
        matte('#473326', 0.9)
      );
      bridle.position.set(0, 1.6, 1.16);
      bridle.rotation.x = 0.28;
      mountGroup.add(bridle);

      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.7, 0.22), mSec);
      mane.position.set(0, 1.49, 0.38);
      mane.rotation.x = 0.26;
      outlined(mane, 0.3);
      mountGroup.add(mane);
    }

    for (const ex of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.27, 4),
        isWolf ? mMain : mSec
      );
      ear.position.set(ex, isWolf ? 1.48 : 1.94, isWolf ? 0.84 : 0.72);
      outlined(ear, 0.32);
      mountGroup.add(ear);
    }

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, isWolf ? 0.22 : 0.64, isWolf ? 0.72 : 0.22),
      mSec
    );
    tail.position.set(0, isWolf ? 0.92 : 0.88, isWolf ? -0.98 : -0.84);
    tail.rotation.x = isWolf ? 0.35 : -0.35;
    outlined(tail, 0.32);
    mountGroup.add(tail);

    const legH = isWolf ? 0.64 : 0.72;
    const legCoords = [
      [-0.26, 0.48],
      [0.26, 0.48],
      [-0.26, -0.48],
      [0.26, -0.48],
    ];
    for (const [lx, lz] of legCoords) {
      const piv = new THREE.Group();
      piv.position.set(lx, legH, lz);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, legH, 0.2), mSec);
      leg.position.y = -legH * 0.5;
      outlined(leg, 0.28);
      piv.add(leg);
      if (!isWolf) {
        const hoof = new THREE.Mesh(
          new THREE.BoxGeometry(0.21, 0.13, 0.22),
          matte('#3a3029', 0.94)
        );
        hoof.position.y = -legH + 0.06;
        piv.add(hoof);
      }
      legs.push(piv);
      mountGroup.add(piv);
    }
    riderY = isWolf ? 1.18 : 1.32;
  } else if (loadout.mount === 'owl') {
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), mMain);
    body.scale.set(0.95, 0.88, 1.25);
    body.position.y = 1.25;
    outlined(body, 0.38);
    mountGroup.add(body);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), mMain);
    head.position.set(0, 1.65, 0.68);
    outlined(head, 0.36);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), matte('#d9a84e', 0.8));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.56, 1.16);
    mountGroup.add(head, beak);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.08),
        new THREE.MeshBasicMaterial({ color: '#26201c' })
      );
      eye.position.set(sx * 0.22, 1.72, 1.06);
      mountGroup.add(eye);
      const wp = new THREE.Group();
      wp.position.set(sx * 0.55, 1.38, 0.05);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.88), mMain);
      wing.position.set(sx * 0.68, 0, -0.05);
      outlined(wing, 0.34);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.62), mSec);
      tip.position.set(sx * 1.48, -0.04, -0.15);
      wp.add(wing, tip);
      wings.push(wp);
      mountGroup.add(wp);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.58), mSec);
    tail.position.set(0, 1.16, -0.95);
    tail.rotation.x = -0.2;
    outlined(tail, 0.32);
    mountGroup.add(tail);
    riderY = 1.72;
  } else {
    const thorax = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), mMain);
    thorax.position.set(0, 0.78, 0.22);
    outlined(thorax, 0.38);
    const abd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), mMain);
    abd.scale.set(0.95, 0.85, 1.18);
    abd.position.set(0, 0.92, -0.62);
    outlined(abd, 0.38);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.82), mSec);
    stripe.position.set(0, 1.46, -0.62);
    mountGroup.add(thorax, abd, stripe);
    for (const ex of [-0.18, 0, 0.18]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.1),
        new THREE.MeshBasicMaterial({ color: '#d4a6e3' })
      );
      eye.position.set(ex, 0.88, 0.7);
      mountGroup.add(eye);
    }
    for (const sx of [-1, 1]) {
      for (const lz of [-0.3, 0.1, 0.48]) {
        const piv = new THREE.Group();
        piv.position.set(sx * 0.42, 0.75, lz);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.14), mMain);
        upper.position.set(sx * 0.32, 0.15, 0);
        upper.rotation.z = sx * 0.35;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), mSec);
        lower.position.set(sx * 0.68, -0.22, 0);
        lower.rotation.z = sx * -0.2;
        piv.add(upper, lower);
        legs.push(piv);
        mountGroup.add(piv);
      }
    }
    riderY = 1.18;
  }
  g.add(mountGroup);

  // --- Wizard Rider (Preserved articulated /base silhouette + storybook portrait polish!) ---
  const rider = new THREE.Group();
  rider.position.y = riderY;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.4, 0.78, 7),
    matte(cloakDef.color, 0.88)
  );
  torso.position.y = 0.39;
  outlined(torso, 0.38);
  rider.add(torso);

  // Gilded shoulder collar accents matching wizard-portrait.jpg
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.27, 0.12, 7),
    matte(cloakDef.secondaryColor ?? '#d7b875', 0.72, 0.16)
  );
  collar.position.y = 0.74;
  rider.add(collar);

  const head = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.26, 0),
    matte('#dfb895', 0.92)
  );
  head.position.y = 0.95;
  rider.add(head);

  // Flowing sculpted wizard beard!
  const beard = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.44, 6),
    matte('#ebe5d8', 0.94)
  );
  beard.rotation.x = Math.PI - 0.12;
  beard.position.set(0, 0.7, 0.17);
  outlined(beard, 0.26);
  rider.add(beard);

  // Customizable Hat (matching faceted wide-brim + golden diamond clasp in portrait!)
  const hatMat = matte(hatDef.color, 0.88);
  const hatBandMat = glossy(hatDef.secondaryColor ?? '#d7b875', 0.46, 0.24);
  if (loadout.hat === 'halo') {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 4, 8), hatBandMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 1.12;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.055, 5, 10),
      glossy('#f4e2a0', 0.3, 0.25, '#e2bf65', 0.75)
    );
    halo.rotation.x = Math.PI / 2 - 0.18;
    halo.position.y = 1.44;
    rider.add(circlet, halo);
  } else {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.085, 8), hatMat);
    brim.position.y = 1.12;
    outlined(brim, 0.42);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.13, 8), hatBandMat);
    band.position.y = 1.22;
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), hatBandMat);
    buckle.position.set(0, 1.23, 0.34);
    buckle.scale.set(1, 1, 0.45);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.78, 7), hatMat);
    cone.position.set(0, 1.58, -0.05);
    cone.rotation.x = -0.22;
    outlined(cone, 0.42);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 5), hatMat);
    tip.position.set(0, 1.88, -0.22);
    tip.rotation.x = -0.82;
    outlined(tip, 0.35);
    rider.add(brim, band, buckle, cone, tip);
  }

  // Billowing Cloak hinged behind shoulders
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 0.72, -0.22);
  const cloakMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.86, 0.1),
    matte(cloakDef.color, 0.88)
  );
  cloakMesh.position.set(0, -0.4, -0.08);
  cloakMesh.rotation.x = 0.26;
  outlined(cloakMesh, 0.35);
  const trimStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.12, 0.11),
    matte(cloakDef.secondaryColor ?? '#d7b875', 0.72, 0.16)
  );
  trimStrip.position.set(0, -0.78, -0.18);
  trimStrip.rotation.x = 0.26;
  cloakPivot.add(cloakMesh, trimStrip);
  rider.add(cloakPivot);

  // Raised Staff / Wand in right hand
  const wandPivot = new THREE.Group();
  wandPivot.position.set(0.44, 0.62, 0.16);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.064, 1.38, 5),
    matte(wandDef.secondaryColor ?? '#6f5c45', 0.92)
  );
  shaft.position.y = 0.4;
  shaft.rotation.x = 0.28;
  const wandTip = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshStandardMaterial({
      color: wandDef.color,
      emissive: wandDef.color,
      emissiveIntensity: 0.9,
      flatShading: true,
      roughness: 0.28,
    })
  );
  wandTip.position.set(0, 1.08, 0.2);
  outlined(wandTip, 0.3);
  wandPivot.add(shaft, wandTip);
  rider.add(wandPivot);

  g.add(rider);

  // Soft warm parchment-gold ground halo ring under mount
  const heroRing = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.05, 24),
    new THREE.MeshBasicMaterial({
      color: '#ebd9a2',
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  heroRing.rotation.x = -Math.PI / 2;
  heroRing.position.y = 0.06;
  g.add(heroRing);

  g.userData.legs = legs;
  g.userData.wings = wings;
  g.userData.cloak = cloakPivot;
  g.userData.wandPivot = wandPivot;
  g.userData.wandTip = wandTip;
  g.userData.mountGroup = mountGroup;
  g.userData.isOwl = loadout.mount === 'owl';
  g.userData.isSpider = loadout.mount === 'spider';

  enableShadows(g, true, true);
  return g;
}

// ------------------------------------------------------------------
// Friendly Units: Villagers, Armored Knights & Tower Golems
// ------------------------------------------------------------------
export function createVillagerMesh(): THREE.Group {
  const g = new THREE.Group();
  const shirtCols = ['#5f8299', '#b86d52', '#7a9168', '#c7a45c'];
  const col = shirtCols[Math.floor(Math.random() * shirtCols.length)];
  cylPart(g, 0.18, 0.27, 0.62, 6, col, 0, 0.33, 0, true, 0.35);
  addPart(g, new THREE.DodecahedronGeometry(0.19, 0), '#e2c1a0', 0, 0.78, 0, false);
  cylPart(g, 0.26, 0.3, 0.09, 6, '#c7b07b', 0, 0.94, 0, true, 0.35);
  const bundle = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.18, 0),
    matte('#8f704c', 0.92)
  );
  bundle.position.set(0, 0.56, 0.25);
  bundle.visible = false;
  g.add(bundle);
  g.userData.bundle = bundle;
  return g;
}

export function createSoldierMesh(): THREE.Group {
  const g = new THREE.Group();
  cylPart(g, 0.24, 0.31, 0.74, 6, '#506f8c', 0, 0.38, 0, true, 0.42);
  boxPart(g, 0.42, 0.34, 0.3, '#b8b4a6', 0, 0.5, 0, true, 0.4);
  addPart(g, new THREE.DodecahedronGeometry(0.21, 0), '#b0aca0', 0, 0.92, 0, true, 0.38);
  boxPart(g, 0.08, 0.22, 0.28, '#c9a658', 0, 1.12, -0.02, false);
  // Shield in left hand
  boxPart(g, 0.08, 0.44, 0.36, '#b8624d', -0.34, 0.5, 0.14, true, 0.42);
  // Sword pivot in right hand
  const sword = new THREE.Group();
  sword.position.set(0.32, 0.54, 0.1);
  boxPart(sword, 0.07, 0.72, 0.11, '#d6d2c4', 0, 0.3, 0.16, true, 0.38).rotation.x = 0.45;
  boxPart(sword, 0.22, 0.07, 0.07, '#c9a658', 0, 0.02, 0.04, false);
  g.add(sword);
  g.userData.sword = sword;
  return g;
}

export function createTowerGolemMesh(): THREE.Group {
  const g = new THREE.Group();
  boxPart(g, 0.96, 0.96, 0.72, '#bfb8a4', 0, 0.98, 0, true, 0.52);
  boxPart(g, 0.52, 0.42, 0.48, '#ccc6b2', 0, 1.66, 0.04, true, 0.5);
  addPart(
    g,
    new THREE.OctahedronGeometry(0.24, 0),
    '#d7a66d',
    0,
    1.04,
    0.38,
    false,
    0,
    '#d7a66d',
    0.75
  );
  for (const sx of [-0.28, 0.28]) {
    boxPart(g, 0.3, 0.54, 0.34, '#9b9582', sx, 0.28, 0, true, 0.48);
  }
  boxPart(g, 0.34, 0.82, 0.34, '#ada693', -0.68, 0.86, 0.04, true, 0.48);
  const armR = new THREE.Group();
  armR.position.set(0.68, 1.24, 0.04);
  boxPart(armR, 0.36, 0.88, 0.36, '#ada693', 0, -0.4, 0, true, 0.48);
  g.add(armR);
  g.userData.armR = armR;
  return g;
}

// ------------------------------------------------------------------
// Enemies — /art-style's charming terracotta-crimson inked demons!
// ------------------------------------------------------------------
let impVariant = 0;

export function createEnemyMesh(kind: EnemyKind): THREE.Group {
  const g = new THREE.Group();
  const spec = ENEMY_SPECS[kind];
  const eyeMat = new THREE.MeshBasicMaterial({ color: spec.accentColor });

  if (kind === 'imp') {
    // Direct tribute to /art-style's adorable-fierce createEnemy()!
    const v = impVariant++;
    const skin = v % 3 === 0 ? '#b96c6c' : v % 3 === 1 ? '#aa6265' : '#c17a68';
    const body = addPart(g, new THREE.IcosahedronGeometry(0.42, 0), skin, 0, 0.56, 0, true, 0.34);
    body.scale.set(1.02, 1.18, 0.87);
    addPart(g, new THREE.IcosahedronGeometry(0.29, 0), skin, 0, 1.12, 0.04, true, 0.34);
    for (const x of [-0.22, 0.22]) {
      const horn = cylPart(g, 0, 0.12, 0.4, 5, '#594c4e', x, 1.44, 0.05, false);
      horn.rotation.z = x > 0 ? -0.32 : 0.32;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 5, 4), eyeMat);
      eye.position.set(x * 0.55, 1.15, 0.29);
      g.add(eye);
      cylPart(g, 0.09, 0.11, 0.38, 5, '#804f53', x * 1.25, 0.22, 0, false);
    }
    g.scale.setScalar(v % 4 === 0 ? 1.06 : 0.94);
  } else if (kind === 'brute') {
    const body = addPart(g, new THREE.IcosahedronGeometry(0.66, 0), spec.bodyColor, 0, 0.95, 0, true, 0.42);
    body.scale.set(1.18, 1.14, 0.92);
    addPart(g, new THREE.IcosahedronGeometry(0.38, 0), spec.bodyColor, 0, 1.72, 0.1, true, 0.42);
    for (const sx of [-0.34, 0.34]) {
      const horn = cylPart(g, 0, 0.14, 0.58, 5, '#54474a', sx, 2.08, 0.08, true, 0.38);
      horn.rotation.z = sx > 0 ? -0.45 : 0.45;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.08), eyeMat);
      eye.position.set(sx * 0.42, 1.76, 0.44);
      g.add(eye);
      boxPart(g, 0.34, 0.3, 0.38, '#5f565c', sx * 2.1, 1.42, 0, true, 0.45);
      cylPart(g, 0.16, 0.18, 0.52, 5, '#6b3e42', sx * 1.1, 0.28, 0, false);
    }
    const club = cylPart(g, 0.22, 0.1, 1.25, 6, '#6e5742', 0.86, 1.02, 0.34, true, 0.46);
    club.rotation.x = 0.6;
  } else if (kind === 'caster') {
    cylPart(g, 0.24, 0.46, 1.26, 6, spec.bodyColor, 0, 0.65, 0, true, 0.42);
    addPart(g, new THREE.IcosahedronGeometry(0.28, 0), '#4a3d52', 0, 1.44, 0.02, true, 0.38);
    const hood = cylPart(g, 0.04, 0.38, 0.58, 6, '#584666', 0, 1.78, -0.06, true, 0.44);
    hood.rotation.x = -0.22;
    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.06), eyeMat);
      eye.position.set(sx, 1.44, 0.26);
      g.add(eye);
    }
    cylPart(g, 0.04, 0.05, 1.65, 5, '#5b4b43', 0.46, 0.94, 0.2, false);
    addPart(
      g,
      new THREE.OctahedronGeometry(0.18, 0),
      '#d1a4df',
      0.46,
      1.86,
      0.2,
      false,
      0,
      '#9d6bb0',
      0.85
    );
  } else if (kind === 'bat') {
    const body = addPart(g, new THREE.IcosahedronGeometry(0.36, 0), spec.bodyColor, 0, 1.68, 0, true, 0.38);
    body.scale.set(0.92, 0.88, 1.15);
    for (const sx of [-0.12, 0.12]) {
      const ear = cylPart(g, 0, 0.09, 0.28, 4, '#423952', sx * 1.4, 2.02, 0.05, false);
      ear.rotation.z = sx > 0 ? -0.25 : 0.25;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), eyeMat);
      eye.position.set(sx, 1.72, 0.34);
      g.add(eye);
    }
    const wings: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(sx * 0.28, 1.74, 0);
      const wing = boxPart(wp, 0.92, 0.08, 0.56, '#6a5b7a', sx * 0.46, 0, -0.05, true, 0.38);
      wing.rotation.y = sx * -0.18;
      wings.push(wp);
      g.add(wp);
    }
    g.userData.wings = wings;
  } else if (kind === 'catapult') {
    boxPart(g, 1.65, 0.38, 2.1, '#6b5542', 0, 0.58, 0, true, 0.56);
    for (const sx of [-0.9, 0.9]) {
      for (const sz of [-0.66, 0.66]) {
        const w = cylPart(g, 0.42, 0.42, 0.18, 8, '#4f4339', sx, 0.42, sz, true, 0.5);
        w.rotation.z = Math.PI / 2;
      }
      boxPart(g, 0.18, 1.12, 0.22, '#5c4a3a', sx * 0.65, 1.24, 0.18, true, 0.52);
    }
    const arm = boxPart(g, 0.2, 0.2, 2.1, '#7d644c', 0, 1.48, -0.35, true, 0.52);
    arm.rotation.x = 0.24;
    addPart(
      g,
      new THREE.DodecahedronGeometry(0.36, 0),
      '#e59d63',
      0,
      1.78,
      -1.2,
      true,
      0.4,
      '#d46a2f',
      0.65
    );
  } else if (kind === 'warden') {
    // Iron Warden: plated demon knight behind a tower shield
    const body = addPart(g, new THREE.IcosahedronGeometry(0.6, 0), '#5d6168', 0, 0.98, 0, true, 0.45);
    body.scale.set(1.1, 1.2, 0.95);
    addPart(g, new THREE.IcosahedronGeometry(0.34, 0), '#7a4a4e', 0, 1.78, 0.04, true, 0.42);
    const helm = cylPart(g, 0.3, 0.4, 0.42, 6, '#8a9099', 0, 1.9, 0, true, 0.5);
    helm.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.06), eyeMat);
    visor.position.set(0, 1.86, 0.38);
    g.add(visor);
    for (const sx of [-0.28, 0.28]) {
      const horn = cylPart(g, 0, 0.1, 0.42, 5, '#d8d2c0', sx, 2.24, 0, false);
      horn.rotation.z = sx > 0 ? -0.5 : 0.5;
      boxPart(g, 0.38, 0.28, 0.42, '#8a9099', sx * 2.2, 1.44, 0, true, 0.5);
      cylPart(g, 0.15, 0.17, 0.5, 5, '#4e5258', sx * 1.1, 0.26, 0, false);
    }
    const shield = boxPart(g, 1.0, 1.35, 0.14, '#7b828c', 0.12, 1.0, 0.62, true, 0.6);
    shield.rotation.y = -0.12;
    addPart(g, new THREE.OctahedronGeometry(0.16, 0), spec.accentColor, 0.12, 1.12, 0.72, false, 0, '#58b6ff', 0.9);
    cylPart(g, 0.05, 0.05, 1.5, 5, '#5b4b43', -0.7, 1.2, 0.2, false);
  } else if (kind === 'hulk') {
    // Bile Hulk: bloated, glowing-boil brute
    const belly = addPart(g, new THREE.IcosahedronGeometry(0.92, 1), spec.bodyColor, 0, 1.05, 0, true, 0.4);
    belly.scale.set(1.12, 1.0, 1.08);
    addPart(g, new THREE.IcosahedronGeometry(0.34, 0), '#6a7542', 0, 2.05, 0.18, true, 0.4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPart(
        g,
        new THREE.IcosahedronGeometry(0.16 + (i % 2) * 0.06, 0),
        '#cfe36b',
        Math.cos(a) * 0.86,
        1.0 + Math.sin(i * 1.7) * 0.4,
        Math.sin(a) * 0.86,
        false,
        0,
        '#a9c43a',
        0.85
      );
    }
    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), eyeMat);
      eye.position.set(sx, 2.1, 0.46);
      g.add(eye);
    }
    for (const sx of [-0.55, 0.55]) {
      cylPart(g, 0.2, 0.24, 0.5, 6, '#5d6638', sx, 0.25, 0, false);
      boxPart(g, 0.3, 0.7, 0.3, '#6a7542', sx * 1.85, 1.15, 0.1, true, 0.4);
    }
  } else if (kind === 'wraith') {
    // Grave Wraith: translucent hooded spirit with trailing tatters
    const ghostMat = new THREE.MeshStandardMaterial({
      color: spec.bodyColor,
      emissive: '#3d8c7c',
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      flatShading: true,
      roughness: 0.9,
    });
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 7, 1, true), ghostMat);
    robe.position.set(0, 1.25, 0);
    robe.rotation.x = Math.PI;
    g.add(robe);
    const hood = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), ghostMat);
    hood.position.set(0, 2.15, 0);
    g.add(hood);
    for (const sx of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), eyeMat);
      eye.position.set(sx, 2.15, 0.3);
      g.add(eye);
    }
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 5), ghostMat);
      arm.position.set(sx * 0.55, 1.65, 0.2);
      arm.rotation.z = sx * 1.1;
      g.add(arm);
    }
    g.userData.ghost = true;
  } else if (kind === 'shaman') {
    // Blood Shaman: hunched demon priest with a skull-topped totem
    cylPart(g, 0.22, 0.44, 1.1, 6, spec.bodyColor, 0, 0.58, 0, true, 0.42);
    addPart(g, new THREE.IcosahedronGeometry(0.27, 0), '#6e3a3e', 0, 1.3, 0.1, true, 0.38);
    for (let i = 0; i < 5; i++) {
      const a = -0.8 + i * 0.4;
      const f = cylPart(g, 0, 0.06, 0.42, 4, i % 2 ? '#e8d889' : '#d06a50', Math.sin(a) * 0.22, 1.6, -0.05 + Math.cos(a) * 0.05, false);
      f.rotation.z = -a * 0.8;
    }
    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.05), eyeMat);
      eye.position.set(sx, 1.32, 0.34);
      g.add(eye);
    }
    cylPart(g, 0.04, 0.05, 1.9, 5, '#5b4b43', 0.5, 1.0, 0.18, false);
    addPart(g, new THREE.DodecahedronGeometry(0.17, 0), '#e9e2cf', 0.5, 2.0, 0.18, true, 0.4);
    const orb = addPart(g, new THREE.OctahedronGeometry(0.13, 0), spec.accentColor, 0.5, 2.3, 0.18, false, 0, '#36d66a', 1.0);
    g.userData.orb = orb;
  } else {
    // Boss: Brimstone Dreadlord (commanding matte inked diorama boss!)
    const torso = addPart(g, new THREE.IcosahedronGeometry(1.05, 0), spec.bodyColor, 0, 1.78, 0, true, 0.5);
    torso.scale.set(1.18, 1.22, 0.92);
    addPart(g, new THREE.IcosahedronGeometry(0.55, 0), '#4a3138', 0, 3.05, 0.14, true, 0.48);
    // Ember chest core
    addPart(
      g,
      new THREE.OctahedronGeometry(0.34, 0),
      '#f0b169',
      0,
      1.95,
      0.92,
      false,
      0,
      '#db6e30',
      0.95
    );
    // Sweeping dark horns + gilded boss crown
    const crown = cylPart(g, 0.52, 0.46, 0.22, 6, '#c9a658', 0, 3.48, 0.12, true, 0.46);
    crown.castShadow = true;
    for (const sx of [-0.52, 0.52]) {
      const h1 = cylPart(g, 0.12, 0.22, 0.85, 5, '#3d3336', sx, 3.46, 0.06, true, 0.45);
      h1.rotation.z = sx > 0 ? -0.62 : 0.62;
      const h2 = cylPart(g, 0, 0.12, 0.62, 5, '#c9a658', sx * 1.55, 3.92, 0.06, false);
      h2.rotation.z = sx > 0 ? -0.18 : 0.18;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), eyeMat);
      eye.position.set(sx * 0.4, 3.08, 0.64);
      g.add(eye);
      boxPart(g, 0.58, 0.48, 0.58, '#4e4147', sx * 2.25, 2.55, 0, true, 0.5);
      cylPart(g, 0.28, 0.32, 0.95, 6, '#4a2e34', sx * 1.0, 0.48, 0, true, 0.45);
    }
    // Great Dread Axe
    cylPart(g, 0.09, 0.11, 2.85, 5, '#4c413c', 1.38, 1.85, 0.5, false).rotation.x = 0.35;
    boxPart(g, 0.16, 0.92, 0.72, '#82777a', 1.38, 2.75, 0.95, true, 0.55).rotation.x = 0.35;
  }

  enableShadows(g, true, true);
  return g;
}

// ------------------------------------------------------------------
// Resource Nodes — Direct /art-style Trees, Rocks & Crystal Deposits!
// ------------------------------------------------------------------
const GLADE_TREE_TINTS = [
  '#9c9b6c',
  '#b1a16e',
  '#869675',
  '#798774',
  '#b49a67',
  '#777e6d',
  '#ada47c',
];

export function createTreeMesh(palette: LevelDef['palette'], variant: number): THREE.Group {
  const g = new THREE.Group();
  const isGlade = palette.name === 'Golden Glade';
  const tint = isGlade
    ? GLADE_TREE_TINTS[Math.abs(variant) % GLADE_TREE_TINTS.length]
    : [palette.treeA, palette.treeB, palette.treeC][Math.abs(variant) % 3];

  const isPine = Math.abs(variant) % 3 === 0;
  // Direct /art-style createTree() proportions scaled nicely for /base's island
  cylPart(g, 0.15, 0.22, 0.96, 5, '#665949', 0, 0.48, 0, false);

  if (isPine) {
    cylPart(g, 0, 0.86, 1.68, 6, tint, 0, 1.54, 0, true, 0.54);
    cylPart(
      g,
      0,
      0.64,
      1.3,
      6,
      new THREE.Color(tint).multiplyScalar(1.09),
      0,
      2.26,
      0,
      true,
      0.54
    );
    cylPart(g, 0, 0.44, 1.02, 6, tint, 0, 2.86, 0, true, 0.54);
  } else {
    const crown = addPart(
      g,
      new THREE.IcosahedronGeometry(1.04, 0),
      tint,
      0,
      2.02,
      0,
      true,
      0.52
    );
    crown.scale.set(0.82, 1.26, 0.84);
    const side = addPart(
      g,
      new THREE.IcosahedronGeometry(0.62, 0),
      new THREE.Color(tint).multiplyScalar(0.91),
      -0.52,
      1.66,
      0.16,
      false
    );
    side.scale.set(0.84, 1.08, 0.88);
  }
  return g;
}

export function createRockNodeMesh(rockColor: string): THREE.Group {
  const g = new THREE.Group();
  // Direct /art-style flattened inked DodecahedronGeometry limestone boulders!
  const main = addPart(g, new THREE.DodecahedronGeometry(0.92, 0), rockColor, 0, 0.4, 0, true, 0.55);
  main.scale.set(1.22, 0.62, 0.9);
  const sub = addPart(
    g,
    new THREE.DodecahedronGeometry(0.5, 0),
    new THREE.Color(rockColor).multiplyScalar(0.92),
    0.72,
    0.22,
    0.34,
    true,
    0.5
  );
  sub.scale.set(1.1, 0.58, 0.9);
  return g;
}

// /art-style's gorgeous luminous teal-jade crystal gold outcrops!
export function createBerryBushMesh(): THREE.Group {
  const g = new THREE.Group();
  const base = addPart(g, new THREE.DodecahedronGeometry(0.68, 0), '#8f8b7d', 0, 0.16, 0, true, 0.45);
  base.scale.set(1.28, 0.36, 1.05);

  const berries = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i === 1 ? '#8acbb5' : '#7bbca8',
      emissive: '#3c8c83',
      emissiveIntensity: 0.58,
      flatShading: true,
      roughness: 0.4,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 + i * 0.1, 0), mat);
    crystal.position.set((i - 1) * 0.42, 0.46 + i * 0.14, (i % 2) * 0.24 - 0.1);
    crystal.scale.set(0.82, 1.32, 0.82);
    crystal.rotation.set((i - 1) * 0.14, i * 0.8, (i - 1) * -0.18);
    crystal.castShadow = true;
    outlined(crystal, 0.38);
    berries.add(crystal);
  }
  // Small warm gold mineral fleck accent so gold reward reads clearly
  const fleck = addPart(
    berries,
    new THREE.OctahedronGeometry(0.18, 0),
    '#e4c672',
    -0.08,
    0.34,
    0.36,
    false,
    0,
    '#c79e42',
    0.45
  );
  fleck.castShadow = false;
  g.add(berries);
  g.userData.berries = berries;
  return g;
}

export function createRuneShrineMesh(school: MagicSchool): THREE.Group {
  const g = new THREE.Group();
  const sm = SCHOOL_META[school];
  cylPart(g, 0.68, 0.86, 0.56, 8, '#b8b29b', 0, 0.28, 0, true, 0.55);
  cylPart(g, 0.56, 0.64, 0.16, 8, '#d4c9aa', 0, 0.62, 0, true, 0.5);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.045, 5, 18),
    matte('#b6a06c', 0.78, 0.12)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.86;
  g.add(ring);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: sm.color,
      emissive: sm.color,
      emissiveIntensity: 0.85,
      flatShading: true,
      roughness: 0.28,
    })
  );
  gem.position.y = 1.48;
  gem.castShadow = true;
  outlined(gem, 0.35);
  g.add(gem);
  g.userData.gem = gem;
  return g;
}

export function createChestMesh(): THREE.Group {
  const g = new THREE.Group();
  boxPart(g, 1.08, 0.56, 0.74, '#7a5a3d', 0, 0.28, 0, true, 0.56);
  boxPart(g, 1.12, 0.22, 0.78, '#664a32', 0, 0.64, 0, true, 0.56);
  for (const bx of [-0.36, 0.36]) {
    boxPart(g, 0.11, 0.76, 0.8, '#c9a658', bx, 0.42, 0, false);
  }
  boxPart(g, 0.22, 0.24, 0.1, '#e6cb7a', 0, 0.52, 0.41, true, 0.4);
  return g;
}

export function createExplosiveBarrelMesh(): THREE.Group {
  const g = new THREE.Group();
  cylPart(g, 0.42, 0.39, 0.96, 8, '#b35547', 0, 0.48, 0, true, 0.56);
  for (const hy of [0.22, 0.74]) {
    cylPart(g, 0.44, 0.44, 0.08, 8, '#4f4640', 0, hy, 0, false);
  }
  cylPart(g, 0.03, 0.03, 0.24, 4, '#d9cba8', 0, 1.06, 0, false);
  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: '#f5cc6e' })
  );
  spark.position.y = 1.24;
  g.add(spark);
  g.userData.spark = spark;
  return g;
}

export function createDraftCircleMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(1.42, 1.78, 28),
    new THREE.MeshBasicMaterial({
      color: '#ebd08a',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.08;
  g.add(outer);

  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 24),
    new THREE.MeshBasicMaterial({
      color: '#f2dea0',
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.06;
  g.add(inner);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: '#f4dc95',
      emissive: '#e6bd60',
      emissiveIntensity: 0.9,
      flatShading: true,
      roughness: 0.25,
    })
  );
  gem.position.y = 1.45;
  outlined(gem, 0.35);
  g.add(gem);

  g.userData.gem = gem;
  g.userData.outer = outer;
  return g;
}

export function createTwisterMesh(color: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const r = 0.5 + i * 0.42;
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 1.15, r * 0.72, 0.65, 8, 1, true),
      mat
    );
    cone.position.y = 0.45 + i * 0.62;
    g.add(cone);
  }
  return g;
}

export function createMiniBar(
  width: number,
  color: string
): { group: THREE.Group; fill: THREE.Mesh } {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.14, 0.22),
    new THREE.MeshBasicMaterial({
      color: '#2e2925',
      transparent: true,
      opacity: 0.88,
      depthTest: false,
    })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.12),
    new THREE.MeshBasicMaterial({
      color,
      depthTest: false,
    })
  );
  fill.position.z = 0.01;
  group.add(bg, fill);
  group.renderOrder = 10;
  return { group, fill };
}

// ------------------------------------------------------------------
// Level Twist Props — Meteor warning sigil & Mana Well crystal
// ------------------------------------------------------------------
export function createMeteorWarningMesh(radius: number): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.86, radius, 40),
    new THREE.MeshBasicMaterial({
      color: '#ff6a2a',
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  g.add(ring);
  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshBasicMaterial({
      color: '#ff3d1f',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = 0.01;
  g.add(fill);
  g.userData.fill = fill;
  g.userData.ring = ring;
  return g;
}

export function createManaWellMesh(color: string): THREE.Group {
  const g = new THREE.Group();
  cylPart(g, 0.7, 0.85, 0.22, 7, '#6c6578', 0, 0.11, 0, true, 0.5);
  const crystalMat = matte(color, 0.85, 0, color, 0.9);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
    c.position.set(Math.cos(a) * 0.38, 0.45, Math.sin(a) * 0.38);
    c.scale.set(0.7, 1.4, 0.7);
    g.add(c);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), crystalMat);
  core.position.y = 1.15;
  core.scale.set(0.8, 1.5, 0.8);
  g.add(core);
  g.userData.core = core;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.25, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  g.add(halo);
  enableShadows(g, true, false);
  return g;
}
