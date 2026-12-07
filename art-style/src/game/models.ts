import * as THREE from 'three';

const ink = 0x39342f;

export function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (1664525 * value + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function material(color: THREE.ColorRepresentation, emissive?: THREE.ColorRepresentation) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 0.96,
    metalness: 0,
    ...(emissive ? { emissive, emissiveIntensity: 0.75 } : {}),
  });
}

function outlined(mesh: THREE.Mesh, opacity = 0.55) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, 27),
    new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity }),
  );
  mesh.add(edges);
  return mesh;
}

function addMesh(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  x = 0,
  y = 0,
  z = 0,
  edge = true,
) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edge) outlined(mesh);
  parent.add(mesh);
  return mesh;
}

function box(parent: THREE.Group, w: number, h: number, d: number, color: THREE.ColorRepresentation, x: number, y: number, z: number, edge = true) {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, edge);
}

function cylinder(parent: THREE.Group, top: number, bottom: number, height: number, sides: number, color: THREE.ColorRepresentation, x: number, y: number, z: number, edge = true) {
  return addMesh(parent, new THREE.CylinderGeometry(top, bottom, height, sides), color, x, y, z, edge);
}

function roof(parent: THREE.Group, width: number, depth: number, base: number, height: number, color: string) {
  const w = width / 2 + 0.12;
  const d = depth / 2 + 0.13;
  const peak = base + height;
  const vertices = new Float32Array([
    -w, base, -d, 0, peak, -d, 0, peak, d,
    -w, base, -d, 0, peak, d, -w, base, d,
    0, peak, -d, w, base, -d, w, base, d,
    0, peak, -d, w, base, d, 0, peak, d,
    -w, base, -d, w, base, -d, 0, peak, -d,
    -w, base, d, 0, peak, d, w, base, d,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  const colors = [new THREE.Color(color), new THREE.Color(color).multiplyScalar(0.81), new THREE.Color(color).multiplyScalar(0.75)];
  const materials = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, flatShading: true, roughness: 1 }));
  geometry.addGroup(0, 6, 0);
  geometry.addGroup(6, 6, 1);
  geometry.addGroup(12, 6, 2);
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  outlined(mesh, 0.65);
  parent.add(mesh);
}

export function createHouse(roofColor = '#b9664d', scale = 1) {
  const group = new THREE.Group();
  box(group, 1.64, 0.91, 1.3, '#c3b695', 0, 0.46, 0);
  box(group, 1.72, 0.12, 1.37, '#a69879', 0, 0.06, 0);
  roof(group, 1.64, 1.3, 0.9, 0.82, roofColor);
  box(group, 0.31, 0.59, 0.055, '#5d5142', -0.36, 0.33, 0.675);
  box(group, 0.06, 0.06, 0.06, '#ddb668', -0.25, 0.36, 0.722, false);
  box(group, 0.23, 0.24, 0.06, '#50483f', 0.43, 0.58, 0.67);
  box(group, 0.07, 0.27, 0.07, '#bba984', 0.43, 0.58, 0.72, false);
  box(group, 0.26, 0.07, 0.07, '#bba984', 0.43, 0.58, 0.72, false);
  box(group, 0.19, 0.43, 0.2, '#8e7b66', 0.49, 1.53, -0.28);
  box(group, 0.24, 0.08, 0.25, '#61564d', 0.49, 1.76, -0.28);
  group.scale.setScalar(scale);
  return group;
}

function turret(parent: THREE.Group, x: number, z: number, height: number, roofColor: string) {
  cylinder(parent, 0.49, 0.55, height, 8, '#c9c3a7', x, height / 2, z);
  cylinder(parent, 0.62, 0.57, 0.18, 8, '#aaa68d', x, height + 0.04, z);
  cylinder(parent, 0, 0.66, 0.85, 8, roofColor, x, height + 0.56, z);
  box(parent, 0.12, 0.38, 0.065, '#565d5c', x, height * 0.65, z + 0.54, false);
  box(parent, 0.36, 0.075, 0.075, '#ddd6bb', x, height * 0.45, z + 0.54, false);
}

export function createKeep() {
  const group = new THREE.Group();
  cylinder(group, 2.7, 2.85, 0.38, 8, '#918c79', 0, 0.16, 0);
  box(group, 3.15, 1.84, 2.47, '#c8c4aa', 0, 1.08, 0);
  roof(group, 3.08, 2.4, 1.98, 1.07, '#516d8b');
  turret(group, -1.43, -1.03, 2.55, '#7894ab');
  turret(group, 1.43, -1.03, 2.55, '#7894ab');
  turret(group, -1.43, 1.03, 2.37, '#738ca8');
  turret(group, 1.43, 1.03, 2.37, '#738ca8');
  cylinder(group, 0.75, 0.83, 3.16, 8, '#e0d9b9', 0, 1.6, -0.3);
  cylinder(group, 0, 0.85, 0.9, 8, '#a9b7b5', 0, 3.59, -0.3);
  box(group, 0.62, 1.02, 0.09, '#544a40', 0, 0.75, 1.28);
  cylinder(group, 0.3, 0.3, 0.09, 12, '#544a40', 0, 1.26, 1.29, false);
  box(group, 0.11, 0.22, 0.11, '#d4ad64', 0.2, 0.78, 1.36, false);
  for (const x of [-0.91, 0.91]) {
    box(group, 0.17, 0.44, 0.07, '#606768', x, 1.34, 1.29, false);
    box(group, 0.23, 0.08, 0.09, '#eee2bd', x, 1.09, 1.3, false);
  }
  cylinder(group, 0.035, 0.035, 1.13, 6, '#615443', 0, 4.4, -0.3, false);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.45), new THREE.MeshStandardMaterial({ color: '#c9a658', side: THREE.DoubleSide, roughness: 1 }));
  flag.position.set(0.38, 4.69, -0.3);
  flag.rotation.y = -0.15;
  flag.userData.flag = true;
  group.add(flag);
  return group;
}

export function createTower(color = '#8caaca') {
  const group = new THREE.Group();
  cylinder(group, 0.72, 0.82, 0.34, 8, '#8d8977', 0, 0.16, 0);
  cylinder(group, 0.57, 0.65, 1.75, 8, '#b8b29b', 0, 1.13, 0);
  cylinder(group, 0.77, 0.66, 0.25, 8, '#d4c9aa', 0, 2.08, 0);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    box(group, 0.27, 0.32, 0.22, '#b7b097', Math.sin(angle) * 0.59, 2.34, Math.cos(angle) * 0.59);
  }
  box(group, 0.12, 0.44, 0.07, '#5e5c57', 0, 1.11, 0.59, false);
  const runeMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, flatShading: true });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.33, 0), runeMat);
  crystal.position.set(0, 2.68, 0);
  crystal.castShadow = true;
  group.add(crystal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 5, 24), material('#b6a06c'));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.45;
  group.add(ring);
  return { group, crystal };
}

export function createWall() {
  const group = new THREE.Group();
  box(group, 1.8, 1.05, 0.48, '#aaa58d', 0, 0.54, 0);
  box(group, 1.9, 0.2, 0.6, '#c2baa0', 0, 1.11, 0);
  for (const x of [-0.7, -0.23, 0.24, 0.71]) box(group, 0.29, 0.27, 0.62, '#b7ad96', x, 1.33, 0);
  return group;
}

export function createFarm() {
  const group = new THREE.Group();
  box(group, 2.75, 0.09, 2.2, '#867448', 0, 0.02, 0);
  const rng = seededRandom(150);
  for (let row = 0; row < 4; row++) {
    box(group, 2.45, 0.08, 0.25, '#a28a53', 0, 0.1, -0.76 + row * 0.49, false);
    for (let j = 0; j < 8; j++) {
      const x = -1.04 + j * 0.3 + (rng() - 0.5) * 0.07;
      const z = -0.76 + row * 0.49;
      cylinder(group, 0, 0.11, 0.32 + rng() * 0.12, 4, row % 2 ? '#82934e' : '#728849', x, 0.26, z, false);
    }
  }
  for (const x of [-1.39, 1.39]) for (const z of [-1.13, 1.13]) cylinder(group, 0.035, 0.045, 0.55, 5, '#6d5a43', x, 0.3, z, false);
  return group;
}

export function createTree(kind: 'pine' | 'broad' = 'broad', tint = '#9a9d64', size = 1) {
  const group = new THREE.Group();
  cylinder(group, 0.12, 0.17, 0.76, 5, '#665949', 0, 0.39, 0, false);
  if (kind === 'pine') {
    cylinder(group, 0, 0.68, 1.35, 6, tint, 0, 1.23, 0);
    cylinder(group, 0, 0.51, 1.04, 6, new THREE.Color(tint).multiplyScalar(1.1), 0, 1.8, 0);
    cylinder(group, 0, 0.35, 0.82, 6, tint, 0, 2.28, 0);
  } else {
    const crown = addMesh(group, new THREE.IcosahedronGeometry(0.82, 0), tint, 0, 1.59, 0);
    crown.scale.set(0.81, 1.27, 0.83);
    const side = addMesh(group, new THREE.IcosahedronGeometry(0.48, 0), new THREE.Color(tint).multiplyScalar(0.91), -0.42, 1.31, 0.12, false);
    side.scale.set(0.83, 1.08, 0.87);
  }
  group.scale.setScalar(size);
  return group;
}

export function createRock(size = 1, color = '#9a988c') {
  const group = new THREE.Group();
  const mesh = addMesh(group, new THREE.DodecahedronGeometry(0.64, 0), color, 0, 0.28, 0);
  mesh.scale.set(1.2, 0.59, 0.88);
  group.scale.setScalar(size);
  return group;
}

export function createWizard() {
  const group = new THREE.Group();
  const horse = addMesh(group, new THREE.SphereGeometry(0.55, 8, 6), '#a8754f', 0, 0.62, 0, false);
  horse.scale.set(0.86, 0.58, 1.12);
  for (const x of [-0.28, 0.28]) for (const z of [-0.35, 0.35]) cylinder(group, 0.08, 0.105, 0.51, 5, '#77513d', x, 0.28, z, false);
  const neck = addMesh(group, new THREE.CylinderGeometry(0.2, 0.27, 0.66, 6), '#a8754f', 0, 0.91, -0.52, false);
  neck.rotation.x = -0.34;
  addMesh(group, new THREE.SphereGeometry(0.28, 7, 5), '#aa7955', 0, 1.19, -0.72, false);
  cylinder(group, 0.25, 0.37, 0.75, 7, '#557b9d', 0, 1.42, 0.1);
  addMesh(group, new THREE.SphereGeometry(0.17, 8, 6), '#d3b899', 0, 1.87, 0.08, false);
  const beard = addMesh(group, new THREE.ConeGeometry(0.23, 0.5, 6), '#dedbd1', 0, 1.64, -0.09, false);
  beard.rotation.x = -0.2;
  cylinder(group, 0.44, 0.44, 0.08, 9, '#486e91', 0, 2.02, 0.09, false);
  cylinder(group, 0.04, 0.34, 0.62, 8, '#527b9e', 0, 2.34, 0.09);
  const staff = cylinder(group, 0.035, 0.04, 1.38, 5, '#756149', 0.43, 1.37, -0.02, false);
  staff.rotation.z = -0.2;
  addMesh(group, new THREE.OctahedronGeometry(0.15, 0), '#8fc5cf', 0.58, 2.07, -0.02, false);
  group.scale.setScalar(0.88);
  return group;
}

export function createEnemy(variant = 0) {
  const group = new THREE.Group();
  const skin = variant % 3 === 0 ? '#b96c6c' : variant % 3 === 1 ? '#aa6265' : '#c17a68';
  const body = addMesh(group, new THREE.IcosahedronGeometry(0.39, 0), skin, 0, 0.52, 0, false);
  body.scale.set(1.02, 1.18, 0.87);
  addMesh(group, new THREE.IcosahedronGeometry(0.27, 0), skin, 0, 1.04, -0.04, false);
  for (const x of [-0.2, 0.2]) {
    const horn = cylinder(group, 0, 0.11, 0.36, 5, '#594c4e', x, 1.34, -0.05, false);
    horn.rotation.z = x > 0 ? -0.3 : 0.3;
    addMesh(group, new THREE.SphereGeometry(0.055, 5, 4), '#e8d889', x * 0.56, 1.07, -0.277, false);
    cylinder(group, 0.08, 0.1, 0.36, 5, '#804f53', x * 1.4, 0.21, 0, false);
  }
  group.scale.setScalar(variant % 5 === 0 ? 1.08 : 0.92);
  return group;
}

export function createTorch() {
  const group = new THREE.Group();
  cylinder(group, 0.035, 0.05, 0.95, 5, '#584d40', 0, 0.47, 0, false);
  cylinder(group, 0.16, 0.11, 0.15, 7, '#4f453a', 0, 0.92, 0, false);
  const flame = addMesh(group, new THREE.ConeGeometry(0.15, 0.45, 6), '#f6bd66', 0, 1.23, 0, false);
  (flame.material as THREE.MeshStandardMaterial).emissive = new THREE.Color('#eb863e');
  (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.7;
  return { group, flame };
}

export function createPortal() {
  const group = new THREE.Group();
  box(group, 2.25, 0.26, 0.93, '#696068', 0, 0.11, 0);
  for (const x of [-0.73, 0.73]) {
    box(group, 0.48, 1.56, 0.68, '#66616b', x, 0.91, 0);
    box(group, 0.59, 0.3, 0.77, '#827886', x, 1.79, 0);
    const gem = addMesh(group, new THREE.OctahedronGeometry(0.21, 0), '#a895c8', x, 2.13, 0, false);
    (gem.material as THREE.MeshStandardMaterial).emissive = new THREE.Color('#7158a2');
    (gem.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
  }
  box(group, 1.65, 0.4, 0.8, '#79717b', 0, 1.86, 0);
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.32), new THREE.MeshBasicMaterial({ color: '#6f5b8c', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
  doorway.position.set(0, 0.94, 0.06);
  group.add(doorway);
  return group;
}

export function createTerrain() {
  const group = new THREE.Group();
  const rng = seededRandom(29816);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), material('#426d68'));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -2.35;
  water.receiveShadow = true;
  group.add(water);

  for (let i = 0; i < 65; i++) {
    const x = (rng() - 0.5) * 57;
    const z = (rng() - 0.5) * 43;
    const patch = new THREE.Mesh(new THREE.CircleGeometry(1.6 + rng() * 4, 8), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#315f5c' : '#527a70', transparent: true, opacity: 0.55, depthWrite: false }));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, -2.29 + rng() * 0.015, z);
    patch.scale.set(1, 0.45 + rng(), 1);
    group.add(patch);
  }

  const points: [number, number][] = [
    [-15.6, -4.8], [-14.8, -8.1], [-10.5, -10.2], [-4.9, -10.8], [0.4, -10.1],
    [5.8, -10.55], [11.7, -8.7], [15.0, -5.3], [15.7, -0.4], [14.6, 5.2],
    [11.1, 8.6], [5.8, 10.1], [-0.6, 9.6], [-6.7, 10.4], [-12.2, 7.9], [-15.7, 3.1],
  ];

  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 1024;
  textureCanvas.height = 768;
  const ctx = textureCanvas.getContext('2d')!;
  ctx.fillStyle = '#b8a778';
  ctx.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 250; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(76, 104, 69, 0.055)' : 'rgba(237, 202, 126, 0.06)';
    ctx.beginPath();
    ctx.ellipse(rng() * 1024, rng() * 768, 8 + rng() * 65, 4 + rng() * 30, rng() * 6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3100; i++) {
    const x = rng() * 1024;
    const y = rng() * 768;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(66, 92, 57, 0.2)' : 'rgba(247, 221, 158, 0.25)';
    ctx.lineWidth = 0.6 + rng();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 5, y - 2 - rng() * 6);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const vertices: number[] = [];
  const uvs: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[(i + 1) % points.length];
    vertices.push(0, 0, 0, x1, 0, z1, x2, 0, z2);
    uvs.push(0.5, 0.5, (x1 + 16) / 32, (z1 + 11) / 22, (x2 + 16) / 32, (z2 + 11) / 22);
  }
  const topGeometry = new THREE.BufferGeometry();
  topGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  topGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  topGeometry.computeVertexNormals();
  const top = new THREE.Mesh(topGeometry, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 1 }));
  top.receiveShadow = true;
  group.add(top);

  for (let i = 0; i < points.length; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[(i + 1) % points.length];
    const cliff = new THREE.BufferGeometry();
    cliff.setAttribute('position', new THREE.Float32BufferAttribute([
      x1, -0.03, z1, x1, -1.85, z1, x2, -0.03, z2,
      x2, -0.03, z2, x1, -1.85, z1, x2, -1.85, z2,
    ], 3));
    cliff.computeVertexNormals();
    const cliffMesh = new THREE.Mesh(cliff, new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? '#59515f' : i % 3 === 1 ? '#6b6270' : '#777078', side: THREE.DoubleSide, flatShading: true, roughness: 1 }));
    cliffMesh.receiveShadow = true;
    outlined(cliffMesh, 0.6);
    group.add(cliffMesh);
  }
  const borderPoints = points.map(([x, z]) => new THREE.Vector3(x, 0.035, z));
  borderPoints.push(borderPoints[0].clone());
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPoints), new THREE.LineBasicMaterial({ color: '#5b5753', transparent: true, opacity: 0.85 })));

  const path = [new THREE.Vector3(-5.7, 0, -9.1), new THREE.Vector3(-5.5, 0, -6.5), new THREE.Vector3(-4.0, 0, -3.5), new THREE.Vector3(-2.3, 0, -1.15), new THREE.Vector3(0.4, 0, 0.15), new THREE.Vector3(2.8, 0, 1.15), new THREE.Vector3(4.7, 0, 2.5)];
  const curve = new THREE.CatmullRomCurve3(path);
  const ribbonVertices: number[] = [];
  const borderVertices: number[] = [];
  const ribbonUvs: number[] = [];
  const samples = 80;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const width = 0.86 + Math.sin(i * 0.8) * 0.085;
    for (const sign of [-1, 1]) {
      ribbonVertices.push(p.x + normal.x * width * sign, 0.037, p.z + normal.z * width * sign);
      borderVertices.push(p.x + normal.x * (width + 0.27) * sign, 0.025, p.z + normal.z * (width + 0.27) * sign);
      ribbonUvs.push(t * 8, sign === -1 ? 0 : 1);
    }
  }
  const indices: number[] = [];
  for (let i = 0; i < samples; i++) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const roadGeometry = new THREE.BufferGeometry();
  roadGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVertices, 3));
  roadGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUvs, 2));
  roadGeometry.setIndex(indices);
  roadGeometry.computeVertexNormals();
  const borderGeometry = new THREE.BufferGeometry();
  borderGeometry.setAttribute('position', new THREE.Float32BufferAttribute(borderVertices, 3));
  borderGeometry.setIndex(indices);
  borderGeometry.computeVertexNormals();
  const dustyEdge = new THREE.Mesh(borderGeometry, new THREE.MeshBasicMaterial({ color: '#826c58', transparent: true, opacity: 0.39, side: THREE.DoubleSide, depthWrite: false }));
  group.add(dustyEdge);
  const road = new THREE.Mesh(roadGeometry, new THREE.MeshStandardMaterial({ color: '#d3b489', transparent: true, opacity: 0.93, side: THREE.DoubleSide, roughness: 1, depthWrite: false }));
  road.receiveShadow = true;
  group.add(road);

  return { group, route: path };
}