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

// Shared helper to create crisp matte flat-shaded low-poly materials
export function matte(
  color: THREE.ColorRepresentation,
  roughness = 0.86,
  metalness = 0.05,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

export function glossy(
  color: THREE.ColorRepresentation,
  roughness = 0.34,
  metalness = 0.42,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    emissive: emissive ?? 0x000000,
    emissiveIntensity,
  });
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

// Deterministic pseudo-random helper for crisp reproducible island facets
function hash2(x: number, z: number, seed = 13.37): number {
  const s = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Evaluates radial island edge factor so island silhouette has charming organic low-poly coves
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
    Math.sin(angle * 3 + level.index * 1.4) * 1.2 +
    Math.cos(angle * 5 - level.index * 0.9) * 0.75;
  // Slightly bulge out along bridge lanes for clean road landings
  let laneBulge = 0;
  for (const la of level.laneAngles) {
    let diff = Math.abs(Math.atan2(Math.sin(angle - la), Math.cos(angle - la)));
    if (diff < 0.35) {
      laneBulge = Math.max(laneBulge, (1 - diff / 0.35) * 1.6);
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
    const perp = Math.abs(-x * dz + z * dx);
    // Subtle road S-curve
    const sway = Math.sin(proj * 0.22 + la * 2.0) * 1.15;
    if (Math.abs(perp - Math.abs(sway) * 0.45) < width) {
      const signedPerp = -x * dz + z * dx - sway;
      if (Math.abs(signedPerp) < width) return true;
    }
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
  const edgeFade = dist > 20 ? Math.max(0, 1 - (dist - 20) / 7) : dist < 5 ? Math.max(0, (dist - 2.5) / 2.5) : 1;
  const sway = Math.sin(dist * 0.22 + laneAngle * 2.0) * 1.25 * edgeFade;
  return {
    x: dx * dist + px * sway,
    z: dz * dist + pz * sway,
  };
}

export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Subtle elevated central castle terrace (flat center up to r=5.2, smooth ramp to r=8.2)
  if (r <= 5.2) return 0.42;
  if (r < 8.2) {
    const t = (r - 5.2) / 3.0;
    const smooth = t * t * (3 - 2 * t);
    return 0.42 * (1 - smooth);
  }
  return 0;
}

// ------------------------------------------------------------------
// Sky Dome Gradient Shader (crisp day ↔ sunset ↔ midnight transitions)
// ------------------------------------------------------------------
export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  topColor: THREE.Color;
  horizonColor: THREE.Color;
}

export function createSkyDome(): SkyDomeHandle {
  const topColor = new THREE.Color('#4e9be0');
  const horizonColor = new THREE.Color('#d9f0fa');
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
        float t = pow(clamp(h * 1.35 + 0.08, 0.0, 1.0), 0.72);
        vec3 col = mix(uHorizon, uTop, t);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(190, 20, 14), mat);
  return { mesh, topColor, horizonColor };
}

// ------------------------------------------------------------------
// Stepped Low-Poly Diorama Island, Stratified Cliffs, Bridges & Water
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
  const group = new THREE.Group();
  const portalGlows: THREE.MeshStandardMaterial[] = [];
  const lanternGlows: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const portalPositions: THREE.Vector3[] = [];
  const foamRings: THREE.Mesh[] = [];
  const bannerMeshes: THREE.Mesh[] = [];
  const clouds: THREE.Group[] = [];
  const laneBeads: THREE.Mesh[][] = [];

  const grassA = new THREE.Color(p.grassA);
  const grassB = new THREE.Color(p.grassB);
  const grassC = new THREE.Color(p.grassC);
  const plateauCol = new THREE.Color(p.plateauTop);
  const pathCol = new THREE.Color(p.pathColor);
  const cliffTopCol = new THREE.Color(p.cliffTop);
  const cliffMidCol = new THREE.Color(p.cliffMid);
  const cliffBotCol = new THREE.Color(p.cliffBot);

  // Build radial triangulated island top surface for ultra-clean faceted low-poly shading
  const rings = 14;
  const segs = 44;
  const positions: number[] = [];
  const colors: number[] = [];

  const ringPts: { x: number; y: number; z: number }[][] = [];
  for (let ri = 1; ri <= rings; ri++) {
    const frac = ri / rings;
    const pts: { x: number; y: number; z: number }[] = [];
    for (let si = 0; si < segs; si++) {
      const ang = (si / segs) * Math.PI * 2;
      const edgeR = getIslandRadiusAtAngle(level, ang);
      const jitterR =
        ri < rings ? (hash2(ri, si, level.index) - 0.5) * 0.65 : 0;
      const r = edgeR * frac + jitterR;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const baseH = getTerrainHeight(x, z);
      const bump =
        ri < rings && r > 7.5
          ? (hash2(si * 2.1, ri * 3.7, level.index + 5) - 0.5) * 0.14
          : 0;
      const edgeDrop = ri === rings ? -0.18 : 0;
      pts.push({ x, y: baseH + bump + edgeDrop, z });
    }
    ringPts.push(pts);
  }

  const pickFaceColor = (cx: number, cz: number, seed: number): THREE.Color => {
    const r = Math.hypot(cx, cz);
    // Check road proximity
    for (const la of level.laneAngles) {
      const dx = Math.cos(la);
      const dz = Math.sin(la);
      const proj = cx * dx + cz * dz;
      if (proj > 3.6) {
        const rc = getRoadCenterPoint(la, proj);
        const distToRoad = Math.hypot(cx - rc.x, cz - rc.z);
        if (distToRoad < 1.9) {
          const v = (hash2(cx * 0.3, cz * 0.3, seed) - 0.5) * 0.08;
          return pathCol.clone().offsetHSL(0, 0, v);
        }
      }
    }
    if (r < 5.6) {
      const v = (hash2(cx, cz, seed) - 0.5) * 0.04;
      return plateauCol.clone().offsetHSL(0, 0, v);
    }
    const n = hash2(Math.floor(cx * 0.7), Math.floor(cz * 0.7), seed);
    if (n < 0.36) return grassA.clone();
    if (n < 0.72) return grassB.clone();
    return grassC.clone();
  };

  const pushTri = (
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
    c: { x: number; y: number; z: number },
    col: THREE.Color
  ) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    colors.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
  };

  const center = { x: 0, y: getTerrainHeight(0, 0), z: 0 };
  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs;
    const p1 = ringPts[0][si];
    const p2 = ringPts[0][next];
    pushTri(center, p2, p1, pickFaceColor((p1.x + p2.x) / 3, (p1.z + p2.z) / 3, level.index));
  }

  for (let ri = 0; ri < rings - 1; ri++) {
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs;
      const a = ringPts[ri][si];
      const b = ringPts[ri][next];
      const c = ringPts[ri + 1][si];
      const d = ringPts[ri + 1][next];
      const col1 = pickFaceColor((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3, level.index + ri);
      const col2 = pickFaceColor((b.x + d.x + c.x) / 3, (b.z + d.z + c.z) / 3, level.index + ri + 11);
      pushTri(a, b, c, col1);
      pushTri(b, d, c, col2);
    }
  }

  // Stratified stepped low-poly cliff skirt descending into the sea/lava
  const outer = ringPts[rings - 1];
  const strata = [
    { scale: 1.03, y: -1.45, col: cliffTopCol },
    { scale: 1.07, y: -3.2, col: cliffMidCol },
    { scale: 1.13, y: -5.4, col: cliffBotCol },
  ];
  let prevRing = outer;
  for (let st = 0; st < strata.length; st++) {
    const s = strata[st];
    const curRing: { x: number; y: number; z: number }[] = [];
    for (let si = 0; si < segs; si++) {
      const o = outer[si];
      const jag = 1 + (hash2(si, st * 7, level.index + 2) - 0.5) * 0.05;
      curRing.push({
        x: o.x * s.scale * jag,
        y: s.y + (hash2(st, si * 3, level.index) - 0.5) * 0.35,
        z: o.z * s.scale * jag,
      });
    }
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs;
      const shade1 = (hash2(si, st, 9) - 0.5) * 0.07;
      const shade2 = (hash2(si + 3, st, 19) - 0.5) * 0.07;
      pushTri(
        prevRing[si],
        prevRing[next],
        curRing[si],
        s.col.clone().offsetHSL(0, 0, shade1)
      );
      pushTri(
        prevRing[next],
        curRing[next],
        curRing[si],
        s.col.clone().offsetHSL(0, 0, shade2)
      );
    }
    prevRing = curRing;
  }

  const islandGeo = new THREE.BufferGeometry();
  islandGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  islandGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  islandGeo.computeVertexNormals();

  const islandMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.9,
    metalness: 0.02,
  });
  const islandMesh = new THREE.Mesh(islandGeo, islandMat);
  islandMesh.receiveShadow = true;
  islandMesh.castShadow = true;
  group.add(islandMesh);

  // Warm carved cobblestone courtyard apron crowning the central Castle terrace
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(5.55, 5.72, 0.08, 12),
    matte('#dfd3b9', 0.9)
  );
  apron.position.y = 0.43;
  apron.receiveShadow = true;
  group.add(apron);

  // Subtle decorative royal compass inlay beneath the Keep
  const inlay = new THREE.Mesh(
    new THREE.RingGeometry(4.1, 4.45, 12),
    matte('#c9bca2', 0.9)
  );
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.48;
  inlay.receiveShadow = true;
  group.add(inlay);

  // Charming painted wildflower tufts & grass blades scattered across the meadows!
  const flowerCols = p.isLava
    ? ['#ffaa47', '#ffd166', '#e86a38']
    : level.id === 'necropolis'
      ? ['#9be8dc', '#b8a6eb', '#dce8e6']
      : ['#fff6c2', '#ffd147', '#ff8c9e', '#c7b3ff'];
  const tuftMat = matte(p.treeB, 0.9);
  for (let fi = 0; fi < 52; fi++) {
    const ang = hash2(fi, level.index, 77) * Math.PI * 2;
    const maxR = getIslandRadiusAtAngle(level, ang) - 2.1;
    const r = 7.8 + hash2(level.index, fi, 91) * Math.max(2, maxR - 7.8);
    const fx = Math.cos(ang) * r;
    const fz = Math.sin(ang) * r;
    if (isPointNearRoad(level, fx, fz, 2.25)) continue;
    const fy = getTerrainHeight(fx, fz);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), tuftMat);
    blade.position.set(fx, fy + 0.14, fz);
    blade.rotation.y = fi * 0.9;
    group.add(blade);
    if (fi % 2 === 0) {
      const petal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        matte(flowerCols[fi % flowerCols.length], 0.72)
      );
      petal.position.set(fx + 0.14, fy + 0.24, fz + 0.08);
      group.add(petal);
    }
  }

  // Subtle decorative stone curb around central Castle courtyard terrace
  const curbMat = matte('#d4c9b2', 0.88);
  const curbCount = 20;
  for (let i = 0; i < curbCount; i++) {
    const ang = (i / curbCount) * Math.PI * 2;
    let skip = false;
    for (const la of level.laneAngles) {
      if (Math.abs(Math.atan2(Math.sin(ang - la), Math.cos(ang - la))) < 0.25) {
        skip = true;
      }
    }
    if (skip) continue;
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 0.45), curbMat);
    block.position.set(Math.cos(ang) * 5.65, 0.36, Math.sin(ang) * 5.65);
    block.rotation.y = -ang + Math.PI / 2;
    block.castShadow = true;
    block.receiveShadow = true;
    group.add(block);
  }

  // Stylized whitewater foam / molten crust collar hugging the island base
  const foamShape = new THREE.Shape();
  for (let si = 0; si <= segs; si++) {
    const o = outer[si % segs];
    const fx = o.x * 1.11;
    const fy = -o.z * 1.11;
    if (si === 0) foamShape.moveTo(fx, fy);
    else foamShape.lineTo(fx, fy);
  }
  const foamHole = new THREE.Path();
  for (let si = 0; si <= segs; si++) {
    const o = outer[si % segs];
    const fx = o.x * 1.01;
    const fy = -o.z * 1.01;
    if (si === 0) foamHole.moveTo(fx, fy);
    else foamHole.lineTo(fx, fy);
  }
  foamShape.holes.push(foamHole);
  const foamGeo = new THREE.ShapeGeometry(foamShape);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: p.isLava ? '#ffb74d' : '#dcf6ff',
    transparent: true,
    opacity: p.isLava ? 0.82 : 0.68,
  });
  const foam = new THREE.Mesh(foamGeo, foamMat);
  foam.position.y = -2.38;
  group.add(foam);
  foamRings.push(foam);

  // Luminous shallow-water turquoise shelf (or warm orange lava apron) around the island!
  const shelfShape = new THREE.Shape();
  for (let si = 0; si <= segs; si++) {
    const o = outer[si % segs];
    const fx = o.x * 1.3;
    const fy = -o.z * 1.3;
    if (si === 0) shelfShape.moveTo(fx, fy);
    else shelfShape.lineTo(fx, fy);
  }
  const shelfGeo = new THREE.ShapeGeometry(shelfShape);
  shelfGeo.rotateX(-Math.PI / 2);
  const shelf = new THREE.Mesh(
    shelfGeo,
    new THREE.MeshBasicMaterial({
      color: p.isLava ? '#ff8533' : '#5fd9eb',
      transparent: true,
      opacity: p.isLava ? 0.34 : 0.28,
      depthWrite: false,
    })
  );
  shelf.position.y = -2.44;
  group.add(shelf);
  foamRings.push(shelf);

  // Shared warm amber bridge lantern glow material
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe999',
    emissive: '#ffaa2b',
    emissiveIntensity: 0.45,
    flatShading: true,
  });
  lanternGlows.push(lanternGlowMat);

  // Subtle decorative stepping-stone pebbles along roads + pulsing daytime threat beads
  const cobbleMat = matte('#e3d7be', 0.9);
  for (const la of level.laneAngles) {
    const edgeR = getIslandRadiusAtAngle(level, la);
    const beads: THREE.Mesh[] = [];
    for (let d = 6; d < edgeR - 1.5; d += 2.6) {
      const pt = getRoadCenterPoint(la, d);
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.65, 0.08, 6),
        cobbleMat
      );
      stone.position.set(
        pt.x + (hash2(d, la, 3) - 0.5) * 1.1,
        getTerrainHeight(pt.x, pt.z) + 0.02,
        pt.z + (hash2(la, d, 7) - 0.5) * 1.1
      );
      stone.rotation.y = hash2(d, la, 11) * Math.PI;
      stone.receiveShadow = true;
      group.add(stone);

      // Daytime pulsing lane threat bead (shown only on active wave lanes)
      if (d > 10 && Math.floor(d) % 5 < 3) {
        const bead = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          new THREE.MeshBasicMaterial({
            color: '#ff526b',
            transparent: true,
            opacity: 0.55,
          })
        );
        bead.scale.set(1.2, 0.35, 1.2);
        bead.position.set(pt.x, getTerrainHeight(pt.x, pt.z) + 0.14, pt.z);
        bead.visible = false;
        beads.push(bead);
        group.add(bead);
      }
    }
    laneBeads.push(beads);

    // Arched low-poly Stone Bridge + outer Demon Portal Islet!
    const bridgeStart = edgeR - 1.2;
    const bridgeLen = 9.0;
    const isletCenterR = bridgeStart + bridgeLen + 3.2;

    const bridgeGroup = new THREE.Group();
    const deckMat = matte('#cfc3ab', 0.88);
    const railMat = matte('#a89b84', 0.88);
    const woodMat = matte('#7a5230', 0.88);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(bridgeLen, 0.55, 4.1),
      woodMat
    );
    deck.position.set(bridgeStart + bridgeLen * 0.5, -0.15, 0);
    bridgeGroup.add(deck);

    // Bridge plank seams & stone curb rails
    for (const side of [-1.9, 1.9]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(bridgeLen, 0.68, 0.42),
        deckMat
      );
      rail.position.set(bridgeStart + bridgeLen * 0.5, 0.35, side);
      bridgeGroup.add(rail);
      for (const px of [0.1, 0.5, 0.9]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 1.05, 0.62),
          railMat
        );
        post.position.set(bridgeStart + bridgeLen * px, 0.55, side);
        bridgeGroup.add(post);
      }
    }
    // Cozy glowing wooden bridge lantern posts flanking the island landing!
    for (const side of [-1.95, 1.95]) {
      const lPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 0.18), woodMat);
      lPost.position.set(bridgeStart + 0.5, 1.45, side);
      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.55), woodMat);
      lArm.position.set(bridgeStart + 0.5, 2.52, side * 0.88);
      const bulb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        lanternGlowMat
      );
      bulb.position.set(bridgeStart + 0.5, 2.22, side * 0.78);
      bridgeGroup.add(lPost, lArm, bulb);
    }
    // Non-shadow point light warming the bridge at night
    const bLight = new THREE.PointLight('#ffba4f', 0, 12, 1.6);
    bLight.castShadow = false;
    bLight.position.set(
      Math.cos(la) * (bridgeStart + 0.8),
      2.6,
      Math.sin(la) * (bridgeStart + 0.8)
    );
    lanternLights.push(bLight);
    group.add(bLight);

    // Bridge support piers into the water
    for (const px of [0.25, 0.75]) {
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 3.6, 3.6),
        matte(p.cliffMid, 0.9)
      );
      pier.position.set(bridgeStart + bridgeLen * px, -2.0, 0);
      bridgeGroup.add(pier);
    }

    // Outer rocky Spawn Portal Islet
    const islet = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 5.4, 4.8, 7),
      matte(p.cliffMid, 0.9)
    );
    islet.position.set(isletCenterR, -2.4, 0);
    bridgeGroup.add(islet);
    const isletCap = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.48, 7),
      matte('#4b3f4f', 0.9)
    );
    isletCap.position.set(isletCenterR, 0.08, 0);
    bridgeGroup.add(isletCap);

    // Stylized Obsidian Demon Arch Portal
    const archMat = matte('#352d3d', 0.82, 0.12);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.95), archMat);
    pillarL.position.set(isletCenterR + 1.1, 2.3, -1.75);
    pillarL.rotation.x = 0.08;
    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.95), archMat);
    pillarR.position.set(isletCenterR + 1.1, 2.3, 1.75);
    pillarR.rotation.x = -0.08;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.95, 4.5), archMat);
    lintel.position.set(isletCenterR + 1.1, 4.5, 0);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 5), archMat);
    hornL.position.set(isletCenterR + 1.1, 5.45, -1.65);
    hornL.rotation.x = -0.25;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 5), archMat);
    hornR.position.set(isletCenterR + 1.1, 5.45, 1.65);
    hornR.rotation.x = 0.25;
    bridgeGroup.add(pillarL, pillarR, lintel, hornL, hornR);

    const portalGlowMat = new THREE.MeshStandardMaterial({
      color: '#ff3860',
      emissive: '#ff244c',
      emissiveIntensity: 0.95,
      roughness: 0.25,
      flatShading: true,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    portalGlows.push(portalGlowMat);
    const portalDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 3.6),
      portalGlowMat
    );
    portalDisc.rotation.y = Math.PI / 2;
    portalDisc.position.set(isletCenterR + 1.05, 2.25, 0);
    bridgeGroup.add(portalDisc);

    // Warning crimson pennant on bridgehead
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 1.5),
      new THREE.MeshStandardMaterial({
        color: '#d43344',
        side: THREE.DoubleSide,
        flatShading: true,
      })
    );
    banner.position.set(isletCenterR + 0.4, 3.6, -2.0);
    bannerMeshes.push(banner);
    bridgeGroup.add(banner);

    bridgeGroup.rotation.y = -la;
    enableShadows(bridgeGroup, true, true);
    group.add(bridgeGroup);

    portalPositions.push(
      new THREE.Vector3(
        Math.cos(la) * (isletCenterR - 0.3),
        0.15,
        Math.sin(la) * (isletCenterR - 0.3)
      )
    );
  }

  // Distant decorative sea-stack rock islets (Bad North / Thronefall diorama framing!)
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + level.index * 0.45;
    const tooClose = level.laneAngles.some(
      (la) => Math.abs(Math.atan2(Math.sin(ang - la), Math.cos(ang - la))) < 0.32
    );
    if (tooClose) continue;
    const dist = 42 + hash2(i, level.index, 41) * 28;
    const rad = 2.2 + hash2(i, 9, level.index) * 4.5;
    const h = 2.4 + hash2(7, i, level.index) * 5.2;
    const stack = new THREE.Group();
    const rock = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.65, rad * 1.15, h, 6),
      matte(p.cliffMid, 0.92)
    );
    rock.position.y = -2.6 + h * 0.45;
    stack.add(rock);
    if (h > 4.2) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 0.62, rad * 0.68, 0.4, 6),
        matte(p.grassC, 0.9)
      );
      cap.position.y = -2.6 + h * 0.92;
      stack.add(cap);
      // Tiny tree silhouette on sea stack
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 1.0, 5),
        matte('#6b472b')
      );
      trunk.position.y = -2.6 + h + 0.2;
      const top = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95, 0),
        matte(p.treeC)
      );
      top.position.y = -2.6 + h + 1.15;
      stack.add(trunk, top);
    }
    stack.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    stack.rotation.y = hash2(i, 3, 2) * Math.PI * 2;
    enableShadows(stack, false, true);
    group.add(stack);
  }

  // Stylized faceted animated low-poly Ocean / Molten Lava plane
  const waterGeo = new THREE.PlaneGeometry(240, 240, 38, 38);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position;
  const waterBaseY = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) {
    const vx = wPos.getX(i);
    const vz = wPos.getZ(i);
    const jx = (hash2(vx, vz, 1) - 0.5) * 1.4;
    const jz = (hash2(vz, vx, 2) - 0.5) * 1.4;
    wPos.setX(i, vx + jx);
    wPos.setZ(i, vz + jz);
    waterBaseY[i] = -2.55 + (hash2(vx * 0.2, vz * 0.2, 5) - 0.5) * 0.28;
    wPos.setY(i, waterBaseY[i]);
  }
  waterGeo.computeVertexNormals();

  const waterMat = new THREE.MeshStandardMaterial({
    color: p.waterColor,
    roughness: p.isLava ? 0.55 : 0.28,
    metalness: p.isLava ? 0.05 : 0.14,
    flatShading: true,
    emissive: p.waterEmissive ?? p.waterDeep,
    emissiveIntensity: p.isLava ? 0.65 : 0.16,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Drifting flat-shaded low-poly clouds framing the distant horizon sky!
  const cloudMat = new THREE.MeshStandardMaterial({
    color: p.isLava ? '#e8c4b0' : '#fffdf7',
    roughness: 0.95,
    metalness: 0,
    flatShading: true,
    transparent: true,
    opacity: 0.72,
  });
  for (let ci = 0; ci < 9; ci++) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6, 0), cloudMat);
    p1.scale.set(1.5, 0.55, 1.0);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.7, 0), cloudMat);
    p2.scale.set(1.2, 0.5, 0.95);
    p2.position.set(3.2, -0.25, 0.6);
    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), cloudMat);
    p3.scale.set(1.15, 0.45, 0.9);
    p3.position.set(-2.9, -0.35, -0.4);
    cg.add(p1, p2, p3);
    const ang = (ci / 9) * Math.PI * 2;
    const dist = 58 + (ci % 3) * 16;
    cg.position.set(Math.cos(ang) * dist, 15 + (ci % 3) * 4.5, Math.sin(ang) * dist);
    cg.userData.orbitAngle = ang;
    cg.userData.orbitDist = dist;
    cg.userData.orbitSpeed = 0.012 + (ci % 3) * 0.005;
    clouds.push(cg);
    group.add(cg);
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

// Cozy glowing stone-ring campfire beside neutral demon loot chests
export function createCampfireMesh(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = matte('#6d7178', 0.92);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
    rock.position.set(Math.cos(a) * 0.48, 0.1, Math.sin(a) * 0.48);
    g.add(rock);
  }
  const logMat = matte('#5e3b22', 0.9);
  for (let i = 0; i < 2; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 5), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = i * 1.1;
    log.position.y = 0.1;
    g.add(log);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.78, 5),
    new THREE.MeshBasicMaterial({ color: '#ff8a24' })
  );
  flame.position.y = 0.42;
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.46, 4),
    new THREE.MeshBasicMaterial({ color: '#ffe56b' })
  );
  core.position.y = 0.34;
  g.userData.flame = flame;
  g.add(flame, core);
  return g;
}

// ------------------------------------------------------------------
// Wooden Construction / Repair Scaffolding Overlay (Castillon touch!)
// ------------------------------------------------------------------
export function createScaffoldingMesh(radius: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const poleMat = matte('#a67843', 0.9);
  const r = radius * 1.04;
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pole = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, height * 1.05, 0.14),
      poleMat
    );
    pole.position.set(Math.cos(ang) * r, height * 0.5, Math.sin(ang) * r);
    g.add(pole);
  }
  for (const frac of [0.35, 0.72]) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(r * 1.6, 0.12, 0.18),
        poleMat
      );
      bar.position.set(
        Math.cos(ang) * r * 0.72,
        height * frac,
        Math.sin(ang) * r * 0.72
      );
      bar.rotation.y = -ang + Math.PI / 2;
      g.add(bar);
    }
  }
  return g;
}

// ------------------------------------------------------------------
// Buildings — Signature Castillon Ivory-Limestone, Royal Cobalt & Gold
// ------------------------------------------------------------------
export function createCastleMesh(tier: number): THREE.Group {
  const g = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const flags: THREE.Mesh[] = [];

  const stone = matte('#ece4d1', 0.84);
  const stoneTrim = matte('#cfc3ab', 0.88);
  const roofBlue = matte('#2f64c2', 0.72, 0.08);
  const roofBright = matte('#447ee6', 0.68, 0.1);
  const gold = glossy('#f5c245', 0.3, 0.55);
  const wood = matte('#704829', 0.9);
  const winGlow = new THREE.MeshStandardMaterial({
    color: '#ffe899',
    emissive: '#ffaa2e',
    emissiveIntensity: 0.45,
    roughness: 0.3,
    flatShading: true,
  });
  glowMaterials.push(winGlow);

  // Heavy chamfered plinth foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 5.2), stoneTrim);
  base.position.y = 0.45;
  g.add(base);

  // Main fortified keep body
  const keepH = 3.1 + (tier - 1) * 0.6;
  const keep = new THREE.Mesh(new THREE.BoxGeometry(4.1, keepH, 4.1), stone);
  keep.position.y = 0.9 + keepH * 0.5;
  g.add(keep);

  // Parapet collar & merlon battlements
  const collar = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.42, 4.5), stoneTrim);
  collar.position.y = 0.9 + keepH;
  g.add(collar);
  for (let i = -1; i <= 1; i++) {
    for (const s of [-2.05, 2.05]) {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 0.42), stone);
      m1.position.set(i * 1.25, 1.3 + keepH, s);
      g.add(m1);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.68), stone);
      m2.position.set(s, 1.3 + keepH, i * 1.25);
      g.add(m2);
    }
  }

  // Grand central royal cobalt spire
  const towerH = 2.6 + (tier - 1) * 0.95;
  const central = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.65, towerH, 8),
    stone
  );
  central.position.y = 0.9 + keepH + towerH * 0.5;
  g.add(central);

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(1.95, 3.2 + (tier - 1) * 0.65, 8),
    tier >= 3 ? roofBright : roofBlue
  );
  spire.position.y = 0.9 + keepH + towerH + 1.55 + (tier - 1) * 0.32;
  g.add(spire);

  // Gold roof band & finial crown
  const goldBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.48, 0.14, 5, 8),
    gold
  );
  goldBand.rotation.x = Math.PI / 2;
  goldBand.position.y = 0.9 + keepH + towerH + 0.08;
  g.add(goldBand);

  const tipY = 0.9 + keepH + towerH + 3.2 + (tier - 1) * 0.65;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5), gold);
  pole.position.y = tipY + 0.55;
  g.add(pole);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), gold);
  orb.position.y = tipY + 0.05;
  g.add(orb);

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.58),
    new THREE.MeshStandardMaterial({
      color: '#f5c245',
      emissive: '#946209',
      emissiveIntensity: 0.15,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );
  flag.position.set(0.58, tipY + 0.98, 0);
  flags.push(flag);
  g.add(flag);

  // Corner turrets (2 at Tier 1, 4 at Tier 2 & 3!)
  const corners =
    tier === 1
      ? [
          [-2.05, -2.05],
          [2.05, -2.05],
        ]
      : [
          [-2.15, -2.15],
          [2.15, -2.15],
          [-2.15, 2.15],
          [2.15, 2.15],
        ];
  for (const [cx, cz] of corners) {
    const th = keepH + 1.15 + (tier === 3 ? 0.9 : 0);
    const tur = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.88, th, 7),
      stone
    );
    tur.position.set(cx, 0.9 + th * 0.5, cz);
    g.add(tur);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(1.05, 1.9 + (tier === 3 ? 0.5 : 0), 7),
      roofBlue
    );
    cap.position.set(cx, 0.9 + th + 0.9, cz);
    g.add(cap);
    const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gold);
    fin.position.set(cx, 0.9 + th + 1.9 + (tier === 3 ? 0.45 : 0), cz);
    g.add(fin);
  }

  // Tier 3 floating golden crown ring around keep spire!
  if (tier >= 3) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.12, 5, 12),
      glossy('#ffe27a', 0.25, 0.5, '#f5b82e', 0.45)
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = tipY - 1.1;
    g.userData.halo = halo;
    g.add(halo);
  }

  // Warm oak portcullis gate facing +Z (toward camera!)
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.25, 0.55), stoneTrim);
  gateFrame.position.set(0, 1.55, 2.02);
  const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.85, 0.62), wood);
  gateDoor.position.set(0, 1.38, 2.04);
  g.add(gateFrame, gateDoor);

  // Glowing arched windows on all sides
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const wg = new THREE.Group();
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 0.14), winGlow);
    w1.position.set(-0.95, 2.75, 2.08);
    const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 0.14), winGlow);
    w2.position.set(0.95, 2.75, 2.08);
    const wTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.14), winGlow);
    wTop.position.set(0, 0.9 + keepH + towerH * 0.52, 1.54);
    wg.add(w1, w2, wTop);
    wg.rotation.y = ang;
    g.add(wg);
  }

  // Twin flanking gate torches
  for (const sx of [-1.2, 1.2]) {
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), matte('#443c38'));
    sconce.position.set(sx, 2.0, 2.35);
    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      new THREE.MeshBasicMaterial({ color: '#ffca4f' })
    );
    flame.position.set(sx, 2.38, 2.35);
    g.add(sconce, flame);
  }

  g.userData.glowMaterials = glowMaterials;
  g.userData.flags = flags;
  enableShadows(g, true, true);
  return g;
}

export function createTowerMesh(
  tier: number,
  runes: MagicSchool[],
  recipe: TowerRecipe
): THREE.Group {
  const g = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];

  const stone = matte('#ebe3cf', 0.85);
  const trim = matte('#ccc0a8', 0.88);
  const wood = matte('#7b5231', 0.88);
  const roof = matte(recipe.roofColor, 0.68, 0.1);
  const accent = glossy(
    recipe.accentColor,
    0.28,
    0.35,
    recipe.beamColor,
    runes.length > 0 ? 0.55 : 0.0
  );
  glowMaterials.push(accent);

  const shaftH = 2.7 + (tier - 1) * 0.62;
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.38, 0.6, 6),
    trim
  );
  plinth.position.y = 0.3;
  g.add(plinth);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 1.08, shaftH, 6),
    stone
  );
  shaft.position.y = 0.6 + shaftH * 0.5;
  g.add(shaft);

  // Decorative glowing lantern slits
  const slitMat = new THREE.MeshStandardMaterial({
    color: runes.length > 0 ? recipe.accentColor : '#ffe699',
    emissive: runes.length > 0 ? recipe.beamColor : '#ffaa33',
    emissiveIntensity: runes.length > 0 ? 0.7 : 0.35,
    flatShading: true,
  });
  glowMaterials.push(slitMat);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.14), slitMat);
    slit.position.set(Math.cos(a) * 0.92, 0.6 + shaftH * 0.55, Math.sin(a) * 0.92);
    slit.rotation.y = -a + Math.PI / 2;
    g.add(slit);
  }

  // Parapet collar
  const topY = 0.6 + shaftH;
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 0.98, 0.45, 6),
    wood
  );
  collar.position.y = topY + 0.18;
  g.add(collar);

  const parapet = new THREE.Mesh(
    new THREE.CylinderGeometry(1.24, 1.22, 0.42, 6),
    tier >= 2 ? trim : stone
  );
  parapet.position.y = topY + 0.58;
  g.add(parapet);

  // Tier ring accent
  if (tier >= 2) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.1, 5, 6),
      glossy('#f5c245', 0.32, 0.5)
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = topY - 0.1;
    g.add(band);
  }

  // --- Dynamic Elemental Crown based on recipe style! ---
  const crownY = topY + 0.8;
  if (recipe.style === 'arrow') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.18), wood);
      post.position.set(Math.cos(a) * 0.76, crownY + 0.42, Math.sin(a) * 0.76);
      g.add(post);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.36, 1.55, 6), roof);
    cap.position.y = crownY + 1.52;
    g.add(cap);
    const fin = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      glossy('#f5c245')
    );
    fin.position.y = crownY + 2.38;
    g.add(fin);
  } else if (recipe.style === 'catapult' || recipe.style === 'blight_mortar') {
    // Animated swinging low-poly Catapult arm (from Castillon's real update log!)
    const turret = new THREE.Group();
    turret.position.y = crownY + 0.08;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 1.35), wood);
    frameL.position.set(-0.55, 0.46, 0);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 1.35), wood);
    frameR.position.set(0.55, 0.46, 0);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.24), matte('#54463e'));
    cross.position.set(0, 0.82, 0.28);
    // Copper side cog
    const cog = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 0.14, 8),
      glossy('#d98838', 0.35, 0.55)
    );
    cog.rotation.z = Math.PI / 2;
    cog.position.set(0.72, 0.35, 0);
    turret.add(frameL, frameR, cross, cog);

    const armPivot = new THREE.Group();
    armPivot.position.set(0, 0.35, 0.1);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 1.95), wood);
    arm.position.set(0, 0, -0.75);
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.28, 6), roof);
    spoon.position.set(0, 0.14, -1.55);
    const ammo = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      glossy(
        recipe.style === 'blight_mortar' ? '#6eff4d' : '#ff7b24',
        0.3,
        0.1,
        recipe.style === 'blight_mortar' ? '#3be64c' : '#ff5500',
        0.85
      )
    );
    ammo.position.set(0, 0.38, -1.55);
    armPivot.add(arm, spoon, ammo);
    armPivot.rotation.x = -0.28;
    turret.add(armPivot);
    g.userData.turret = turret;
    g.userData.catapultArm = armPivot;
    g.add(turret);
  } else if (recipe.style === 'laser' || recipe.style === 'arcane_bolt') {
    // Floating faceted magenta-violet crystal obelisk
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 4), roof);
      prong.position.set(Math.cos(a) * 0.78, crownY + 0.55, Math.sin(a) * 0.78);
      prong.rotation.z = Math.cos(a) * -0.25;
      prong.rotation.x = Math.sin(a) * 0.25;
      g.add(prong);
    }
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(recipe.style === 'laser' ? 0.72 : 0.55, 0),
      accent
    );
    crystal.scale.set(0.75, 1.7, 0.75);
    crystal.position.y = crownY + 1.65;
    g.userData.crystal = crystal;
    g.add(crystal);

    if (recipe.style === 'laser') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.08, 5, 10),
        glossy('#ffe3ff', 0.2, 0.4, recipe.beamColor, 0.8)
      );
      ring.position.y = crownY + 1.65;
      g.userData.spinRing = ring;
      g.add(ring);
    }
  } else if (recipe.style === 'holy_bolt' || recipe.style === 'solar_pillar') {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.25, 6), roof);
    cap.position.y = crownY + 0.62;
    g.add(cap);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(recipe.style === 'solar_pillar' ? 0.62 : 0.48, 0),
      accent
    );
    crystal.position.y = crownY + 1.9;
    g.userData.crystal = crystal;
    g.add(crystal);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(recipe.style === 'solar_pillar' ? 1.15 : 0.82, 0.1, 5, 10),
      glossy('#ffe780', 0.2, 0.5, '#ffc830', 0.75)
    );
    halo.position.y = crownY + 1.9;
    g.userData.spinRing = halo;
    g.add(halo);
  } else if (recipe.style === 'necro_bolt' || recipe.style === 'twister') {
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.72, 1.1, 5),
      matte('#2e3836', 0.82, 0.15)
    );
    cage.position.y = crownY + 0.52;
    g.add(cage);
    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(recipe.style === 'twister' ? 0.64 : 0.48, 0),
      accent
    );
    crystal.position.y = crownY + 1.75;
    g.userData.crystal = crystal;
    g.add(crystal);
    // Floating emerald swirl chevron ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.09, 4, 7),
      glossy('#85ffba', 0.3, 0.1, '#26e073', 0.8)
    );
    ring.rotation.x = Math.PI / 2.6;
    ring.position.y = crownY + 1.65;
    g.userData.spinRing = ring;
    g.add(ring);
  } else if (recipe.style === 'tesla') {
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.46, 1.65, 8),
      glossy('#c97a34', 0.32, 0.6)
    );
    coil.position.y = crownY + 0.82;
    g.add(coil);
    for (const ry of [0.55, 1.08]) {
      const fin = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.1, 5, 8),
        glossy('#d99048', 0.3, 0.6)
      );
      fin.rotation.x = Math.PI / 2;
      fin.position.y = crownY + ry;
      g.add(fin);
    }
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 0), accent);
    orb.position.y = crownY + 1.85;
    g.userData.crystal = orb;
    g.add(orb);
  } else if (recipe.style === 'golem_forge') {
    const forgeCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.25, 0.65, 6),
      roof
    );
    forgeCap.position.y = crownY + 0.32;
    g.add(forgeCap);
    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.55, 0.65),
      glossy('#f0c24b', 0.35, 0.55)
    );
    anvil.position.y = crownY + 0.92;
    g.add(anvil);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      glossy('#ff8ce6', 0.22, 0.2, '#ff4fd8', 0.85)
    );
    gem.position.y = crownY + 1.82;
    g.userData.crystal = gem;
    g.add(gem);
  } else {
    // aura_spire / triune_beam
    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.0, 6), roof);
    spireRoof.position.y = crownY + 0.5;
    g.add(spireRoof);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), accent);
    core.scale.set(0.9, 1.4, 0.9);
    core.position.y = crownY + 1.75;
    g.userData.crystal = core;
    g.add(core);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.09, 5, 9),
      glossy('#ffe88a', 0.25, 0.4, recipe.beamColor, 0.75)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = crownY + 1.72;
    g.userData.spinRing = ring;
    g.add(ring);
  }

  // Visible 3 Orbiting Rune Gems around the tower crown!
  const runeOrbit = new THREE.Group();
  runeOrbit.position.y = topY + 0.45;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const school = runes[i];
    if (school) {
      const sm = SCHOOL_META[school];
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        glossy(sm.lightColor, 0.18, 0.2, sm.color, 0.95)
      );
      gem.scale.set(0.85, 1.35, 0.85);
      gem.position.set(Math.cos(a) * 1.48, 0.32, Math.sin(a) * 1.48);
      runeOrbit.add(gem);
    } else {
      // Subtle empty socket stud so players know they can socket runes!
      const empty = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        matte('#8b8579', 0.8, 0.15)
      );
      empty.position.set(Math.cos(a) * 1.32, 0.22, Math.sin(a) * 1.32);
      runeOrbit.add(empty);
    }
  }
  g.userData.runeOrbit = runeOrbit;
  g.add(runeOrbit);

  // Subtle floor aura ring for aura / heal towers
  if (recipe.auraDamageBonus > 0 || recipe.healPerSec > 0) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.72, 24),
      new THREE.MeshBasicMaterial({
        color: recipe.beamColor,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);
  }

  g.userData.fireHeight = crownY + 1.75;
  g.userData.glowMaterials = glowMaterials;
  enableShadows(g, true, true);
  return g;
}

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
  const stone = matte('#ebe3cf', 0.86);
  const trim = matte('#cbc0a9', 0.88);
  const wood = matte('#7d5231', 0.9);
  // Castillon's patch note: Tier 3 Lumberyard, Quarry & Silo get signature blue roofs!
  const blueRoof = matte('#2f64c2', 0.72, 0.08);
  const winGlow = new THREE.MeshStandardMaterial({
    color: '#ffeb9e',
    emissive: '#ffaa2e',
    emissiveIntensity: 0.4,
    flatShading: true,
  });
  glowMaterials.push(winGlow);

  if (type === 'wall') {
    const h = 1.65 + (tier - 1) * 0.45;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, h, 1.25), stone);
    base.position.y = h * 0.5;
    g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 1.42), trim);
    cap.position.y = h + 0.08;
    g.add(cap);
    for (const mx of [-0.82, 0, 0.82]) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.36), stone);
      merlon.position.set(mx, h + 0.38, 0.48);
      const merlonB = merlon.clone();
      merlonB.position.z = -0.48;
      g.add(merlon, merlonB);
    }
    if (tier >= 2) {
      for (const sx of [-1.05, 1.05]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.48, h + 0.55, 6),
          tier === 3 ? blueRoof : trim
        );
        post.position.set(sx, (h + 0.55) * 0.5, 0);
        g.add(post);
      }
    }
  } else if (type === 'homestead') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.35 + (tier - 1) * 0.35, 1.85),
      stone
    );
    body.position.y = (1.35 + (tier - 1) * 0.35) * 0.5;
    g.add(body);
    const roofCol = tier >= 3 ? '#2f64c2' : tier === 2 ? '#c94f38' : '#db6a44';
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 1.35, 4),
      matte(roofCol, 0.78)
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.35 + (tier - 1) * 0.35 + 0.64;
    g.add(roof);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.36), trim);
    chim.position.set(0.55, 1.9 + (tier - 1) * 0.35, -0.35);
    g.add(chim);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.14), wood);
    door.position.set(0, 0.4, 0.93);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.14), winGlow);
    win.position.set(0.56, 0.78, 0.93);
    const win2 = win.clone();
    win2.position.x = -0.56;
    g.add(door, win, win2);
  } else if (type === 'lumberyard') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.25, 2.2), trim);
    pad.position.y = 0.12;
    g.add(pad);
    const shed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.5), wood);
    shed.position.set(-0.35, 0.9, -0.15);
    g.add(shed);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.32, 1.85),
      tier >= 3 ? blueRoof : matte('#538c3e', 0.82)
    );
    roof.position.set(-0.35, 1.72, -0.15);
    roof.rotation.z = 0.2;
    g.add(roof);
    // Stacked freshly cut logs
    const logMat = matte('#9c6839', 0.88);
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 1.25, 6),
        logMat
      );
      log.rotation.x = Math.PI / 2;
      log.position.set(0.75 + (i % 2) * 0.34, 0.42 + (i === 2 ? 0.3 : 0), 0.15);
      g.add(log);
    }
    const saw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.08, 8),
      glossy('#c6d1de', 0.28, 0.72)
    );
    saw.rotation.x = Math.PI / 2;
    saw.position.set(0.52, 0.65, -0.6);
    g.userData.spinner = saw;
    g.userData.spinAxis = 'y';
    g.add(saw);
  } else if (type === 'quarry') {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.6, 0.35, 6),
      matte('#8893a1', 0.9)
    );
    pad.position.y = 0.18;
    g.add(pad);
    const hut = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.25, 1.25), stone);
    hut.position.set(-0.45, 0.9, -0.2);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.95, 4),
      tier >= 3 ? blueRoof : matte('#606d7d', 0.82)
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.45, 2.0, -0.2);
    g.add(hut, roof);
    // Timber crane lifting chiseled stone block
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.3, 0.2), wood);
    mast.position.set(0.62, 1.3, 0.15);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.18), wood);
    arm.position.set(0.95, 2.25, 0.15);
    arm.rotation.z = 0.22;
    const block = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      matte('#aeb8c4', 0.86)
    );
    block.position.set(0.85, 0.75, 0.45);
    g.add(mast, arm, block);
  } else if (type === 'mill') {
    // Iconic cozy Windmill Silo with spinning cream-and-timber sails!
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 1.18, 2.75 + (tier - 1) * 0.35, 7),
      stone
    );
    tower.position.y = (2.75 + (tier - 1) * 0.35) * 0.5;
    g.add(tower);
    const topY = 2.75 + (tier - 1) * 0.35;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.02, 1.2, 7),
      tier >= 3 ? blueRoof : matte('#d69833', 0.76)
    );
    roof.position.y = topY + 0.56;
    g.add(roof);

    const hub = new THREE.Group();
    hub.position.set(0, topY - 0.25, 0.95);
    const centerKnob = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.36), wood);
    hub.add(centerKnob);
    const sailMat = matte('#faf1d7', 0.85);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Group();
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 0.08), wood);
      spar.position.y = 0.92;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 0.05), sailMat);
      cloth.position.set(0.24, 1.12, 0.02);
      blade.add(spar, cloth);
      blade.rotation.z = (i / 4) * Math.PI * 2;
      hub.add(blade);
    }
    g.userData.spinner = hub;
    g.userData.spinAxis = 'z';
    g.add(hub);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.14), winGlow);
    win.position.set(0, 1.1, 1.05);
    g.add(win);
  } else if (type === 'barracks') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.4, 2.35), trim);
    base.position.y = 0.2;
    const hall = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 1.65 + (tier - 1) * 0.25, 2.0),
      stone
    );
    hall.position.y = 0.4 + (1.65 + (tier - 1) * 0.25) * 0.5;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.65, 2.25),
      blueRoof
    );
    roof.position.y = 0.4 + 1.65 + (tier - 1) * 0.25 + 0.28;
    const ridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.95, 2.6, 4),
      blueRoof
    );
    ridge.rotation.z = Math.PI / 2;
    ridge.rotation.x = Math.PI / 4;
    ridge.position.y = 0.4 + 1.65 + (tier - 1) * 0.25 + 0.82;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.18), wood);
    door.position.set(0, 0.92, 1.02);
    // Golden shield emblem above door
    const shield = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      glossy('#f5c245', 0.3, 0.55)
    );
    shield.scale.set(0.9, 1.15, 0.35);
    shield.position.set(0, 1.85, 1.08);
    // Royal pennant banner
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 5), wood);
    pole.position.set(1.1, 2.8, 0.7);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.52),
      new THREE.MeshStandardMaterial({
        color: '#3b78e8',
        side: THREE.DoubleSide,
        flatShading: true,
      })
    );
    flag.position.set(1.5, 3.45, 0.7);
    g.userData.flags = [flag];
    g.add(base, hall, roof, ridge, door, shield, pole, flag);
  } else if (type === 'shrine') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.45, 0.45, 8),
      matte('#f2efe6', 0.8)
    );
    base.position.y = 0.22;
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.82, 0.14, 8),
      glossy('#52ebd6', 0.2, 0.15, '#26d6bf', 0.55)
    );
    basin.position.y = 0.46;
    g.add(base, basin);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 1.9, 6),
        matte('#f2efe6', 0.8)
      );
      col.position.set(Math.cos(a) * 0.88, 1.35, Math.sin(a) * 0.88);
      g.add(col);
    }
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.14, 5, 8),
      glossy('#f5c245', 0.3, 0.5)
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.3;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.48, 0),
      glossy('#7affea', 0.18, 0.2, '#29e3c4', 0.85)
    );
    crystal.scale.set(0.85, 1.35, 0.85);
    crystal.position.y = 1.65;
    g.userData.crystal = crystal;
    g.add(ring, crystal);
  }

  g.userData.glowMaterials = glowMaterials;
  enableShadows(g, true, true);
  return g;
}

// ------------------------------------------------------------------
// Mounted Wizard Hero (Customizable Mount, Hat, Cloak & Wand!)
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

  const mMain = matte(mountDef.color, 0.82);
  const mSec = matte(mountDef.secondaryColor ?? '#4a3520', 0.86);

  if (loadout.mount === 'horse' || loadout.mount === 'wolf') {
    const isWolf = loadout.mount === 'wolf';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isWolf ? 0.74 : 0.78, isWolf ? 0.62 : 0.7, isWolf ? 1.55 : 1.5),
      mMain
    );
    body.position.y = isWolf ? 0.82 : 0.92;
    mountGroup.add(body);

    // Saddle cloth
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.16, 0.72),
      matte(cloakDef.color, 0.78)
    );
    saddle.position.y = isWolf ? 1.14 : 1.28;
    mountGroup.add(saddle);

    // Neck & expressive head (+Z forward)
    const neck = new THREE.Mesh(
      new THREE.BoxGeometry(isWolf ? 0.56 : 0.44, isWolf ? 0.5 : 0.72, 0.5),
      isWolf ? mSec : mMain
    );
    neck.position.set(0, isWolf ? 1.08 : 1.38, isWolf ? 0.68 : 0.6);
    neck.rotation.x = isWolf ? 0.45 : 0.25;
    mountGroup.add(neck);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.36, 0.72),
      mMain
    );
    head.position.set(0, isWolf ? 1.24 : 1.68, isWolf ? 1.04 : 0.9);
    head.rotation.x = isWolf ? 0.08 : 0.28;
    mountGroup.add(head);

    if (!isWolf) {
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.22), mSec);
      mane.position.set(0, 1.48, 0.38);
      mane.rotation.x = 0.25;
      mountGroup.add(mane);
    }
    for (const ex of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 4), isWolf ? mMain : mSec);
      ear.position.set(ex, isWolf ? 1.48 : 1.92, isWolf ? 0.84 : 0.72);
      mountGroup.add(ear);
    }

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, isWolf ? 0.22 : 0.62, isWolf ? 0.72 : 0.22),
      mSec
    );
    tail.position.set(0, isWolf ? 0.92 : 0.88, isWolf ? -0.98 : -0.84);
    tail.rotation.x = isWolf ? 0.35 : -0.35;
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
      piv.add(leg);
      legs.push(piv);
      mountGroup.add(piv);
    }
    riderY = isWolf ? 1.18 : 1.32;
  } else if (loadout.mount === 'owl') {
    // Great Snow Owl mount hovering above the ground with flapping faceted wings!
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), mMain);
    body.scale.set(0.95, 0.88, 1.25);
    body.position.y = 1.25;
    mountGroup.add(body);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), mMain);
    head.position.set(0, 1.65, 0.68);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), glossy('#f5b836'));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.56, 1.16);
    mountGroup.add(head, beak);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.08),
        new THREE.MeshBasicMaterial({ color: '#1e1918' })
      );
      eye.position.set(sx * 0.22, 1.72, 1.06);
      mountGroup.add(eye);
      const wp = new THREE.Group();
      wp.position.set(sx * 0.55, 1.38, 0.05);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.88), mMain);
      wing.position.set(sx * 0.68, 0, -0.05);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.62), mSec);
      tip.position.set(sx * 1.48, -0.04, -0.15);
      wp.add(wing, tip);
      wings.push(wp);
      mountGroup.add(wp);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.58), mSec);
    tail.position.set(0, 1.16, -0.95);
    tail.rotation.x = -0.2;
    mountGroup.add(tail);
    riderY = 1.72;
  } else {
    // Dusk Spider mount (iconic Castillon sturdy mount!)
    const thorax = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), mMain);
    thorax.position.set(0, 0.78, 0.22);
    const abd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), mMain);
    abd.scale.set(0.95, 0.85, 1.18);
    abd.position.set(0, 0.92, -0.62);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.82), mSec);
    stripe.position.set(0, 1.46, -0.62);
    mountGroup.add(thorax, abd, stripe);
    for (const ex of [-0.18, 0, 0.18]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.1),
        new THREE.MeshBasicMaterial({ color: '#e879ff' })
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

  // --- Wizard Rider ---
  const rider = new THREE.Group();
  rider.position.y = riderY;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.38, 0.76, 6),
    matte(cloakDef.color, 0.78)
  );
  torso.position.y = 0.38;
  rider.add(torso);

  const head = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.26, 0),
    matte('#f7d5b5', 0.85)
  );
  head.position.y = 0.94;
  rider.add(head);

  // Charming short wizard beard!
  const beard = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.34, 5),
    matte('#f5f2eb', 0.88)
  );
  beard.rotation.x = Math.PI;
  beard.position.set(0, 0.72, 0.16);
  rider.add(beard);

  // Customizable Hat
  const hatMat = matte(hatDef.color, 0.72);
  const hatBandMat = glossy(hatDef.secondaryColor ?? '#f2bf49', 0.3, 0.5);
  if (loadout.hat === 'halo') {
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 4, 8), hatBandMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 1.12;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.055, 5, 10),
      glossy('#fff3a6', 0.2, 0.4, '#ffd040', 0.85)
    );
    halo.rotation.x = Math.PI / 2 - 0.18;
    halo.position.y = 1.44;
    rider.add(circlet, halo);
  } else {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.09, 7),
      hatMat
    );
    brim.position.y = 1.12;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.12, 7),
      hatBandMat
    );
    band.position.y = 1.22;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.82, 6),
      hatMat
    );
    cone.position.set(0, 1.62, -0.06);
    cone.rotation.x = -0.18;
    rider.add(brim, band, cone);
  }

  // Billowing Cloak hinged behind shoulders
  const cloakPivot = new THREE.Group();
  cloakPivot.position.set(0, 0.72, -0.22);
  const cloakMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.86, 0.1),
    matte(cloakDef.color, 0.75)
  );
  cloakMesh.position.set(0, -0.4, -0.08);
  cloakMesh.rotation.x = 0.26;
  const trimStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.12, 0.11),
    glossy(cloakDef.secondaryColor ?? '#f2bf49', 0.35, 0.45)
  );
  trimStrip.position.set(0, -0.78, -0.18);
  trimStrip.rotation.x = 0.26;
  cloakPivot.add(cloakMesh, trimStrip);
  rider.add(cloakPivot);

  // Raised Wand / Staff in right hand
  const wandPivot = new THREE.Group();
  wandPivot.position.set(0.42, 0.62, 0.16);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.065, 1.28, 5),
    matte(wandDef.secondaryColor ?? '#6e4524', 0.85)
  );
  shaft.position.y = 0.38;
  shaft.rotation.x = 0.32;
  const wandTip = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    glossy(wandDef.color, 0.18, 0.2, wandDef.color, 1.1)
  );
  wandTip.position.set(0, 1.02, 0.22);
  wandPivot.add(shaft, wandTip);
  rider.add(wandPivot);

  g.add(rider);

  // Ground selection/hero halo ring for crisp readability at night!
  const heroRing = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1.06, 20),
    new THREE.MeshBasicMaterial({
      color: '#ffe37a',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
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
// Friendly Units: Villagers, Armored Swordsmen & Crystal Tower Golems
// ------------------------------------------------------------------
export function createVillagerMesh(): THREE.Group {
  const g = new THREE.Group();
  const shirtCols = ['#4d82c9', '#d97848', '#5fa658', '#d4a644'];
  const col = shirtCols[Math.floor(Math.random() * shirtCols.length)];
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.62, 6),
    matte(col, 0.85)
  );
  body.position.y = 0.32;
  const head = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.19, 0),
    matte('#f7d5b5', 0.85)
  );
  head.position.y = 0.78;
  const hat = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.24, 6),
    matte('#e8c768', 0.9)
  );
  hat.position.y = 0.98;
  // Tiny carried resource bundle (hidden until carrying!)
  const bundle = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.28),
    matte('#9c6839', 0.85)
  );
  bundle.position.set(0, 0.56, 0.28);
  bundle.visible = false;
  g.userData.bundle = bundle;
  g.add(body, head, hat, bundle);
  enableShadows(g, true, true);
  return g;
}

export function createSoldierMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 0.72, 6),
    matte('#2f64c2', 0.72)
  );
  body.position.y = 0.36;
  const helm = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    glossy('#cbd6e2', 0.35, 0.6)
  );
  helm.position.y = 0.86;
  const plume = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.28, 0.28),
    matte('#f5c245', 0.7)
  );
  plume.position.set(0, 1.12, -0.04);
  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.48, 0.42),
    glossy('#2f64c2', 0.4, 0.35)
  );
  shield.position.set(-0.32, 0.48, 0.14);
  const sword = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.78, 0.14),
    glossy('#e2eaf2', 0.25, 0.75)
  );
  sword.position.set(0.34, 0.65, 0.24);
  sword.rotation.x = 0.45;
  g.userData.sword = sword;
  g.add(body, helm, plume, shield, sword);
  enableShadows(g, true, true);
  return g;
}

export function createTowerGolemMesh(): THREE.Group {
  const g = new THREE.Group();
  const stone = matte('#cfc7b8', 0.82, 0.12);
  const gold = glossy('#f5c245', 0.32, 0.55);
  const crystal = glossy('#ff82e8', 0.2, 0.2, '#ff45da', 0.9);

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), stone);
  torso.scale.set(1.15, 1.1, 0.9);
  torso.position.y = 1.15;
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), crystal);
  chestGem.position.set(0, 1.2, 0.58);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.5), gold);
  head.position.y = 1.98;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.1, 0.42), stone);
  armL.position.set(-0.95, 1.05, 0.12);
  const armR = armL.clone();
  armR.position.x = 0.95;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.44), stone);
  legL.position.set(-0.38, 0.31, 0);
  const legR = legL.clone();
  legR.position.x = 0.38;
  const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystal);
  spike.position.set(0, 2.38, -0.05);
  g.userData.armR = armR;
  g.add(torso, chestGem, head, armL, armR, legL, legR, spike);
  enableShadows(g, true, true);
  return g;
}

// ------------------------------------------------------------------
// Demon Enemy Models (high-contrast crimson/obsidian + glowing eyes!)
// ------------------------------------------------------------------
export function createEnemyMesh(kind: EnemyKind): THREE.Group {
  const g = new THREE.Group();
  const spec = ENEMY_SPECS[kind];
  const bodyMat = matte(spec.bodyColor, 0.78, 0.08);
  const darkMat = matte('#2a1e29', 0.85, 0.14);
  const eyeMat = new THREE.MeshBasicMaterial({ color: spec.accentColor });

  if (kind === 'imp') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 5), bodyMat);
    body.position.y = 0.44;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 0), bodyMat);
    head.position.y = 0.88;
    for (const sx of [-0.14, 0.14]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 4), darkMat);
      horn.position.set(sx, 1.16, -0.02);
      horn.rotation.z = sx * -1.4;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.08), eyeMat);
      eye.position.set(sx * 0.75, 0.9, 0.22);
      g.add(horn, eye);
    }
    g.add(body, head);
  } else if (kind === 'brute') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.75), bodyMat);
    torso.position.y = 0.88;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.52), bodyMat);
    head.position.set(0, 1.56, 0.12);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 4), matte('#e8dec8'));
      horn.position.set(sx * 0.36, 1.85, 0.08);
      horn.rotation.z = sx * -0.65;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), eyeMat);
      eye.position.set(sx * 0.14, 1.6, 0.38);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.36), darkMat);
      leg.position.set(sx * 0.26, 0.24, 0);
      g.add(horn, eye, leg);
    }
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 1.15, 5), darkMat);
    club.position.set(0.66, 0.92, 0.34);
    club.rotation.x = 0.55;
    g.add(torso, head, club);
  } else if (kind === 'caster') {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 6), bodyMat);
    robe.position.y = 0.62;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 5), darkMat);
    hood.position.y = 1.42;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      glossy('#ff5277', 0.2, 0.1, '#ff2e55', 1.1)
    );
    orb.position.set(0.42, 1.32, 0.24);
    for (const sx of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), eyeMat);
      eye.position.set(sx, 1.25, 0.2);
      g.add(eye);
    }
    g.add(robe, hood, orb);
  } else if (kind === 'bat') {
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), bodyMat);
    body.position.y = 2.05;
    const wings: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const wp = new THREE.Group();
      wp.position.set(sx * 0.24, 2.08, 0);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.55), bodyMat);
      wing.position.set(sx * 0.46, 0, -0.05);
      wp.add(wing);
      wings.push(wp);
      g.add(wp);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.08), eyeMat);
      eye.position.set(sx * 0.12, 2.08, 0.28);
      g.add(eye);
    }
    g.userData.wings = wings;
    g.add(body);
  } else if (kind === 'catapult') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 2.35), darkMat);
    chassis.position.y = 0.62;
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.72, 0.72]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.22, 7),
          matte('#5e4332', 0.85)
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.45, sz);
        g.add(wheel);
      }
    }
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.3), darkMat);
    postL.position.set(-0.65, 1.32, 0.25);
    const postR = postL.clone();
    postR.position.x = 0.65;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 2.4), matte('#613d28'));
    arm.position.set(0, 1.45, -0.35);
    arm.rotation.x = 0.38;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.46, 0),
      glossy('#ff6a26', 0.35, 0.1, '#ff3b00', 0.9)
    );
    boulder.position.set(0, 1.25, -1.25);
    g.add(chassis, postL, postR, arm, boulder);
  } else {
    // Brimstone Dreadlord Boss!
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.15, 1.35), bodyMat);
    torso.position.y = 1.9;
    const chestCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      glossy('#ff8c2b', 0.2, 0.1, '#ff4d00', 1.15)
    );
    chestCore.position.set(0, 2.0, 0.68);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), darkMat);
    head.position.set(0, 3.35, 0.15);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.25, 5), matte('#e8d5b5'));
      horn.position.set(sx * 0.68, 4.05, 0.12);
      horn.rotation.z = sx * -0.58;
      const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), darkMat);
      shoulder.position.set(sx * 1.25, 2.75, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.95, 0.65), darkMat);
      leg.position.set(sx * 0.5, 0.48, 0);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.12), eyeMat);
      eye.position.set(sx * 0.24, 3.45, 0.72);
      g.add(horn, shoulder, leg, eye);
    }
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 2.8, 0.48),
      glossy('#ff7b24', 0.25, 0.4, '#ff3300', 0.9)
    );
    blade.position.set(1.42, 2.05, 0.65);
    blade.rotation.x = 0.52;
    g.add(torso, chestCore, head, blade);
  }

  enableShadows(g, true, true);

  // Subtle AO contact shadow disc (especially helpful beneath flying Shadow Fiends!)
  const aoDisc = new THREE.Mesh(
    new THREE.CircleGeometry(spec.radius * (spec.flying ? 1.1 : 1.05), 10),
    new THREE.MeshBasicMaterial({
      color: '#0e1726',
      transparent: true,
      opacity: spec.flying ? 0.34 : 0.24,
      depthWrite: false,
    })
  );
  aoDisc.rotation.x = -Math.PI / 2;
  aoDisc.position.y = 0.04;
  g.add(aoDisc);

  return g;
}

// ------------------------------------------------------------------
// Nature Nodes & Interactive Map Props (Castillon diorama set-dressing!)
// ------------------------------------------------------------------
export function createTreeMesh(palette: LevelDef['palette'], variant: number): THREE.Group {
  const g = new THREE.Group();
  const cols = [palette.treeA, palette.treeB, palette.treeC];
  const leafMat = matte(cols[variant % cols.length], 0.88);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 1.25, 5),
    matte('#6e482b', 0.92)
  );
  trunk.position.y = 0.62;
  g.add(trunk);

  if (variant % 2 === 0) {
    // Stacked geometric low-poly pine tree (Thronefall/Bad North signature!)
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.65, 6), leafMat);
    c1.position.y = 1.65;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.45, 6), leafMat);
    c2.position.y = 2.55;
    const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 6), leafMat);
    c3.position.y = 3.35;
    g.add(c1, c2, c3);
  } else {
    // Puff-cluster deciduous low-poly tree
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.98, 0), leafMat);
    p1.position.set(0, 2.05, 0);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafMat);
    p2.position.set(0.58, 1.85, 0.32);
    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64, 0), leafMat);
    p3.position.set(-0.52, 1.92, -0.24);
    g.add(p1, p2, p3);
  }
  enableShadows(g, true, true);
  return g;
}

export function createRockNodeMesh(rockColor: string): THREE.Group {
  const g = new THREE.Group();
  const mat = matte(rockColor, 0.9, 0.08);
  const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), mat);
  b1.scale.set(1.15, 0.82, 1.0);
  b1.position.y = 0.56;
  const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mat);
  b2.position.set(0.65, 0.36, 0.38);
  const b3 = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    glossy('#dfe9f5', 0.25, 0.45)
  );
  b3.position.set(-0.25, 1.05, 0.28);
  g.add(b1, b2, b3);
  enableShadows(g, true, true);
  return g;
}

export function createBerryBushMesh(): THREE.Group {
  const g = new THREE.Group();
  const leaf = matte('#358040', 0.88);
  const berry = glossy('#f0435d', 0.35, 0.05);
  const s1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leaf);
  s1.scale.set(1.15, 0.78, 1.1);
  s1.position.y = 0.42;
  g.add(s1);
  const berries: THREE.Mesh[] = [];
  const pts = [
    [0.42, 0.62, 0.35],
    [-0.38, 0.58, 0.38],
    [0.12, 0.82, -0.18],
    [-0.22, 0.74, -0.4],
    [0.45, 0.52, -0.25],
  ];
  for (const [bx, by, bz] of pts) {
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), berry);
    b.position.set(bx, by, bz);
    berries.push(b);
    g.add(b);
  }
  g.userData.berries = berries;
  enableShadows(g, true, true);
  return g;
}

export function createRuneShrineMesh(school: MagicSchool): THREE.Group {
  const g = new THREE.Group();
  const sm = SCHOOL_META[school];
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.85, 0.58, 6),
    matte('#c9c1b0', 0.88)
  );
  ped.position.y = 0.29;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    glossy(sm.lightColor, 0.16, 0.22, sm.color, 1.15)
  );
  gem.scale.set(0.8, 1.45, 0.8);
  gem.position.y = 1.48;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.12, 18),
    new THREE.MeshBasicMaterial({
      color: sm.color,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.userData.gem = gem;
  g.add(ped, gem, ring);
  enableShadows(g, true, true);
  return g;
}

export function createChestMesh(): THREE.Group {
  const g = new THREE.Group();
  const wood = matte('#8c5328', 0.85);
  const gold = glossy('#f7c948', 0.26, 0.6, '#d99a16', 0.35);
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.72), wood);
  box.position.y = 0.32;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.76), wood);
  lid.position.y = 0.74;
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.8), gold);
  band.position.y = 0.6;
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.14), gold);
  clasp.position.set(0, 0.56, 0.4);
  g.add(box, lid, band, clasp);
  enableShadows(g, true, true);
  return g;
}

export function createExplosiveBarrelMesh(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.4, 0.96, 7),
    matte('#c9382b', 0.78)
  );
  body.position.y = 0.48;
  const bandMat = matte('#332c2c', 0.7, 0.4);
  for (const by of [0.22, 0.74]) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 4, 7), bandMat);
    b.rotation.x = Math.PI / 2;
    b.position.y = by;
    g.add(b);
  }
  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshBasicMaterial({ color: '#ffd94a' })
  );
  spark.position.y = 1.1;
  g.userData.spark = spark;
  g.add(body, spark);
  enableShadows(g, true, true);
  return g;
}

// Glowing Golden Morning Draft Circle (iconic Castillon feature!)
export function createDraftCircleMesh(): THREE.Group {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.85, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffd859',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = 0.08;
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 24),
    new THREE.MeshBasicMaterial({
      color: '#ffe88a',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.06;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.45, 3.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffdf6e',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  pillar.position.y = 1.65;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    glossy('#fff2a6', 0.15, 0.3, '#ffca2c', 1.2)
  );
  gem.position.y = 1.8;
  g.userData.gem = gem;
  g.userData.outer = outer;
  g.add(outer, inner, pillar, gem);
  return g;
}

// Twister mesh for Necrotic / Wraith Cyclone towers & Plague Twister spell!
export function createTwisterMesh(color: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.62,
    wireframe: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 4; i++) {
    const r = 0.45 + i * 0.42;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 4, 7), mat);
    ring.rotation.x = Math.PI / 2 + 0.12 * (i % 2 === 0 ? 1 : -1);
    ring.position.y = 0.4 + i * 0.72;
    g.add(ring);
  }
  return g;
}

// Crisp floating miniature health bar above damaged enemies/buildings
export function createMiniBar(width: number, color: string): {
  group: THREE.Group;
  fill: THREE.Mesh;
} {
  const group = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.18),
    new THREE.MeshBasicMaterial({ color: '#141923', side: THREE.DoubleSide, depthTest: false })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.06, 0.12),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false })
  );
  fill.position.z = 0.01;
  bg.renderOrder = 10;
  fill.renderOrder = 11;
  group.add(bg, fill);
  group.visible = false;
  return { group, fill };
}
